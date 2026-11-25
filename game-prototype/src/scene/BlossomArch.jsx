import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { ARCH } from '../game/world'

const URL = '/models/palace-arch.glb'

/**
 * Walk-through blossom arch beside the lotus pool.
 * Static, so it sits inside <StaticBatch> and is merged + shadow-cast like the
 * rest of the terrace. Collision for its columns lives in game/world.js (ARCH).
 */
export function BlossomArch() {
  const { scene } = useGLTF(URL)
  const model = useMemo(() => {
    const m = scene.clone(true)
    m.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    return m
  }, [scene])
  return <primitive object={model} position={[ARCH.x, 0, ARCH.z]} rotation={[0, ARCH.rotY, 0]} scale={ARCH.scale} />
}

useGLTF.preload(URL)
