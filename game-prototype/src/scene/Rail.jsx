import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getMaterials } from './materials'

const balusterGeo = new THREE.CylinderGeometry(0.045, 0.07, 0.62, 8)

/** Balustrade following an arbitrary polyline of Vector3 points (y = floor height). */
export function CurvedRail({ points, spacing = 0.34 }) {
  const mats = getMaterials()
  const ref = useRef()
  const { top, base, posts } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points)
    const len = curve.getLength()
    const n = Math.max(2, Math.floor(len / spacing))
    const posts = curve.getSpacedPoints(n)
    const lift = (y) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, p.y + y, p.z)))
    const segs = Math.max(8, Math.floor(len * 2))
    return {
      posts,
      top: new THREE.TubeGeometry(lift(0.82), segs, 0.085, 6, false),
      base: new THREE.TubeGeometry(lift(0.07), segs, 0.1, 6, false),
    }
  }, [points, spacing])
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    posts.forEach((p, i) => {
      m.position.set(p.x, p.y + 0.42, p.z)
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [posts])
  return (
    <group>
      <mesh geometry={top} material={mats.marble} castShadow />
      <mesh geometry={base} material={mats.marble} />
      <instancedMesh ref={ref} args={[balusterGeo, mats.marble, posts.length]} castShadow />
    </group>
  )
}
