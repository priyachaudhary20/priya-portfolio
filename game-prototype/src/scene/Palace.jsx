import * as THREE from 'three'
import { MeshReflectorMaterial } from '@react-three/drei'
import { getMaterials } from './materials'
import { Balustrade, Column, FlowerCluster, FlowerUrn } from './Props'
import { Curtain } from './Curtain'
import { devOff } from '../game/devFlags'

function Arch({ radius, tube = 0.3, y, z = 0, x = 0, rotY = 0, material }) {
  return (
    <mesh position={[x, y, z]} rotation={[0, rotY, 0]} material={material} castShadow>
      <torusGeometry args={[radius, tube, 12, 40, Math.PI]} />
    </mesh>
  )
}

function Banner({ ...props }) {
  const mats = getMaterials()
  const shape = new THREE.Shape()
  shape.moveTo(-0.55, 0)
  shape.lineTo(0.55, 0)
  shape.lineTo(0.55, -3.2)
  shape.lineTo(0, -3.7)
  shape.lineTo(-0.55, -3.2)
  shape.closePath()
  return (
    <group {...props}>
      <mesh material={mats.crimson} castShadow>
        <shapeGeometry args={[shape]} />
      </mesh>
      <mesh material={mats.gold} position={[0, -0.02, 0]}>
        <boxGeometry args={[1.25, 0.06, 0.06]} />
      </mesh>
      {/* gold star emblem */}
      <mesh material={mats.gold} position={[0, -1.6, 0.01]} rotation={[0, 0, Math.PI / 4]}>
        <planeGeometry args={[0.32, 0.32]} />
      </mesh>
      <mesh material={mats.gold} position={[0, -1.6, 0.012]}>
        <planeGeometry args={[0.05, 1.1]} />
      </mesh>
      <mesh material={mats.gold} position={[0, -1.6, 0.012]}>
        <planeGeometry args={[0.7, 0.05]} />
      </mesh>
    </group>
  )
}

/** Gold floor inlay — flat arc. */
export function Inlay({ radius, arc = Math.PI * 2, rot = 0, ...props }) {
  const mats = getMaterials()
  return (
    <mesh rotation={[-Math.PI / 2, 0, rot]} material={mats.gold} {...props}>
      <ringGeometry args={[radius - 0.035, radius + 0.035, 96, 1, 0, arc]} />
    </mesh>
  )
}

