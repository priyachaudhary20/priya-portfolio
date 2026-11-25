import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { playerState } from '../game/playerState'

const COUNT = 140
const petalGeo = new THREE.PlaneGeometry(0.09, 0.06)
const petalMat = new THREE.MeshStandardMaterial({
  color: '#f6d6dc',
  emissive: '#e9b8c4',
  emissiveIntensity: 0.12,
  side: THREE.DoubleSide,
  roughness: 0.6,
})

/** Petals drifting on the breeze, kept in a volume around the player. */
export function Petals() {
  const ref = useRef()
  const data = useMemo(
    () =>
      Array.from({ length: COUNT }, () => ({
        x: (Math.random() - 0.5) * 30,
        y: Math.random() * 9,
        z: (Math.random() - 0.5) * 30,
        s: 0.4 + Math.random() * 0.6,
        r: Math.random() * 6,
        w: 0.5 + Math.random(),
      })),
    [],
  )
  const m = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    ref.current.frustumCulled = false
  }, [])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    data.forEach((p, i) => {
      p.y -= dt * 0.45 * p.s
      p.x += dt * (0.55 + Math.sin(t * p.w + p.r) * 0.4)
      p.z += dt * Math.cos(t * 0.7 * p.w + p.r) * 0.3
      // wrap around the player
      let dx = p.x - playerState.x
      let dz = p.z - playerState.z
      if (dx > 15) p.x -= 30
      if (dx < -15) p.x += 30
      if (dz > 15) p.z -= 30
      if (dz < -15) p.z += 30
      if (p.y < playerState.y - 0.2) p.y = playerState.y + 8 + Math.random() * 2
      m.position.set(p.x, p.y, p.z)
      m.rotation.set(t * p.w + p.r, t * 0.6 * p.w, p.r)
      m.scale.setScalar(p.s * 1.4)
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[petalGeo, petalMat, COUNT]} />
}
