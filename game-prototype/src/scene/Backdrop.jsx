import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getMaterials, makeCloudTexture } from './materials'
import { BlossomTree, FlowerCluster } from './Props'
import { devOff } from '../game/devFlags'

// ---------------------------------------------------------------------------
// Sky (matched to the opening film / world reference): deep periwinkle
// zenith → lavender → rose-pink horizon, warm gold glow around the sun, and
// soft streaky pink clouds lit gold on the sun side. Colours are written in
// sRGB and converted to linear at the end (the composer re-encodes them).
// ---------------------------------------------------------------------------
const SUN_DIR = new THREE.Vector3(0.1, 0.22, -1).normalize()

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: { sunDir: { value: SUN_DIR }, t: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 sunDir;
    uniform float t;
    varying vec3 vDir;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int k = 0; k < 5; k++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
      return v;
    }

    void main() {
      vec3 d = normalize(vDir);
      float h = d.y;
      float sun = max(dot(d, sunDir), 0.0);

      vec3 zenith  = vec3(0.42, 0.37, 0.80);
      vec3 upper   = vec3(0.60, 0.50, 0.86);
      vec3 mid     = vec3(0.80, 0.60, 0.88);
      vec3 horizon = vec3(0.89, 0.71, 0.84);
      vec3 below   = vec3(0.86, 0.68, 0.84);

      vec3 col = mix(horizon, mid, smoothstep(0.0, 0.14, h));
      col = mix(col, upper, smoothstep(0.12, 0.38, h));
      col = mix(col, zenith, smoothstep(0.35, 0.9, h));
      if (h < 0.0) col = mix(horizon, below, smoothstep(0.0, -0.2, h));

      // warm gold glow around the low sun
      col += vec3(1.0, 0.78, 0.55) * (pow(sun, 6.0) * 0.22 + pow(sun, 64.0) * 0.45);

      // streaky anime clouds on a virtual cloud layer above the horizon
      if (h > 0.0) {
        vec2 uv = d.xz / (h + 0.12);
        uv *= vec2(0.55, 1.4);              // stretch sideways into wisps
        uv.x += t * 0.004;
        float n = fbm(uv * 0.9 + fbm(uv * 0.5) * 1.3);
        float band = smoothstep(0.02, 0.12, h) * (1.0 - smoothstep(0.45, 0.85, h));
        float cloud = smoothstep(0.5, 0.78, n) * band;
        vec3 lit = vec3(1.0, 0.80, 0.88);
        vec3 shade = vec3(0.72, 0.58, 0.86);
        vec3 cc = mix(shade, lit, smoothstep(0.55, 0.85, n));
        cc = mix(cc, vec3(1.0, 0.88, 0.74), pow(sun, 4.0) * 0.6); // gold rim toward the sun
        col = mix(col, cc, cloud * 0.85);
      }

      gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
    }`,
})

function Sky() {
  const mat = skyMat
  return (
    <mesh material={mat} frustumCulled={false} renderOrder={-1} userData={{ dynamic: true }}>
      <sphereGeometry args={[900, 48, 24]} />
    </mesh>
  )
}

// ---------------------------------------------------------------------------
// Waterfalls spilling from the palace base into the clouds (from the artwork).
// ---------------------------------------------------------------------------
const waterfallMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: { t: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform float t;
    varying vec2 vUv;
    float hash(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      float col = floor(vUv.x * 40.0);
      float streak = fract(vUv.y * 2.0 + t * (0.25 + hash(col) * 0.2) + hash(col + 7.0));
      float a = smoothstep(0.0, 0.6, streak) * (0.35 + 0.35 * hash(col + 3.0));
      float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
      float fade = smoothstep(0.0, 0.55, vUv.y);
      gl_FragColor = vec4(vec3(0.98, 0.95, 0.96), a * edge * fade * 0.55);
    }`,
})

function Waterfall({ width = 3, height = 20, ...props }) {
  return (
    <mesh material={waterfallMat} {...props}>
      <planeGeometry args={[width, height]} />
    </mesh>
  )
}

// ---------------------------------------------------------------------------
// The palace: slender gothic spires and domed wings, read as a soft
// silhouette through atmospheric haze (fog does most of the work).
// ---------------------------------------------------------------------------
function Spire({ r = 1, h = 20, ...props }) {
  const mats = getMaterials()
  return (
    <group {...props}>
      <mesh material={mats.marble} position={[0, h * 0.3, 0]}>
        <cylinderGeometry args={[r, r * 1.08, h * 0.6, 12]} />
      </mesh>
      <mesh material={mats.gold} position={[0, h * 0.6 + 0.15, 0]}>
        <cylinderGeometry args={[r * 1.1, r * 1.1, 0.35, 12]} />
      </mesh>
      <mesh material={mats.marble} position={[0, h * 0.8, 0]}>
        <coneGeometry args={[r * 1.02, h * 0.4, 12]} />
      </mesh>
      <mesh material={mats.gold} position={[0, h + 0.6, 0]}>
        <coneGeometry args={[r * 0.12, 1.6, 6]} />
      </mesh>
    </group>
  )
}

