import { useEffect, useState } from 'react'
import { useGame } from '../game/store'

/**
 * Understated controls note. Hidden at first — "Walk here to explore" is the
 * only initial instruction. Fades in only if the visitor hasn't moved after
 * a few seconds, and disappears for good once they do.
 */
export function Hint() {
  const moved = useGame((s) => s.hasMoved)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (moved) return
    const id = setTimeout(() => setShow(true), 7000)
    return () => clearTimeout(id)
  }, [moved])
  return (
    <p className={`hint ${show && !moved ? 'hint--on' : ''}`} aria-hidden={!show || moved}>
      Click to walk <span>·</span> drag to look <span>·</span> W A S D
    </p>
  )
}
