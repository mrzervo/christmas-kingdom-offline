import { replayLights } from './finale.ts'
import { LetterLink } from './WinterWelcome.tsx'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Play,
  Pause,
  SkipForward,
  ZoomIn,
  ZoomOut,
  X,
  RotateCcw,
} from 'lucide-react'
import type { Game } from './game.ts'
import { afterVisibleTime } from './pageClock.ts'
import { tr } from './i18n.ts'
import { letter } from './url.ts'
import { featured, position } from './memories.ts'
import { letterImages, stamps } from './postArt.ts'
import { sheetAt, settleAt } from './delivery.ts'
import DeliveryPaint from './DeliveryPaint.tsx'

async function picture(src?: string) {
  if (!src) return
  const photo = new Image()
  photo.src = src
  try {
    await photo.decode()
    return photo
  } catch {
    return undefined
  }
}

type Pages = ReturnType<typeof letterImages>
function Fold({ image }: { image: HTMLCanvasElement }) {
  const el = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const panels = el.current!.querySelectorAll('canvas')
    panels.forEach((canvas, i) => {
      const a = Math.round((i * image.height) / 3),
        b = Math.round(((i + 1) * image.height) / 3)
      canvas.width = image.width
      canvas.height = b - a
      canvas.getContext('2d')!.drawImage(image, 0, a, image.width, b - a, 0, 0, image.width, b - a)
    })
    return () =>
      panels.forEach((canvas) => {
        canvas.width = 1
      })
  }, [image])
  return (
    <span className="vellum" ref={el} aria-hidden="true">
      <canvas />
      <canvas />
      <canvas />
    </span>
  )
}

