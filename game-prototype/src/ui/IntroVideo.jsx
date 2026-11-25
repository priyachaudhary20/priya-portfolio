import { useEffect, useRef, useState } from 'react'

const SRC = '/video/intro.mp4'
const FADE_MS = 1200

/**
 * Full-screen opening cinematic. Plays once on load, then fades out and calls
 * onDone so the game can take over. The game is already mounted underneath,
 * so it loads while the film plays.
 *
 * Browsers only autoplay muted video, so it starts muted with a "Sound on"
 * toggle. If autoplay is blocked anyway (e.g. Low Power Mode), a play button
 * appears. Skip / Esc / Enter jump straight to the game; a load error does too.
 */
export function IntroVideo({ onDone }) {
  const videoRef = useRef(null)
  const [muted, setMuted] = useState(true)
  const [blocked, setBlocked] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const doneRef = useRef(false)

  const finish = () => {
    if (doneRef.current) return
    doneRef.current = true
    setLeaving(true)
    setTimeout(onDone, FADE_MS)
  }

  useEffect(() => {
    const v = videoRef.current
    v?.play().catch(() => setBlocked(true))
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') finish()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const play = () => {
    videoRef.current?.play().then(() => setBlocked(false)).catch(() => {})
  }

  const toggleSound = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
    if (v.paused) play()
  }

  return (
    <div className={`intro-video ${leaving ? 'intro-video--leaving' : ''}`} style={{ '--fade': `${FADE_MS}ms` }}>
      <video
        ref={videoRef}
        src={SRC}
        muted={muted}
        autoPlay
        playsInline
        preload="auto"
        onEnded={finish}
        onError={finish}
      />
      {blocked && (
        <button className="intro-video__play" onClick={play} aria-label="Play intro">
          ▶
        </button>
      )}
      <div className="intro-video__controls">
        <button onClick={toggleSound}>{muted ? 'Sound on' : 'Sound off'}</button>
        <button onClick={finish}>Skip</button>
      </div>
    </div>
  )
}
