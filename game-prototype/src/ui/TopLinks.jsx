import { LINKEDIN_URL, RESUME_URL } from '../config'

export function TopLinks() {
  return (
    <nav className="top-links" aria-label="Profile links">
      <div className="top-links__row">
        <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <span className="top-links__gem" aria-hidden="true">◇</span>
        {RESUME_URL ? (
          <a href={RESUME_URL} target="_blank" rel="noreferrer">
            Resume
          </a>
        ) : (
          <span className="top-links__pending" title="Resume link not configured yet (src/config.js)">
            Resume
          </span>
        )}
      </div>
      <span className="top-links__rule" aria-hidden="true" />
    </nav>
  )
}
