import { CatmullRomCurve3, Vector3 } from 'three'

// ---------------------------------------------------------------------------
// World layout (metres). Y is up. The player starts in the archway facing -Z.
//
//   hall (z 0.6..9)  ->  arch opening (z ±0.7)  ->  terrace (z -0.6..-22)
//   -> curved path (z -21..-34.5) -> arched bridge (z -34.5..-57)
//   -> research island (centre z -64) with the AI Research pavilion.
// ---------------------------------------------------------------------------

export const PLAYER_RADIUS = 0.35

export const HALL = { x0: -6.2, x1: 6.2, z0: 0.6, z1: 9.2 }
export const OPENING = { x0: -3.0, x1: 3.0, z0: -1.3, z1: 1.3 }
export const TERRACE = { x0: -12.4, x1: 12.4, z0: -22.0, z1: -0.6 }

export const POOL = { x: 6.6, z: -11.5, r: 4.4 } // water radius; rim adds ~0.45

// Blossom arch (public/models/palace-arch.glb) on the open strip between the
// pool rim (z -16.45) and the front balustrade (z -22), doorway facing the pool.
// rotY = PI turns the blossom side toward the pool / the approaching player.
export const ARCH = { x: POOL.x, z: -19.2, rotY: Math.PI, scale: 1.35 }
// Measured from the GLB (model units, origin at base centre, spans X):
// columns + plinths occupy |x| 1.07..2.04, |z| <= 0.49; the opening is clear
// up to ~4.3 (flowers hang to 3.27 but only over the columns); top at 5.61.
const ARCH_COL_IN = 1.07 * ARCH.scale
const ARCH_COL_OUT = 2.04 * ARCH.scale
const ARCH_HALF_DEPTH = 0.49 * ARCH.scale
const ARCH_CLEAR_H = 4.3 * ARCH.scale
const ARCH_TOP = 5.61 * ARCH.scale
const ARCH_COS = Math.cos(ARCH.rotY)
const ARCH_SIN = Math.sin(ARCH.rotY)

/** World (x, z) → arch-local metres (lx across the doorway, lz through it). */
function archLocal(x, z) {
  const dx = x - ARCH.x
  const dz = z - ARCH.z
  return [dx * ARCH_COS - dz * ARCH_SIN, dx * ARCH_SIN + dz * ARCH_COS]
}

/** Distance from (x, z) to the nearer arch column footprint (0 if inside). */
function distToArchColumn(x, z) {
  const [lx, lz] = archLocal(x, z)
  const cx = (ARCH_COL_IN + ARCH_COL_OUT) / 2
  const hx = (ARCH_COL_OUT - ARCH_COL_IN) / 2
  const ex = Math.max(0, Math.abs(Math.abs(lx) - cx) - hx)
  const ez = Math.max(0, Math.abs(lz) - ARCH_HALF_DEPTH)
  return Math.hypot(ex, ez)
}

export const PATH_WIDTH = 3.4
export const PATH_CURVE = new CatmullRomCurve3(
  [
    new Vector3(-1.2, 0, -20.5),
    new Vector3(-3.4, 0, -24.5),
    new Vector3(-4.6, 0, -28.2),
    new Vector3(-2.6, 0, -32.0),
    new Vector3(0, 0, -34.5),
    new Vector3(0, 0, -35.5),
  ],
  false,
  'centripetal',
)
export const PATH_SAMPLES = PATH_CURVE.getSpacedPoints(80)

export const BRIDGE = { z0: -34.5, z1: -57.0, halfWidth: 1.7, rise: 2.1 }

export const ISLAND = { x: 0, z: -64.5, r: 8.6 }
export const PAVILION = { x: 0, z: -67.2, r: 3.7 }
export const ENTRANCE = { x: 0, z: -62.6 } // interaction point in front of the door
export const INTERACT_RADIUS = 3.2

export const START = { x: 0, z: 3.6, heading: Math.PI }

