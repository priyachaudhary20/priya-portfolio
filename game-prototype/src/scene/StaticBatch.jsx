import { useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// ---------------------------------------------------------------------------
// StaticBatch — performance.
// The scene is authored as many small React components (columns, lamps,
// balusters, flowers…), which is convenient but produced ~1,000 separate
// draw calls, multiplied again by the reflection and shadow passes.
//
// After mount, this merges every *static* mesh beneath it into one mesh per
// (material, shadow-flags) combination, with world transforms baked in.
// Instanced meshes are expanded and their per-instance colours baked into a
// vertex-colour attribute. Originals are hidden (not removed) so React keeps
// ownership of the tree. Anything with userData.dynamic = true (animated
// curtains, rotating objects…) is left untouched.
// ---------------------------------------------------------------------------

const KEEP = ['position', 'normal', 'uv']
const _m = new THREE.Matrix4()
const _c = new THREE.Color()

function prepare(geo, matrix, color) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone()
  for (const name of Object.keys(g.attributes)) if (!KEEP.includes(name)) g.deleteAttribute(name)
  if (!g.attributes.normal) g.computeVertexNormals()
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
  g.applyMatrix4(matrix)
  if (color) {
    const n = g.attributes.position.count
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) color.toArray(arr, i * 3)
    g.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3))
  }
  return g
}

export function StaticBatch({ children }) {
  const root = useRef()
  const merged = useRef()
  const gl = useThree((s) => s.gl)

  useLayoutEffect(() => {
    const group = root.current
    group.updateMatrixWorld(true)
    const buckets = new Map()
    const originals = []

    const add = (key, material, cast, receive, geo) => {
      if (!buckets.has(key)) buckets.set(key, { material, cast, receive, geos: [] })
      buckets.get(key).geos.push(geo)
    }

    const visit = (o) => {
      if (o.userData.dynamic) return
      if (o.isMesh && o.visible) {
        const mat = o.material
        if (Array.isArray(mat) || mat.isShaderMaterial && mat.uniforms?.t) {
          // multi-material or time-animated shader: leave as is
        } else if (o.isInstancedMesh) {
          const hasColor = !!o.instanceColor
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, _m)
            _m.premultiply(o.matrixWorld)
            if (hasColor) o.getColorAt(i, _c)
            const key = `${mat.uuid}|${o.castShadow}|${o.receiveShadow}|${hasColor}`
            add(key, mat, o.castShadow, o.receiveShadow, prepare(o.geometry, _m, hasColor ? _c : null))
          }
          originals.push(o)
        } else {
          const key = `${mat.uuid}|${o.castShadow}|${o.receiveShadow}|false`
          add(key, mat, o.castShadow, o.receiveShadow, prepare(o.geometry, o.matrixWorld, null))
          originals.push(o)
        }
      }
      for (const c of o.children) visit(c)
    }
    for (const c of group.children) visit(c)

    const out = merged.current
    const created = []
    for (const [key, b] of buckets) {
      const geo = mergeGeometries(b.geos, false)
      b.geos.forEach((g) => g.dispose())
      if (!geo) continue
      let material = b.material
      if (key.endsWith('|true')) {
        material = b.material.clone()
        material.vertexColors = true
        created.push(material)
      }
      const mesh = new THREE.Mesh(geo, material)
      mesh.castShadow = b.cast
      mesh.receiveShadow = b.receive
      mesh.matrixAutoUpdate = false
      out.add(mesh)
      created.push(geo)
    }
    originals.forEach((o) => (o.visible = false))
    gl.shadowMap.needsUpdate = true
    if (import.meta.env.DEV) console.info(`[StaticBatch] ${originals.length} meshes → ${out.children.length} batches`)

    return () => {
      originals.forEach((o) => (o.visible = true))
      out.clear()
      created.forEach((r) => r.dispose())
    }
  }, [gl])

  return (
    <>
      <group ref={root}>{children}</group>
      <group ref={merged} />
    </>
  )
}
