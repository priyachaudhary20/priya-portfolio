import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { playerState } from './playerState'

// ---------------------------------------------------------------------------
// TEMPORARY PROCEDURAL CHARACTER
// A simple code-driven rig (hips > torso > shoulders > elbows, head, hair,
// skirt) styled after Character_Master.jpg: long black hair, dark plum gown
// with a flowing train, sleeveless with a V-neck. It faces local +Z.
// Replace with a custom rigged GLB later (see README).
// ---------------------------------------------------------------------------

const SKIN = '#c58e6a'
const DRESS = '#2b1020' // deep plum, as in the film
const HAIR = '#0d0a0b'

const skinMat = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.55 })
const dressMat = new THREE.MeshPhysicalMaterial({
  color: DRESS,
  roughness: 0.6,
  sheen: 0.55,
  sheenColor: new THREE.Color('#b0607e'),
  sheenRoughness: 0.4,
  side: THREE.DoubleSide,
})
const sheerMat = new THREE.MeshPhysicalMaterial({
  color: '#3a1428',
  roughness: 0.5,
  sheen: 1,
  sheenColor: new THREE.Color('#8a7680'),
  transparent: true,
  opacity: 0.4,
  side: THREE.DoubleSide,
  depthWrite: false,
})
const hairMat = new THREE.MeshPhysicalMaterial({
  color: HAIR,
  roughness: 0.42,
  sheen: 0.6,
  sheenColor: new THREE.Color('#6b3a4a'),
  side: THREE.DoubleSide,
})
const goldMat = new THREE.MeshStandardMaterial({ color: '#f0c58f', metalness: 0.9, roughness: 0.25 })

const WAIST_Y = 1.02

/** Gown skirt: lathe from waist to floor, with a train extending behind (-Z). */
function makeSkirt(segments = 48, rings = 22, flare = 0.42, train = 0.5) {
  const pos = []
  const idx = []
  const meta = [] // per-vertex: f (0 waist..1 hem), angle
  for (let r = 0; r <= rings; r++) {
    const f = r / rings
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2
      // back-ness: 1 when facing -Z
      const back = Math.max(0, -Math.cos(a))
      const radius = 0.118 + Math.pow(f, 1.9) * (flare + back * 0.12)
      let x = Math.sin(a) * radius
      let z = Math.cos(a) * radius
      let y = WAIST_Y * (1 - f)
      z -= Math.pow(f, 3) * train * back * back
      if (f > 0.9) y = Math.max(0.012, y)
      pos.push(x, y, z)
      meta.push(f, a)
    }
  }
  const row = segments + 1
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segments; s++) {
      const a = r * row + s
      const b = a + row
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.userData.base = Float32Array.from(pos)
  g.userData.meta = Float32Array.from(meta)
  return g
}

/** Long hair: a curved sheet wrapped around the back of the head, falling to the waist. */
function makeHair(cols = 14, rows = 26) {
  const pos = []
  const idx = []
  const meta = []
  const top = 1.66
  const bottom = 0.78
  for (let r = 0; r <= rows; r++) {
    const f = r / rows
    const yRow = top - (top - bottom) * f
    // radius follows head, then shoulders/back
    const radius = f < 0.12 ? 0.115 + f * 0.35 : 0.15 + Math.min(f, 0.45) * 0.08
    const spread = 0.8 + Math.min(f, 0.4) * 0.4 // radians either side of -Z
    for (let c = 0; c <= cols; c++) {
      const u = (c / cols - 0.5) * 2 * spread
      const edge = Math.abs(c / cols - 0.5) * 2 // 0 centre .. 1 sides
      // V-shaped, softly tapered ends; slightly narrower towards the tips
      const taper = 1 - Math.max(0, f - 0.65) * 0.9
      const y = yRow + edge * edge * Math.pow(f, 3) * 0.22
      const x = Math.sin(u) * radius * (1 + f * 0.15) * taper
      const z = -Math.cos(u) * radius - 0.03 - f * 0.05
      pos.push(x, y, z)
      meta.push(f, c / cols)
    }
  }
  const row = cols + 1
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * row + c
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.userData.base = Float32Array.from(pos)
  g.userData.meta = Float32Array.from(meta)
  return g
}

