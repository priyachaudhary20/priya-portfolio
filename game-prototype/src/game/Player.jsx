import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Character } from './Character'
import { input, clearInput } from './controls'
import { playerState } from './playerState'
import { useGame } from './store'
import { navState, clearNav } from './navState'
import { findPath, nearestWalkable, rayToGround } from './nav'
import { ENTRANCE, INTERACT_RADIUS, PAVILION, START, cameraBlocked, groundHeight, isWalkable } from './world'

// ---- tuning (all motion is per-second → frame-rate independent) ----
const WALK = 2.9
const RUN = 5.0
const ACCEL = 7 // speed damping rate
const TURN_RATE = 9 // facing damping rate (rad/s feel)
const CAM_DIST = 7.6
const CAM_MIN_PITCH = -0.05
const CAM_MAX_PITCH = 0.75
const CAM_DEFAULT_PITCH = 0.16
const LOOK_HEIGHT = 1.9
const DRAG_THRESHOLD = 6 // px before a press becomes a camera drag
const FOLLOW_DELAY = 1.4 // s after a drag before the camera eases back behind her

const tmpPos = new THREE.Vector3()
const tmpLook = new THREE.Vector3()
const ndc = new THREE.Vector2()
const raycaster = new THREE.Raycaster()

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/** Ray vs. vertical cylinder (the research pavilion) → distance or Infinity. */
function rayHitsPavilion(o, d) {
  const ox = o.x - PAVILION.x
  const oz = o.z - PAVILION.z
  const a = d.x * d.x + d.z * d.z
  const b = 2 * (ox * d.x + oz * d.z)
  const c = ox * ox + oz * oz - (PAVILION.r + 0.2) ** 2
  const disc = b * b - 4 * a * c
  if (disc < 0 || a < 1e-6) return Infinity
  const t = (-b - Math.sqrt(disc)) / (2 * a)
  if (t < 0) return Infinity
  const y = o.y + d.y * t
  return y > -0.2 && y < 11 ? t : Infinity
}

