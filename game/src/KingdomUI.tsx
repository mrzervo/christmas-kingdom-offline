import { still } from './reel.ts'
import { useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Snowflake,
  Camera,
  Orbit,
  DoorOpen,
  Music2,
  Check,
  X,
  Play,
  ArrowRight,
  Gift,
} from 'lucide-react'
import type { Game } from './game.ts'
import { venues, districts, friends, site, sparks, sparkActions, type Place } from './kingdom.ts'
import { toys } from './excursions.ts'
import { storyPortraits, type Speaker } from './dialogue.ts'
const art = import.meta.glob('./painted/*.webp', { eager: true, import: 'default' }) as Record<string, string>
const url = (key: string) => art['./painted/' + key + '.webp']
export function SpeakerImage({ name }: { name: Speaker }) {
  return <img alt="" src={url(storyPortraits[name])} />
}
const rides: Place[] = ['alpine', 'wheel', 'carousel', 'cable', 'sled', 'belt']
const play: Place[] = ['midway', 'caves', 'dome', 'lake', 'bakery']
const pals: Place[] = ['stable', 'cottage', 'forest', 'post']
export function Directory({ g }: { g: Game }) {
  const k = g.kingdom,
    stars = g.mode === 'tour' ? k.fragments : g.explore.earned
  return (
    <>
      <div className="mapTravel">
        <button onClick={() => k.zoom()}>
          <Orbit />
          {k.overview ? 'Return' : 'Globe view'}
        </button>
        <button
          onClick={() => {
            g.drawer('')
            k.shake()
          }}
        >
          <Snowflake />
          Shake snow
        </button>
      </div>
      <details className="starlightBook">
        <summary>
          {g.mode === 'tour' ? 'Santa’s tour' : 'Seven stars quest'} <span>{stars.size} / 7</span>
        </summary>
        {sparks.map((name, i) => (
          <div className={stars.has(name) ? 'found' : ''} key={name}>
            <b>
              {stars.has(name) ? '✦' : '✧'} {name}
            </b>
            <span>{sparkActions[i]}</span>
          </div>
        ))}
      </details>
      <div className="orchestra">
        <Music2 />
        Kingdom orchestra{' '}
        <span>
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} className={g.audio.layers & (1 << i) ? 'on' : ''} />
          ))}
        </span>
      </div>
      {(
        [
          ['Rides & railways', rides],
          ['Winter games', play],
          ['Meet the locals', pals],
        ] as const
      ).map(([name, ids]) => (
        <section key={name} className="districts">
          <h3>{name}</h3>
          <div>
            {ids.map((id) => (
              <button key={id} className="tile" onClick={() => g.visit.go(id)}>
                <img
                  loading="lazy"
                  src={url('spot' + id)}
                  alt=""
                  onError={({ currentTarget }) => {
                    const backup = still(id)
                    if (backup && currentTarget.getAttribute('src') !== backup) currentTarget.src = backup
                  }}
                />
                {k.visited.has(id) && (
                  <i>
                    <Check />
                  </i>
                )}
                <b>{venues[id][1]}</b>
              </button>
            ))}
          </div>
        </section>
      ))}
      <button className="tourChoice" onClick={() => g.visit.go('tour')}>
        <Play />
        Short village tour · 2m 58s
      </button>
    </>
  )
}
export function Overview({ g }: { g: Game }) {
  const k = g.kingdom
  const [i, set] = useState(districts.indexOf(k.id))
  function go(d: number) {
    const n = (i + districts.length + d) % districts.length
    set(n)
    k.azimuth = site(districts[n]).angle - Math.PI
    k.elevation = 0.12
    g.audio.cue('chime', undefined, n % 8)
  }
  return (
    <>
      <span className="atlasHint">Drag the glass to turn it</span>
      <div className="workBench outer">
        <div className="workHead">
          <button aria-label="Previous place" onClick={() => go(-1)}>
            <ChevronLeft />
          </button>
          <b>{venues[districts[i]][1]}</b>
          <button aria-label="Next place" onClick={() => go(1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="playRow">
          <button onClick={() => k.zoom()}>Return</button>
          <button onClick={() => k.shake()}>
            <Snowflake /> Shake
          </button>
          <button className="goThere" onClick={() => g.visit.go(districts[i])}>
            Visit
          </button>
        </div>
      </div>
    </>
  )
}
export function Outing({ g }: { g: Game }) {
  const k = g.kingdom,
    s = k.state,
    id = k.id,
    data = venues[id]
  let desc: string = data[2]
  const labels: string[] = data.slice(3) as string[]
  if (id === 'caves')
    desc = k.crystal ? 'Secret crystal unlocked' : 'Low · High · Middle   /   ' + s.streak + ' of 3'
  if (id === 'stable') desc = k.affection
  if (id === 'lake') {
    const diff = g.time - s.cast
    labels[0] = s.skate ? 'Rest' : 'Skate'
    labels[2] = diff < 1.6 ? 'Wait…' : diff < 4 ? 'Reel in!' : 'Fish'
    desc = 'Fish caught · ' + s.fish + '   /   Snowballs · ' + s.score
  }
  if (id === 'post')
    desc = k.sent ? 'Sealed for ' + (g.wish.to || 'you') : 'Choose a stamp, then send to the tree'
  if (id === 'midway') desc = 'Tap the gold bauble  ·  Won ' + s.score
  if (id === 'sled') desc = 'Clear the gates  ·  ' + s.score + ' passed'
  if (id === 'dome') desc = 'Touch the sky to draw  ·  ' + k.stars.length + ' stars'
  if (id === 'bakery') desc = 'Cottage ' + (k.build + 1) + '  ·  ' + k.sweets * 3 + ' gumdrops'
  if (id === 'post' && g.received) labels[1] = 'View greeting'
  if (id === 'cottage') labels[1] = k.drawer ? 'Close' : 'Drawer'
  if (s.speed) labels[id === 'alpine' ? 1 : 0] = 'Slower'
  return (
    <div className="workBench outing">
      <div className="workHead">
        <b>{data[1]}</b>
        {id === 'alpine' && (
          <button aria-label="Change view" onClick={() => g.visit.changeView()}>
            <Camera />
            View
          </button>
        )}
        <button onClick={() => g.visit.go('exit')}>
          Leave <DoorOpen />
        </button>
      </div>
      <div className="what">{desc}</div>
      <div className="playRow">
        {labels.map((name, i) => (
          <button
            key={i}
            className={(id === 'midway' && k.target === i) || name === 'Reel in!' ? 'goThere' : ''}
            onClick={() => k.action(i)}
          >
            {name}
          </button>
        ))}
      </div>
      {id === 'sled' && (
        <div className="gear">
          {['Sled', 'Skis', 'Snowboard'].map((name, i) => (
            <button
              key={name}
              aria-pressed={i === k.gear}
              onClick={() => {
                k.gear = i
                g.audio.cue('gust')
                g.notify()
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {id === 'stable' && (
        <button className="ribbon" onClick={() => g.visit.go('sky')}>
          Fly with {friends[k.deer]} <ArrowRight />
        </button>
      )}
    </div>
  )
}
export function Souvenir({ g }: { g: Game }) {
  const toy = g.kingdom.keepsake!
  return (
    <img
      className="souvenir"
      src={url('plaything' + toy.toy + toy.paint)}
      alt={'Your ' + toys[toy.toy].toLowerCase() + ' by the globe'}
    />
  )
}
import { MemoryBook } from './MemoryBook.tsx'
export function Effects({ g }: { g: Game }) {
  const k = g.kingdom,
    s = k.state,
    id = k.id
  useEffect(() => {
    let previous: number[] | null = null
    const motion = (e: DeviceMotionEvent) => {
      if (!k.motion || g.paused || g.panel || g.reduced || g.reading) return
      const a = e.acceleration ?? e.accelerationIncludingGravity
      if (!a) return
      const values = [a.x || 0, a.y || 0, a.z || 0]
      const change = e.acceleration ? values : values.map((v, i) => v - (previous?.[i] ?? v))
      previous = values
      if (Math.hypot(...change) > 17 && g.time - k.stormAt > 3.8) k.shake()
    }
    window.addEventListener('devicemotion', motion)
    return () => window.removeEventListener('devicemotion', motion)
  }, [g])
  return (
    <>
      {g.mode === 'tour' && k.sparkAt >= 0 && !g.panel && (
        <div className="sparkWin" key={k.lastSpark} aria-live="polite">
          <span>✦</span> {k.lastSpark} <small>{k.fragments.size} / 7</small>
        </div>
      )}
      {k.stormAt >= 0 && g.mode !== 'globe' && !g.reduced && (
        <div className="flurry" key={k.stormAt}>
          {Array.from({ length: 62 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 41) % 101) + '%',
                top: ((i * 59) % 101) + '%',
                animationDelay: ((i * 13) % 17) * 0.06 + 's',
                width: 2 + (i % 6) + 'px',
              }}
            />
          ))}
        </div>
      )}
      {k.selected && !k.overview && id === 'dome' && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="skyDrawing">
          <polyline
            points={k.stars.map((p) => [(p.x + 1) * 50, (1 - p.y) * 50].join(',')).join(' ')}
            stroke="#ffed9c"
            strokeWidth=".25"
            fill="none"
          />
          {k.stars.map((p, i) => (
            <path
              key={i}
              transform={'translate(' + (p.x + 1) * 50 + ' ' + (1 - p.y) * 50 + ')'}
              d="M0 -2.3 L.52 -.35 L3.1 0 L.52 .35 L0 2.3 L-.52 .35 L-3.1 0 L-.52 -.35 Z"
              fill="#fff9d4"
            />
          ))}
        </svg>
      )}
      {k.selected &&
        !k.overview &&
        id === 'cottage' &&
        s.photo > 0 &&
        !g.round &&
        !g.chat &&
        !g.lesson &&
        !g.panel && <MemoryBook g={g} />}
      {k.selected && !k.overview && id === 'post' && k.sent && !k.auto && (
        <button className="pill postLetter" onClick={() => g.greet()}>
          <Gift />
          Open letter
        </button>
      )}
    </>
  )
}
export function MotionSwitch({ g }: { g: Game }) {
  const [error, set] = useState(false)
  if (typeof DeviceMotionEvent === 'undefined') return null
  async function enable() {
    const device = DeviceMotionEvent as typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<string>
    }
    try {
      if (!g.kingdom.motion && device.requestPermission && (await device.requestPermission()) !== 'granted') {
        set(true)
        return
      }
      g.kingdom.motion = !g.kingdom.motion
      g.notify()
      set(false)
    } catch {
      set(true)
    }
  }
  return (
    <label className="switch">
      <input type="checkbox" checked={g.kingdom.motion} onChange={enable} />
      Shake phone to stir snow{error && ' · Use Shake snow in the map'}
    </label>
  )
}