// Circular obstacles (x, z, radius) — pillars, urns, the pool, pavilion.
export const OBSTACLES = [
  // hall colonnade
  ...[1.8, 4.6, 7.4].flatMap((z) => [
    { x: -5.7, z, r: 0.75 },
    { x: 5.7, z, r: 0.75 },
  ]),
  // urns flanking the arch inside the hall
  { x: -4.3, z: 1.6, r: 0.7 },
  { x: 4.3, z: 1.6, r: 0.7 },
  // terrace urns
  { x: -11.2, z: -2.2, r: 0.75 },
  { x: 11.2, z: -2.2, r: 0.75 },
  { x: -11.2, z: -20.6, r: 0.75 },
  { x: 11.2, z: -20.6, r: 0.75 },
  { x: -7.0, z: -9.0, r: 0.75 },
  // lotus pool (water + rim)
  { x: POOL.x, z: POOL.z, r: POOL.r + 0.55 },
  // pavilion
  { x: PAVILION.x, z: PAVILION.z, r: PAVILION.r },
  // island trees/urns
  { x: -5.6, z: -63.0, r: 0.8 },
  { x: 5.6, z: -63.0, r: 0.8 },
  { x: -3.0, z: -71.5, r: 0.6 },
  { x: 3.0, z: -71.5, r: 0.6 },
]

const inRect = (r, x, z, pad = 0) => x >= r.x0 + pad && x <= r.x1 - pad && z >= r.z0 + pad && z <= r.z1 - pad

function distToPath(x, z) {
  let best = Infinity
  for (let i = 0; i < PATH_SAMPLES.length - 1; i++) {
    const a = PATH_SAMPLES[i]
    const b = PATH_SAMPLES[i + 1]
    const abx = b.x - a.x
    const abz = b.z - a.z
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz)))
    const dx = a.x + abx * t - x
    const dz = a.z + abz * t - z
    const d = dx * dx + dz * dz
    if (d < best) best = d
  }
  return Math.sqrt(best)
}

const onBridge = (x, z) => z <= BRIDGE.z0 + 0.6 && z >= BRIDGE.z1 - 0.6 && Math.abs(x) <= BRIDGE.halfWidth - PLAYER_RADIUS

export function isWalkable(x, z) {
  const R = PLAYER_RADIUS
  const inside =
    inRect(HALL, x, z, R) ||
    inRect(OPENING, x, z, 0) ||
    inRect(TERRACE, x, z, R) ||
    distToPath(x, z) <= PATH_WIDTH / 2 - R ||
    onBridge(x, z) ||
    Math.hypot(x - ISLAND.x, z - ISLAND.z) <= ISLAND.r - R
  if (!inside) return false
  for (const o of OBSTACLES) {
    if (Math.hypot(x - o.x, z - o.z) < o.r + R) return false
  }
  // arch columns are solid; the doorway between them stays open
  if (distToArchColumn(x, z) < R) return false
  return true
}

export function bridgeHeight(z) {
  const t = (BRIDGE.z0 - z) / (BRIDGE.z0 - BRIDGE.z1)
  if (t <= 0 || t >= 1) return 0
  return BRIDGE.rise * Math.sin(Math.PI * t)
}

export function groundHeight(x, z) {
  if (Math.abs(x) <= BRIDGE.halfWidth + 0.2) return bridgeHeight(z)
  return 0
}

// Camera collision: is this point inside architecture the camera must not enter?
const HALL_COLS = [1.8, 4.6, 7.4].flatMap((z) => [
  [-5.7, z],
  [5.7, z],
])
export function cameraBlocked(x, y, z) {
  if (y < groundHeight(x, z) + 0.35) return true
  // arch wall (solid where |x| > arch opening, and above the arch)
  if (Math.abs(z) < 0.85 && y < 12.3 && (Math.abs(x) > 3.3 || y > 9.6) && Math.abs(x) < 8) return true
  // hall ceiling
  if (z > -0.5 && z < 10 && Math.abs(x) < 7 && y > 11.0) return true
  // hall columns
  for (const [cx, cz] of HALL_COLS) if (y < 8.5 && Math.hypot(x - cx, z - cz) < 0.7) return true
  // pavilion dome/columns
  if (Math.hypot(x - PAVILION.x, z - PAVILION.z) < PAVILION.r + 0.3 && y < 10) return true
  // blossom arch: columns full height, plus the arch/flowers above the doorway
  if (y < ARCH_TOP + 0.1) {
    const [lx, lz] = archLocal(x, z)
    if (Math.abs(lz) < ARCH_HALF_DEPTH + 0.1 && Math.abs(lx) < ARCH_COL_OUT + 0.1) {
      if (Math.abs(lx) > ARCH_COL_IN - 0.1 || y > ARCH_CLEAR_H) return true
    }
  }
  return false
}