export function Player() {
  const group = useRef()
  const { camera, gl } = useThree()
  const s = useRef({
    x: START.x,
    z: START.z,
    y: 0,
    heading: START.heading,
    speed: 0,
    camYaw: START.heading, // world yaw the camera looks along
    camPitch: CAM_DEFAULT_PITCH,
    camDist: CAM_DIST,
    lastDrag: -10,
    lookAt: new THREE.Vector3(),
    stuckTime: 0,
    init: false,
  }).current

  // ---------------- dev helper for automated tests ----------------
  useEffect(() => {
    if (!import.meta.env.DEV) return
    window.__teleport = (x, z, heading = s.heading) => {
      clearNav()
      Object.assign(s, { x, z, heading, camYaw: heading, init: false })
    }
    window.__player = playerState
    window.__nav = navState
    return () => {
      delete window.__teleport
      delete window.__player
      delete window.__nav
    }
  }, [s])

  // ---------------- E to interact, Esc to close ----------------
  useEffect(() => {
    const onKey = (e) => {
      const g = useGame.getState()
      if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') {
        if (g.panelOpen) g.closePanel()
        else if (g.nearEntrance) {
          clearInput()
          clearNav()
          g.openPanel()
        }
      } else if (e.key === 'Escape' && g.panelOpen) g.closePanel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // ---------------- mouse: drag = orbit camera, click = walk there ----------------
  useEffect(() => {
    const el = gl.domElement
    let downX = 0
    let downY = 0
    let lastX = 0
    let lastY = 0
    let pressed = false
    let dragging = false

    const down = (e) => {
      if (e.button !== 0) return
      pressed = true
      dragging = false
      downX = lastX = e.clientX
      downY = lastY = e.clientY
      el.setPointerCapture?.(e.pointerId)
    }
    const move = (e) => {
      if (!pressed) return
      if (!dragging && Math.hypot(e.clientX - downX, e.clientY - downY) > DRAG_THRESHOLD) {
        dragging = true
        el.style.cursor = 'grabbing'
      }
      if (dragging) {
        s.camYaw -= (e.clientX - lastX) * 0.0055
        s.camPitch = THREE.MathUtils.clamp(s.camPitch + (e.clientY - lastY) * 0.004, CAM_MIN_PITCH, CAM_MAX_PITCH)
        s.lastDrag = performance.now() / 1000
      }
      lastX = e.clientX
      lastY = e.clientY
    }
    const up = (e) => {
      if (!pressed) return
      pressed = false
      el.style.cursor = ''
      el.releasePointerCapture?.(e.pointerId)
      if (dragging) {
        s.lastDrag = performance.now() / 1000
        return
      }
      if (useGame.getState().panelOpen) return
      // ---- click-to-move: world-space hit test ----
      const rect = el.getBoundingClientRect()
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
      const { origin, direction } = raycaster.ray
      const ground = rayToGround(origin, direction)
      const groundT = ground ? Math.hypot(ground.x - origin.x, ground.z - origin.z) / Math.hypot(direction.x, direction.z) : Infinity
      const pavT = rayHitsPavilion(origin, direction)

      let target = null
      let onArrive = null
      if (pavT < groundT) {
        // clicked the research pavilion → walk to its entrance and open it
        target = { x: ENTRANCE.x, z: ENTRANCE.z }
        onArrive = () => {
          const g = useGame.getState()
          if (!g.panelOpen) g.openPanel()
        }
      } else if (ground) {
        target = nearestWalkable(ground.x, ground.z, 1.6)
      }
      if (!target) return
      const path = findPath(s.x, s.z, target.x, target.z)
      if (!path) return
      navState.path = path
      navState.target = target
      navState.onArrive = onArrive
      navState.markerTime = performance.now()
      useGame.getState().setMoved()
    }
    const cancel = () => {
      pressed = false
      dragging = false
      el.style.cursor = ''
    }

    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
    }
  }, [gl, camera, s])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05) // avoid huge steps after a tab switch / hitch
    const game = useGame.getState()
    const locked = game.panelOpen
    const now = performance.now() / 1000

    // ---------- walk requests from the UI (e.g. clicking "Walk here to explore") ----------
    if (navState.request) {
      const r = navState.request
      navState.request = null
      const path = findPath(s.x, s.z, r.x, r.z)
      if (path) {
        navState.path = path
        navState.target = { x: r.x, z: r.z }
        navState.onArrive = r.onArrive || null
        navState.markerTime = performance.now()
        if (!game.hasMoved) game.setMoved()
      }
    }

    // ---------- desired direction ----------
    let mx = 0 // camera-right
    let mz = 0 // camera-forward
    if (!locked) {
      if (input.forward) mz += 1
      if (input.back) mz -= 1
      if (input.right) mx += 1
      if (input.left) mx -= 1
    }
    const keyboard = mx !== 0 || mz !== 0
    if (keyboard) {
      if (navState.path) clearNav() // keyboard always overrides click-to-move
      if (!game.hasMoved) game.setMoved()
    }

    let dirX = 0
    let dirZ = 0
    let targetSpeed = 0
    if (keyboard) {
      // camera-relative: forward = where the camera looks
      const fx = Math.sin(s.camYaw)
      const fz = Math.cos(s.camYaw)
      // right vector = forward rotated -90° about Y
      dirX = fx * mz - fz * mx
      dirZ = fz * mz + fx * mx
      const l = Math.hypot(dirX, dirZ)
      dirX /= l
      dirZ /= l
      targetSpeed = input.run ? RUN : WALK
    } else if (navState.path && !locked) {
      const wp = navState.path[0]
      const dx = wp.x - s.x
      const dz = wp.z - s.z
      const d = Math.hypot(dx, dz)
      const last = navState.path.length === 1
      if (d < (last ? 0.12 : 0.45)) {
        navState.path.shift()
        if (!navState.path.length) {
          const cb = navState.onArrive
          clearNav()
          cb?.()
        }
      } else {
        dirX = dx / d
        dirZ = dz / d
        // ease in to the final point
        targetSpeed = last ? Math.min(WALK, 0.6 + d * 1.6) : WALK
      }
    }

    // ---------- facing: turn smoothly toward movement ----------
    if (targetSpeed > 0) {
      const want = Math.atan2(dirX, dirZ)
      const diff = wrapAngle(want - s.heading)
      s.heading += diff * (1 - Math.exp(-TURN_RATE * dt))
      // slow down while turning sharply, so she pivots instead of sliding
      targetSpeed *= THREE.MathUtils.clamp(Math.cos(diff) * 0.7 + 0.3, 0.15, 1)
    }
    s.speed = THREE.MathUtils.damp(s.speed, targetSpeed, ACCEL, dt)
    if (s.speed < 0.01 && targetSpeed === 0) s.speed = 0

    // ---------- move along facing, with collision + wall sliding ----------
    const vx = Math.sin(s.heading) * s.speed * dt
    const vz = Math.cos(s.heading) * s.speed * dt
    if (vx || vz) {
      const px = s.x
      const pz = s.z
      if (isWalkable(s.x + vx, s.z + vz)) {
        s.x += vx
        s.z += vz
      } else if (isWalkable(s.x + vx, s.z)) {
        s.x += vx
      } else if (isWalkable(s.x, s.z + vz)) {
        s.z += vz
      } else {
        s.speed *= 0.4
      }
      // give up an auto-walk that is making no progress
      if (navState.path) {
        const moved = Math.hypot(s.x - px, s.z - pz)
        s.stuckTime = moved < s.speed * dt * 0.2 ? s.stuckTime + dt : 0
        if (s.stuckTime > 0.8) clearNav()
      }
    }
    s.y = THREE.MathUtils.damp(s.y, groundHeight(s.x, s.z), 16, dt)

    group.current.position.set(s.x, s.y, s.z)
    group.current.rotation.y = s.heading

    playerState.x = s.x
    playerState.y = s.y
    playerState.z = s.z
    playerState.heading = s.heading
    playerState.speed = s.speed

    // ---------- interaction zone ----------
    const near = Math.hypot(s.x - ENTRANCE.x, s.z - ENTRANCE.z) < INTERACT_RADIUS
    if (near !== game.nearEntrance) game.setNear(near)

    // ---------- camera: gently swing behind her while walking forward ----------
    if (s.speed > 0.3 && now - s.lastDrag > FOLLOW_DELAY) {
      const behind = wrapAngle(s.heading - s.camYaw)
      // only follow when she's moving away from the camera (not strafing / walking toward it)
      const w = Math.max(0, Math.cos(behind))
      s.camYaw += behind * (1 - Math.exp(-0.9 * w * dt))
      s.camPitch = THREE.MathUtils.damp(s.camPitch, CAM_DEFAULT_PITCH, 0.5, dt)
    }

    // look target: slightly above her shoulders and a little ahead
    tmpLook.set(s.x + Math.sin(s.camYaw) * 1.2, s.y + LOOK_HEIGHT, s.z + Math.cos(s.camYaw) * 1.2)

    // boom: shorten if architecture is in the way (no clipping through walls)
    const cp = Math.cos(s.camPitch)
    const bx = -Math.sin(s.camYaw) * cp
    const by = Math.sin(s.camPitch)
    const bz = -Math.cos(s.camYaw) * cp
    let allowed = CAM_DIST
    const pivotX = s.x
    const pivotY = s.y + LOOK_HEIGHT + 0.3
    const pivotZ = s.z
    for (let i = 1; i <= 16; i++) {
      const d = (CAM_DIST * i) / 16
      if (cameraBlocked(pivotX + bx * d, pivotY + by * d, pivotZ + bz * d)) {
        allowed = Math.max(1.4, d - 0.5)
        break
      }
    }
    // pull in quickly, ease back out slowly
    s.camDist = THREE.MathUtils.damp(s.camDist, allowed, allowed < s.camDist ? 18 : 2.5, dt)
    tmpPos.set(pivotX + bx * s.camDist, pivotY + by * s.camDist, pivotZ + bz * s.camDist)

    if (!s.init) {
      camera.position.copy(tmpPos)
      s.lookAt.copy(tmpLook)
      s.init = true
    }
    camera.position.lerp(tmpPos, 1 - Math.exp(-7 * dt))
    s.lookAt.lerp(tmpLook, 1 - Math.exp(-9 * dt))
    camera.lookAt(s.lookAt)
  })

  return (
    <group ref={group}>
      <Character />
    </group>
  )
}
