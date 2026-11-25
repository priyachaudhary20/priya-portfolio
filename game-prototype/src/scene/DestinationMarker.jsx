import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { navState } from '../game/navState'
import { groundHeight } from '../game/world'

const ringMat = new THREE.MeshBasicMaterial({ color: '#fff1dc', transparent: true, opacity: 0, depthWrite: false })
const ringGeo = new THREE.RingGeometry(0.28, 0.32, 48)
const dotGeo = new THREE.CircleGeometry(0.05, 16)

/** Fine champagne ring where the visitor clicked; softly pulses, fades on arrival. */
export function DestinationMarker() {
  const g = useRef()
  const fade = useRef(0)
  useFrame((_, dt) => {
    const t = navState.target
    fade.current = THREE.MathUtils.damp(fade.current, t ? 0.85 : 0, t ? 10 : 4, dt)
    ringMat.opacity = fade.current
    g.current.visible = fade.current > 0.01
    if (t) {
      g.current.position.set(t.x, groundHeight(t.x, t.z) + 0.02, t.z)
      const age = (performance.now() - navState.markerTime) / 1000
      g.current.scale.setScalar(1 + 0.12 * Math.sin(age * 3.2) + Math.max(0, 0.6 - age * 2))
    }
  })
  return (
    <group ref={g} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <mesh geometry={ringGeo} material={ringMat} />
      <mesh geometry={dotGeo} material={ringMat} />
    </group>
  )
}
