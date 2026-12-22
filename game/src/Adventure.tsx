import { GameSymbol } from './GameSymbol.tsx'
import BaubleBoard from './BaubleBoard.tsx'
import { useEffect, useRef, useState, type PointerEvent, type CSSProperties } from 'react'
import {
  BookHeart,
  X,
  Trophy,
  MessageCircle,
  Play,
  Lightbulb,
  CircleHelp,
  ChevronRight,
  Check,
  Music,
  Camera,
  RotateCcw,
  LogOut,
  Hand,
  Gift,
  Wind,
  Bell,
  Timer,
  Flower2,
  TreePine,
  Heart,
  Star,
  CandyCane,
  Cookie,
  Snowflake,
  PawPrint,
  TrainFront,
  ArrowBigUp,
  Fish,
  ArrowDownUp,
  Flame,
  Coffee,
  Mail,
} from 'lucide-react'
import { HowTo, WishList, Gratitude, Nearby, NeighbourChat, MetList, contacts, TalkList } from './WishUI.tsx'
import { nextPart, parts, wishes } from './wishes.ts'
import { games, hosts, ids, stories, here, type Task } from './activities.ts'
import {
  Round,
  teach,
  begin,
  closeGame,
  speak,
  localGame,
  dyes,
  names,
  emblems,
  cutters,
  recipes,
  toppings,
  type Point,
} from './challenges.ts'
import { friends, gateReach, gateLane } from './kingdom.ts'
import { isDirect } from './hands.ts'
import { HandsView, Prompt } from './HandsView.tsx'
import { clamp } from './layout.ts'
import type { Game } from './game.ts'
const art = import.meta.glob('./painted/*.webp', { eager: true, import: 'default' }) as Record<string, string>
const url = (id: string) => art['./painted/' + id + '.webp']
const colour = ['#d03c4d', '#148c76', '#3584d5', '#ecae36']
const at = ([x, y]: Point): CSSProperties => ({ left: x * 100 + '%', top: y * 100 + '%' })
const bump = (g: Game) => g.notify()
const face = (name: string) => (
  <span className={'a-face ' + (hosts[name].startsWith('person') ? 'tall' : '')}>
    <img src={url(hosts[name])} alt="" />
  </span>
)
const back = (g: Game) => {
  closeGame(g)
  g.santa.resume()
}
const dismiss = (g: Game) => {
  const finale = g.round?.id === 'tree' && g.round.done === 'won' && g.explore.unlocked
  closeGame(g)
  if (finale) {
    g.fx.finale = -100
    g.fx.action(10)
  }
  bump(g)
}
const playBook = (g: Game) => {
  g.panel = ''
  g.focus()
  g.book = true
  g.round?.cancel()
  bump(g)
}
export function PassportLink({ g }: { g: Game }) {
  return (
    <button
      className="passportLink"
      onClick={() => {
        if (g.mode === 'tour') g.takeOver()
        if (g.mode === 'globe') g.start('walk')
        playBook(g)
      }}
    >
      <BookHeart /> Christmas Passport{' '}
      <i>
        {g.passport.count} / {ids.length}
      </i>
    </button>
  )
}
function Journal({ g }: { g: Game }) {
  const p = g.passport,
    d = p.data
  const [tab, set] = useState(0)
  const [handsOnly, showHands] = useState(false)
  return (
    <section
      className="a-veil"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          g.book = false
          g.notify()
        }
      }}
    >
      <div className="a-book" role="dialog" aria-label="Christmas Passport" aria-modal="true">
        <header>
          <BookHeart />
          <div>
            <small>
              North Pole · {p.count} / {ids.length} stamps
            </small>
            <h2>Christmas Passport</h2>
          </div>
          <button
            className="a-icon"
            aria-label="Close passport"
            onClick={() => {
              g.book = false
              g.notify()
            }}
          >
            <X />
          </button>
        </header>
        <nav>
          {['Games', 'Friends', 'Keepsakes', 'Wishes'].map((s, i) => (
            <button key={s} aria-pressed={tab === i} onClick={() => set(i)}>
              {s}
            </button>
          ))}
        </nav>
        <div className="a-pages" key={tab}>
          {tab === 0 && (
            <div className="play-filter">
              <button aria-pressed={!handsOnly} onClick={() => showHands(false)}>
                All games · {ids.length}
              </button>
              <button aria-pressed={handsOnly} onClick={() => showHands(true)}>
                <Hand /> Hands-on · {ids.filter(isDirect).length}
              </button>
            </div>
          )}
          {tab === 0 &&
            ids
              .filter((id) => !handsOnly || isDirect(id))
              .map((id) => {
                const task = games[id],
                  won = d.wins[id]
                return (
                  <button
                    key={id}
                    onClick={() => {
                      g.book = false
                      speak(g, id)
                    }}
                    className="a-row"
                  >
                    {won ? (
                      <span className="a-mark">
                        <Check />
                      </span>
                    ) : (
                      face(task.host)
                    )}
                    <span>
                      <b>{task.title}</b>
                      <small>
                        {won
                          ? task.stamp + ' · Best ' + d.best[id]
                          : task.host + (d.seen.includes(id) ? ' · Visited' : '')}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                )
              })}
          {tab === 1 &&
            Object.keys(hosts).map((host) => {
              const list = ids.filter((id) => games[id].host === host)
              return (
                <button
                  key={host}
                  className="a-row"
                  onClick={() => {
                    g.book = false
                    speak(g, list.find((id) => !d.wins[id]) ?? list[0])
                  }}
                >
                  {face(host)}
                  <span>
                    <b>{host}</b>
                    <small>
                      {d.talked.includes(host) ? 'Talk again' : 'Meet ' + host} ·{' '}
                      {list.filter((id) => d.wins[id]).length}/{list.length} stamps
                    </small>
                  </span>
                  <MessageCircle />
                </button>
              )
            })}
          {tab === 1 && <MetList g={g} />}
          {tab === 3 && <WishList g={g} />}
          {tab === 2 && (
            <div className="a-keeps">
              <h3>Christmas Eve</h3>
              <p>
                {new Set([...d.houses, ...wishes.filter((w) => parts(p, w) === 4).map((w) => w.home)]).size}{' '}
                homes lit · {d.ornaments} ornaments
              </p>
              {d.toy && <img src={url('plaything' + d.toy.toy + d.toy.paint)} alt="Workshop keepsake" />}
              {d.lead >= 0 && <p>{friends[d.lead]} leads your sleigh</p>}
              {d.icing >= 0 && <p>Your gingerbread cottage is on display.</p>}
              {d.wins.forest && <p>The little fox returned Pip’s hat.</p>}
              {d.melody > 0 && <p>Your bells joined the orchestra.</p>}
              <div>
                {ids
                  .filter((id) => d.wins[id])
                  .map((id) => (
                    <span key={id}>
                      <Trophy />
                      {games[id].stamp}
                    </span>
                  ))}
              </div>
              {!p.count && <p>Complete a challenge to press your first stamp here.</p>}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
import { puzzle, tableGames } from './treasures.ts'
function Conversation({ g }: { g: Game }) {
  const { id, hint } = g.chat!,
    a = games[id],
    same = g.round?.id === id && !g.round.done
  const [story, setStory] = useState(false)
  const [question, answer] = stories[a.host]
  const local = g.explore.room?.game === id ? tableGames[puzzle(id)] : null
  const read = (show: boolean) => {
    setStory(show)
    speak(g, id)
  }
  const close = () => {
    g.chat = null
    bump(g)
  }
  return (
    <div className="a-veil talk" role="dialog" aria-label={'Talk to ' + a.host}>
      <div className="a-note">
        <header>
          {face(a.host)}
          <div>
            <small>{local ? local[0] : a.title}</small>
            <h2>{a.host}</h2>
          </div>
          <button className="a-icon" aria-label="Close conversation" onClick={close}>
            <X />
          </button>
        </header>
        <p aria-live="polite">{story ? answer : local ? local[1] : hint ? a.lesson : g.passport.line(id)}</p>
        <button className="a-prime" onClick={() => (same ? close() : begin(g, id))}>
          <Play />
          {local ? 'Play here' : same ? 'Keep playing' : localGame(g, id) ? 'Let’s play' : 'Take me there'}
        </button>
        {!hint && !story && (
          <>
            {!local && (
              <button className="a-option" onClick={() => teach(g, id)}>
                <Lightbulb />
                How to play
              </button>
            )}
            <button className="a-option" onClick={() => read(true)}>
              <MessageCircle />
              {question}
            </button>
          </>
        )}
        {story && (
          <button className="a-option" onClick={() => read(false)}>
            Back to the challenge
          </button>
        )}
        {hint && (
          <button className="a-option" onClick={() => speak(g, id)}>
            Tell me more
          </button>
        )}
        {g.santa.saved && !g.round && (
          <button className="a-option" onClick={() => back(g)}>
            <Play /> Resume tour
          </button>
        )}
        <button className="a-option" onClick={close}>
          {same ? 'Close' : 'Maybe later'}
        </button>
      </div>
    </div>
  )
}
export function Station({ g }: { g: Game }) {
  const spot = here(g),
    id = spot ?? 'duel',
    a = games[id],
    v = g.visit
  const extras: Partial<Record<Task, Task[]>> = {
    lake: ['duel', 'skate'],
    factory: ['belt'],
    train: ['alpine'],
    belt: ['factory'],
    stable: ['sky'],
    cable: ['sled'],
    wheel: ['carousel'],
  }
  const dock = !!v.active
  const talk = (
    <button className="a-icon talk-access" aria-label="Village conversations" onClick={() => contacts(g, id)}>
      <MessageCircle />
    </button>
  )
  if (g.free && dock)
    return (
      <div className="a-free-tools">
        {talk}
        <button
          className="a-return"
          onClick={() => {
            g.free = false
            bump(g)
          }}
        >
          <Play />
          Challenge
        </button>
      </div>
    )
  if (!dock)
    return (
      <div className="a-walk">
        <button className="a-icon" aria-label="Christmas Passport" onClick={() => playBook(g)}>
          <BookHeart />
        </button>
        <button
          className="a-meet talk-access"
          aria-label="Village conversations"
          onClick={() => contacts(g, id)}
        >
          <MessageCircle /> Talk
        </button>
        {spot && (
          <button className="a-icon station-play" aria-label={'Play ' + a.title} onClick={() => begin(g, id)}>
            <Play />
          </button>
        )}
      </div>
    )
  return (
    <section className="a-invite">
      <div>
        <button onClick={() => speak(g, id)} aria-label={'Talk to ' + a.host}>
          <span className="host-face">
            {face(a.host)}
            <MessageCircle />
          </span>
          <span>
            <small>Talk to {a.host}</small>
            <b>{a.title}</b>
          </span>
        </button>
        <button className="a-icon" aria-label="Christmas Passport" onClick={() => playBook(g)}>
          <BookHeart />
        </button>
        {talk}
        <button className="a-icon" aria-label="Leave station" onClick={() => v.go('exit')}>
          <LogOut />
        </button>
      </div>
      <div>
        <button className="a-prime" onClick={() => begin(g, id)}>
          <Play />
          Play
        </button>
        {extras[id]?.map((other) => (
          <button className="a-chip" key={other} onClick={() => begin(g, other)}>
            {
              (
                {
                  belt: 'Parcel rush',
                  duel: 'Duel',
                  skate: 'Skate',
                  alpine: 'Signals',
                  sky: 'Fly',
                  sled: 'Race',
                  factory: 'Toys',
                  carousel: 'Ride',
                } as Partial<Record<Task, string>>
              )[other]
            }
          </button>
        ))}
        <button
          className="a-chip"
          onClick={() => {
            g.free = true
            bump(g)
          }}
        >
          {id === 'train' || id === 'sky' ? 'Sightsee' : 'Free play'}
        </button>
      </div>
    </section>
  )
}
function Result({ r }: { r: Round }) {
  const { g, config: a, id } = r,
    won = r.done === 'won'
  const next: Partial<Record<Task, Task>> = {
    factory: 'sky',
    belt: 'train',
    lake: 'duel',
    duel: 'skate',
    stable: 'sky',
    train: 'alpine',
    cable: 'sled',
    sky: 'tree',
  }
  const another =
    nextPart(g.passport, id) ?? (next[id] && !g.passport.data.wins[next[id]!] ? next[id] : undefined)
  return (
    <section className="a-veil" role="dialog" aria-label="Challenge result">
      <div className="a-note a-result">
        <div className="a-medal">{won ? <Trophy /> : <Timer />}</div>
        <small>{won ? 'Passport stamped' : a.title}</small>
        <h2>{won ? a.stamp : r.msg}</h2>
        <p>
          {id === 'midway' && r.done === 'won' && r.g.passport.data.comet && (
            <span>Comet scarf unlocked · </span>
          )}
          {r.count} / {id === 'sled' ? 8 : a.goal} · {r.score} points
          {won ? ' · Best ' + g.passport.data.best[r.id] : ''}
        </p>
        {won ? (
          <>
            <Gratitude r={r} />
            {id === 'tree' && !g.explore.unlocked ? (
              <button
                className="a-option"
                onClick={() => {
                  dismiss(g)
                  g.explore.quest(true)
                }}
              >
                <Star />
                Unlock tree switch · {g.explore.earned.size} / 7
              </button>
            ) : g.explore.news && g.time - g.explore.newsAt < 6 ? (
              <p className="earnedText">{g.explore.news}</p>
            ) : null}
          </>
        ) : (
          <button className="a-option" onClick={() => teach(g, id)}>
            <Lightbulb />
            How to play
          </button>
        )}
        {g.santa.saved && (
          <button className="a-prime" onClick={() => back(g)}>
            <Play />
            Resume tour
          </button>
        )}
        <button className={won && g.santa.saved ? 'a-option' : 'a-prime'} onClick={() => begin(g, id)}>
          <RotateCcw />
          {won ? 'Play again' : 'Try again'}
        </button>
        {won && another && (
          <button className="a-option" onClick={() => begin(g, another)}>
            Next · {games[another].title}
          </button>
        )}
        <button className="a-option" onClick={() => dismiss(g)}>
          {id === 'tree' && won && g.explore.unlocked
            ? 'Watch the fireworks'
            : g.visit.active
              ? 'Back to station'
              : 'Back to the village'}
        </button>
      </div>
    </section>
  )
}
function instruction(r: Round) {
  const { id, count: c, phase: p, g } = r
  const v = g.visit
  switch (id) {
    case 'lake':
      return [
        'Swipe up to cast',
        'Wait for the bobber to dip',
        'Bite! Hold to reel',
        r.line > 0.74 ? 'Release! Ease the tension' : 'Hold to reel • lift to rest',
      ][p]
    case 'train':
      if (r.speed < 0.15 && r.distance >= 5) return 'Slide the throttle up'
      if (r.distance > 38) return 'Drive towards the next platform'
      if (!r.horn) return 'Sound the whistle!'
      if (r.distance < -4.9) return 'Next platform ahead'
      return r.distance <= r.stopDist + 2
        ? 'Hold the brake now'
        : 'Brake at ' + Math.max(2, Math.round(r.stopDist + 2)) + ' m'
    case 'dome':
    case 'skate':
      return 'Trace the line through the gold dots'
    case 'sky':
      return r.aim
        ? r.hand && r.onTarget(r.hand)
          ? 'Release to deliver!'
          : 'Drag to aim • land the dot on the chimney'
        : v.elapsed < 5.2
          ? 'Drag to steer as we climb'
          : v.elapsed > 36.2
            ? 'Landing • another lap follows'
            : 'Drag to fly • open the gift bag to aim'
    case 'bridge':
    case 'alpine':
      return r.sweetSpot ? 'Now!' : 'Tap as the marker crosses the green band'
    case 'forest':
    case 'caves':
      return r.listening ? 'Watch and listen…' : 'Your turn • ' + (r.idx + 1) + ' of ' + r.sequence.length
    case 'midway':
      return r.fair.hint
    case 'wheel':
      return 'Tap the toy that matches your ticket'
    case 'cable':
      return 'Tap the striped mitten'
    case 'bakery':
      return [
        'Rub the dough to roll it flat',
        'Cut out a ' + cutters[r.plan[c]].toLowerCase(),
        'Bake until the dial reaches green',
        'Trace the icing on the biscuit',
        'Add the gumdrops',
      ][p]
    case 'duel':
      return r.roundTime > 1.88 ? 'Hold Cover!' : 'Drag the snowball onto Pip, then release'
    case 'carousel':
      return 'Drag the ring to the gold guide and release'
    case 'sled':
      return g.kingdom.state.phase % 10 > 4 && g.kingdom.state.phase % 10 < 5.14
        ? 'Swipe up to jump!'
        : 'Drag to line up the flags'
    case 'cocoa':
      return p ? 'Tap the toppings in order' : 'Hold to pour • stop in the light band'
    case 'cottage':
      return r.t < 2.5 ? 'Remember their faces…' : 'Turn over two matching portraits'
    default:
      return r.config.tip
  }
}
type R = { r: Round }
function pointer(e: PointerEvent<HTMLElement>): Point {
  const a = e.currentTarget.getBoundingClientRect()
  return [clamp((e.clientX - a.left) / a.width), clamp((e.clientY - a.top) / a.height)]
}
function surface(r: Round) {
  const slot = (el: Element | null) => Number(el?.closest('[data-slot]')?.getAttribute('data-slot') ?? -1)
  return {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (!e.isPrimary || e.button !== 0 || r.hand || (e.target as Element).closest('button,input')) return
      e.currentTarget.setPointerCapture(e.pointerId)
      r.down(pointer(e), slot(e.target as Element))
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) r.move(pointer(e))
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
      const dest = document
        .elementsFromPoint(e.clientX, e.clientY)
        .find((el) => slot(el) >= 0 && e.currentTarget.contains(el))
      r.up(pointer(e), slot(dest ?? null))
    },
    onPointerCancel: () => r.cancel(),
    onLostPointerCapture: () => {
      if (r.hand) r.cancel()
    },
  }
}
const meter = (n: number, risk = false) => (
  <div className={'a-meter ' + (risk ? 'risk' : '')}>
    <i style={{ width: clamp(n) * 100 + '%' }} />
  </div>
)
function Arc({ r }: { r: Round }) {
  const field = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = field.current
    if (!el || !r.g.webgl) return
    const measure = () => {
      const a = el.getBoundingClientRect(),
        parent = el.closest('.a-game')!.getBoundingClientRect()
      if (parent.width && parent.height)
        r.rect = {
          left: (a.left - parent.left) / parent.width,
          top: (a.top - parent.top) / parent.height,
          width: a.width / parent.width,
          height: a.height / parent.height,
        }
    }
    measure()
    const obs = new ResizeObserver(measure)
    obs.observe(el)
    obs.observe(el.closest('.a-game')!)
    return () => obs.disconnect()
  }, [r])

  const duel = r.id === 'duel',
    p = r.shot ?? r.hand,
    z = clamp((r.t - r.shotAt) / 0.45)
  const from: Point = [0.5, 0.862],
    end = p ?? from
  const ball: Point = r.shot
    ? [0.5 + (end[0] - 0.5) * z, 0.862 + (end[1] - 0.862) * z - 0.225 * Math.sin(z * Math.PI)]
    : from
  return (
    <>
      <div ref={field} className="a-field game-air" {...surface(r)}>
        {r.g.webgl ? null : duel ? (
          <>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="a-fort"
                style={at(
                  (
                    [
                      [0.2, 0.37],
                      [0.48, 0.22],
                      [0.8, 0.44],
                    ] as Point[]
                  )[i],
                )}
              >
                {i === r.idx && (
                  <img
                    alt="Pip"
                    src={url('pip')}
                    style={{ transform: 'translateY(' + (r.roundTime > 2.32 ? 38 : 0) + '%)' }}
                  />
                )}
                <b className={r.idx === i && r.roundTime > 1.88 ? 'incoming' : ''} />
              </div>
            ))}
            {r.cover && <div className="a-cover" />}
            {r.roundTime > 2.17 && !r.cover && (
              <i
                style={{
                  ...at([r.focus[0], r.focus[1] + (r.roundTime - 2.17) * 0.63]),
                  scale: 1 + (r.roundTime - 2.17) * 1.8,
                }}
                className="a-snow"
              />
            )}
          </>
        ) : (
          <div className="a-peg" style={at(r.focus)} />
        )}
        {p && !r.shot && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <path
              d={'M50 86 Q' + (25 + 50 * p[0]) + ' ' + (24 + p[1] * 50) + ' ' + p[0] * 100 + ' ' + p[1] * 100}
              fill="none"
              stroke="#fff3c0"
              strokeWidth=".85"
              strokeDasharray="1 2"
            />
          </svg>
        )}
        {!duel && !r.shot && (
          <i
            className={
              'peg-guide' +
              (p && Math.hypot(p[0] - r.peg(0.45)[0], p[1] - r.peg(0.45)[1]) < 0.13 ? ' ready' : '')
            }
            style={at(r.peg(0.45))}
          />
        )}
        {duel && r.roundTime > 1.88 && !r.cover && <i className="incoming-ring" style={at(r.focus)} />}
        {p && !r.shot && <i className="a-aim" style={at(p)} />}
        {!r.g.webgl && (
          <i
            className={duel ? 'a-snow' : 'a-hoop'}
            style={{ ...at(ball), scale: r.shot ? 1 - 0.45 * z : 1 }}
          />
        )}
      </div>
      {duel && (
        <button
          className={'a-prime a-hide' + (r.roundTime > 1.88 && !r.cover ? ' danger' : '')}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            r.cover = true
          }}
          onPointerUp={() => {
            r.cover = false
          }}
          onPointerCancel={() => {
            r.cover = false
          }}
          onLostPointerCapture={() => {
            r.cover = false
          }}
          onKeyDown={(e) => {
            if (e.code === 'Space' || e.code === 'Enter') {
              e.preventDefault()
              r.cover = true
            }
          }}
          onKeyUp={() => {
            r.cover = false
          }}
          onBlur={() => {
            r.cover = false
          }}
        >
          {r.cover ? 'In cover' : 'Cover'}
        </button>
      )}
    </>
  )
}
function Route({ r }: { r: Round }) {
  return (
    <div className={'a-field a-route ' + r.id} {...surface(r)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline
          points={r.path.map(([x, y]) => x * 100 + ',' + y * 100).join(' ')}
          fill="none"
          strokeDasharray="1.4 1.6"
          stroke="#cdf2ff"
          strokeWidth=".7"
        />
        <polyline
          points={r.path
            .slice(0, r.idx)
            .map(([x, y]) => x * 100 + ',' + y * 100)
            .join(' ')}
          fill="none"
          stroke={r.id === 'bakery' ? '#fff' : '#ffe293'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {r.path.map((pt, i) => (
        <span
          key={i}
          className={i === r.idx ? 'next' : i < r.idx ? 'used' : i === r.idx + 1 ? 'following' : ''}
          style={at(pt)}
        >
          {i === r.idx || i === r.idx + 1 ? i + 1 : ''}
        </span>
      ))}
    </div>
  )
}
function Train({ r }: R) {
  const slide = (e: PointerEvent<HTMLDivElement>) => {
    const setting = 1 - pointer(e)[1]
    r.throttle = setting < 0.08 ? 0 : setting
    r.brake = 0
  }
  return (
    <>
      <div
        role="slider"
        aria-label="Train throttle"
        aria-valuenow={Math.round(r.throttle * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        tabIndex={0}
        className="a-throttle"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || r.paused) return
          e.currentTarget.setPointerCapture(e.pointerId)
          slide(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) slide(e)
        }}
      >
        <small>Fast</small>
        <b style={{ bottom: r.throttle * 100 + '%' }} />
      </div>
      <div className="a-cab">
        <div className="a-speed">
          <span>{Math.round(r.speed * 3.6)} km/h</span>
          <b>
            {Math.ceil(Math.abs(r.distance))} m {r.distance < 0 ? 'past' : 'to stop'}
          </b>
        </div>
        <div className="a-track">
          {r.distance < 35 && (
            <span
              className="a-brakeLine"
              style={{ left: clamp(0.83 - (r.stopDist + 2) / 30, 0.02, 0.98) * 100 + '%' }}
            />
          )}
          <i style={{ left: clamp(0.83 - r.distance / 30, 0.02, 0.98) * 100 + '%' }}>
            <TrainFront />
          </i>
          <b />
        </div>
        <div className="a-pair">
          <button className={r.horn || r.distance > 38 ? 'a-chip' : 'a-prime'} onClick={() => r.change(0)}>
            <Wind />
            Whistle {r.horn && <Check />}
          </button>
          <button
            className="a-red"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              r.change(1)
            }}
            onPointerUp={() => {
              r.brake = 0
            }}
            onPointerCancel={() => {
              r.brake = 0
            }}
            onLostPointerCapture={() => {
              r.brake = 0
            }}
            onKeyDown={(e) => {
              if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault()
                r.change(1)
              }
            }}
            onKeyUp={() => {
              r.brake = 0
            }}
            onBlur={() => {
              r.brake = 0
            }}
          >
            Brake
          </button>
        </div>
      </div>
    </>
  )
}
function Flight({ r }: R) {
  const v = r.g.visit,
    xy = r.hand,
    fx = r.flag,
    go = v.elapsed >= 5.2 && v.elapsed <= 36.2
  return (
    <>
      <div className="a-field a-reins" {...surface(r)}>
        {r.aim && r.wait > 0.56 && (
          <>
            <div className={'a-glow ' + (xy && r.onTarget(xy) ? 'ready' : '')} style={at(fx)} />
            {xy ? (
              <>
                <img className="a-parcel aiming" style={at(xy)} src={url('gift1')} alt="" />
                <i className="a-aim tracking" style={at([xy[0] + r.drift[0], xy[1] + r.drift[1]])} />
              </>
            ) : (
              <img
                className="a-parcel breathe"
                style={at([0.5, 0.71])}
                alt="Drag the parcel"
                src={url('gift1')}
              />
            )}
          </>
        )}
        {!r.aim && xy && <i className="a-thumb" style={at(xy)} />}
      </div>
      <div className="a-ride">
        <button className="a-chip" aria-label="Change view" disabled={r.aim} onClick={() => v.changeView()}>
          <Camera />
        </button>
        <button className="a-prime" onClick={() => r.change(0)} disabled={!go && !r.aim}>
          <Gift />
          {r.aim ? 'Close bag' : 'Gift bag'}
        </button>
        <button
          className="a-chip"
          aria-label="Change altitude"
          onClick={() => (r.rise = r.rise > 0.5 ? 0 : 1)}
        >
          <ArrowDownUp />
        </button>
      </div>
    </>
  )
}
function Sort({ r }: R) {
  const post = r.id === 'post',
    n = r.taskValue,
    progress = clamp(r.roundTime / ((post ? 6.4 : 5) - r.count * 0.23))
  return (
    <div className="a-field a-sort" {...surface(r)}>
      <div className="a-belt" />
      <span className="sort-order">Match the symbol</span>
      <span
        className="a-sorting"
        data-dragging={r.hand && r.slot === -2 ? 'yes' : undefined}
        data-slot={-2}
        style={{
          ...at(r.hand && r.slot === -2 ? r.hand : [0.14 + 0.72 * progress, 0.27]),
          background: post ? '#fff3d3' : colour[n],
          color: post ? '#7c412c' : 'white',
        }}
      >
        {post ? <Mail /> : <Gift />}
        <b style={{ color: post ? colour[n] : '#fff' }}><GameSymbol mark={emblems[n]} /></b>
      </span>
      <div className="a-bags">
        {[0, 1, 2].map((i) => {
          const j = post ? (i + Math.floor(r.count / 2)) % 3 : i
          return (
            <span key={i} data-slot={j} style={{ background: colour[j] }}>
              <GameSymbol mark={emblems[j]} />
              <small>{post ? ['Toyworks', 'Cottage', 'Lake'][j] : dyes[j]}</small>
            </span>
          )
        })}
      </div>
    </div>
  )
}
function Treat({ r }: R) {
  const c = r.count,
    p = r.phase
  if (r.id === 'cocoa') {
    const recipe = recipes[c]
    return (
      <div className="a-table a-field">
        <div className="a-recipe">
          {recipe.map((v, i) => (
            <b key={i} className={i < r.idx ? 'added' : ''}>
              {i < r.idx ? <Check /> : <span>{i + 1}</span>}
              {toppings[v]}
            </b>
          ))}
        </div>
        <div className="a-cup">
          <div style={{ height: 100 * r.progress + '%' }} />
          <b style={{ bottom: 100 * r.pull + '%' }} />
          {r.idx > 0 && <i />}
        </div>
        {p === 0 ? (
          <button
            className="a-prime a-pour"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              r.down([0, 0])
            }}
            onPointerUp={() => r.up([0, 0])}
            onPointerCancel={() => r.cancel()}
            onLostPointerCapture={() => {
              if (r.held) r.cancel()
            }}
            onKeyDown={(e) => {
              if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault()
                if (!e.repeat) r.down([0, 0])
              }
            }}
            onKeyUp={(e) => {
              if (e.code === 'Space' || e.code === 'Enter') r.up([0, 0])
            }}
            onBlur={() => {
              if (r.held) r.cancel()
            }}
          >
            <Coffee />
            Hold to pour
          </button>
        ) : (
          <div className="a-parts">
            {toppings.map((name, i) => (
              <button className="a-part" key={name} onClick={() => r.change(i)}>
                {[<Flower2 />, <CandyCane />, <Flame />, <Snowflake />][i]}
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }
  if (p === 3) return <Route r={r} />
  const shape = r.plan[c]
  return (
    <div className="a-field a-table" {...surface(r)}>
      <div className="a-cookie" style={{ scale: p ? 1 : 0.46 + 0.54 * r.progress }}>
        {p === 0 ? (
          <div className="a-roller" style={{ left: 100 * (r.hand?.[0] ?? 0.5) + '%' }} />
        ) : p === 1 ? (
          <Cookie />
        ) : (
          [<Heart />, <TreePine />, <Star />][shape]
        )}
      </div>
      {p === 0 && meter(r.progress)}
      {p === 1 && (
        <div className="a-parts">
          {cutters.map((n, i) => (
            <button className="a-part" onClick={() => r.change(i)} key={n}>
              {[<Heart />, <TreePine />, <Star />][i]}
              {n}
            </button>
          ))}
        </div>
      )}
      {p === 2 && (
        <>
          <div className="a-bake">
            <i style={{ left: r.baking * 100 + '%' }} />
          </div>
          <button className="a-prime" onClick={() => r.change(0)}>
            Take out
          </button>
        </>
      )}
      {p === 4 && (
        <button className="a-prime" onClick={() => r.change(0)}>
          Add gumdrops
        </button>
      )}
    </div>
  )
}
function Sounds({ r }: R) {
  const a = r.id,
    forest = a === 'forest'
  if (a === 'bridge' || a === 'alpine')
    return (
      <div className="a-cab a-pace">
        <div className="a-swing">
          <i style={{ left: 50 + 45 * r.beat + '%' }} />
        </div>
        <button className={r.sweetSpot ? 'a-prime' : 'a-chip'} onClick={() => r.change(0)}>
          {a === 'bridge' ? (
            <>
              <Bell />
              Ring bell
            </>
          ) : (
            <>
              <Wind />
              Whistle
            </>
          )}
        </button>
      </div>
    )
  return (
    <div className={'a-memory ' + (forest ? 'forest' : 'crystals')}>
      {(forest ? ['1', '2', '3', '4', '5', '6'] : ['Low', 'Middle', 'High']).map((n, i) => (
        <button
          className={r.highlight === i ? 'glint' : ''}
          disabled={r.listening}
          key={n}
          onClick={() => r.change(i)}
        >
          {forest ? <PawPrint /> : <Music />}
          {n}
        </button>
      ))}
    </div>
  )
}
function Fishing({ r }: R) {
  return (
    <div className={r.g.webgl ? 'a-field a-reins wet-lake' : 'a-field a-fish'} {...surface(r)}>
      <div className={'a-hole' + (r.phase === 2 ? ' bitten' : '')}>
        <Fish
          style={{ left: 50 + 29 * Math.sin(r.t * 1.6) + '%', color: r.count === 2 ? '#ffc458' : '#cbefff' }}
        />
        {r.phase === 0 ? (
          <ArrowBigUp />
        ) : (
          <div
            className="a-bob"
            style={{ top: (r.phase === 2 ? 59 : r.phase === 3 ? 44 : 32) + Math.sin(4 * r.t) * 4 + '%' }}
          />
        )}
      </div>
      {r.phase === 3 ? (
        <div className="a-lines">
          <small>Line tension</small>
          {meter(r.line, r.line > 0.74)}
          <small>Reeled in</small>
          {meter(r.reel)}
        </div>
      ) : (
        <b>{['Swipe up', 'Watch the float', 'Hold now!'][r.phase]}</b>
      )}
    </div>
  )
}
function Mitten() {
  return (
    <svg className="striped-mitten" viewBox="0 0 72 74" aria-hidden="true">
      <g transform="rotate(-19 36 37)" strokeLinejoin="round">
        <path
          d="M22 57 Q10 49 7 35 C5 26 14 22 20 29 L23 33 V19 A17 17 0 0 1 57 19 V37 Q57 50 50 57Z"
          fill="#c62c41"
          stroke="#ffe9a8"
          strokeWidth="2.4"
        />
        <path d="M25 16H55 M25 28H55 M22 40H54" stroke="#fff1ce" strokeWidth="6" />
        <path d="M27 15 Q29 8 34 7" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="19" y="53" width="35" height="13" rx="5" fill="#ffedd2" stroke="#aa6437" strokeWidth="1.6" />
        <path d="M26 56v7m7-7v7m7-7v7m7-7v7" stroke="#e0b986" strokeWidth="2" />
      </g>
    </svg>
  )
}
// Score at contact. A moving target can be out from under a thumb before
// pointerup. Keyboard and assistive activation still use a single click.
function movingTarget(r: Round, value: number) {
  return {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 || !e.isPrimary) return
      e.preventDefault()
      r.change(value)
    },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      if (e.detail === 0) r.change(value)
    },
  }
}
function Find({ r }: R) {
  const n = r.taskValue
  const cable = r.id === 'cable'
  const prize = cable ? 'Striped mitten' : names[n]
  const target = (name: string) => (cable ? <Mitten /> : <img src={url('plaything' + n + 1)} alt={name} />)
  return (
    <div className="a-field game-air lookout">
      <div className="a-find">
        {target('')}
        <span>
          <small>Find this</small>
          {prize}
        </span>
      </div>
      {Array.from({ length: 6 }, (_, i) => {
        const x = 0.18 + 0.32 * (i % 3) + 0.026 * Math.sin(r.t * 2 + i)
        const y = 0.41 + 0.37 * Math.floor(i / 3) + 0.046 * Math.sin(i + 1.32 * r.t * (1 + r.count * 0.17))
        const found = i === (r.count * 5 + r.plan[0]) % 6
        const other = (n + 1 + (i === 2 ? 1 : 0)) % 3
        return (
          <button
            className="a-hidden"
            key={i}
            aria-label={found ? prize : i % 2 ? 'Parcel' : names[other]}
            style={at([x, y])}
            {...movingTarget(r, found ? n : (n + 1) % 3)}
          >
            {found ? (
              target('')
            ) : (
              <img alt="" src={url(i % 2 ? 'gift' + (i % 4) : 'plaything' + other + 3)} />
            )}
          </button>
        )
      })}
    </div>
  )
}
function Board({ r }: R) {
  const { g, id } = r,
    k = g.kingdom
  switch (id) {
    case 'post':
    case 'belt':
      return <Sort r={r} />
    case 'sky':
      return <Flight r={r} />
    case 'train':
      return <Train r={r} />
    case 'forest':
    case 'caves':
    case 'bridge':
    case 'alpine':
      return <Sounds r={r} />
    case 'midway':
      return <BaubleBoard r={r} />
    case 'cable':
    case 'wheel':
      return <Find r={r} />
    case 'duel':
    case 'carousel':
      return <Arc r={r} />
    case 'cocoa':
    case 'bakery':
      return <Treat r={r} />
    case 'skate':
    case 'dome':
      return <Route r={r} />
    case 'lake':
      return <Fishing r={r} />
    case 'cottage':
      return (
        <div className="a-memory album-game">
          {r.deck.map((n, i) => (
            <button
              key={i}
              aria-label={'Card ' + (i + 1)}
              className={r.matched.includes(i) ? 'glint' : ''}
              onClick={() => r.change(i)}
            >
              {r.t < 2.5 || r.open.includes(i) || r.matched.includes(i) ? (
                face(['Pip', 'Santa', 'Holly', 'Chestnut'][n])
              ) : (
                <Snowflake />
              )}
            </button>
          ))}
        </div>
      )
    case 'sled': {
      const s = k.state,
        gate = Math.floor((s.phase % 10) / 2) + 1
      return (
        <>
          <div className="a-field a-reins" {...surface(r)} />
          <div className="a-cab a-pace">
            <div className="run-readout">
              <span>Run {s.phase < 10 ? 1 : 2} of 2 · Clear 6</span>
              <span>
                {gate <= 4
                  ? 'Gate ' + (gate + (s.phase < 10 ? 0 : 4)) + ' of 8'
                  : s.phase < 10
                    ? 'Next slope'
                    : 'Finish'}
              </span>
            </div>
            <div className="a-slalom">
              {gate <= 4 && (
                <b style={{ left: 50 - 33 * gateLane(gate) + '%', width: 66 * gateReach + '%' }} />
              )}
              <i style={{ left: 50 - 33 * s.drift + '%' }} />
            </div>
            <div className="a-pair">
              {['Sled', 'Skis', 'Board'].map((v, i) => (
                <button
                  className={i === k.gear ? 'a-prime' : 'a-chip'}
                  key={v}
                  onClick={() => {
                    k.gear = i
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </>
      )
    }
  }
}
function GamePanel({ r }: { r: Round }) {
  const { g, id, config } = r
  const [, set] = useState(0)
  const live = useRef(0)
  useEffect(() => {
    let raf = 0,
      alive = true
    let wasCelebrating = r.hands.celebrating
    function refresh(ms: number) {
      if (!alive) return
      if (
        ms - live.current >= 1000 / (g.low ? 18 : 30) &&
        !r.paused &&
        (!r.done || r.hands.celebrating || wasCelebrating)
      ) {
        wasCelebrating = r.hands.celebrating
        live.current = ms
        set((n) => n + 1)
      }
      raf = requestAnimationFrame(refresh)
    }
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || r.paused || r.done) return
      if (e.key === 'Escape' && !e.repeat) {
        dismiss(g)
        return
      }
      const up = e.key === 'ArrowUp',
        down = e.key === 'ArrowDown',
        d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
      if (id === 'train') {
        if (up || down) r.throttle = clamp(r.throttle + (up ? 0.1 : -0.1))
        if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault()
          r.change(1)
        }
        if (e.code === 'KeyH') r.change(0)
      } else if (id === 'sled') {
        if (d) g.kingdom.state.turn = clamp(g.kingdom.state.turn - d * 0.42, -1, 1)
        if (up || e.code === 'Space') g.kingdom.action(1)
      } else if (id === 'sky') {
        if (d) g.kingdom.lane = clamp(g.kingdom.lane - d * 0.3, -1, 1)
        if (up || down) r.rise = clamp(r.rise + (up ? 0.2 : -0.2))
        if (e.code === 'KeyG' && !e.repeat) r.change(0)
      }
      if (up || down || d) e.preventDefault()
    }
    const release = (e: KeyboardEvent) => {
      if (e.code === 'Space') r.brake = 0
    }
    const cancel = () => r.cancel()
    document.addEventListener('visibilitychange', cancel)
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', release)
    raf = requestAnimationFrame(refresh)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', cancel)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', release)
    }
  }, [r])
  if (r.done && id === 'tree' && r.done === 'won')
    return (
      <div className="a-salute">
        <div className="treeNote">
          <>
            <Gratitude r={r} />
            {id === 'tree' && !g.explore.unlocked ? (
              <button
                className="a-option"
                onClick={() => {
                  dismiss(g)
                  g.explore.quest(true)
                }}
              >
                <Star />
                Unlock tree switch · {g.explore.earned.size} / 7
              </button>
            ) : g.explore.news && g.time - g.explore.newsAt < 6 ? (
              <p className="earnedText">{g.explore.news}</p>
            ) : null}
          </>
        </div>
        <button className="a-chip" onClick={() => dismiss(g)}>
          Tree decorated <Check />
        </button>
        {g.santa.saved && (
          <button className="a-prime" onClick={() => back(g)}>
            Resume tour
          </button>
        )}
      </div>
    )
  if (r.done && !r.hands.celebrating) return <Result r={r} />
  return (
    <div
      inert={!!g.chat}
      className={'a-game a-' + id + '-game' + (g.webgl ? ' live-3d' : ' illustrated')}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="a-tools">
        <button className="a-icon" aria-label="Exit challenge" onClick={() => dismiss(g)}>
          <X />
        </button>
        <div className="a-score">
          <b>{config.title}</b>
          <span>
            {r.count}/{id === 'sled' ? 8 : config.goal} · {Math.ceil(r.remaining)}s{' '}
            {Number.isFinite(r.maxMiss) &&
              ' · ' + (r.maxMiss - r.errors) + (r.maxMiss - r.errors === 1 ? ' life' : ' lives')}
          </span>
        </div>
        <button
          className="a-icon talk-access"
          aria-label={'Talk to ' + config.host}
          onClick={() => speak(g, id)}
        >
          <MessageCircle />
        </button>
        <button className="a-icon" aria-label="How to play" onClick={() => teach(g, id)}>
          <CircleHelp />
        </button>
      </div>
      {r.hands.direct ? (
        <>
          <HandsView r={r} />
          <Prompt r={r} />
        </>
      ) : (
        <>
          <Board r={r} />
          <div className="a-hint" aria-live="polite">
            {r.flash || instruction(r)}
          </div>
        </>
      )}
      {g.santa.saved && (
        <button className="a-back" onClick={() => back(g)}>
          <Play /> Resume tour
        </button>
      )}
    </div>
  )
}
export function Adventure({ g }: { g: Game }) {
  if (g.mode !== 'walk' || g.reading || g.kingdom.overview || g.visit.pending) return null
  if (g.explore.room && g.book) return <Journal g={g} />
  if (g.explore.room) return g.lesson ? <HowTo g={g} /> : g.chat ? <Conversation g={g} /> : null
  return (
    <>
      {!g.round && !g.book && !g.chat && !g.lesson && !g.panel && <Nearby g={g} />}
      {!g.lesson &&
        (g.round ? <GamePanel r={g.round} /> : !g.chat && !g.book && !g.panel && <Station g={g} />)}
      {!g.lesson &&
        g.chat &&
        (g.chat.contacts ? (
          <TalkList g={g} />
        ) : g.chat.local ? (
          <NeighbourChat g={g} />
        ) : (
          <Conversation g={g} />
        ))}
      {g.lesson && <HowTo g={g} />}
      {g.book && <Journal g={g} />}
    </>
  )
}
