import { useRef, useEffect, useState } from 'react'
import {
  Bell,
  Star,
  Apple,
  Carrot,
  Cherry,
  Cookie,
  CandyCane,
  Milk,
  CupSoda,
  Croissant,
  Flower,
  Music,
  Bookmark,
  Heart,
  TreePine,
  Snowflake,
  Gift,
  TrainFront,
  Rat,
  Rabbit,
  Bird,
  Volume2,
  RefreshCw,
  Check,
  Lamp,
  Mail,
  BookOpen,
  Lightbulb,
  ArrowLeft,
  Sparkles,
} from 'lucide-react'
import { curios, gems, tableGames, type TableGame } from './treasures.ts'
import type { Game } from './game.ts'
import { doors, routes } from './paths.ts'
import { sparks } from './kingdom.ts'
import { tr } from './i18n.ts'
import ruby from './painted/hand-bauble0.webp'
import gold from './painted/hand-bauble2.webp'
import blue from './painted/hand-bauble3.webp'

const pictures = [Star, Snowflake, TreePine, Heart, CandyCane, Bell]
const inks = ['#ffc05c', '#94e2ff', '#7ee2ae', '#ff8198', '#ffb49a', '#c9afff']
const names = ['Star', 'Snow', 'Fir', 'Heart', 'Candy cane', 'Bell']
const animal = [Rabbit, Bird, Rat]
const diners = ['Rabbit', 'Bird', 'Mouse']
function symbol(t: TableGame, n: number) {
  if (t.kind === 'feed') return [Carrot, Cherry, Apple][n]
  if (t.kind === 'recipe') return [Cookie, Milk, Croissant, Cherry][n]
  if (t.kind === 'cocoa') return [Milk, CandyCane, Cookie, CupSoda][n]
  if (t.kind === 'echo') return Bell
  return pictures[n]
}
function label(t: TableGame, n: number) {
  if (t.kind === 'feed') return ['Carrot', 'Cherry', 'Apple'][n]
  if (t.kind === 'recipe') return ['Cookie', 'Milk', 'Croissant', 'Cherry'][n]
  if (t.kind === 'cocoa') return ['Milk', 'Candy cane', 'Cookie', 'Cream'][n]
  if (t.kind === 'echo') return tr('Bell') + ' ' + (n + 1)
  return names[n]
}
export function Workbench({ g }: { g: Game }) {
  const e = g.explore,
    r = e.room!,
    t = e.table!
  const [title, tip] = tableGames[t.kind]
  const [started, start] = useState(false),
    [, update] = useState(0),
    [note, tell] = useState('')
  const timers = useRef<number[]>([])
  const [initial] = useState(() => [e.earned.size, e.stamps.size])
  const redraw = () => update((n) => n + 1)
  const later = (f: () => void, ms: number) =>
    timers.current.push(
      window.setTimeout(() => {
        if (e.table === t) f()
      }, ms),
    )
  const clear = () => {
    timers.current.forEach((i) => window.clearTimeout(i))
    timers.current = []
  }
  useEffect(() => clear, [t])
  function play() {
    clear()
    t.playing = true
    t.flash = -1
    t.played = 0
    tell('Watch the bells')
    const d = g.reduced ? 940 : 690
    t.goal.forEach((n, i) => {
      later(
        () => {
          t.flash = n
          g.audio.cue('chime', undefined, n * 2)
          redraw()
        },
        240 + i * d,
      )
      later(
        () => {
          t.flash = -1
          redraw()
        },
        240 + i * d + d * 0.7,
      )
    })
    later(
      () => {
        t.playing = false
        tell('Your turn')
        redraw()
      },
      240 + t.goal.length * d,
    )
    redraw()
  }
  const again = () => {
    clear()
    e.playTable()
    tell('')
    start(false)
  }
  const tap = (i: number) => {
    const state = t.tap(i)
    if (state === 'ignore') return
    const wrong = state === 'mismatch' || state === 'wrong'
    g.audio.cue(wrong ? 'wood' : t.kind === 'echo' ? 'chime' : 'pipNote', undefined, (i * 2) % 7)
    tell(wrong ? 'Try again' : state === 'next' ? 'Lovely work!' : '')
    if (state === 'mismatch')
      later(() => {
        t.settle()
        redraw()
      }, 750)
    if (t.kind === 'echo' && (state === 'next' || state === 'wrong')) {
      t.playing = true
      later(play, 770)
    }
    if (t.won) e.finishTable()
    redraw()
  }
  const echo = t.kind === 'echo',
    feed = t.kind === 'feed',
    sort = t.kind === 'sort',
    done = t.lost || t.won
  const Diner = animal[t.goal[t.played]] || Rabbit
  return (
    <div className="trailContent workshop">
      <small>{r.title}</small>
      <h2>{title}</h2>
      {!started ? (
        <div className="benchIntro">
          <div className="toyMedallion">
            {t.switches ? (
              <Lamp />
            ) : echo ? (
              <Music />
            ) : t.memory ? (
              <Gift />
            ) : feed ? (
              <Rabbit />
            ) : sort ? (
              <Mail />
            ) : (
              <Cookie />
            )}
          </div>
          <h3>How to play</h3>
          <p>{tip}</p>
          <button
            className="goldBtn"
            onClick={() => {
              start(true)
              if (echo) play()
            }}
          >
            Play here
          </button>
        </div>
      ) : done ? (
        <div className="benchIntro">
          <div className="toyMedallion">{t.won ? <Star fill="currentColor" /> : <Gift />}</div>
          <h3>{t.won ? 'Lovely work!' : 'Out of turns'}</h3>
          {t.won ? (
            <p>
              {e.earned.size > initial[0]
                ? '★ ' + tr(sparks[routes.findIndex((row) => row.includes(r.game!))])
                : tr('House stamp collected')}{' '}
              · {e.tables.size} / {doors().length}
            </p>
          ) : (
            <p>Try remembering the corner pictures first.</p>
          )}
          {t.won && e.stamps.size > initial[1] && (
            <button className="goldBtn" onClick={() => e.showAlbum()}>
              <Sparkles />
              Treasure found
            </button>
          )}
          <button className="benchLink" onClick={again}>
            <RefreshCw />
            Play again
          </button>
        </div>
      ) : (
        <>
          <p className="benchTip">{tip}</p>
          <div className="ticket" aria-live="polite">
            {t.memory ? (
              <>
                <b>{t.matched.size / 2} / 6</b>
                <span>
                  {12 - t.tries} {tr('turns left')}
                </span>
              </>
            ) : t.switches ? (
              <>
                <b>{t.cells.filter(Boolean).length} / 9</b>
                <span>
                  {tr('Moves')} {t.tries}
                </span>
              </>
            ) : sort ? (
              <>
                <Mail />
                <b>
                  {tr('Next stamp')} · {t.played + 1}
                </b>
              </>
            ) : feed ? (
              <>
                <Diner />
                <b>{diners[t.goal[t.played]]}</b>
                <span>{t.played} / 9</span>
              </>
            ) : (
              <>
                <b>{t.round} / 3</b>
                {t.goal.map((n, i) => {
                  const Pic = echo ? Bell : symbol(t, n)
                  return (
                    <span className={i < t.played ? 'completed' : ''} key={i}>
                      {i < t.played ? <Check /> : echo ? '•' : <Pic color={inks[n]} />}
                    </span>
                  )
                })}
              </>
            )}
          </div>
          <div
            className={
              'benchGrid ' + (t.memory ? 'memory' : t.switches || sort ? 'puzzle' : feed ? 'feed' : 'order')
            }
          >
            {t.cells.map((n, i) => {
              const open = t.matched.has(i) || i === t.first || i === t.second
              const Pic = t.switches
                ? t.kind === 'rail'
                  ? TrainFront
                  : Lightbulb
                : sort
                  ? Mail
                  : t.memory && !open
                    ? t.kind === 'pairs'
                      ? Gift
                      : BookOpen
                    : symbol(t, n)
              const hide = sort && n < t.played
              const name = sort
                ? String(n + 1)
                : t.memory && !open
                  ? tr('Reveal') + ' ' + (i + 1)
                  : t.switches
                    ? tr(n ? 'On' : 'Off') + ' ' + (i + 1)
                    : tr(label(t, n))
              return (
                <button
                  key={i}
                  aria-label={name}
                  disabled={hide || t.playing || t.matched.has(i) || t.second !== -1}
                  className={
                    (t.flash === i ? 'lit ' : '') +
                    (t.switches && n ? 'on ' : '') +
                    (t.memory && open ? 'revealed ' : '') +
                    (hide ? 'sent' : '')
                  }
                  onClick={() => tap(i)}
                >
                  <Pic
                    color={t.switches || sort || (t.memory && !open) ? 'currentColor' : inks[n]}
                    strokeWidth={1.7}
                  />
                  {t.memory ? (
                    t.matched.has(i) && <Check className="pairCheck" />
                  ) : t.switches ? (
                    <i>{n ? '✓' : '○'}</i>
                  ) : (
                    <b>{name}</b>
                  )}
                </button>
              )
            })}
          </div>
          <div className="benchStatus" role="status">
            {note}
          </div>
          {echo ? (
            <button className="benchLink" disabled={t.playing} onClick={play}>
              <Volume2 />
              Replay melody
            </button>
          ) : (
            <button className="benchLink" onClick={again}>
              <RefreshCw />
              Start over
            </button>
          )}
        </>
      )}
      <button className="benchLink" onClick={() => e.closeTable()}>
        <ArrowLeft />
        Back to the room
      </button>
    </div>
  )
}
const badges = [Bell, TreePine, Heart, Gift, BookOpen, Music, Bookmark, Sparkles]
export function Album({ g }: { g: Game }) {
  const e = g.explore
  const [open, set] = useState(curios.findIndex((_, i) => !e.stamps.has(i)))
  return (
    <div className="trailContent album">
      <small>THE SECRET COLLECTION</small>
      <h2>Winter treasures</h2>
      <div className="albumBar">
        <span>
          {e.stamps.size} / {curios.length}
        </span>
        <progress max={curios.length} value={e.stamps.size} />
      </div>
      <p>
        {e.stamps.size === curios.length
          ? 'The Aurora scarf is yours! Wear it in the wardrobe.'
          : 'Find all eight treasures to unlock the Aurora scarf. Tap a clue to get started.'}
      </p>
      {curios.map(([name, hint], i) => {
        const Badge = badges[i],
          won = e.stamps.has(i),
          expanded = open === i
        return (
          <section key={name} className={won ? 'found' : ''}>
            <button className="clue" onClick={() => set(expanded ? -1 : i)} aria-expanded={expanded}>
              {i < 3 ? <img src={[blue, gold, ruby][i]} alt="" /> : <Badge />}
              <b>{name}</b>
              {won ? <Check /> : <small>{expanded ? '−' : '+'}</small>}
            </button>
            {expanded && (
              <div>
                <p>{hint}</p>
                {i === 5 || i === 6 ? (
                  <b>{Math.min(i === 5 ? e.treasures.size : e.tables.size, 3)} / 3</b>
                ) : null}
                {!won && i < 3 && !e.room && (
                  <button className="benchLink" onClick={() => e.guide(gems[i])}>
                    Guide me there
                  </button>
                )}
              </div>
            )}
          </section>
        )
      })}
      <button className="benchLink" onClick={() => e.closeTable()}>
        <ArrowLeft />
        Continue exploring
      </button>
    </div>
  )
}
