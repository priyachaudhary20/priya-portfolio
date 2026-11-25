// Keyboard state, read every frame by the player (no React re-renders).
// Listeners live on window, so keys work as soon as the page has focus —
// no need to click a button first. Supports WASD, arrow keys and the numeric
// keypad (NumLock off sends Arrow* keys; NumLock on sends Numpad8/4/6/2).

export const input = { forward: false, back: false, left: false, right: false, run: false }

const BINDINGS = {
  forward: { codes: ['KeyW', 'ArrowUp', 'Numpad8'], keys: ['w', 'W', 'ArrowUp', 'Up'] },
  back: { codes: ['KeyS', 'ArrowDown', 'Numpad2', 'Numpad5'], keys: ['s', 'S', 'ArrowDown', 'Down'] },
  left: { codes: ['KeyA', 'ArrowLeft', 'Numpad4'], keys: ['a', 'A', 'ArrowLeft', 'Left'] },
  right: { codes: ['KeyD', 'ArrowRight', 'Numpad6'], keys: ['d', 'D', 'ArrowRight', 'Right'] },
}

function actionFor(e) {
  for (const action in BINDINGS) {
    const b = BINDINGS[action]
    if (b.codes.includes(e.code) || b.keys.includes(e.key)) return action
  }
  return null
}

function isTyping(e) {
  const t = e.target
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
}

export function clearInput() {
  input.forward = input.back = input.left = input.right = input.run = false
}

let lastKeyTime = 0
export const lastKeyboardInput = () => lastKeyTime

export function attachControls() {
  const down = (e) => {
    if (isTyping(e)) return
    // On macOS, keyup never fires for keys pressed while ⌘ is held → avoid stuck keys.
    if (e.metaKey || e.ctrlKey) {
      clearInput()
      return
    }
    input.run = e.shiftKey
    const a = actionFor(e)
    if (a) {
      input[a] = true
      lastKeyTime = performance.now()
      e.preventDefault() // stop arrow keys scrolling the page
    }
  }
  const up = (e) => {
    input.run = e.shiftKey
    if (e.key === 'Meta' || e.key === 'Control') return clearInput()
    const a = actionFor(e)
    if (a) input[a] = false
  }
  const onVisibility = () => document.hidden && clearInput()
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', clearInput)
  document.addEventListener('visibilitychange', onVisibility)
  // Make sure the page itself has keyboard focus on load.
  window.focus()
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', clearInput)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}
