import { GameSymbol } from './GameSymbol.tsx'
import { useRef, useState } from 'react'
import type { Round } from './challenges.ts'
import { difficulties, glyphs, stages, directions } from './baubles.ts'
import { Hand, Play, RotateCcw } from 'lucide-react'
import { tr } from './i18n.ts'
export default function BaubleBoard({ r }: { r: Round }) {
  const b = r.fair
  const field = useRef<HTMLDivElement>(null)
  const [drag, dragTo] = useState<{ x: number; y: number } | null>(null)
  const stage = b.stage
  const orb = (i: number) => <span className={'fairGem g' + i}><GameSymbol mark={glyphs[i]} /></span>
  const active = b.stage === 1 ? b.next : b.hits
  const max = b.stage === 1 ? b.pattern.length : b.need
  const start = () => b.start()
  return (
    <section className="fair" aria-label={tr(stages[stage])}>
      {b.waiting ? (
        <div className="fairBrief">
          <div className={'fairSample sample' + stage} aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <i key={i}>{orb(i)}</i>
            ))}
            <Hand />
          </div>
          <p>{directions[stage]}</p>
          {stage === 0 && (
            <div className="fairModes">
              {difficulties.map((l, i) => (
                <button
                  key={l}
                  aria-pressed={b.level === i}
                  onClick={() => {
                    b.level = i
                    r.g.notify()
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          )}
          <button className="startTrial" onClick={start}>
            <Play size={17} />
            {stage === 0 ? 'Start challenge' : 'Next round'} · {stage + 1}/3
          </button>
        </div>
      ) : (
        <>
          <div className="fairTop">
            <strong>{stages[stage]}</strong>
            <span>
              {stage === 1 ? b.hits + 1 + '/2 · ' : ''}
              {active} / {max} · ×{b.multiplier}
            </span>
          </div>
          <div className="fairField" ref={field}>
            {(stage === 0 || stage === 3) &&
              [0, 1, 2].map((i) => {
                const [x, y] = b.point(i),
                  gold = i === b.target
                return (
                  <button
                    key={i}
                    className={'fairFly ' + (gold ? 'catchMe' : 'cracked')}
                    aria-label={gold ? 'Gold bauble' : 'Cracked ornament'}
                    style={{ left: x * 100 + '%', top: y * 100 + '%' }}
                    onPointerDown={(e) => {
                      e.preventDefault()
                      b.hit(i)
                    }}
                    onClick={(e) => {
                      if (!e.detail) b.hit(i)
                    }}
                  >
                    {orb(gold ? 0 : 1)}
                  </button>
                )
              })}
            {stage === 1 && (
              <div className="fairPiano">
                {glyphs.map((symbol, i) => (
                  <button
                    key={symbol}
                    disabled={b.showing}
                    data-bell={i}
                    className={
                      (b.showing ? b.lit === i : b.flash === i && b.elapsed - b.last < 0.27) ? 'ringing' : ''
                    }
                    onClick={() => b.hit(i)}
                  >
                    {orb(i)}
                  </button>
                ))}
                <button className="fairAgain" disabled={b.showing} onClick={() => b.retryPattern()}>
                  <RotateCcw size={15} />
                  Replay pattern
                </button>
              </div>
            )}
            {stage === 2 && (
              <>
                <div className="fairHooks">
                  {b.hookOrder.map((i) => (
                    <button
                      key={i}
                      data-hook={i}
                      style={{
                        transform:
                          'translateY(' + Math.sin(b.elapsed * (1.6 + 0.85 * b.level) + i) * 10 + 'px)',
                      }}
                      aria-label={tr('Hook') + ' ' + glyphs[i]}
                      onClick={() => {
                        if (b.pick >= 0) b.hit(i)
                      }}
                    >
                      <GameSymbol mark={glyphs[i]} />
                    </button>
                  ))}
                </div>
                <button
                  className={'fairLoose ' + (b.pick >= 0 ? 'chosen' : '')}
                  style={
                    drag
                      ? { left: drag.x, top: drag.y }
                      : {
                          left: (0.5 + 0.286 * Math.sin(b.elapsed * (1.45 + 0.39 * b.level))) * 100 + '%',
                          top: '76%',
                        }
                  }
                  onPointerDown={(e) => {
                    b.pick = b.target
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      const q = field.current!.getBoundingClientRect()
                      dragTo({ x: e.clientX - q.left, y: e.clientY - q.top })
                    }
                  }}
                  onPointerUp={(e) => {
                    dragTo(null)
                    const hook = [...field.current!.querySelectorAll<HTMLElement>('[data-hook]')].find(
                      (h) => {
                        const q = h.getBoundingClientRect()
                        return (
                          e.clientX >= q.left - 5 &&
                          e.clientX <= q.right + 5 &&
                          e.clientY > q.top - 16 &&
                          e.clientY < q.bottom + 16
                        )
                      },
                    )
                    if (hook) b.hit(Number(hook.dataset.hook))
                  }}
                  onPointerCancel={() => {
                    dragTo(null)
                    b.pick = -1
                  }}
                  onClick={(e) => {
                    if (!e.detail) b.pick = b.target
                  }}
                >
                  {orb(b.target)}
                </button>
              </>
            )}
            {stage === 3 && (
              <button className="fairBank" onClick={() => b.bank()}>
                Bank points
              </button>
            )}
          </div>
          <div className="fairMeter">
            <i style={{ width: (100 * b.left) / b.duration + '%' }} />
          </div>
        </>
      )}
    </section>
  )
}
