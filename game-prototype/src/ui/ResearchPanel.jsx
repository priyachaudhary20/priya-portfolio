import { useEffect, useRef } from 'react'
import { useGame } from '../game/store'
import { RESEARCH } from '../config'

export function ResearchPanel() {
  const open = useGame((s) => s.panelOpen)
  const close = useGame((s) => s.closePanel)
  const closeBtn = useRef()

  useEffect(() => {
    if (open) closeBtn.current?.focus()
    else if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }, [open])

  return (
    <div className={`panel-layer ${open ? 'is-open' : ''}`} aria-hidden={!open} onClick={close}>
      <section
        className="research-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="research-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button ref={closeBtn} className="research-panel__close" onClick={close} aria-label="Close and return to the palace" tabIndex={open ? 0 : -1}>
          Return <span aria-hidden="true">✕</span>
        </button>
        <p className="research-panel__eyebrow">{RESEARCH.eyebrow}</p>
        <h1 id="research-title">{RESEARCH.title}</h1>
        <div className="research-panel__rule" aria-hidden="true">
          <i />
          <b>◇</b>
          <i />
        </div>
        <p className="research-panel__intro">{RESEARCH.intro}</p>
        <ul className="research-panel__focus">
          {RESEARCH.focus.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <div className="research-panel__entries">
          {RESEARCH.entries.map((e, i) => (
            <article key={e.role} className="entry">
              <span className="entry__num">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <p className="entry__period">{e.period}</p>
                <h2>{e.role}</h2>
                <p className="entry__org">{e.org}</p>
                <p className="entry__body">{e.body}</p>
                <ul className="entry__tags">
                  {e.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
        <p className="research-panel__foot">Press E or Esc to return</p>
      </section>
    </div>
  )
}
