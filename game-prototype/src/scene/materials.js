import * as THREE from 'three'

// Palette drawn from the reference artwork.
export const PALETTE = {
  marble: '#f4e7e1',
  marbleWarm: '#ead6cf',
  roseGold: '#d6a68c',
  gold: '#dcc29a', // champagne
  crimson: '#6a2236',
  plum: '#4a1832',
  lavender: '#b9a2e6',
  pink: '#f39ac0',
  hotPink: '#ec5f9c',
  leaf: '#7f9a5c',
  water: '#a58fd6',
}

// Procedural marble texture (soft veins) — no external image needed.
function makeMarbleTexture(base = '#f6e6e1', vein = 'rgba(196,150,150,0.20)', size = 1024) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  g.fillStyle = base
  g.fillRect(0, 0, size, size)
  // soft clouds
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 60 + Math.random() * 220
    const grd = g.createRadialGradient(x, y, 0, x, y, r)
    grd.addColorStop(0, `rgba(${230 + Math.random() * 20},${200 + Math.random() * 25},${200 + Math.random() * 30},0.18)`)
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, size, size)
  }
  // veins
  g.strokeStyle = vein
  for (let i = 0; i < 26; i++) {
    g.lineWidth = 0.6 + Math.random() * 1.6
    g.beginPath()
    let x = Math.random() * size
    let y = Math.random() * size
    g.moveTo(x, y)
    const steps = 30 + Math.random() * 40
    const ang = Math.random() * Math.PI * 2
    for (let s = 0; s < steps; s++) {
      x += Math.cos(ang + Math.sin(s * 0.3) * 0.9) * 14
      y += Math.sin(ang + Math.cos(s * 0.25) * 0.9) * 14
      g.lineTo(x, y)
    }
    g.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

let _cache = null
export function getMaterials() {
  if (_cache) return _cache
  const marbleTex = makeMarbleTexture()
  const floorTex = marbleTex.clone()
  floorTex.repeat.set(6, 6)
  floorTex.needsUpdate = true

  _cache = {
    marbleTex,
    floorTex,
    marble: new THREE.MeshStandardMaterial({ color: PALETTE.marble, map: marbleTex, roughness: 0.32, metalness: 0.02 }),
    marbleWarm: new THREE.MeshStandardMaterial({ color: PALETTE.marbleWarm, map: marbleTex, roughness: 0.4 }),
    roseGold: new THREE.MeshStandardMaterial({ color: PALETTE.roseGold, metalness: 0.7, roughness: 0.34, emissive: '#4a2a20', emissiveIntensity: 0.12 }),
    gold: new THREE.MeshStandardMaterial({ color: PALETTE.gold, metalness: 0.75, roughness: 0.3, emissive: '#4d3a22', emissiveIntensity: 0.12 }),
    crimson: new THREE.MeshStandardMaterial({ color: PALETTE.crimson, roughness: 0.75, side: THREE.DoubleSide }),
    glow: new THREE.MeshStandardMaterial({ color: '#fff6ea', emissive: '#ffe6c8', emissiveIntensity: 1.25, toneMapped: false }),
    brass: new THREE.MeshStandardMaterial({ color: '#cfae7e', metalness: 0.85, roughness: 0.32 }),
    leaf: new THREE.MeshStandardMaterial({ color: PALETTE.leaf, roughness: 0.8 }),
    rock: new THREE.MeshStandardMaterial({ color: '#dcc6c4', roughness: 0.95 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#f1e7ea',
      metalness: 0.2,
      roughness: 0.06,
      transmission: 0.0,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  }
  return _cache
}

// Soft round sprite used for clouds and glows.
export function makeSoftSprite(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 256) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grd.addColorStop(0, inner)
  grd.addColorStop(0.45, inner.replace(/[\d.]+\)$/, '0.55)'))
  grd.addColorStop(1, outer)
  g.fillStyle = grd
  g.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// Cloud puff: several overlapping soft blobs on one canvas.
export function makeCloudTexture(size = 512) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  for (let i = 0; i < 18; i++) {
    const x = size * (0.2 + Math.random() * 0.6)
    const y = size * (0.35 + Math.random() * 0.35)
    const r = size * (0.12 + Math.random() * 0.2)
    const grd = g.createRadialGradient(x, y, 0, x, y, r)
    grd.addColorStop(0, 'rgba(255,255,255,0.55)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, size, size)
  }
  // fade to fully transparent before the canvas border (no hard sprite edges)
  const mask = g.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.5)
  mask.addColorStop(0, 'rgba(0,0,0,1)')
  mask.addColorStop(1, 'rgba(0,0,0,0)')
  g.globalCompositeOperation = 'destination-in'
  g.fillStyle = mask
  g.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