function Reader({ g, pages }: { g: Game; pages: Pages }) {
  const [page, show] = useState(0),
    [automatic, play] = useState(g.finalRead && !g.reduced)
  const [large, zoom] = useState(false)
  const [turned, turn] = useState(false)
  const [image, paint] = useState(() => pages.render(0))
  const scroll = useRef<HTMLDivElement>(null)
  const press = useRef<[number, number]>([0, 0])
  const last = page === pages.length - 1
  const go = (n: number, manual = true) => {
    if (manual) play(false)
    if (n < 0 || n >= pages.length) return
    turn(true)
    g.audio.cue('paper')
    scroll.current?.scrollTo(0, 0)
    paint(pages.render(n))
    show(n)
  }
  useEffect(() => {
    if (!automatic || last) return
    const seconds = Math.max(14, Math.min(28, 6 + (0.077 * letter(g.wish).length) / (pages.length - 1)))
    return afterVisibleTime(seconds * 1000, () => go(page + 1, false))
  }, [page, automatic])
  const save = () => {
    play(false)
    const a = document.createElement('a')
    a.href = image.toDataURL('image/png')
    a.download = last ? 'Christmas_keepsakes.png' : 'Christmas_letter_' + (page + 1) + '.png'
    document.body.appendChild(a)
    a.click()
    a.remove()
  }
  const magnify = () => {
    play(false)
    zoom(!large)
    turn(true)
    scroll.current?.scrollTo(0, 0)
  }
  const flip = (e: React.PointerEvent) => {
    const dx = e.clientX - press.current[0],
      dy = e.clientY - press.current[1]
    if (!large && Math.abs(dx) > Math.max(44, 2 * Math.abs(dy))) go(page + (dx < 0 ? 1 : -1))
  }
  return (
    <div
      className={
        'stationery' + (large ? ' enlarged' : '') + (turned ? ' turned' : '') + (g.finalRead ? ' finish' : '')
      }
    >
      <div className="paperScroll" ref={scroll}>
        <div
          className="postPage"
          key={page}
          onPointerDown={(e) => {
            press.current = [e.clientX, e.clientY]
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerUp={flip}
        >
          <Fold image={image} />
          <span className="sr-only" translate="no">
            {last
              ? [
                  tr('Christmas keepsakes'),
                  featured(g.wish)?.caption,
                  ...stamps(g).map((x) => tr(x[0])),
                ].join('. ')
              : letter({
                  ...g.wish,
                  from: g.wish.from || (!g.wish.ink && !g.wish.msg.trim() ? tr('Santa') : ''),
                })}
          </span>
        </div>
      </div>
      <footer className="deskTools">
        <nav>
          <button aria-label="Previous page" disabled={!page} onClick={() => go(page - 1)}>
            <ChevronLeft />
          </button>
          <span aria-live="polite">
            {page + 1} / {pages.length}
          </span>
          <button aria-label="Next page" disabled={last} onClick={() => go(page + 1)}>
            <ChevronRight />
          </button>
          {last ? (
            <button aria-label="Read letter again" title="Read letter again" onClick={() => go(0)}>
              <RotateCcw />
            </button>
          ) : (
            <button aria-label={automatic ? 'Pause pages' : 'Play pages'} onClick={() => play(!automatic)}>
              {automatic ? <Pause /> : <Play />}
            </button>
          )}
          <button aria-label={large ? 'Zoom out' : 'Zoom in'} onClick={magnify}>
            {large ? <ZoomOut /> : <ZoomIn />}
          </button>
          <button aria-label="Save this page" title="Save this page" onClick={save}>
            <Download />
          </button>
        </nav>
        <div className="finalActions">
          {g.finalRead && <button className="replayLights" onClick={() => replayLights(g)}>Replay the magic</button>}
          {g.finalRead ? (
            <div className="mailChoice">
              <button onClick={() => g.explore.finish(false)}>Continue playing</button>
              <button onClick={() => g.explore.finish(true)}>Return to globe</button>
            </div>
          ) : (
            <button onClick={() => g.closeLetter()}>
              {g.mode === 'globe' ? 'Back to the globe' : 'Return to the village'}
            </button>
          )}
          <LetterLink place={g.finalRead ? 'finale' : 'letter'} />
        </div>
      </footer>
    </div>
  )
}
export default function Greeting({ g }: { g: Game }) {
  const [pages, prepare] = useState<Pages>()
  const started = useRef(0)
  const time = useCallback(
    () =>
      g.reduced
        ? settleAt
        : g.finalRead
          ? g.delivery.time
          : started.current
            ? 17 + (performance.now() - started.current) * 0.001
            : 16.9,
    [g],
  )
  const phase = () =>
    time() >= settleAt ? 4 : time() >= sheetAt - 0.21 ? 3 : time() >= 18.14 ? 2 : time() >= 17 ? 1 : 0
  const [stage, set] = useState(phase)
  const photo = featured(g.wish)
  useEffect(() => {
    let active = true,
      id = 0,
      last = -1
    Promise.all([
      picture(photo?.src),
      picture(g.wish.ink),
      Promise.allSettled([
        document.fonts.load('400 116px "Great Vibes"'),
        document.fonts.load('italic 500 56px "Cormorant Garamond"'),
        document.fonts.ready,
      ]),
    ]).then(([p, s]) => {
      if (active) prepare(letterImages(g, p, s))
    })
    const tick = () => {
      const n = phase()
      if (n !== last) {
        set(n)
        last = n
      }
      if (n < 4) id = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      active = false
      cancelAnimationFrame(id)
    }
  }, [g])
  const open = () => {
    if (started.current) return
    started.current = performance.now()
    g.sealed = false
    g.audio.cue('seal')
  }
  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Your Christmas letter"
      className={
        'postScene' +
        (stage >= 3 ? ' arrived' : '') +
        (!g.finalRead ? ' draftLetter' : '') +
        (g.delivery.skip ? ' immediate' : '')
      }
    >
      {(!g.webgl || !g.finalRead) && stage < 4 && <DeliveryPaint g={g} time={time} />}
      {photo && stage >= 2 && stage < 4 && !g.delivery.skip && (
        <span className="releasedPhoto">
          <img src={photo.src} style={{ objectPosition: position(photo) }} alt="" />
        </span>
      )}
      {!g.finalRead && (
        <button className="postClose" aria-label="Close letter" onClick={() => g.closeLetter()}>
          <X />
        </button>
      )}
      {!g.finalRead && stage === 0 && (
        <>
          <button className="sealTouch" aria-label="Break the wax seal" onClick={open} />
          <button className="postOpen" onClick={open}>
            Break the seal
          </button>
        </>
      )}
      {g.finalRead && stage < 3 && (
        <div className="letterShortcut">
          <button onClick={() => g.explore.finish(false)}>Continue playing</button>
          <button
            onClick={() => {
              g.delivery.skip = true
              g.audio.cue('paper')
            }}
          >
            Skip to letter <SkipForward />
          </button>
        </div>
      )}
      {stage >= 3 && pages && <Reader g={g} pages={pages} />}
    </section>
  )
}