const bodiceGeo = new THREE.LatheGeometry(
  [
    [0.0, 0],
    [0.125, 0],
    [0.12, 0.08],
    [0.135, 0.2],
    [0.15, 0.27],
    [0.14, 0.33],
    [0.0, 0.33],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  24,
)

function Arm({ side, armRef, foreRef }) {
  return (
    <group ref={armRef} position={[side * 0.175, 1.39, -0.005]} rotation={[0, 0, side * 0.1]}>
      <mesh material={skinMat} position={[0, -0.14, 0]}>
        <capsuleGeometry args={[0.036, 0.22, 4, 10]} />
      </mesh>
      <group ref={foreRef} position={[0, -0.29, 0]}>
        <mesh material={skinMat} position={[0, -0.125, 0]}>
          <capsuleGeometry args={[0.03, 0.2, 4, 10]} />
        </mesh>
        <mesh material={goldMat} position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.034, 0.007, 6, 16]} />
        </mesh>
        <mesh material={skinMat} position={[0, -0.27, 0.005]} scale={[0.7, 1.2, 0.45]}>
          <sphereGeometry args={[0.042, 10, 8]} />
        </mesh>
      </group>
    </group>
  )
}

export function Character() {
  const root = useRef()
  const body = useRef()
  const head = useRef()
  const armL = useRef()
  const armR = useRef()
  const foreL = useRef()
  const foreR = useRef()
  const anim = useRef({ phase: 0, amt: 0 })

  const skirt = useMemo(() => makeSkirt(), [])
  const overSkirt = useMemo(() => makeSkirt(40, 18, 0.5, 0.75), [])
  const hair = useMemo(() => makeHair(), [])

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const speed = Math.abs(playerState.speed)
    const a = anim.current
    a.amt = THREE.MathUtils.damp(a.amt, Math.min(speed / 3.2, 1.4), 6, dt)
    a.phase += dt * (1.2 + speed * 2.1)
    const amt = a.amt
    const ph = a.phase
    const dirSign = playerState.speed < 0 ? -1 : 1

    // body bob / sway
    body.current.position.y = Math.abs(Math.sin(ph)) * 0.035 * amt + Math.sin(t * 1.4) * 0.004
    body.current.rotation.z = Math.sin(ph) * 0.035 * amt
    body.current.rotation.y = Math.sin(ph) * 0.06 * amt
    body.current.rotation.x = 0.04 * amt * dirSign
    head.current.rotation.y = -Math.sin(ph) * 0.05 * amt
    head.current.rotation.x = Math.sin(t * 0.8) * 0.02

    // arms: gentle counter-swing, relaxed at idle
    const swing = Math.sin(ph) * 0.42 * amt
    armL.current.rotation.x = swing + Math.sin(t * 1.1) * 0.02
    armR.current.rotation.x = -swing + Math.sin(t * 1.1 + 1) * 0.02
    foreL.current.rotation.x = -0.15 - Math.max(0, swing) * 0.5
    foreR.current.rotation.x = -0.15 - Math.max(0, -swing) * 0.5

    // skirt: legs pushing the front, trailing the back, breeze ripple
    for (const [geo, looseness] of [
      [skirt, 1],
      [overSkirt, 1.5],
    ]) {
      const p = geo.attributes.position.array
      const base = geo.userData.base
      const meta = geo.userData.meta
      for (let i = 0; i < meta.length / 2; i++) {
        const f = meta[i * 2]
        const ang = meta[i * 2 + 1]
        const f2 = f * f
        const front = Math.cos(ang)
        const side = Math.sin(ang)
        const stride = Math.sin(ph) * amt * 0.11 * f2 * Math.sign(side || 1) * Math.max(0, front)
        const trail = -amt * 0.22 * f2 * looseness * dirSign
        const breeze = Math.sin(t * 1.6 + ang * 3 + f * 2) * 0.025 * f * looseness + Math.sin(t * 0.6) * 0.03 * f2 * looseness
        const ripple = Math.sin(ph * 2 + ang * 4) * 0.02 * f2 * amt * looseness
        p[i * 3] = base[i * 3] + side * (breeze + ripple) + Math.sin(t * 0.5 + 1) * 0.05 * f2 * looseness
        p[i * 3 + 2] = base[i * 3 + 2] + stride + trail + front * (breeze + ripple)
        p[i * 3 + 1] = Math.max(0.01, base[i * 3 + 1] + amt * 0.04 * f2 * (1 - front) * 0.5)
      }
      geo.attributes.position.needsUpdate = true
      geo.computeVertexNormals()
    }

    // hair: sways and lifts behind when walking
    const hp = hair.attributes.position.array
    const hb = hair.userData.base
    const hm = hair.userData.meta
    for (let i = 0; i < hm.length / 2; i++) {
      const f = hm[i * 2]
      const u = hm[i * 2 + 1]
      const w = Math.pow(Math.max(0, f - 0.1), 1.5)
      hp[i * 3] = hb[i * 3] + Math.sin(t * 1.3 + f * 3 + u * 2) * 0.025 * w + Math.sin(ph) * 0.02 * w * amt
      hp[i * 3 + 2] = hb[i * 3 + 2] - amt * 0.18 * w * dirSign - Math.sin(t * 0.9 + u * 4) * 0.02 * w
      hp[i * 3 + 1] = hb[i * 3 + 1] + amt * 0.05 * w
    }
    hair.attributes.position.needsUpdate = true
    hair.computeVertexNormals()
  })

  return (
    <group ref={root}>
      {/* soft contact shadow blob */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -0.15]}>
        <circleGeometry args={[0.55, 24]} />
        <meshBasicMaterial color="#5a2a4a" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      <mesh geometry={skirt} material={dressMat} />
      <mesh geometry={overSkirt} material={sheerMat} />
      <group ref={body}>
        {/* bodice */}
        <mesh geometry={bodiceGeo} material={dressMat} position={[0, WAIST_Y - 0.02, 0]} scale={[1, 1, 0.82]} />
        {/* waist sash */}
        <mesh material={goldMat} position={[0, WAIST_Y + 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.82, 1]}>
          <torusGeometry args={[0.124, 0.008, 6, 32]} />
        </mesh>
        {/* shoulders & upper chest (skin), V-neck in front */}
        <mesh material={skinMat} position={[0, 1.37, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.75]}>
          <capsuleGeometry args={[0.06, 0.24, 4, 12]} />
        </mesh>
        <mesh material={dressMat} position={[0, 1.27, 0.07]} rotation={[0.12, 0, 0]}>
          <coneGeometry args={[0.14, 0.2, 3, 1, true, Math.PI / 3, Math.PI * 1.34]} />
        </mesh>
        {/* straps */}
        {[-1, 1].map((s) => (
          <mesh key={s} material={dressMat} position={[s * 0.09, 1.36, 0]} rotation={[0, 0, s * 0.25]}>
            <boxGeometry args={[0.035, 0.12, 0.14]} />
          </mesh>
        ))}
        {/* neck + head */}
        <mesh material={skinMat} position={[0, 1.47, 0]}>
          <cylinderGeometry args={[0.04, 0.048, 0.12, 12]} />
        </mesh>
        <group ref={head} position={[0, 1.57, 0]}>
          <mesh material={skinMat} scale={[0.86, 1.08, 0.95]}>
            <sphereGeometry args={[0.1, 20, 16]} />
          </mesh>
          {/* hair cap */}
          <mesh material={hairMat} position={[0, 0.025, -0.012]} scale={[0.93, 1.06, 1.0]}>
            <sphereGeometry args={[0.108, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} material={goldMat} position={[s * 0.085, -0.04, 0.0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.014, 0.003, 6, 12]} />
            </mesh>
          ))}
        </group>
        <mesh geometry={hair} material={hairMat} />
        <Arm side={1} armRef={armL} foreRef={foreL} />
        <Arm side={-1} armRef={armR} foreRef={foreR} />
      </group>
    </group>
  )
}
