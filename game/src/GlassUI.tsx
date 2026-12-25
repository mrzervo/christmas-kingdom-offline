import { MotionSwitch } from './SnowControl.tsx'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  Minus,
  Plus,
  RotateCcw,
  Snowflake,
  Shirt,
  X,
  LockKeyhole,
  Check,
  Camera,
  Eye,
  Footprints,
  Orbit,
  SwitchCamera,
  Download,
  Share2,
  Smile,
} from 'lucide-react'
import type { Game } from './game.ts'
import { views, poses, kit, lock, palette, hex, type Item } from './traveler.ts'
import { portrait } from './visitor.ts'

const items = Object.keys(kit) as Item[]
function Closet({ g, close }: { g: Game; close: () => void }) {
  const [item, select] = useState<Item>('Character')
  const [hint, note] = useState('')
  const ref = useRef<HTMLCanvasElement>(null)
  const p = g.player
  const look = JSON.stringify(p.outfit)
  useEffect(() => {
    const canvas = ref.current!,
      c = canvas.getContext('2d')!
    c.clearRect(0, 0, canvas.width, canvas.height)
    portrait(c, g, canvas.width, canvas.height)
  }, [g, look])
  useEffect(() => {
    const was = g.paused
    g.focus()
    g.paused = true
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      g.paused = was
      g.notify()
    }
  }, [g])
  return (
    <div
      className="velvetCurtain"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section className="outfitter" aria-label="Winter wardrobe" role="dialog" aria-modal="true">
        <header>
          <div>
            <small>THE VILLAGE TAILOR</small>
            <h2>Winter wardrobe</h2>
          </div>
          <button className="circle" onClick={close} aria-label="Close wardrobe">
            <X />
          </button>
        </header>
        <div className="lookBook">
          <div className="mirror">
            <canvas width="384" height="442" ref={ref} aria-label="Your winter character" />
          </div>
          <div className="rail">
            {items.map((k) => (
              <button
                key={k}
                aria-pressed={k === item}
                onClick={() => {
                  select(k)
                  note('')
                }}
              >
                {k}
                <small>{kit[k][p.outfit[k]]}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="swatches">
          {kit[item].map((v, i) => {
            const hint = lock(g, item, i),
              selected = p.outfit[item] === i
            const col = item === 'Hat' || item === 'Character' ? null : palette[item][i]
            return (
              <button
                key={v}
                aria-pressed={selected}
                aria-label={v + (hint ? ' · ' + hint : '')}
                onClick={() => {
                  note(hint)
                  if (!hint) p.wear(g, item, i)
                }}
              >
                {!!col && <i style={{ background: hex(col) }} />}
                {v}
                {hint ? <LockKeyhole /> : selected ? <Check /> : null}
              </button>
            )
          })}
        </div>
        <p aria-live="polite">{hint || 'Meet neighbours and win games to unlock outfits.'}</p>
        <button className="primary" onClick={close}>
          <Check />
          Wear this outfit
        </button>
      </section>
    </div>
  )
}
type XY = [number, number]
function soundGlass(g: Game) {
  if (!g.muted) g.sound()
}
export function GlobeTouch({ g }: { g: Game }) {
  const scene = useRef<HTMLButtonElement>(null)
  const [ring, ripple] = useState<XY | null>(null)
  const fingers = useRef(new Map<number, XY>()).current
  const drag = useRef(false)
  const pinch = () => {
    const [a, b] = fingers.values()
    return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0
  }
  const anchor = useRef<XY>([0, 0])
  useEffect(() => {
    const el = scene.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      g.glass.magnify(Math.exp(-0.0015 * e.deltaY))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    const cancel = () => {
      fingers.clear()
      drag.current = false
      g.glass.hold = false
      tapped.current = [0, -500, -500]
    }
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
      cancel()
    }
  }, [g])
  const tapped = useRef([0, -500, -500])
  function end(e: PointerEvent<HTMLButtonElement>) {
    if (!fingers.delete(e.pointerId)) return
    g.glass.hold = !!fingers.size
    if (!drag.current && e.type === 'pointerup') {
      const r = e.currentTarget.getBoundingClientRect()
      const [t, x, y] = tapped.current
      if (e.timeStamp - t < 345 && Math.hypot(x - e.clientX, y - e.clientY) < 38) {
        const d = Math.min(innerWidth * 0.87, innerHeight * 0.59) * g.glass.zoom
        g.glass.focus((e.clientX - innerWidth / 2) / d, (e.clientY - innerHeight * 0.51) / d)
        tapped.current = [0, -500, -500]
      } else tapped.current = [e.timeStamp, e.clientX, e.clientY]
      ripple([e.clientX - r.left, e.clientY - r.top])
      g.audio.cue('pipNote', undefined, Math.floor(Math.random() * 6))
    }
  }
  return (
    <button
      ref={scene}
      className="touchGlobe"
      aria-label="Touch the snow globe"
      aria-description="Drag to turn, swipe back and forth to shake, pinch to zoom. Press Enter to shake."
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          soundGlass(g)
          g.kingdom.shake()
        }
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        soundGlass(g)
        e.currentTarget.setPointerCapture(e.pointerId)
        const a: XY = [e.clientX, e.clientY]
        if (!fingers.size) {
          anchor.current = a
          drag.current = false
        } else drag.current = true
        fingers.set(e.pointerId, a)
        g.glass.hold = true
        g.glass.spin = 0
      }}
      onPointerMove={(e) => {
        const a = fingers.get(e.pointerId)
        if (!a) return
        if (!drag.current && Math.hypot(e.clientX - anchor.current[0], e.clientY - anchor.current[1]) > 5) {
          drag.current = true
          if (fingers.size === 1 && !g.muted) g.audio.cue('pipNote', undefined, e.clientX < anchor.current[0] ? 2 : 4)
        }
        const before = pinch()
        fingers.set(e.pointerId, [e.clientX, e.clientY])
        if (fingers.size >= 2) {
          if (before > 13 && pinch() > 13) g.glass.magnify(pinch() / before)
        } else if (drag.current)
          g.glass.drag(g, e.clientX - a[0], e.clientY - a[1], e.timeStamp, e.currentTarget.clientWidth)
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      {ring && (
        <i
          key={ring.join()}
          className="tapGlass"
          style={{ left: ring[0], top: ring[1] }}
          onAnimationEnd={() => ripple(null)}
        />
      )}
    </button>
  )
}
export function GlassBar({ g, waiting }: { g: Game; waiting: boolean }) {
  const [closet, open] = useState(false)
  const [shaking, setShaking] = useState(false)
  return (
    <>
      <div className="glassShelf">
        <MotionSwitch g={g} compact/>
        {waiting ? (
          <button className="winterListen globeSpeaker" onClick={() => g.sound()}>
            <span aria-hidden="true">♫</span>Tap to bring the magic to life
          </button>
        ) : <span className="glassTip">Drag to orbit · Double-tap to focus</span>}
        <div
          className="snowTools"
          role="group"
          aria-label="Snow globe controls"
          onPointerMove={(e) => {
            if (g.reduced || e.pointerType !== 'mouse') return
            const bar = e.currentTarget,
              box = bar.getBoundingClientRect()
            bar.style.setProperty('--glint-x', e.clientX - box.left + 'px')
            bar.style.setProperty('--glint-y', e.clientY - box.top + 'px')
          }}
          onPointerLeave={(e) => {
            e.currentTarget.style.removeProperty('--glint-x')
            e.currentTarget.style.removeProperty('--glint-y')
          }}
        >
          <button aria-label="Zoom out of globe" title="Zoom out" onClick={() => g.glass.magnify(0.82)}>
            <Minus />
          </button>
          <button
            className={'shakeGlass' + (shaking ? ' shaking' : '')}
            onAnimationEnd={() => setShaking(false)}
            onClick={() => {
              soundGlass(g)
              if (!g.reduced) setShaking(true)
              g.kingdom.shake()
            }}
          >
            <Snowflake />
            Shake
          </button>
          <button aria-label="Zoom into globe" title="Zoom in" onClick={() => g.glass.magnify(1.22)}>
            <Plus />
          </button>
          <span className="toolSeam" aria-hidden="true" />
          <button
            aria-label="Reset globe view"
            title="Reset globe view"
            onClick={() => (g.reduced ? g.glass.reset() : g.glass.recenter())}
          >
            <RotateCcw />
          </button>
          <button aria-label="Winter wardrobe" title="Winter wardrobe" onClick={() => open(true)}>
            <Shirt />
            Outfit
          </button>
        </div>
      </div>
      {closet && <Closet g={g} close={() => open(false)} />}
    </>
  )
}
const modes = [Eye, Footprints, Orbit, SwitchCamera]
export function Viewfinder({ g }: { g: Game }) {
  const [closet, open] = useState(false)
  const [menu, expand] = useState(false)
  const [message, status] = useState('')
  const p = g.player
  const [share, canShare] = useState(false)
  useEffect(() => canShare(!!navigator.share && !!navigator.canShare), [])
  async function send() {
    try {
      const data = atob(p.photo.split(',')[1])
      const bytes = new Uint8Array(data.length)
      for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i)
      const files = [new File([bytes], 'Christmas-Kingdom.png', { type: 'image/png' })]
      if (!navigator.canShare({ files })) {
        status('Use Save photo on this device.')
        return
      }
      await navigator.share({ files, title: 'Christmas in the snow globe' })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') status('Hold the image to save it on this device.')
    }
  }
  const enabled = p.allowed(g) && !g.book && !g.chat && !g.panel && !g.reading && !g.lesson
  useEffect(() => {
    if (!enabled) {
      expand(false)
      open(false)
    }
  }, [enabled])
  if (!enabled) return null
  return (
    <>
      <div className={'lensControls' + (menu ? ' expanded' : '')}>
        <button
          className="pill lensToggle"
          aria-label={menu ? 'Close camera controls' : 'Camera and character'}
          aria-expanded={menu}
          onClick={() => expand(!menu)}
        >
          {menu ? <X /> : <Camera />}
          <span>{menu ? 'Close' : p.view ? views[p.view] : g.visit.active ? 'Photo' : 'View'}</span>
        </button>
        {menu && (
          <div className="finderTools">
            <div className="modeGrid">
              {views.map((name, i) => {
                const Lens = modes[i]
                return (
                  <button
                    key={name}
                    aria-pressed={p.view === i}
                    onClick={() => {
                      p.switch(g, i)
                      expand(false)
                    }}
                  >
                    <Lens />
                    {i === 0 ? 'First person' : name}
                  </button>
                )
              })}
            </div>
            <div className="frameTools">
              <button aria-label="Zoom out" onClick={() => p.magnify(1 / 1.21)}>
                <Minus />
              </button>
              <button aria-label="Centre camera" onClick={() => p.switch(g, p.view)}>
                <RotateCcw />
              </button>
              <button aria-label="Zoom in" onClick={() => p.magnify(1.21)}>
                <Plus />
              </button>
              <button aria-label="Winter wardrobe" title="Winter wardrobe" onClick={() => open(true)}>
                <Shirt />
              </button>
            </div>
            <div className="photoTools">
              {p.view !== 0 && (
                <button
                  aria-label="Change pose"
                  title="Cycle poses"
                  onClick={() => {
                    p.pose = (p.pose + 1) % poses.length
                    g.notify()
                  }}
                >
                  <Smile />
                  {poses[p.pose]}
                </button>
              )}
              <button
                onClick={() => {
                  p.capture = true
                  p.error = ''
                  status('')
                }}
              >
                <Camera />
                Take photo
              </button>
            </div>
            {p.error && <p>{p.error}</p>}
          </div>
        )}
      </div>
      {closet && <Closet g={g} close={() => open(false)} />}
      {p.photo && (
        <div className="velvetCurtain">
          <section className="souvenirPhoto" role="dialog" aria-label="Your photo">
            <img src={p.photo} alt="Your Christmas Kingdom snapshot" />
            <div>
              <a className="primary" download="Christmas-Kingdom.png" href={p.photo}>
                <Download />
                Save photo
              </a>
              {share && (
                <button className="circle" onClick={send} aria-label="Share photo">
                  <Share2 />
                </button>
              )}
              <button
                className="circle"
                aria-label="Close photo"
                onClick={() => {
                  p.photo = ''
                  g.notify()
                }}
              >
                <X />
              </button>
            </div>
            {message && <p>{message}</p>}
          </section>
        </div>
      )}
    </>
  )
}
