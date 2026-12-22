import { tr } from './i18n.ts'
import { games, here } from './activities.ts'
import { takeControls, speak } from './challenges.ts'
import { heading } from './opening.ts'
import { SpeakerImage } from './KingdomUI.tsx'
import { friends, journey, venues } from './kingdom.ts'
import { Pause, Play, SkipForward, Hand, Mail, MessageCircle } from 'lucide-react'
import portrait from './painted/fatherChristmas.webp'
import { stops } from './santaTour.ts'
import type { Game } from './game.ts'

export function FollowSanta({ g }: { g: Game }) {
  const { page, dialogue } = g.santa
  const { current, chunks, visible } = dialogue
  const k = g.kingdom,
    name = k.selected ? venues[k.id][1] : g.intro < 32 ? heading(g.intro) : stops[page][1]
  const conversation = here(g) ?? 'tree'
  const number = page + 1 + k.cursor + Number(k.selected)
  const block = k.full ? journey[k.cursor + Number(k.selected)] : undefined
  const upcoming =
    block && block.at <= (stops[page + 1]?.[0] ?? 0) ? venues[block.id][1] : stops[page + 1]?.[1]
  return (
    <>
      <span className="sr-only" role="status" aria-atomic="true" translate="no">
        {current && tr(current.by) + ' — ' + chunks.map((chunk) => tr(chunk)).join(' ')}
      </span>
      {current && (
        <div
          className={g.trip >= 166 ? 'santaWords lastWords' : 'santaWords'}
          data-speaker={current.by}
          aria-hidden="true"
          key={current.start}
        >
          <span className="santaFace">
            <SpeakerImage name={current.by} />
          </span>
          <span className="tale">
            <span className="speakerName">{current.by}</span>
            <span className="phrase">
              {chunks.map((words, i) => (
                <span key={i} className={i < visible ? 'revealed' : ''}>
                  {i ? ' ' : ''}
                  {words}
                </span>
              ))}
            </span>
          </span>
        </div>
      )}
      <div className="santaControls">
        <div className="santaTrack">
          <span className="santaTitle">
            {g.visit.active === 'sky' ? 'Flying with ' + friends[k.deer] : name}
          </span>
          {k.full ? (
            <span
              className="stopNumber"
              aria-label={'Stop ' + number + ' of ' + (stops.length + journey.length)}
            >
              {String(number).padStart(2, '0')} / {stops.length + journey.length}
            </span>
          ) : (
            <span className="chapterLights" aria-label={`Stop ${page + 1} of ${stops.length}`}>
              {stops.map(([time], i) => (
                <i key={time} className={i === page ? 'here' : i < page ? 'seen' : ''} />
              ))}
            </span>
          )}
        </div>
        <div className="santaButtons">
          <button
            className="circle"
            aria-label={g.paused ? 'Resume' : 'Pause'}
            title={g.paused ? 'Resume' : 'Pause'}
            onClick={() => {
              g.paused = !g.paused
              g.notify()
            }}
          >
            {g.paused ? <Play /> : <Pause />}
          </button>
          <button className="primary" onClick={() => takeControls(g)}>
            <Hand />
            Take over
          </button>
          {g.intro >= 19 && (
            <button
              className="circle talk-access"
              aria-label={'Talk to ' + games[conversation].host}
              onClick={() => {
                g.takeOver()
                speak(g, conversation)
              }}
            >
              <MessageCircle />
            </button>
          )}
          <button
            className="circle"
            title={upcoming ? 'Next stop · ' + upcoming : 'Open greeting'}
            aria-label={upcoming ? 'Next stop' : 'Open greeting'}
            onClick={() => g.santa.skip()}
          >
            {upcoming ? <SkipForward /> : <Mail />}
          </button>
        </div>
      </div>
    </>
  )
}
export function Rejoin({ g }: { g: Game }) {
  return (
    <button className="pill rejoin" disabled={!!g.visit.pending} onClick={() => g.santa.resume()}>
      <img src={portrait} alt="" />
      Resume tour
      <Play />
    </button>
  )
}
