import { useEffect, useState } from 'react'
import type { Game } from './game.ts'
import { tr } from './i18n.ts'

const offline = true
// Always open a clean composer. Never forward a card fragment, query or referrer.
const creator = 'https://xmaspost.vercel.app/create'

export function useOpeningSound(g: Game) {
  const [waiting, setWaiting] = useState(false)
  const ready = g.ready === 1 && !g.retryLoad && g.mode === 'globe' && !g.reading && !g.muted
  useEffect(() => {
    setWaiting(false)
    if (!ready) return
    let timer = 0
    let unsubscribe: (() => void) | undefined
    const update = () => {
      window.clearTimeout(timer)
      const state = g.audio.stats.state
      if (state === 'running' || document.hidden) setWaiting(false)
      else if (state !== 'closed' && state !== 'locked') {
        timer = window.setTimeout(() => setWaiting(g.audio.stats.state !== 'running' && !document.hidden), 270)
      }
    }
    const trySound = (event?: Event) => {
      if (document.hidden || g.muted || g.mode !== 'globe' || g.reading) return
      if (event && (g.audio.stats.state === 'running' || (event.target as Element)?.closest?.('a, .globeSpeaker'))) return
      // resume() must happen inside the gesture, even if an earlier attempt is still pending.
      g.sound()
      if (!unsubscribe) unsubscribe = g.audio.onPlaybackChange(update)
      update()
    }
    trySound()
    const onVisible = () => { if (!document.hidden) trySound() }
    const gestures = ['pointerdown', 'touchend', 'click', 'keydown']
    for (const name of gestures) document.addEventListener(name, trySound, true)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      unsubscribe?.()
      window.clearTimeout(timer)
      for (const name of gestures) document.removeEventListener(name, trySound, true)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [g, ready])
  return ready && waiting
}

type Location = 'globe' | 'letter' | 'finale'
export function LetterLink({ place }: { place: Location }) {
  const title = tr(place === 'globe' ? 'Craft your own Christmas letter'
    : place === 'letter' ? 'Send a little magic of your own' : 'Give someone their own Christmas adventure')
  return (
    <a className="winterPost" data-place={place} href={creator} target="_blank" rel="noopener noreferrer"
      referrerPolicy="no-referrer" aria-label={title + (offline ? ' · ' + tr('Internet required') : '')}>
      <svg className="sealedNote" width="34" height="29" viewBox="0 0 40 32" fill="none" aria-hidden="true">
        <g transform="rotate(-8 20 17)">
          <rect x="3" y="6" width="34" height="22" rx="2.6" fill="#ffedbf" stroke="#c98946" />
          <path d="M4 27l13-12h6l13 12" fill="#ffdda0" stroke="#d4a063"/>
          <path d="M4 7l14 11q2 2 4 0L36 7" fill="#fff7df" stroke="#cf995d"/>
          <circle cx="20" cy="18" r="5" fill="#982035" stroke="#de6052" strokeWidth="1.2"/>
          <path d="M20 15l.9 2 2.1.2-1.6 1.4.4 2-1.8-1-1.8 1 .4-2-1.6-1.4 2.1-.2Z" fill="#ffda89"/>
        </g>
      </svg>
      <span><strong>{title}</strong>
        {place === 'globe' && <small>{tr('Send a little magic to someone you love.')}</small>}
        {offline && <small className="onlineOnly">{tr('Internet required')}</small>}
      </span>
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none">
        <path d="M3 13L13 3M4 3h9v9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </a>
  )
}
