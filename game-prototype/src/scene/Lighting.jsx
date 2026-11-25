import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'

// Sun direction (from target toward light) — low, warm, from behind the palace.
export const SUN_OFFSET = [-28, 44, -52]

/**
 * Warm low sun + soft lavender/blush fill.
 * PERFORMANCE: the world is static, so the shadow map is rendered once
 * (autoUpdate = false) over the whole walkable area instead of every frame.
 * The character is grounded with a soft contact shadow instead.
 */
export function Lighting() {
  const sun = useRef()
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    const l = sun.current
    l.target.position.set(0, 0, -33)
    l.target.updateMatrixWorld()
  }, [gl])
  return (
    <>
      <hemisphereLight args={['#b6a6f2', '#dca9c4', 0.55]} />
      <ambientLight color="#fbe9e4" intensity={0.1} />
      <directionalLight
        ref={sun}
        color="#ffc78c"
        intensity={3.1}
        position={[SUN_OFFSET[0], SUN_OFFSET[1], -33 + SUN_OFFSET[2]]}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
        shadow-camera-left={-48}
        shadow-camera-right={48}
        shadow-camera-top={48}
        shadow-camera-bottom={-48}
        shadow-camera-near={10}
        shadow-camera-far={140}
      />
      <directionalLight color="#e6c8f2" intensity={0.45} position={[6, 8, 20]} />
      {/* Local environment for glossy marble / gold reflections (no network HDR) */}
      <Environment resolution={256} frames={1} environmentIntensity={0.5}>
        <color attach="background" args={['#c9a6e0']} />
        <Lightformer form="rect" intensity={3.2} color="#ffd3a8" position={[0, 6, -12]} scale={[16, 6, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#d9c6f6" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[24, 24, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#f7d9de" position={[-12, 2, 4]} rotation-y={Math.PI / 2} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#f7e0d8" position={[12, 2, 4]} rotation-y={-Math.PI / 2} scale={[12, 4, 1]} />
        
      </Environment>
    </>
  )
}
