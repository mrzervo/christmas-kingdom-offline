import { GameSymbol } from './GameSymbol.tsx'
import { type PointerEvent, type CSSProperties, useRef, useEffect } from 'react'
import { language } from './i18n.ts'
import { lessons } from './wishes.ts'
import { Check, Hand, ArrowUp } from 'lucide-react'
import { clamp } from './layout.ts'
import { friends } from './kingdom.ts'
import { ribbons } from './eve.ts'
import { dyes, names, type Round, type Point } from './challenges.ts'
import { notes, engravings } from './hands.ts'
import './hands.css'

type Props = { r: Round }
const at = ([x, y]: Point, dy = 0): CSSProperties => ({
  left: x * 100 + '%',
  top: 'calc(' + y * 100 + '% + ' + dy + 'vmin)',
})
const stage = (r: Round) => {
  const h = r.hands
  if (language() !== 'en') {
    if (h.celebrating) return 'Lovely work!'
    if (r.id === 'factory') return lessons.factory.steps[Math.max(0, Math.min(2, r.phase - 1))]
    if (r.id === 'stable') return lessons.stable.steps[Math.min(r.count, 2)]
    return r.config.tip
  }
  if (h.celebrating)
    return r.id === 'stable'
      ? friends[r.g.kingdom.deer] + ' will lead the sleigh!'
      : r.id === 'factory'
        ? 'One last bow for Maisie…'
        : 'Gran’s melody!'
  if (h.occupied) return 'Tying the bow…'
  if (r.flash) return r.flash
  if (r.id === 'chimes') return 'Tap the ice when it glows gold'
  if (r.id === 'tree') return h.hover ? 'Release to hang' : 'Drag the bauble to its matching hook'
  if (r.id === 'stable') {
    if (!r.count)
      return h.cursor ? 'Bring the carrot to a red nose' : 'Drag the carrot to any reindeer’s nose'
    if (r.count === 1) return 'Brush ' + friends[r.g.kingdom.deer] + '’s coat back and forth'
    return h.hover ? 'Hold still for the clasp…' : 'Hold the bell on the collar until it rings'
  }
  const [toy, paint, ribbon] = r.ticket
  return [
    'Drag the ' + ['bear’s body', 'engine’s wheels', 'drum shell'][toy] + ' to the stand',
    'Add the ' + ['bear’s head', 'boiler', 'drumsticks'][toy],
    h.dipped < 0
      ? 'Dip into ' + dyes[paint] + ' paint and brush the toy'
      : 'Brush back and forth over the toy',
    'Drag the ' + ribbons[ribbon] + ' ribbon onto the toy',
  ][r.phase]
}
export function Prompt({ r }: Props) {
  const [toy, paint, ribbon] = r.ticket
  const showOrder = r.id === 'factory' && !r.hands.occupied && !r.done
  return (
    <div className="a-hint hand-cue" aria-live="polite">
      {showOrder && (
        <small>
          {names[toy]} · {dyes[paint]} paint · {ribbons[ribbon]} ribbon
        </small>
      )}
      {stage(r)}
    </div>
  )
}
function Place({ r }: Props) {
  const h = r.hands
  const part = h.cursor || h.dock[0]
  if (!part || !h.ready || r.done || h.occupied) return null
  if (r.id === 'factory') {
    const words = r.phase === 2 ? dyes : r.phase === 3 ? ribbons : names
    return (
      <>
        {h.dock.map((slot, i) => (
          <span
            className={'hand-word tag' + (h.picked === i || h.dipped === i ? ' warm' : '')}
            style={at(slot, 11.2)}
            key={i}
          >
            {words[i]}
          </span>
        ))}
        {r.phase === 0 ? (
          <i className={'rest' + (h.hover ? ' glow' : '')} style={at(h.target)} />
        ) : r.phase === 1 ? (
          <i className={'join' + (h.hover ? ' glow' : '')} style={at(h.target)}>
            <ArrowUp />
          </i>
        ) : null}
        {r.phase === 2 && <Meter value={h.paint} text="Paint" point={h.target} />}
      </>
    )
  }
  if (r.id === 'chimes')
    return (
      <>
        {h.stations.map(([x, y], i) => {
          const last = h.bellEnds[i][1],
            time = r.beatIn,
            spot = r.pitch === i && time < 1.25,
            lit = spot && time < 0.46
          return (
            <div key={i}>
              <i
                className={'ice-line' + (spot ? ' next' : '') + (lit ? ' strike' : '')}
                style={{ ...at([x, y]), height: (last - y) * 100 + '%' }}
              />
              {spot && <i className="ice-drop" style={at([x, y + (last - y) * clamp(1 - time / 1.25)])} />}
              <b className={'hand-word key-name' + (lit ? ' warm' : '')} style={at([x, last], 5.4)}>
                {notes[i]}
              </b>
            </div>
          )
        })}
      </>
    )
  if (r.id === 'stable') {
    if (r.count === 0)
      return (
        <>
          {h.noses.map((p, i) => (
            <b
              className={'hand-word pet-name' + (r.g.kingdom.deer === i ? ' warm' : '')}
              key={i}
              style={at(
                [clamp(p[0], 0.127 * h.xUnit, 1 - 0.127 * h.xUnit), p[1]],
                i === r.g.kingdom.deer ? -27 : -19,
              )}
            >
              {friends[i]}
            </b>
          ))}
          {h.cursor && (
            <i
              className={'join' + (h.hover ? ' glow' : '')}
              style={at(h.noses[h.offer(h.cursor)] || h.target)}
            />
          )}
          {!h.cursor && (
            <i className="pickup" style={at(part, -15.6)}>
              <ArrowUp />
            </i>
          )}
        </>
      )
    if (r.count === 1)
      return (
        <>
          {!h.cursor && (
            <i className="stroke" style={at(h.coat)}>
              <Hand />
            </i>
          )}
          <Meter value={r.progress} point={h.coat} text="Grooming" />
        </>
      )
    return <i className={'join clasp' + (r.baking > 0.7 ? ' glow' : '')} style={at(h.buckle)} />
  }
  return (
    <>
      {h.stations.map((site, i) => {
        const placed = i < r.count
        return (
          <span
            key={i}
            style={at(site)}
            className={placed ? 'engraved' : 'hook' + (h.hover && r.count === i ? ' glow' : '')}
          >
            <GameSymbol mark={engravings[i]} />
          </span>
        )
      })}
      <span className="engraved on-loose" style={at(part)}>
        <GameSymbol mark={engravings[r.count]} />
      </span>
      {!h.cursor && (
        <i className="pickup" style={at(part, -14)}>
          <ArrowUp />
        </i>
      )}
    </>
  )
}
function Meter({ value, text, point }: { value: number; text: string; point: Point }) {
  return (
    <span
      className="hand-progress"
      role="progressbar"
      aria-valuenow={Math.round(value * 100)}
      aria-label={text}
      style={at([0.5, point[1]], 14)}
    >
      <i style={{ width: 100 * value + '%' }} />
    </span>
  )
}
type Touch = PointerEvent<HTMLDivElement>
function local(e: Touch): Point {
  const box = e.currentTarget.getBoundingClientRect()
  return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height]
}
export function HandsView({ r }: Props) {
  const h = r.hands,
    pointer = useRef<number | null>(null)
  useEffect(() => {
    const reset = () => {
      pointer.current = null
      h.cancel()
    }
    window.addEventListener('blur', reset)
    return () => {
      reset()
      window.removeEventListener('blur', reset)
    }
  }, [h])
  const abort = (e: Touch) => {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    h.cancel()
  }
  const start = (e: Touch) => {
    if (!e.isPrimary || e.button !== 0 || h.locked || pointer.current !== null) return
    e.preventDefault()
    pointer.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    h.down(local(e))
  }
  const move = (e: Touch) => {
    if (pointer.current === e.pointerId) h.move(local(e))
  }
  const end = (e: Touch) => {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    h.release(local(e))
  }
  const alive = r.g.time - h.sparkAt
  return (
    <div
      className={'direct-play' + (h.gripping ? ' gripping' : '')}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={abort}
      onLostPointerCapture={abort}
      onContextMenu={(e) => e.preventDefault()}
      role="group"
      aria-label={r.config.lesson}
    >
      <Place r={r} />
      {alive < 0.81 && (
        <div className="hands-spark" key={h.sparkAt} style={at(h.sparkPoint)}>
          {h.word || <Check />}
          {Array.from({ length: 10 }, (_, i) => (
            <i
              key={i}
              style={{ '--turn': i * 36 + 'deg', '--rise': (i % 2 ? 8 : 13) + 'vmin' } as CSSProperties}
            />
          ))}
        </div>
      )}
    </div>
  )
}
