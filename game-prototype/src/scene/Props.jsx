import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getMaterials, PALETTE } from './materials'
import { getFoliage, BLOSSOM_TINTS } from './foliage'

let seed = 1
function rand() {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

/**
 * Blossoms as painterly alpha cards (instanced; batched into one draw call).
 * shape: 'mound' (bowl/urn top) | 'sphere' (tree crown) | 'drape' (hanging).
 * `size` keeps its old meaning (blossom radius), cards are scaled from it.
 */
export function FlowerCluster({ count = 60, radius = 0.6, size = 0.09, shape = 'mound', leaves = true, ...props }) {
  const ref = useRef()
  const leafRef = useRef()
  const { cardGeo, blossomMat, leafMat } = getFoliage()
  const layout = useMemo(() => {
    const n = Math.round(count * 0.7) // cards hold several blossoms each
    const flowers = []
    const greens = []
    for (let i = 0; i < n; i++) {
      const u = rand() * Math.PI * 2
      const v = shape === 'mound' ? Math.pow(rand(), 0.7) * 0.55 * Math.PI : Math.acos(2 * rand() - 1)
      const r = radius * (0.55 + rand() * 0.45)
      let x = Math.cos(u) * Math.sin(v) * r
      let y = Math.cos(v) * r * (shape === 'mound' ? 0.7 : 0.85)
      let z = Math.sin(u) * Math.sin(v) * r
      if (shape === 'drape') {
        // trailing strands, thinning toward the tips
        const strand = Math.floor(rand() * 5)
        const t = Math.pow(rand(), 0.8)
        x = (strand - 2) * radius * 0.28 + (rand() - 0.5) * 0.12
        z = (rand() - 0.5) * radius * 0.3
        y = -t * radius * 2.6
      }
      const sc = size * (3.0 + rand() * 2.2) * (shape === 'drape' ? 0.8 : 1)
      flowers.push([x, y, z, sc, Math.floor(rand() * BLOSSOM_TINTS.length), rand() * 6, rand() * 6])
      if (leaves && i % 4 === 0) greens.push([x * 0.85, y * 0.85 - 0.04, z * 0.85, sc * 0.9, rand() * 6])
    }
    return { flowers, greens }
  }, [count, radius, size, shape, leaves])

  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    layout.flowers.forEach(([x, y, z, s, ci, r1, r2], i) => {
      m.position.set(x, y, z)
      m.rotation.set(r1 * 0.3, r2, r1 * 0.2)
      m.scale.setScalar(s)
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
      ref.current.setColorAt(i, BLOSSOM_TINTS[ci])
    })
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
    if (leafRef.current) {
      layout.greens.forEach(([x, y, z, s, r], i) => {
        m.position.set(x, y, z)
        m.rotation.set(0, r, 0)
        m.scale.setScalar(s)
        m.updateMatrix()
        leafRef.current.setMatrixAt(i, m.matrix)
      })
      leafRef.current.instanceMatrix.needsUpdate = true
    }
  }, [layout])

  return (
    <group {...props}>
      <instancedMesh ref={ref} args={[cardGeo, blossomMat, layout.flowers.length]} castShadow />
      {leaves && layout.greens.length > 0 && <instancedMesh ref={leafRef} args={[cardGeo, leafMat, layout.greens.length]} />}
    </group>
  )
}

const urnProfile = [
  [0.0, 0],
  [0.32, 0],
  [0.34, 0.08],
  [0.2, 0.14],
  [0.16, 0.32],
  [0.24, 0.42],
  [0.42, 0.62],
  [0.5, 0.82],
  [0.46, 0.9],
  [0.0, 0.9],
].map(([x, y]) => new THREE.Vector2(x, y))
const urnGeo = new THREE.LatheGeometry(urnProfile, 28)

/** Marble pedestal + rose-gold urn overflowing with flowers. */
export function FlowerUrn({ scale = 1, ...props }) {
  const mats = getMaterials()
  return (
    <group scale={scale} {...props}>
      <mesh material={mats.marble} position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
      </mesh>
      <mesh material={mats.roseGold} position={[0, 0.92, 0]}>
        <boxGeometry args={[1.0, 0.06, 1.0]} />
      </mesh>
      <mesh geometry={urnGeo} material={mats.marble} position={[0, 0.95, 0]} castShadow />
      <mesh material={mats.gold} position={[0, 1.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.47, 0.03, 8, 32]} />
      </mesh>
      <FlowerCluster position={[0, 1.8, 0]} count={90} radius={0.75} size={0.1} />
      <FlowerCluster position={[0.45, 1.75, 0.1]} count={14} radius={0.25} size={0.07} shape="drape" />
    </group>
  )
}

