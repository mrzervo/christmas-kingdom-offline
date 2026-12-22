import { useEffect, useRef, useState } from 'react'
import { X, Images, Star, BookHeart, Check, ChevronLeft, ChevronRight, Trash2, PenLine } from 'lucide-react'
import type { Game } from './game.ts'
import { tr } from './i18n.ts'
import { position, featured } from './memories.ts'
import a from './painted/memory0.webp'
import b from './painted/memory1.webp'
import c from './painted/memory2.webp'
const originals = [a, b, c].map((src, i) => ({
  src,
  x: 50,
  y: 50,
  caption: ['Our first snowfall', 'Snowbell Express', 'Christmas Eve'][i],
}))
export function MemoryBook({ g }: { g: Game }) {
  const k = g.kingdom,
    s = k.state
  const photos = g.wish.photos?.length ? g.wish.photos : originals
  const custom = photos !== originals
  const [idx, go] = useState(Math.min(photos.length - 1, custom ? g.wish.cover || 0 : s.photo - 1))
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null)
  const [tick, set] = useState(s.phase)
  const [dismissed, put] = useState(false)
  const showIndex = k.auto && custom && tick > 8.91 ? g.wish.favourite || 0 : idx
  const photo = photos[showIndex] || photos[0]
  const step = (n: number) => {
    g.audio.cue('paper')
    go((idx + n + photos.length) % photos.length)
  }
  const close = () => {
    s.photo = 0
    g.notify()
    put(true)
  }
  useEffect(() => {
    if (!k.auto) return
    let id = 0,
      last = -1
    const refresh = () => {
      if (Math.abs(last - s.phase) > 0.045) {
        last = s.phase
        set(last)
      }
      id = requestAnimationFrame(refresh)
    }
    refresh()
    return () => cancelAnimationFrame(id)
  }, [k, s])
  if (dismissed || (k.auto && tick > 11.87)) return null
  const send = k.auto && tick > 10.32
  return (
    <aside
      aria-label="Cottage photo album"
      className={'firesideAlbum' + (send ? ' sent' : '') + (k.auto ? ' touring' : '')}
    >
      <div
        className="leather"
        onPointerDown={(e) => {
          if (k.auto || photos.length < 2) return
          e.currentTarget.setPointerCapture(e.pointerId)
          swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        }}
        onPointerCancel={() => {
          swipe.current = null
        }}
        onPointerUp={(e) => {
          const down = swipe.current
          if (!down || down.id !== e.pointerId) return
          swipe.current = null
          const dx = e.clientX - down.x
          if (Math.abs(dx) > Math.max(38, 1.6 * Math.abs(e.clientY - down.y))) step(dx < 0 ? 1 : -1)
        }}
      >
        <div className="bookPage" key={showIndex}>
          <small>
            <bdi translate="no">{g.wish.to.trim() || tr('Merry Christmas!')}</bdi>
          </small>
          <img
            draggable={false}
            alt={photo.caption}
            src={photo.src}
            style={{ objectPosition: position(photo) }}
          />
          <em translate="no">
            {custom ? photo.caption || tr('A Christmas to remember') : tr(photo.caption)}
          </em>
        </div>
      </div>
      {!k.auto && (
        <nav>
          <button aria-label="Previous photo" onClick={() => step(-1)} disabled={photos.length < 2}>
            <ChevronLeft />
          </button>
          <span>
            {idx + 1} / {photos.length}
          </span>
          <button aria-label="Next photo" onClick={() => step(1)} disabled={photos.length < 2}>
            <ChevronRight />
          </button>
          <button aria-label="Put away photo" onClick={close}>
            <X />
          </button>
        </nav>
      )}
      {send && (
        <span className="flyingCharm">
          <img
            src={(featured(g.wish) || photo).src}
            style={{ objectPosition: position(featured(g.wish) || photo) }}
            alt=""
          />
        </span>
      )}
    </aside>
  )
}
