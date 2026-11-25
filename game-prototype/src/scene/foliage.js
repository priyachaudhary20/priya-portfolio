import * as THREE from 'three'

// ---------------------------------------------------------------------------
// Painterly blossom & leaf cards (procedural canvas textures, alpha-tested).
// Each "card" is two crossed quads; thousands of them are batched into one
// draw call by StaticBatch. Per-instance colour tints the near-white texture.
// ---------------------------------------------------------------------------

function blossomCanvas(size = 256) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const flower = (cx, cy, r, rot) => {
    g.save()
    g.translate(cx, cy)
    g.rotate(rot)
    for (let i = 0; i < 5; i++) {
      g.rotate((Math.PI * 2) / 5)
      const grd = g.createRadialGradient(0, -r * 0.55, 0, 0, -r * 0.55, r * 0.62)
      grd.addColorStop(0, 'rgba(255,255,255,1)')
      grd.addColorStop(0.7, 'rgba(250,236,240,1)')
      grd.addColorStop(1, 'rgba(236,206,216,1)')
      g.fillStyle = grd
      g.beginPath()
      g.ellipse(0, -r * 0.52, r * 0.36, r * 0.55, 0, 0, Math.PI * 2)
      g.fill()
      // petal notch
      g.fillStyle = 'rgba(0,0,0,1)'
      g.globalCompositeOperation = 'destination-out'
      g.beginPath()
      g.arc(0, -r * 1.06, r * 0.1, 0, Math.PI * 2)
      g.fill()
      g.globalCompositeOperation = 'source-over'
    }
    // centre + stamens
    g.fillStyle = 'rgba(214,170,120,1)'
    g.beginPath()
    g.arc(0, 0, r * 0.14, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = 'rgba(190,120,110,1)'
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      g.beginPath()
      g.arc(Math.cos(a) * r * 0.24, Math.sin(a) * r * 0.24, r * 0.035, 0, Math.PI * 2)
      g.fill()
    }
    g.restore()
  }
  // a loose cluster of blossoms and buds
  const spots = [
    [0.5, 0.5, 0.2],
    [0.27, 0.35, 0.15],
    [0.72, 0.3, 0.14],
    [0.3, 0.72, 0.14],
    [0.73, 0.7, 0.16],
    [0.52, 0.18, 0.1],
    [0.12, 0.55, 0.09],
    [0.88, 0.5, 0.09],
    [0.5, 0.86, 0.1],
  ]
  for (const [x, y, r] of spots) flower(x * size, y * size, r * size, Math.random() * 6)
  return c
}

function leafCanvas(size = 128) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  for (let i = 0; i < 4; i++) {
    g.save()
    g.translate(size / 2, size / 2)
    g.rotate((i / 4) * Math.PI * 2 + 0.4)
    const grd = g.createLinearGradient(0, 0, 0, -size * 0.45)
    grd.addColorStop(0, '#6f7f55')
    grd.addColorStop(1, '#9aa874')
    g.fillStyle = grd
    g.beginPath()
    g.ellipse(0, -size * 0.24, size * 0.09, size * 0.22, 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
  return c
}

function tex(canvas) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Two crossed unit quads, normals pointing up for soft, even foliage lighting. */
function crossedQuad() {
  const a = new THREE.PlaneGeometry(1, 1)
  const b = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2)
  const c = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const geo = new THREE.BufferGeometry()
  const parts = [a, b, c].map((p) => p.toNonIndexed())
  const pos = []
  const uv = []
  for (const p of parts) {
    pos.push(...p.attributes.position.array)
    uv.push(...p.attributes.uv.array)
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  const n = new Float32Array(pos.length)
  for (let i = 0; i < n.length; i += 3) {
    n[i] = 0
    n[i + 1] = 1
    n[i + 2] = 0
  }
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  return geo
}

let cache = null
export function getFoliage() {
  if (cache) return cache
  cache = {
    cardGeo: crossedQuad(),
    blossomMat: new THREE.MeshStandardMaterial({
      map: tex(blossomCanvas()),
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.85,
      emissive: '#3a1f24',
      emissiveIntensity: 0.12,
    }),
    leafMat: new THREE.MeshStandardMaterial({
      map: tex(leafCanvas()),
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.9,
    }),
  }
  return cache
}

// Blush, rose, ivory and champagne-pink tints.
export const BLOSSOM_TINTS = ['#f7d7de', '#f0bccb', '#fbeef0', '#e9a9bd', '#f6cfd6', '#f3e2dc'].map((c) => new THREE.Color(c))
