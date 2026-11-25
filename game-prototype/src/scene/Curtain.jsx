import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const curtainMat = new THREE.MeshStandardMaterial({
  color: '#fdf3ec',
  emissive: '#f6e2d6',
  emissiveIntensity: 0.12,
  roughness: 0.7,
  transparent: true,
  opacity: 0.34,
  side: THREE.DoubleSide,
  depthWrite: false,
})

/** Sheer, wind-blown curtain. Hangs downward from its origin. */
export function Curtain({ width = 2.2, height = 7, billow = 1.2, phase = 0, dir = 1, ...props }) {
  const ref = useRef()
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, height, 16, 40)
    g.translate(0, -height / 2, 0)
    g.userData.base = g.attributes.position.array.slice()
    return g
  }, [width, height])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase
    const pos = geo.attributes.position
    const base = geo.userData.base
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3]
      const by = base[i * 3 + 1]
      const v = -by / height // 0 at top, 1 at bottom
      const wave = Math.sin(t * 1.15 + bx * 1.6 + by * 0.55) * 0.32 * Math.pow(v, 1.25)
      const gust = (0.6 + 0.4 * Math.sin(t * 0.45)) * billow * v * v
      pos.array[i * 3] = bx + dir * Math.sin(t * 0.7 + by * 0.4) * 0.35 * v * v + dir * gust * 0.6
      pos.array[i * 3 + 1] = by + gust * 0.25 * v
      pos.array[i * 3 + 2] = wave + gust
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  })

  return <mesh ref={ref} geometry={geo} material={curtainMat} userData={{ dynamic: true }} {...props} />
}
