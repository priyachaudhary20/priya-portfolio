import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getMaterials } from './materials'
import { buildWalkway, offsetLine } from './ribbon'
import { CurvedRail } from './Rail'
import { BlossomTree, Column, FlowerCluster, FlowerUrn, Lamp } from './Props'
import { BRIDGE, ISLAND, PATH_SAMPLES, PATH_WIDTH, PAVILION, bridgeHeight } from '../game/world'

// ---------------------------------------------------------------------------
// Curved path from the terrace
// ---------------------------------------------------------------------------
function CurvedPath() {
  const mats = getMaterials()
  const { geometry, railL, railR } = useMemo(() => {
    const pts = PATH_SAMPLES.map((p) => new THREE.Vector3(p.x, 0.0, p.z))
    const { geometry } = buildWalkway(pts, PATH_WIDTH / 2, 0.7)
    // rails start just past the terrace balustrade, stop at the bridge
    const railPts = pts.slice(6, -3)
    return { geometry, railL: offsetLine(railPts, PATH_WIDTH / 2 + 0.05), railR: offsetLine(railPts, -PATH_WIDTH / 2 - 0.05) }
  }, [])
  const lampPts = useMemo(() => [20, 40, 60].map((i) => PATH_SAMPLES[i]), [])
  return (
    <group>
      <mesh geometry={geometry} position={[0, 0.005, 0]} receiveShadow castShadow>
        <meshStandardMaterial map={mats.marbleTex} color="#f5e1dc" roughness={0.25} />
      </mesh>
      <CurvedRail points={railL} />
      <CurvedRail points={railR} />
      {lampPts.map((p, i) => (
        <group key={i}>
          <Lamp position={offsetLine([PATH_SAMPLES[i * 20 + 19], p, PATH_SAMPLES[i * 20 + 21]], PATH_WIDTH / 2 + 0.05)[1].toArray()} height={1.2} />
          <Lamp position={offsetLine([PATH_SAMPLES[i * 20 + 19], p, PATH_SAMPLES[i * 20 + 21]], -PATH_WIDTH / 2 - 0.05)[1].toArray()} height={1.2} />
        </group>
      ))}
      {/* supporting arcade under the path */}
      {[10, 30, 50, 70].map((i) => (
        <mesh key={i} material={mats.marbleWarm} position={[PATH_SAMPLES[i].x, -4.5, PATH_SAMPLES[i].z]} castShadow>
          <cylinderGeometry args={[0.7, 0.9, 8, 12]} />
        </mesh>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Arched bridge
// ---------------------------------------------------------------------------
function Bridge() {
  const mats = getMaterials()
  const { geometry, railL, railR } = useMemo(() => {
    const pts = []
    const n = 48
    for (let i = 0; i <= n; i++) {
      const z = BRIDGE.z0 + ((BRIDGE.z1 - BRIDGE.z0) * i) / n
      pts.push(new THREE.Vector3(0, bridgeHeight(z), z))
    }
    const { geometry } = buildWalkway(pts, BRIDGE.halfWidth, 0.6)
    return {
      geometry,
      railL: offsetLine(pts, BRIDGE.halfWidth + 0.05),
      railR: offsetLine(pts, -BRIDGE.halfWidth - 0.05),
    }
  }, [])
  const span = BRIDGE.z0 - BRIDGE.z1
  const piers = [0.25, 0.5, 0.75].map((t) => BRIDGE.z0 - span * t)
  const archCentres = [0.125, 0.375, 0.625, 0.875].map((t) => BRIDGE.z0 - span * t)
  return (
    <group>
      <mesh geometry={geometry} position={[0, 0.005, 0]} receiveShadow castShadow>
        <meshStandardMaterial map={mats.marbleTex} color="#f6e2dd" roughness={0.22} />
      </mesh>
      <CurvedRail points={railL} />
      <CurvedRail points={railR} />
      {/* gold edge trim */}
      {[1, -1].map((s) => (
        <mesh key={s} material={mats.gold}>
          <tubeGeometry
            args={[new THREE.CatmullRomCurve3((s > 0 ? railL : railR).map((p) => new THREE.Vector3(p.x + s * 0.02, p.y - 0.25, p.z))), 60, 0.04, 5, false]}
          />
        </mesh>
      ))}
      {/* piers and arches below */}
      {piers.map((z) => (
        <group key={z}>
          <mesh material={mats.marble} position={[0, bridgeHeight(z) - 6.5, z]} castShadow>
            <boxGeometry args={[3.2, 12, 1.4]} />
          </mesh>
          <Lamp position={[BRIDGE.halfWidth + 0.05, bridgeHeight(z), z]} height={1.1} />
          <Lamp position={[-BRIDGE.halfWidth - 0.05, bridgeHeight(z), z]} height={1.1} />
        </group>
      ))}
      {archCentres.map((z) => (
        <group key={`a${z}`}>
          {[1.5, -1.5].map((x) => (
            <mesh key={x} material={mats.marble} position={[x, bridgeHeight(z) - 3.4, z]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[2.6, 0.32, 8, 32, Math.PI]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* trailing bougainvillea */}
      {piers.map((z, i) => (
        <FlowerCluster key={`fl${i}`} position={[i % 2 ? 1.9 : -1.9, bridgeHeight(z) - 0.2, z + 0.6]} count={36} radius={0.5} size={0.1} shape="drape" />
      ))}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Research island + pavilion (the explorable destination)
// ---------------------------------------------------------------------------
function Armillary(props) {
  const g = useRef()
  const mats = getMaterials()
  useFrame((_, dt) => {
    if (!g.current) return
    g.current.children[0].rotation.y += dt * 0.35
    g.current.children[1].rotation.x += dt * 0.25
    g.current.children[2].rotation.z += dt * 0.18
  })
  return (
    <group ref={g} userData={{ dynamic: true }} {...props}>
      <mesh material={mats.brass}>
        <torusGeometry args={[1.0, 0.035, 8, 64]} />
      </mesh>
      <mesh material={mats.gold} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.85, 0.03, 8, 64]} />
      </mesh>
      <mesh material={mats.brass} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.7, 0.03, 8, 64]} />
      </mesh>
      {/* frosted lantern at its heart */}
      <mesh material={mats.glow}>
        <sphereGeometry args={[0.16, 20, 14]} />
      </mesh>
    </group>
  )
}

function Pavilion() {
  const mats = getMaterials()
  const R = 3.3
  const cols = 8
  const H = 5.2
  return (
    <group position={[PAVILION.x, 0, PAVILION.z]}>
      {/* stepped plinth */}
      <mesh material={mats.marble} position={[0, 0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[PAVILION.r + 0.2, PAVILION.r + 0.35, 0.24, 48]} />
      </mesh>
      <mesh material={mats.marble} position={[0, 0.34, 0]} receiveShadow>
        <cylinderGeometry args={[PAVILION.r - 0.1, PAVILION.r + 0.05, 0.22, 48]} />
      </mesh>
      <mesh material={mats.gold} position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[PAVILION.r - 0.1, 0.03, 6, 64]} />
      </mesh>
      {Array.from({ length: cols }, (_, i) => {
        const a = (i / cols) * Math.PI * 2 + Math.PI / cols
        return <Column key={i} position={[Math.sin(a) * R, 0.45, Math.cos(a) * R]} height={H} radius={0.26} />
      })}
      {/* entablature ring */}
      <mesh material={mats.marble} position={[0, H + 0.6, 0]} castShadow>
        <cylinderGeometry args={[R + 0.45, R + 0.45, 0.5, 48, 1, true]} />
      </mesh>
      <mesh material={mats.roseGold} position={[0, H + 0.88, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R + 0.45, 0.07, 8, 64]} />
      </mesh>
      {/* glass dome with gold ribs */}
      <mesh material={mats.glass} position={[0, H + 0.85, 0]}>
        <sphereGeometry args={[R + 0.3, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} material={mats.gold} position={[0, H + 0.85, 0]} rotation={[0, (i / 8) * Math.PI, 0]}>
          <torusGeometry args={[R + 0.32, 0.045, 6, 48, Math.PI]} />
        </mesh>
      ))}
      <mesh material={mats.gold} position={[0, H + 0.85 + R + 0.6, 0]}>
        <coneGeometry args={[0.18, 1.4, 8]} />
      </mesh>
      {/* bougainvillea on the cornice */}
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + 0.4
        return (
          <FlowerCluster key={`f${i}`} position={[Math.sin(a) * (R + 0.4), H + 0.7, Math.cos(a) * (R + 0.4)]} count={40} radius={0.55} size={0.1} shape="sphere" />
        )
      })}
      {/* glowing research core */}
      <mesh material={mats.marble} position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.55, 0.7, 1.0, 24]} />
      </mesh>
      <Armillary position={[0, 2.6, 0]} />
      <pointLight position={[0, 2.6, 0]} color="#ffdcbc" intensity={9} distance={12} decay={2} />
    </group>
  )
}

function Island() {
  const mats = getMaterials()
  const railPts = useMemo(() => {
    // circle around island, leaving a gap where the bridge lands (+Z side)
    const pts = []
    const gap = 0.26
    const R = ISLAND.r + 0.35
    for (let i = 0; i <= 64; i++) {
      const a = gap + (i / 64) * (Math.PI * 2 - gap * 2)
      pts.push(new THREE.Vector3(ISLAND.x + Math.sin(a) * R, 0, ISLAND.z + Math.cos(a) * R))
    }
    return pts
  }, [])
  return (
    <group>
      <mesh material={mats.marble} position={[ISLAND.x, -0.35, ISLAND.z]} receiveShadow>
        <cylinderGeometry args={[ISLAND.r + 0.6, ISLAND.r + 0.6, 0.7, 64]} />
      </mesh>
      <mesh material={mats.gold} position={[ISLAND.x, -0.05, ISLAND.z]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[ISLAND.r + 0.62, 0.05, 6, 96]} />
      </mesh>
      <mesh material={mats.rock} position={[ISLAND.x, -6.2, ISLAND.z]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[ISLAND.r + 0.4, 11, 8]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ISLAND.x, 0.01, ISLAND.z]}>
        <ringGeometry args={[4.6, 4.7, 96]} />
        <meshStandardMaterial color="#dcc29a" metalness={0.75} roughness={0.3} />
      </mesh>
      <CurvedRail points={railPts} />
      <Lamp position={[-2.1, 0, -56.6]} height={1.6} />
      <Lamp position={[2.1, 0, -56.6]} height={1.6} />
      <BlossomTree position={[-5.6, 0, -63.0]} scale={1.1} />
      <BlossomTree position={[5.6, 0, -63.0]} scale={1.1} />
      <FlowerUrn position={[-3.0, 0, -71.5]} scale={0.8} />
      <FlowerUrn position={[3.0, 0, -71.5]} scale={0.8} />
      <Pavilion />
    </group>
  )
}

export function Journey() {
  return (
    <group>
      <CurvedPath />
      <Bridge />
      <Island />
    </group>
  )
}