function DomedWing(props) {
  const mats = getMaterials()
  return (
    <group {...props}>
      <mesh material={mats.marble} position={[0, 5, 0]}>
        <boxGeometry args={[16, 10, 11]} />
      </mesh>
      {[-5, 0, 5].map((x) => (
        <group key={x}>
          <mesh material={mats.marbleWarm} position={[x, 4.4, 5.55]}>
            <planeGeometry args={[2.6, 7]} />
          </mesh>
          <mesh material={mats.marbleWarm} position={[x, 7.9, 5.56]}>
            <circleGeometry args={[1.3, 20, 0, Math.PI]} />
          </mesh>
        </group>
      ))}
      <mesh material={mats.glass} position={[0, 10, 0]}>
        <sphereGeometry args={[6.2, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} material={mats.gold} position={[0, 10, 0]} rotation={[0, (i * Math.PI) / 4, 0]}>
          <torusGeometry args={[6.25, 0.1, 6, 32, Math.PI]} />
        </mesh>
      ))}
    </group>
  )
}

const SPIRES = [
  [-7, 2, 26, 1.0],
  [7, 2, 26, 1.0],
  [-11, -3, 20, 0.85],
  [11, -3, 20, 0.85],
  [-4.5, -6, 32, 1.1],
  [4.5, -6, 32, 1.1],
  [-14, 4, 15, 0.7],
  [14, 4, 15, 0.7],
  [0, -9, 24, 0.9],
]

// [height, radius, tiltX, tiltZ] in palace-local space
const HALO_RINGS = [
  [36, 26, 0.04, -0.05],
  [46, 17, -0.05, 0.06],
  [55, 10, 0.03, 0.02],
]
// > 1.0 so Bloom picks it up as a soft golden glow
const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.65, 1.05) })

function Palace() {
  const mats = getMaterials()
  return (
    <group position={[-34, -7, -175]} rotation={[0, 0.22, 0]}>
      <mesh material={mats.marbleWarm} position={[0, -1, 0]}>
        <cylinderGeometry args={[36, 33, 4, 64]} />
      </mesh>
      <mesh material={mats.gold} position={[0, 1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[36, 0.25, 6, 96]} />
      </mesh>
      <mesh material={mats.rock} position={[0, -20, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[33, 34, 24]} />
      </mesh>
      {/* cathedral nave with a tall gothic portal */}
      <mesh material={mats.marble} position={[0, 11, 0]}>
        <boxGeometry args={[15, 22, 13]} />
      </mesh>
      <mesh material={mats.marbleWarm} position={[0, 8, 6.55]}>
        <planeGeometry args={[4.6, 12]} />
      </mesh>
      <mesh material={mats.marbleWarm} position={[0, 14, 6.56]}>
        <circleGeometry args={[2.3, 24, 0, Math.PI]} />
      </mesh>
      <mesh material={mats.glow} position={[0, 7, 6.6]}>
        <planeGeometry args={[2.6, 8]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={mats.crimson} position={[s * 5.2, 13, 6.6]}>
          <planeGeometry args={[1.8, 8]} />
        </mesh>
      ))}
      <Spire r={1.9} h={40} position={[0, 20, 0]} />
      {/* glowing gold halo rings around the main spire (signature of the artwork) */}
      {HALO_RINGS.map(([y, r, tx, tz], i) => (
        <mesh key={`ring${i}`} material={ringMat} position={[0, y, 0]} rotation={[Math.PI / 2 + tx, 0, tz]}>
          <torusGeometry args={[r, 0.32 + r * 0.012, 8, 128]} />
        </mesh>
      ))}
      {SPIRES.map(([x, z, h, r], i) => (
        <Spire key={i} r={r} h={h} position={[x, 2, z]} />
      ))}
      <DomedWing position={[-24, 1, 4]} rotation={[0, 0.3, 0]} />
      <DomedWing position={[26, 1, 2]} rotation={[0, -0.3, 0]} />
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} material={mats.marble} position={[0, 1 + i * 0.5, 20 - i * 0.9]}>
          <boxGeometry args={[10 - i * 0.35, 0.5, 1.0]} />
        </mesh>
      ))}
      {[-28, -16, 16, 30].map((x, i) => (
        <BlossomTree key={x} position={[x, 1, 18 + (i % 2) * 5]} scale={2.8} />
      ))}
      <FlowerCluster position={[-8, 1.2, 22]} count={90} radius={3} size={0.4} />
      <FlowerCluster position={[8, 1.2, 22]} count={90} radius={3} size={0.4} />
      <Waterfall position={[-31, -14, 14]} width={7} height={30} rotation={[0, 0.6, 0]} />
      <Waterfall position={[32, -14, 10]} width={8} height={32} rotation={[0, -0.6, 0]} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// Clouds: a few large, soft banks below the terraces.
