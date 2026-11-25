import * as THREE from 'three'

/**
 * Build a walkway slab along a list of {x,y,z} centre points:
 * top surface, underside and both side faces.
 */
export function buildWalkway(points, halfWidth, thickness = 0.5) {
  const n = points.length
  const pos = []
  const uv = []
  const idx = []
  const lefts = []
  const rights = []
  let dist = 0
  for (let i = 0; i < n; i++) {
    const p = points[i]
    const a = points[Math.max(0, i - 1)]
    const b = points[Math.min(n - 1, i + 1)]
    const tx = b.x - a.x
    const tz = b.z - a.z
    const l = Math.hypot(tx, tz) || 1
    const nx = -tz / l
    const nz = tx / l
    lefts.push([p.x + nx * halfWidth, p.y, p.z + nz * halfWidth])
    rights.push([p.x - nx * halfWidth, p.y, p.z - nz * halfWidth])
    if (i > 0) dist += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z)
    lefts[i].d = rights[i].d = dist
  }
  // 4 rings: topL, topR, botR, botL
  for (let i = 0; i < n; i++) {
    const L = lefts[i]
    const R = rights[i]
    const d = L.d / 4
    pos.push(L[0], L[1], L[2], R[0], R[1], R[2], R[0], R[1] - thickness, R[2], L[0], L[1] - thickness, L[2])
    uv.push(0, d, (halfWidth * 2) / 4, d, (halfWidth * 2) / 4 + 0.2, d, -0.2, d)
  }
  for (let i = 0; i < n - 1; i++) {
    const a = i * 4
    const b = (i + 1) * 4
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4
      idx.push(a + k, b + k, a + k2, a + k2, b + k, b + k2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return { geometry: g, lefts, rights }
}

/** Offset a centre line sideways (positive = left). */
export function offsetLine(points, offset) {
  const n = points.length
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)]
    const b = points[Math.min(n - 1, i + 1)]
    const tx = b.x - a.x
    const tz = b.z - a.z
    const l = Math.hypot(tx, tz) || 1
    return new THREE.Vector3(p.x + (-tz / l) * offset, p.y, p.z + (tx / l) * offset)
  })
}