/** Classical column with gold rings. */
export function Column({ height = 6, radius = 0.42, ...props }) {
  const mats = getMaterials()
  return (
    <group {...props}>
      <mesh material={mats.marble} position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[radius * 2.7, 0.5, radius * 2.7]} />
      </mesh>
      <mesh material={mats.roseGold} position={[0, 0.55, 0]}>
        <cylinderGeometry args={[radius * 1.15, radius * 1.25, 0.12, 24]} />
      </mesh>
      <mesh material={mats.marble} position={[0, height / 2 + 0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius * 0.92, radius, height - 0.6, 24]} />
      </mesh>
      <mesh material={mats.gold} position={[0, height * 0.38, 0]}>
        <torusGeometry args={[radius * 0.97, 0.025, 6, 28]} />
      </mesh>
      <mesh material={mats.roseGold} position={[0, height - 0.25, 0]}>
        <cylinderGeometry args={[radius * 1.3, radius * 0.95, 0.35, 24]} />
      </mesh>
      <mesh material={mats.marble} position={[0, height, 0]} castShadow>
        <boxGeometry args={[radius * 2.8, 0.3, radius * 2.8]} />
      </mesh>
    </group>
  )
}

/** Lamp post with a glowing orb. */
export function Lamp({ height = 1.5, light = false, ...props }) {
  const mats = getMaterials()
  return (
    <group {...props}>
      <mesh material={mats.marble} position={[0, height / 2, 0]} castShadow>
        <boxGeometry args={[0.36, height, 0.36]} />
      </mesh>
      <mesh material={mats.roseGold} position={[0, height + 0.05, 0]}>
        <cylinderGeometry args={[0.16, 0.22, 0.12, 12]} />
      </mesh>
      <mesh material={mats.glow} position={[0, height + 0.27, 0]}>
        <sphereGeometry args={[0.15, 16, 12]} />
      </mesh>
      {light && <pointLight position={[0, height + 0.4, 0]} color="#ffcf9e" intensity={6} distance={9} decay={2} />}
    </group>
  )
}

const balusterGeo = new THREE.CylinderGeometry(0.045, 0.07, 0.62, 8)

/** Balustrade between two XZ points, at height y. */
export function Balustrade({ from, to, y = 0, lamps = 0, flowers = true }) {
  const mats = getMaterials()
  const ref = useRef()
  const { len, angle, mid, n } = useMemo(() => {
    const dx = to[0] - from[0]
    const dz = to[1] - from[1]
    const len = Math.hypot(dx, dz)
    return { len, angle: Math.atan2(dx, dz), mid: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], n: Math.max(2, Math.floor(len / 0.32)) }
  }, [from, to])
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    for (let i = 0; i < n; i++) {
      m.position.set(0, 0.42, -len / 2 + (i + 0.5) * (len / n))
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [n, len])
  return (
    <group position={[mid[0], y, mid[1]]} rotation={[0, angle, 0]}>
      <mesh material={mats.marble} position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[0.42, 0.12, len]} />
      </mesh>
      <instancedMesh ref={ref} args={[balusterGeo, mats.marble, n]} castShadow />
      <mesh material={mats.marble} position={[0, 0.8, 0]} castShadow>
        <boxGeometry args={[0.4, 0.14, len]} />
      </mesh>
      <mesh material={mats.gold} position={[0, 0.875, 0]}>
        <boxGeometry args={[0.42, 0.02, len]} />
      </mesh>
      {Array.from({ length: lamps }, (_, i) => (
        <Lamp key={i} height={1.1} position={[0, 0, -len / 2 + ((i + 0.5) * len) / lamps]} />
      ))}
      {flowers &&
        Array.from({ length: Math.floor(len / 3) }, (_, i) => (
          <FlowerCluster
            key={`f${i}`}
            position={[0.18, 0.86, -len / 2 + 1.5 + i * 3]}
            count={22}
            radius={0.42}
            size={0.075}
          />
        ))}
    </group>
  )
}

const barkMat = new THREE.MeshStandardMaterial({ color: '#5e4744', roughness: 0.9 })

/** Blossom tree: a branching trunk with a layered, airy crown. */
export function BlossomTree({ scale = 1, ...props }) {
  const branches = [
    [0.5, 0.0, 0.5, 1.3],
    [-0.55, 0.6, -0.45, 1.2],
    [0.15, 2.2, 0.6, 1.1],
    [-0.2, 4.0, 0.55, 1.0],
  ]
  return (
    <group scale={scale} {...props}>
      <mesh material={barkMat} position={[0, 0.9, 0]} rotation={[0, 0, 0.05]} castShadow>
        <cylinderGeometry args={[0.08, 0.16, 1.8, 7]} />
      </mesh>
      {branches.map(([tz, ry, tx, len], i) => (
        <group key={i} position={[0, 1.6, 0]} rotation={[tx, ry, tz]}>
          <mesh material={barkMat} position={[0, len / 2, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.07, len, 6]} />
          </mesh>
        </group>
      ))}
      <FlowerCluster position={[0, 2.75, 0]} count={190} radius={1.35} size={0.12} shape="sphere" />
      <FlowerCluster position={[0.85, 2.45, 0.35]} count={80} radius={0.85} size={0.11} shape="sphere" />
      <FlowerCluster position={[-0.8, 2.55, -0.25]} count={80} radius={0.85} size={0.11} shape="sphere" />
      <FlowerCluster position={[0.2, 3.4, -0.5]} count={60} radius={0.7} size={0.1} shape="sphere" />
      <FlowerCluster position={[0.9, 2.0, 0.4]} count={22} radius={0.35} size={0.08} shape="drape" leaves={false} />
    </group>
  )
}

export { PALETTE }
