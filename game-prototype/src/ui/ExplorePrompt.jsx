import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../game/store'
import { playerState } from '../game/playerState'
import { navState } from '../game/navState'
import { ENTRANCE } from '../game/world'

// Shared handle between the DOM label (outside the canvas) and the tracker (inside).
const handle = { el: null }
const anchor = new THREE.Vector3(ENTRANCE.x, 2.75, ENTRANCE.z - 0.4)
const v = new THREE.Vector3()

function walkToEntrance() {
  const g = useGame.getState()
  if (g.nearEntrance) return g.openPanel()
  navState.request = {
    x: ENTRANCE.x,
    z: ENTRANCE.z,
    onArrive: () => useGame.getState().openPanel(),
  }
}

/** The only on-screen instruction. Clicking it walks there; near the door it becomes "Press E". */
export function ExplorePrompt() {
  const near = useGame((s) => s.nearEntrance)
  return (
    <button
      ref={(el) => (handle.el = el)}
      type="button"
      className="world-prompt"
      style={{ opacity: 0 }}
      onClick={walkToEntrance}
      aria-label={near ? 'Explore AI Research' : 'Walk to the AI Research pavilion'}
    >
      <span className="world-prompt__text">{near ? 'Press E to explore' : 'Walk here to explore'}</span>
      <span className="world-prompt__sub">{near ? 'AI Research' : ' '}</span>
      <span className="world-prompt__rule" aria-hidden="true">
        <i />
        <b>◇</b>
        <i />
      </span>
    </button>
  )
}

/** Inside the <Canvas>: projects the entrance anchor to screen space every frame. */
export function ExplorePromptTracker() {
  const smooth = useRef(0)
  useFrame(({ camera, size }, dt) => {
    const el = handle.el
    if (!el) return
    const { panelOpen, nearEntrance } = useGame.getState()
    v.copy(anchor).project(camera)
    const onScreen = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1
    const d = Math.hypot(playerState.x - ENTRANCE.x, playerState.z - ENTRANCE.z)
    let target = nearEntrance ? 1 : THREE.MathUtils.clamp(1 - (d - 14) / 80, 0.7, 0.95)
    if (panelOpen || !onScreen) target = 0
    smooth.current = THREE.MathUtils.damp(smooth.current, target, 4, dt)
    const x = (v.x * 0.5 + 0.5) * size.width
    const y = (-v.y * 0.5 + 0.5) * size.height
    el.style.opacity = smooth.current.toFixed(3)
    el.style.pointerEvents = smooth.current > 0.3 ? 'auto' : 'none'
    el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
  })
  return null
}
