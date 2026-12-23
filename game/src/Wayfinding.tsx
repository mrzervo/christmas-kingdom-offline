import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Maximize,
  Minimize,
  Footprints,
  DoorOpen,
  Star,
  MapPin,
  X,
  ArrowUp,
  Check,
  Gamepad2,
  Sparkles,
  ChevronLeft,
  MessageCircle,
  BookOpen,
  Play,
} from 'lucide-react'
import { stations, doors, residentsAt, routes, rewards, type Landmark } from './paths.ts'
import { sparks } from './kingdom.ts'
import type { Game } from './game.ts'
import { games } from './activities.ts'
import { travellers } from './neighbours.ts'
import { V } from './layout.ts'
import { Workbench, Album } from './Workshop.tsx'
import { curios, tableGames, puzzle } from './treasures.ts'
import { tr } from './i18n.ts'
import santa from './painted/fatherChristmas.webp'

function actionLabel(p: Landmark) {
  if (p.egg !== undefined) return 'Collect ' + p.title
  return p.person !== undefined
    ? 'Talk to ' + p.title
    : p.house !== undefined
      ? 'Enter ' + p.title
      : p.game === 'tree'
        ? 'Pull tree switch'
        : 'Play ' + p.title
}
type Props = { g: Game }
export function autoScreen(g: Game) {
  if (g.mode !== 'globe' || document.fullscreenElement || !g.explore.fullscreen) return
  const expand = () => window.dispatchEvent(new Event('kingdom-immersive'))
  if (document.fullscreenEnabled) void document.documentElement.requestFullscreen().catch(expand)
  else expand()
}
export function openKingdom(g: Game, mode: 'kingdom' | 'walk') {
  autoScreen(g)
  g.sound()
  const b = g.glass
  if (g.reduced || (!b.yaw && !b.tilt && b.zoom === 1)) {
    g.start(mode)
    return
  }
  b.recenter()
  const t = g.time
  g.explore.returning = true
  g.notify()
  const start = () => {
    g.explore.returning = false
    if (g.mode === 'globe' && g.time >= t) g.start(mode)
  }
  setTimeout(start, 505)
}
export function ScreenButton({ g }: Props) {
  const [full, set] = useState(!!document.fullscreenElement)
  const [immersive, fill] = useState(false)
  useEffect(() => {
    const sync = () => {
      set(!!document.fullscreenElement)
      fill(false)
      window.dispatchEvent(new Event('resize'))
    }
    const esc = (k: KeyboardEvent) => {
      if (k.key === 'Escape') fill(false)
    }
    const onFill = () => fill(true)
    window.addEventListener('kingdom-immersive', onFill)
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('kingdom-immersive', onFill)
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('keydown', esc)
    }
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('fillScreen', immersive)
    return () => document.documentElement.classList.remove('fillScreen')
  }, [immersive])
  const toggle = () => {
    if (full) void document.exitFullscreen().catch(() => {})
    else if (immersive) fill(false)
    else if (document.fullscreenEnabled)
      void document.documentElement.requestFullscreen().catch(() => fill(true))
    else fill(true)
  }
  const label = full || immersive ? 'Exit full screen' : 'Full screen'
  return (
    <button className="circle expand" title={label} aria-label={label} onClick={toggle}>
      {full || immersive ? <Minimize /> : <Maximize />}
    </button>
  )
}
export function useCinema(g: Game) {
  const active = g.mode === 'tour' && !g.reading && !g.paused && !g.panel && g.explore.cinematic
  // React owns the root class list. Keep the idle state when the tree scene
  // starts, so the controls do not pop back over the countdown.
  const [quiet, setQuiet] = useState(false)
  useEffect(() => {
    if (!active) {
      setQuiet(false)
      return
    }
    let timer = 0
    const reveal = () => {
      setQuiet(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setQuiet(true), 4500)
    }
    reveal()
    const events = ['pointerdown', 'pointermove', 'keydown', 'focusin']
    events.forEach((k) => window.addEventListener(k, reveal, { passive: true }))
    return () => {
      events.forEach((k) => window.removeEventListener(k, reveal))
      window.clearTimeout(timer)
    }
  }, [active])
  return active && quiet
}
export function Preferences({ g }: Props) {
  return (
    <>
      {(['fullscreen', 'cinematic'] as const).map((k) => (
        <label className="switch" key={k}>
          {k === 'fullscreen' ? 'Full screen on entry' : 'Fade tour controls'}
          <input
            type="checkbox"
            checked={g.explore[k]}
            onChange={() => {
              g.explore[k] = !g.explore[k]
              g.explore.save()
              g.notify()
            }}
          />
        </label>
      ))}
    </>
  )
}
function Modal({ children, close, label }: { children: ReactNode; close: () => void; label: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="atlas compassSheet"
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <button className="circle shut" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  )
}
function Actions({ g, l }: { g: Game; l: Landmark }) {
  return (
    <div className="goPair">
      <button className="trailButton" onClick={() => g.explore.guide(l)}>
        <Footprints />
        Guide me there
      </button>
      <button onClick={() => g.explore.guide(l, true)}>
        <Sparkles />
        Travel instantly
      </button>
    </div>
  )
}
export function Stars({ g }: Props) {
  const e = g.explore
  const next = sparks.findIndex((s) => !e.earned.has(s))
  const [i, select] = useState(next < 0 ? 0 : next)
  const [j, set] = useState(0)
  const goal = stations().find((x) => x.game === (next === -1 ? 'tree' : routes[i][j]))!
  return (
    <Modal close={() => e.dismiss()} label="The seven stars">
      <div className="trailContent">
        <div className="travellerHead">
          <img src={santa} alt="Santa" />
          <div>
            <small>SANTA’S CHRISTMAS QUEST</small>
            <h2>The seven stars</h2>
          </div>
        </div>
        <p>
          {next === -1
            ? 'You brought all seven stars home! The brass switch is ready at the tree.'
            : e.lock
              ? 'The tree needs seven stars. Help the villagers or borrow my stars to light it now.'
              : 'Every time you help someone, a little more of the kingdom lights up. Choose one activity for each star.'}
        </p>
        <button className="openAlbum" onClick={() => e.showAlbum()}>
          <Sparkles />
          Winter treasures{' '}
          <b>
            {e.stamps.size} / {curios.length}
          </b>
        </button>
        <div className="sockets">
          {sparks.map((s, n) => (
            <button
              key={s}
              className={(i === n ? 'chosen ' : '') + (e.earned.has(s) ? 'won' : '')}
              aria-label={s}
              title={s}
              aria-pressed={i === n}
              onClick={() => {
                select(n)
                set(0)
              }}
            >
              <Star fill={e.earned.has(s) ? 'currentColor' : 'none'} />
            </button>
          ))}
        </div>
        {next !== -1 && (
          <>
            <div className="trailCaption">
              <b>
                {sparks[i]} {e.earned.has(sparks[i]) ? '✓' : ''}
              </b>
              <span>{e.earned.size} / 7 stars</span>
            </div>
            <p className="trailTip">{rewards[i]} · Choose one challenge</p>
            {routes[i].map((id, n) => (
              <button key={id} className={'placeLine ' + (j === n ? 'selected' : '')} onClick={() => set(n)}>
                {g.passport.data.wins[id] ? <Check /> : <Gamepad2 />}
                <span>{games[id].title}</span>
                <small>{games[id].host}</small>
              </button>
            ))}
            <p>{games[routes[i][j]].tip}</p>
          </>
        )}
        {next === -1 ? (
          <button
            className="assistance"
            onClick={() => {
              e.dismiss()
              g.visit.go('tree')
            }}
          >
            Go to the tree
          </button>
        ) : (
          <Actions g={g} l={goal} />
        )}
        {next !== -1 && (
          <button className="assistance" onClick={() => e.help()}>
            <img src={santa} alt="" />
            Let Santa help · Skip quest
          </button>
        )}
        <button className="carryOn" onClick={() => e.dismiss()}>
          Continue exploring
        </button>
        <small className="prize">
          {g.passport.count} / 24 games · Win all for the Starlight coat and extra fireworks
        </small>
      </div>
    </Modal>
  )
}
const tabs = ['Games', 'Doors', 'Friends', 'Stars']
export function TrailMap({ g, back }: Props & { back: () => void }) {
  const e = g.explore
  const [tab, change] = useState(0),
    [query, search] = useState(''),
    [selected, pick] = useState('')
  const pins =
    tab === 0
      ? stations()
      : tab === 1
        ? doors()
        : tab === 2
          ? residentsAt(g.time)
          : routes.map((r, i) => ({ ...stations().find((p) => p.game === r[0])!, title: sparks[i] }))
  const list = pins.filter((l) =>
    (l.title + ' ' + tr(l.title) + ' ' + (l.game ? games[l.game].host : ''))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  const point = e.room?.p || (g.mode === 'globe' ? V(0, 0, 23) : g.feet.eye)
  const done = (l: Landmark) =>
    tab === 3
      ? e.earned.has(l.title as (typeof sparks)[number])
      : tab === 0
        ? !!g.passport.data.wins[l.game!]
        : tab === 1
          ? e.found.has(l.key)
          : !!g.passport.data.met[travellers[l.person!]]
  const target =
    list.find((p) => p.key === selected) ||
    [...list].sort((a, b) => point.distanceTo(a.p) - point.distanceTo(b.p))[0]
  function select(l: Landmark) {
    pick(l.key)
  }
  return (
    <div className="trailContent kingdomMap">
      <button className="directoryBack" onClick={back}>
        <ChevronLeft />
        Village directory
      </button>
      <h2>Explore the kingdom</h2>
      <nav>
        {tabs.map((name, i) => (
          <button
            key={name}
            aria-pressed={tab === i}
            onClick={() => {
              change(i)
              search('')
              pick('')
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      <div className="mapPane">
        <svg viewBox="-55 -55 110 110" aria-label="Map of the Christmas Kingdom" className="chart">
          <defs>
            <radialGradient id="woodland">
              <stop stopColor="#356158" />
              <stop offset="1" stopColor="#0c3139" />
            </radialGradient>
          </defs>
          <circle r="53" fill="url(#woodland)" stroke="#fbdb934c" strokeWidth="1" />
          {Array.from({ length: 14 }, (_, i) => (
            <g key={i} transform={'rotate(' + (i * 360) / 14 + ')'}>
              <path d="M0 16V39" stroke="#accbbc" strokeWidth="1.1" opacity=".33" />
              <path d="M-2 43v-4l2-2 2 2v4z" fill="#adcac3" opacity=".4" />
              <path d="M5 46l2-4 2 4z" fill="#529889" />
            </g>
          ))}
          {[25.36, 30.7].map((r) => (
            <g key={r}>
              <circle r={r} stroke="#cdb28d88" fill="none" strokeWidth=".65" />
              <circle r={r} stroke="#ebc08794" fill="none" strokeWidth="1.5" strokeDasharray=".28 1.32" />
            </g>
          ))}
          {doors().map((l) => (
            <rect key={l.key} x={l.p.x - 1.6} y={l.p.z - 2} width="3.2" height="4" rx=".6" fill="#b9d1c360" />
          ))}
          <path d="M-3 -1L0 -9 3 -1z" fill="#e6cb87" />
          <text x="0" y="-48" fill="#fff4d2" textAnchor="middle" fontSize="4">
            N
          </text>
          {target && (
            <path
              d={'M' + point.x + ' ' + point.z + ' L' + target.p.x + ' ' + target.p.z}
              stroke="#fffad1"
              opacity=".56"
              strokeWidth=".5"
              strokeDasharray=".6 1"
            />
          )}
          {[...list]
            .sort((a, b) => Number(a === target) - Number(b === target))
            .map((l) => (
              <g
                key={l.key}
                transform={'translate(' + l.p.x + ' ' + l.p.z + ')'}
                onClick={() => select(l)}
                style={{ cursor: 'pointer' }}
              >
                <title>{l.title}</title>
                <circle r="3.45" fill="transparent" />
                <circle
                  r={l === target ? 3.2 : 1.72}
                  fill={l === target ? '#ffd071' : done(l) ? '#75ebcc' : '#fffbef'}
                  stroke="#112939"
                  strokeWidth=".6"
                />
                {l === target && <circle r="4.4" fill="none" stroke="#fff4c6" strokeWidth=".36" />}
              </g>
            ))}
          <path
            d="M0 -3.2L2.24 2.21 0 1.36-2.24 2.21z"
            fill="#ff6680"
            stroke="white"
            strokeWidth=".44"
            transform={
              'translate(' + point.x + ' ' + point.z + ') rotate(' + (-g.feet.yaw * 180) / Math.PI + ')'
            }
          />
        </svg>
        <small>
          {list.length} places · Mint marks{' '}
          {tab === 0 ? 'wins' : tab === 2 ? 'friends met' : tab === 3 ? 'earned stars' : 'discoveries'}
        </small>
        {target && (
          <>
            <div className="trailCaption">
              <b>{target.title}</b>
              <span>{Math.round(point.distanceTo(target.p))} m</span>
            </div>
            <p className="trailTip">
              {tab === 3
                ? games[target.game!].title
                : target.house !== undefined
                  ? 'Walk inside · Find a hidden music box'
                  : target.game
                    ? games[target.game].host + ' · ' + games[target.game].tip
                    : 'A neighbour on the village path'}
            </p>
            <Actions g={g} l={target} />
          </>
        )}
      </div>
      <input
        type="search"
        placeholder={tr('Find') + ' ' + tr(tabs[tab]) + '…'}
        aria-label="Search map"
        value={query}
        onChange={(ev) => search(ev.target.value)}
      />
      <div className="placesList">
        {list.map((l) => (
          <button
            key={l.key}
            className={'placeLine ' + (l === target ? 'selected' : '')}
            onClick={() => {
              select(l)
              document.querySelector('.mapPane')?.scrollIntoView({ block: 'nearest' })
            }}
          >
            {done(l) ? (
              <Check />
            ) : l.person !== undefined ? (
              <MessageCircle />
            ) : l.house !== undefined ? (
              <DoorOpen />
            ) : (
              <MapPin />
            )}
            <span>{l.title}</span>
            <small>{Math.round(point.distanceTo(l.p))} m</small>
          </button>
        ))}
        {!list.length && <p>No matches. Try another name.</p>}
      </div>
    </div>
  )
}
function Navigator({ g }: Props) {
  const [, change] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => change((i) => i + 1), 160)
    return () => clearInterval(id)
  }, [])
  const e = g.explore,
    t = e.target
  if (!t) return null
  const q = e.path[2] || t.p,
    a = g.feet.eye
  const r = Math.atan2(q.x - a.x, a.z - q.z) + g.feet.yaw
  return (
    <div className="navigate">
      <button className="pill" disabled={!e.inRange} onClick={() => e.use(t)}>
        {e.inRange ? <Play /> : <ArrowUp style={{ transform: 'rotate(' + r + 'rad)' }} />}
        <span>{e.inRange ? actionLabel(t) : t.title + ' · ' + Math.ceil(a.distanceTo(t.p)) + ' m'}</span>
      </button>
      <button
        className="circle"
        aria-label="Cancel route"
        onClick={() => {
          e.clear()
          g.notify()
        }}
      >
        <X />
      </button>
    </div>
  )
}
function Indoors({ g }: Props) {
  const [details, show] = useState(false)
  const e = g.explore,
    r = e.room!
  const [, update] = useState(0)
  useEffect(() => {
    const handle = window.setInterval(() => update((x) => x + 1), 210)
    return () => clearInterval(handle)
  }, [])
  const near = e
    .objects()
    .filter((x) => x.p.distanceTo(g.feet.eye) < 3.25)
    .sort((x, y) => x.p.distanceTo(g.feet.eye) - y.p.distanceTo(g.feet.eye))
  const leave = () => {
    g.paused = false
    show(false)
    g.notify()
  }
  return (
    <>
      <div className="doorView" key={r.key}>
        <i />
        <i />
      </div>
      <div className="homeSign">
        <button
          className="pill"
          onClick={() => {
            g.focus()
            g.paused = true
            g.notify()
            show(true)
          }}
        >
          <BookOpen />
          {r.title}
        </button>
        <button className="pill deskKey" onClick={() => e.interact('desk')} aria-label="Play at the table">
          <Gamepad2 />
          <span>Play</span>
        </button>
        <button className="pill" onClick={() => e.leave()}>
          <DoorOpen />
          Exit
        </button>
      </div>
      {e.localLine && <div className="roomLine">{e.localLine}</div>}
      {!g.hint && near.some((o) => o.id !== 'exit') && (
        <div className="roomInteract">
          <button className="pill" onClick={() => e.interact(near.find((o) => o.id !== 'exit')!.id)}>
            {near.find((o) => o.id !== 'exit')!.label}
          </button>
        </div>
      )}
      {e.sitting && (
        <button className="pill stand" onClick={() => e.interact('chair')}>
          Stand up
        </button>
      )}
      {details && (
        <Modal label={r.title} close={leave}>
          <div className="trailContent">
            <small>INSIDE THE KINGDOM</small>
            <h2>{r.title}</h2>
            <p>
              Drag to look and use the stick or arrow keys to walk. Approach an object and tap it or use the
              gold prompt.
            </p>
            <p>
              Meet {games[r.game!].host} by the counter. Climb the stairs on the right to find a music box.
              The upstairs bookshelf hides a passage.
            </p>
            <p>
              {e.treasures.size} / {doors().length} music boxes found
            </p>
            <button
              className="openAlbum"
              onClick={() => {
                leave()
                e.showAlbum()
              }}
            >
              <Sparkles />
              Winter treasures{' '}
              <b>
                {e.stamps.size} / {curios.length}
              </b>
            </button>
            {near.map((o) => (
              <button
                className="placeLine"
                key={o.id}
                onClick={() => {
                  leave()
                  e.interact(o.id)
                }}
              >
                <Sparkles />
                {o.label}
              </button>
            ))}
            <button className="assistance" onClick={leave}>
              Keep exploring
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
export function Explorer({ g }: Props) {
  const e = g.explore
  if (
    g.mode !== 'walk' ||
    g.reading ||
    g.panel ||
    g.book ||
    g.chat ||
    g.lesson ||
    g.round ||
    g.kingdom.overview ||
    g.visit.pending ||
    g.player.photo ||
    e.framing
  )
    return null
  if (e.album)
    return (
      <Modal label="Winter treasures" close={() => e.closeTable()}>
        <Album g={g} />
      </Modal>
    )
  if (e.table && e.room)
    return (
      <Modal label={tableGames[puzzle(e.room.game!)][0]} close={() => e.closeTable()}>
        <Workbench g={g} />
      </Modal>
    )
  if (e.dialog) return <Stars g={g} />
  if (e.room) return <Indoors g={g} />
  if (g.visit.active) return null
  const n = e.near
  return (
    <>
      <button className="pill starCount" aria-label="Seven stars quest" onClick={() => e.quest()}>
        <Star fill={e.earned.size ? 'currentColor' : 'none'} />
        {e.earned.size} / 7
      </button>
      {e.target ? (
        <Navigator g={g} />
      ) : n && actionLabel(n) !== g.hint ? (
        <div className="navigate">
          <button className="pill" onClick={() => e.use(n)}>
            {n.house !== undefined ? <DoorOpen /> : <Gamepad2 />}
            <span>{actionLabel(n)}</span>
          </button>
        </div>
      ) : null}
      {e.news ? (
        <div role="status" className="notice">
          {e.news}
        </div>
      ) : (
        e.showHelp &&
        !g.santa.saved &&
        !n &&
        !e.target && (
          <button className="miniQuest" onClick={() => e.quest()}>
            <img src={santa} alt="Santa" />
            <span>
              Help me light the tree<small>Find seven stars around the village</small>
            </span>
            <X
              aria-label="Dismiss"
              onClick={(ev) => {
                ev.stopPropagation()
                e.showHelp = false
                e.save()
                g.notify()
              }}
            />
          </button>
        )
      )}
    </>
  )
}