export function Palace() {
  const mats = getMaterials()
  const hallColsZ = [1.8, 4.6, 7.4]
  return (
    <group>
      {/* Platform: hall + terrace share one glossy marble slab */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6.5]} receiveShadow userData={{ dynamic: true }}>
        <planeGeometry args={[27, 33]} />
        {devOff('reflect') ? <meshStandardMaterial map={mats.floorTex} color="#e8cdcb" roughness={0.2} /> : <MeshReflectorMaterial
          map={mats.floorTex}
          color="#ecd6d8"
          roughness={0.2}
          metalness={0.05}
          blur={[400, 120]}
          resolution={512}
          mixBlur={0.9}
          mixStrength={1.3}
          mirror={0.3}
          depthScale={0.6}
          minDepthThreshold={0.5}
          maxDepthThreshold={1.2}
        />}
      </mesh>
      <mesh material={mats.marbleWarm} position={[0, -0.9, -6.5]} receiveShadow>
        <boxGeometry args={[27.2, 1.8, 33.2]} />
      </mesh>
      {/* tapered underside so the platform reads as floating */}
      <mesh material={mats.rock} position={[0, -6, -8]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[14, 9, 7]} />
      </mesh>

      {/* Hall floor inlay rings */}
      <Inlay radius={3.2} position={[0, 0.012, 4.2]} />
      <Inlay radius={4.4} position={[0, 0.012, 4.2]} />
      <Inlay radius={8.5} arc={Math.PI} rot={Math.PI} position={[0, 0.012, -9]} />
      <Inlay radius={10.5} arc={Math.PI * 0.8} rot={Math.PI * 1.1} position={[0, 0.012, -9]} />

      {/* ===== Main archway (z = 0) ===== */}
      <Column position={[-3.9, 0, 0]} height={6.4} radius={0.55} />
      <Column position={[3.9, 0, 0]} height={6.4} radius={0.55} />
      <Arch radius={3.9} tube={0.42} y={6.5} material={mats.marble} />
      <Arch radius={3.55} tube={0.06} y={6.5} z={0.42} material={mats.gold} />
      <Arch radius={4.3} tube={0.06} y={6.5} z={0.42} material={mats.roseGold} />
      {/* wall above and around the arch */}
      <mesh material={mats.marble} position={[0, 11.4, 0]} castShadow>
        <boxGeometry args={[15, 1.6, 1.1]} />
      </mesh>
      <mesh material={mats.roseGold} position={[0, 10.55, 0.56]}>
        <boxGeometry args={[15, 0.1, 0.05]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* spandrel fill between arch and beam */}
          <mesh material={mats.marble} position={[s * 3.6, 10.0, 0]}>
            <boxGeometry args={[1.2, 1.6, 0.8]} />
          </mesh>
          {/* side bays: open arch with low balustrade */}
          <Column position={[s * 7.2, 0, 0]} height={6.4} radius={0.5} />
          <Arch radius={1.65} tube={0.3} y={6.5} x={s * 5.55} material={mats.marble} />
          <mesh material={mats.marble} position={[s * 5.55, 9.4, 0]}>
            <boxGeometry args={[3.6, 2.4, 0.8]} />
          </mesh>
          <Balustrade from={[s * 4.6, 0]} to={[s * 6.6, 0]} flowers={false} />
          {/* bougainvillea pouring over the arch */}
          <FlowerCluster position={[s * 3.2, 9.4, 0.7]} count={70} radius={0.9} size={0.12} shape="sphere" />
          <FlowerCluster position={[s * 4.3, 7.4, 0.7]} count={40} radius={0.5} size={0.1} shape="drape" />
          <FlowerCluster position={[s * 4.4, 9.8, -0.6]} count={60} radius={0.8} size={0.12} shape="sphere" />
        </group>
      ))}

      {/* ===== Hall (loggia) behind the arch ===== */}
      {hallColsZ.map((z) => (
        <group key={z}>
          <Column position={[-5.7, 0, z]} height={8} radius={0.45} />
          <Column position={[5.7, 0, z]} height={8} radius={0.45} />
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={`hall${s}`}>
          {/* arches between hall columns, facing sideways to the sky */}
          {[3.2, 6.0].map((z) => (
            <Arch key={z} radius={1.4} tube={0.25} y={8} x={s * 5.7} z={z} rotY={Math.PI / 2} material={mats.marble} />
          ))}
          <mesh material={mats.marble} position={[s * 5.7, 10.2, 4.6]}>
            <boxGeometry args={[1.2, 2.6, 10.4]} />
          </mesh>
          <Balustrade from={[s * 6.5, 0.6]} to={[s * 6.5, 9.4]} flowers />
          <Banner position={[s * 5.15, 7.4, 3.2]} rotation={[0, (-s * Math.PI) / 2, 0]} />
          <Banner position={[s * 5.15, 7.4, 6.0]} rotation={[0, (-s * Math.PI) / 2, 0]} />
          <FlowerCluster position={[s * 5.5, 8.6, 1.9]} count={30} radius={0.4} size={0.1} shape="drape" />
        </group>
      ))}
      {/* ceiling with gold ribs */}
      <mesh material={mats.marbleWarm} position={[0, 11.5, 4.9]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13, 9.8]} />
      </mesh>
      {[2.0, 4.6, 7.2].map((z) => (
        <mesh key={z} material={mats.gold} position={[0, 11.4, z]}>
          <boxGeometry args={[12.4, 0.12, 0.12]} />
        </mesh>
      ))}

      {/* urns flanking the arch inside */}
      <FlowerUrn position={[-4.3, 0, 1.6]} />
      <FlowerUrn position={[4.3, 0, 1.6]} />

      {/* sheer curtains billowing through the arch */}
      <Curtain position={[-3.25, 10.0, 0.75]} width={2.0} height={9.6} dir={1} billow={1.4} />
      <Curtain position={[3.25, 10.0, 0.75]} width={2.0} height={9.6} dir={-1} billow={1.4} phase={1.7} />
      <Curtain position={[-5.2, 9.8, 4.6]} rotation={[0, Math.PI / 2, 0]} width={2.4} height={9} billow={0.9} phase={0.6} />
      <Curtain position={[5.2, 9.8, 4.6]} rotation={[0, -Math.PI / 2, 0]} width={2.4} height={9} billow={0.9} phase={2.4} />
    </group>
  )
}