// ---------------------------------------------------------------------------
function Clouds() {
  const tex = useMemo(() => makeCloudTexture(), [])
  const clouds = useMemo(() => {
    const out = []
    let s = 11
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    for (let i = 0; i < 44; i++) {
      const a = r() * Math.PI * 2
      const d = 45 + r() * 240
      out.push({
        p: [Math.sin(a) * d, -30 + r() * 20, Math.cos(a) * d - 70],
        s: 70 + r() * 100,
        // rose-pink to lavender puffs, like the cloud sea in the film
        c: new THREE.Color().setHSL(0.86 + r() * 0.1, 0.55 + r() * 0.25, 0.84 + r() * 0.08),
      })
    }
    return out
  }, [])
  return (
    <group>
      {clouds.map((c, i) => (
        <sprite key={i} position={c.p} scale={[c.s, c.s * 0.42, 1]}>
          <spriteMaterial map={tex} color={c.c} transparent opacity={0.85} depthWrite={false} fog />
        </sprite>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -40, -80]}>
        <circleGeometry args={[700, 48]} />
        <meshBasicMaterial color="#d7a9d4" fog />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Floating islands drifting in the distance: rocky underside, marble top,
// a few spires, a pink tree and a thin waterfall. Far enough away that fog
// softens them into the painterly silhouettes seen in the film.
// ---------------------------------------------------------------------------
const islandRockMat = new THREE.MeshStandardMaterial({ color: '#a98bbb', roughness: 0.95 })
const islandBloomMat = new THREE.MeshStandardMaterial({ color: '#f07fb0', roughness: 0.8 })
const islandGreenMat = new THREE.MeshStandardMaterial({ color: '#7d9a6a', roughness: 0.85 })

function FloatingIsland({ size = 1, seed = 1, ...props }) {
  const mats = getMaterials()
  const spires = useMemo(() => {
    let s = seed * 9301
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    return Array.from({ length: 2 + Math.floor(r() * 3) }, () => [(r() - 0.5) * 7, (r() - 0.5) * 5, 5 + r() * 9, 0.5 + r() * 0.5])
  }, [seed])
  return (
    <group scale={size} {...props}>
      <mesh material={islandRockMat} position={[0, -6, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[7, 12, 9]} />
      </mesh>
      <mesh material={islandGreenMat} position={[0, 0.1, 0]}>
        <cylinderGeometry args={[7.2, 7, 0.6, 18]} />
      </mesh>
      <mesh material={mats.marble} position={[0, 0.6, 0]}>
        <cylinderGeometry args={[5.4, 5.6, 0.6, 18]} />
      </mesh>
      {spires.map(([x, z, h, r], i) => (
        <Spire key={i} r={r} h={h} position={[x * 0.6, 0.8, z * 0.6]} />
      ))}
      <mesh material={islandBloomMat} position={[4.6, 2.2, 2.4]} scale={[1.2, 0.9, 1.2]}>
        <sphereGeometry args={[1.8, 12, 8]} />
      </mesh>
      <mesh material={islandBloomMat} position={[-4.8, 1.8, -1.6]} scale={[1, 0.8, 1]}>
        <sphereGeometry args={[1.5, 12, 8]} />
      </mesh>
      <Waterfall position={[2.5, -9, 6.2]} width={1.6} height={18} />
    </group>
  )
}

// [x, y, z, size, rotY] — spread across the views from the terrace and bridge
const ISLANDS = [
  [-120, 22, -230, 1.5, 0.4],
  [85, 30, -260, 1.7, -0.3],
  [190, 16, -170, 1.2, 0.9],
  [-210, 12, -120, 1.1, 1.4],
  [20, 44, -330, 1.9, 0.1],
  [-60, 36, -320, 1.3, -0.7],
  [230, 26, -40, 1.0, 2.1],
]

function FloatingIslands() {
  return ISLANDS.map(([x, y, z, s, ry], i) => <FloatingIsland key={i} seed={i + 3} size={s} position={[x, y, z]} rotation={[0, ry, 0]} />)
}

export function Backdrop() {
  useFrame((_, dt) => {
    waterfallMat.uniforms.t.value += dt
    skyMat.uniforms.t.value += dt
  })
  return (
    <group>
      <Sky />
      {!devOff('clouds') && <Clouds />}
      <Palace />
      <FloatingIslands />
    </group>
  )
}

export { SUN_DIR }
