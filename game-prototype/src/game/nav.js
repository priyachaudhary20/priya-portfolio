import { groundHeight, isWalkable } from './world'

// ---------------------------------------------------------------------------
// Navigation grid + A* for click-to-move.
// The grid is derived from the same isWalkable() used for keyboard collision,
// so click paths and manual walking always agree.
// ---------------------------------------------------------------------------

const CELL = 0.4
const X0 = -14
const X1 = 14
const Z0 = -76
const Z1 = 10.5
const COLS = Math.ceil((X1 - X0) / CELL)
const ROWS = Math.ceil((Z1 - Z0) / CELL)

let grid = null // Uint8Array: 1 = walkable

function buildGrid() {
  grid = new Uint8Array(COLS * ROWS)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = X0 + (c + 0.5) * CELL
      const z = Z0 + (r + 0.5) * CELL
      grid[r * COLS + c] = isWalkable(x, z) ? 1 : 0
    }
  }
}

const cellOf = (x, z) => [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)]
const centre = (c, r) => [X0 + (c + 0.5) * CELL, Z0 + (r + 0.5) * CELL]
const ok = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS && grid[r * COLS + c] === 1

/** Nearest walkable point to (x, z) within maxDist metres, or null. */
export function nearestWalkable(x, z, maxDist = 2) {
  if (isWalkable(x, z)) return { x, z }
  if (!grid) buildGrid()
  const [c0, r0] = cellOf(x, z)
  const R = Math.ceil(maxDist / CELL)
  let best = null
  let bestD = Infinity
  for (let dr = -R; dr <= R; dr++) {
    for (let dc = -R; dc <= R; dc++) {
      if (!ok(c0 + dc, r0 + dr)) continue
      const [cx, cz] = centre(c0 + dc, r0 + dr)
      const d = Math.hypot(cx - x, cz - z)
      if (d < bestD && d <= maxDist) {
        bestD = d
        best = { x: cx, z: cz }
      }
    }
  }
  return best
}

/** Straight segment is walkable (sampled every 0.2 m). */
export function clearLine(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az)
  const n = Math.max(1, Math.ceil(d / 0.2))
  for (let i = 1; i <= n; i++) {
    const t = i / n
    if (!isWalkable(ax + (bx - ax) * t, az + (bz - az) * t)) return false
  }
  return true
}

// Minimal binary heap keyed by f-score.
class Heap {
  constructor() {
    this.a = []
  }
  push(node, f) {
    const a = this.a
    a.push([f, node])
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p][0] <= a[i][0]) break
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
    }
  }
  pop() {
    const a = this.a
    const top = a[0]
    const last = a.pop()
    if (a.length) {
      a[0] = last
      let i = 0
      for (;;) {
        const l = i * 2 + 1
        const r = l + 1
        let m = i
        if (l < a.length && a[l][0] < a[m][0]) m = l
        if (r < a.length && a[r][0] < a[m][0]) m = r
        if (m === i) break
        ;[a[m], a[i]] = [a[i], a[m]]
        i = m
      }
    }
    return top[1]
  }
  get size() {
    return this.a.length
  }
}

const NEIGH = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
]

/**
 * Find a smoothed path from (sx, sz) to (tx, tz).
 * Returns an array of {x, z} waypoints (excluding the start), or null.
 */
export function findPath(sx, sz, tx, tz) {
  if (!grid) buildGrid()
  if (clearLine(sx, sz, tx, tz)) return [{ x: tx, z: tz }]

  let [sc, sr] = cellOf(sx, sz)
  const [tc, tr] = cellOf(tx, tz)
  if (!ok(sc, sr)) {
    const n = nearestWalkable(sx, sz, 1)
    if (!n) return null
    ;[sc, sr] = cellOf(n.x, n.z)
  }
  if (!ok(tc, tr)) return null

  const N = COLS * ROWS
  const g = new Float32Array(N).fill(Infinity)
  const came = new Int32Array(N).fill(-1)
  const closed = new Uint8Array(N)
  const start = sr * COLS + sc
  const goal = tr * COLS + tc
  const h = (c, r) => {
    const dx = Math.abs(c - tc)
    const dz = Math.abs(r - tr)
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz)
  }
  const open = new Heap()
  g[start] = 0
  open.push(start, h(sc, sr))
  let found = false
  while (open.size) {
    const cur = open.pop()
    if (cur === goal) {
      found = true
      break
    }
    if (closed[cur]) continue
    closed[cur] = 1
    const c = cur % COLS
    const r = (cur / COLS) | 0
    for (const [dc, dr, cost] of NEIGH) {
      const nc = c + dc
      const nr = r + dr
      if (!ok(nc, nr)) continue
      // no corner cutting
      if (dc && dr && (!ok(c + dc, r) || !ok(c, r + dr))) continue
      const ni = nr * COLS + nc
      const ng = g[cur] + cost
      if (ng < g[ni]) {
        g[ni] = ng
        came[ni] = cur
        open.push(ni, ng + h(nc, nr))
      }
    }
  }
  if (!found) return null

  // reconstruct
  const cells = []
  for (let i = goal; i !== -1 && i !== start; i = came[i]) cells.push(i)
  cells.reverse()
  const raw = cells.map((i) => {
    const [x, z] = centre(i % COLS, (i / COLS) | 0)
    return { x, z }
  })
  raw[raw.length - 1] = { x: tx, z: tz }

  // string-pull: keep only the waypoints needed for line of sight
  const out = []
  let ax = sx
  let az = sz
  let i = 0
  while (i < raw.length) {
    let j = raw.length - 1
    while (j > i && !clearLine(ax, az, raw[j].x, raw[j].z)) j--
    out.push(raw[j])
    ax = raw[j].x
    az = raw[j].z
    i = j + 1
  }
  return out
}

/** Intersect a ray with the walkable ground (handles the arched bridge). */
export function rayToGround(origin, dir) {
  if (dir.y > -0.001) return null
  let h = 0
  let x = 0
  let z = 0
  for (let k = 0; k < 4; k++) {
    const t = (h - origin.y) / dir.y
    if (t < 0) return null
    x = origin.x + dir.x * t
    z = origin.z + dir.z * t
    h = groundHeight(x, z)
  }
  const dist = Math.hypot(x - origin.x, z - origin.z)
  return dist < 150 ? { x, z } : null
}
