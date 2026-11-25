import { useMemo } from 'react'
import * as THREE from 'three'
import { getMaterials } from './materials'
import { Balustrade, BlossomTree, FlowerCluster, FlowerUrn, Lamp } from './Props'
import { POOL } from '../game/world'

const waterMat = new THREE.MeshPhysicalMaterial({
  color: '#6c58a6',
  roughness: 0.03,
  metalness: 0.35,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  transparent: true,
  opacity: 0.95,
})
const padMat = new THREE.MeshStandardMaterial({ color: '#7f8f62', roughness: 0.5, side: THREE.DoubleSide })
const petalMat = new THREE.MeshStandardMaterial({
  color: '#f8dbe0',
  emissive: '#e8b7c2',
  emissiveIntensity: 0.15,
  roughness: 0.45,
})
const petalGeo = new THREE.SphereGeometry(1, 12, 8)

export function Lotus({ scale = 1, ...props }) {
  const mats = getMaterials()
  const petals = []
  for (let layer = 0; layer < 3; layer++) {
    const count = 8 - layer
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + layer * 0.35
      const tilt = 0.5 + layer * 0.35
      petals.push(
        <group key={`${layer}-${i}`} rotation={[0, a, 0]}>
          <mesh
            geometry={petalGeo}
            material={petalMat}
            position={[0, 0.08 + layer * 0.03, 0.17 - layer * 0.04]}
            rotation={[-tilt, 0, 0]}
            scale={[0.075, 0.025, 0.2 - layer * 0.03]}
          />
        </group>,
      )
    }
  }
  return (
    <group scale={scale} {...props}>
      <mesh material={padMat} rotation={[-Math.PI / 2, 0, 0.6]} position={[0.1, 0, 0]}>
        <circleGeometry args={[0.42, 24, 0.3, Math.PI * 2 - 0.4]} />
      </mesh>
      {petals}
      <mesh material={mats.glow} position={[0, 0.12, 0]} scale={[1, 0.6, 1]}>
        <sphereGeometry args={[0.06, 10, 8]} />
      </mesh>
    </group>
  )
}

function LotusPool() {
  const mats = getMaterials()
  const { x, z, r } = POOL
  const lotuses = useMemo(
    () => [
      [-1.6, 1.2, 1.3],
      [1.2, -1.8, 1.1],
      [-0.4, -2.6, 0.9],
      [2.4, 0.9, 1.0],
      [-2.6, -1.0, 0.8],
      [0.6, 2.6, 0.9],
      [3.0, -1.6, 0.7],
    ],
    [],
  )
  const pads = useMemo(() => Array.from({ length: 16 }, () => [(Math.random() - 0.5) * r * 1.5, (Math.random() - 0.5) * r * 1.5, 0.2 + Math.random() * 0.25, Math.random() * 6]).filter(([a, b]) => Math.hypot(a, b) < r - 0.5), [r])
  return (
    <group position={[x, 0, z]}>
      {/* rim */}
      <mesh material={mats.marble} position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r + 0.5, r + 0.55, 0.4, 64, 1, true]} />
      </mesh>
      <mesh material={mats.marble} position={[0, 0.2, 0]}>
        <cylinderGeometry args={[r, r, 0.4, 64, 1, true]} />
      </mesh>
      <mesh material={mats.marble} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]} receiveShadow>
        <ringGeometry args={[r, r + 0.5, 64]} />
      </mesh>
      <mesh material={mats.gold} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.405, 0]}>
        <ringGeometry args={[r + 0.04, r + 0.1, 64]} />
      </mesh>
      <mesh material={mats.gold} position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r + 0.55, 0.035, 6, 64]} />
      </mesh>
      {/* water */}
      <mesh material={waterMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.28, 0]}>
        <circleGeometry args={[r, 64]} />
      </mesh>
      {lotuses.map(([lx, lz, s], i) => (
        <Lotus key={i} position={[lx, 0.3, lz]} scale={s} />
      ))}
      {pads.map(([px, pz, s, rot], i) => (
        <mesh key={`p${i}`} material={padMat} rotation={[-Math.PI / 2, 0, rot]} position={[px, 0.295, pz]}>
          <circleGeometry args={[s, 18, 0.3, Math.PI * 2 - 0.45]} />
        </mesh>
      ))}
    </group>
  )
}

export function Terrace() {
  return (
    <group>
      {/* side balustrades */}
      <Balustrade from={[-13, -0.5]} to={[-13, -22.4]} lamps={3} />
      <Balustrade from={[13, -0.5]} to={[13, -22.4]} lamps={3} />
      {/* front balustrade with gap for the path */}
      <Balustrade from={[-13, -22.4]} to={[-3.3, -22.4]} lamps={2} />
      <Balustrade from={[0.9, -22.4]} to={[13, -22.4]} lamps={2} />
      {/* back balustrade either side of the arch wall */}
      <Balustrade from={[-7.8, -0.5]} to={[-13, -0.5]} flowers />
      <Balustrade from={[7.8, -0.5]} to={[13, -0.5]} flowers />

      {/* gateposts at the path entrance */}
      <Lamp position={[-3.5, 0, -22.4]} height={1.6} />
      <Lamp position={[1.1, 0, -22.4]} height={1.6} />

      <FlowerUrn position={[-11.2, 0, -2.2]} />
      <FlowerUrn position={[11.2, 0, -2.2]} />
      <FlowerUrn position={[-11.2, 0, -20.6]} />
      <FlowerUrn position={[11.2, 0, -20.6]} />
      <BlossomTree position={[-7.0, 0, -9.0]} scale={1.2} />
      <FlowerCluster position={[-7.0, 0.1, -9.0]} count={40} radius={1} size={0.12} />

      <LotusPool />
    </group>
  )
}
