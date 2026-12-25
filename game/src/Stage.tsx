import { bindSnowMotion } from './snowMotion.ts'
import React, { useEffect, useState, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Preload } from '@react-three/drei'
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as T from 'three'
import type { Game } from './game.ts'
import { buildWorld } from './scene.ts'
import { bindInput } from './controls.ts'
import { prepare, paintedWorld } from './paintedWorld.ts'
import { mantel } from './hearth.ts'
const caps = [0.8, 1.16, 1.72]
// Preserve the director's elapsed-time clock. Only schedule fewer scene renders when
// it is safe to do so. DOM controls, letter animations and audio have independent clocks.
function cadence(g: Game) {
  if (g.ready !== 1) return 30
  if (g.frozen) return 5
  if (g.delivering && g.delivery.time > 22) return 10
  if (g.low) return 30
  if (
    g.mode === 'globe' &&
    !g.glass.hold &&
    Math.abs(g.glass.spin) < 0.045 &&
    !g.glass.returning &&
    g.time - g.kingdom.stormAt > 5
  )
    return 30
  return 60
}
function run(
  g: Game,
  c: T.PerspectiveCamera,
  el: HTMLCanvasElement,
  paint: (w: number, h: number, dpr: number) => void,
) {
  let id = 0,
    t0 = 0,
    sample = 0,
    n = 0,
    poor = 0,
    good = 0,
    next = 0,
    previous = 0,
    wasFrozen = false
  function loop(t: number) {
    id = requestAnimationFrame(loop)
    if (document.hidden) return
    const hz = cadence(g)
    const changed = hz !== previous || g.resetClock || g.frozen !== wasFrozen
    if (!changed && t < next - 0.7) return
    const ms = t - t0
    const interval = 1000 / hz
    // Use an accumulated deadline so a 90 Hz screen can still reach 60 fps.
    // Drop accumulated debt from late frames instead of trying to catch up.
    next = (changed || t - next > interval - 0.7 ? t : next) + interval
    const waking = wasFrozen && !g.frozen
    previous = hz
    wasFrozen = g.frozen
    t0 = t
    if (changed) sample = n = poor = good = 0
    if (!changed && ms < 3000 && ms > 1 && g.ready === 1 && !g.frozen && !g.reading && (hz === 60 || g.low)) {
      sample += ms
      n++
      if (sample >= 1900) {
        g.fps = Math.round((10000 * n) / sample) / 10
        const bad = g.fps < (g.low ? 23 : 39)
        poor = bad ? poor + 1 : 0
        good = !bad && g.fps > 55 ? good + 1 : 0
        if ((poor >= 2 && g.quality > 0) || (good >= 4 && g.quality < 2 && innerWidth > 700)) {
          g.quality += poor ? -1 : 1
          good = poor = 0
          g.notify()
        }
        sample = n = 0
      }
    }
    const w = el.clientWidth || innerWidth,
      h = el.clientHeight || innerHeight
    const dpr = Math.min(devicePixelRatio, caps[g.low ? 0 : g.quality], Math.sqrt(2500000 / (w * h)))
    // Keep tour cues on elapsed time through long frames. Physics uses small steps.
    const delta =
      g.resetClock || waking || g.frozen || !g.ready || ms === t
        ? 0
        : Math.min(ms * 0.001, g.mode === 'tour' || g.explore.ending ? 5 : 0.21)
    const steps = g.frozen ? 1 : Math.max(1, Math.ceil(delta / 0.07))
    for (let i = 0; i < steps; i++) g.step(delta / steps, c, w / h)
    paint(w, h, dpr)
    g.testDrive.draws++
    g.player.saveFrame(g, el)
    const warm = el.parentElement?.closest('main') as HTMLElement | null
    if (warm) {
      const age = g.time - g.kingdom.sparkAt
      warm.style.setProperty('--spark', String(Math.max(0, Math.min(1, age * 4, (3.85 - age) * 1.77))))
      warm.style.setProperty('--crossing', String(Math.max(g.visit.veil, g.santa.veil)))
      warm.classList.toggle('warm', g.warmth > 0.001)
      warm.style.setProperty('--cocoa', String(g.warmth))
      warm.style.setProperty(
        '--ice',
        String(
          !g.kingdom.auto && g.entry > 0 && g.entry < 1
            ? Math.exp(-Math.pow((g.entry - 0.85) * 20, 2)) * 0.29
            : 0,
        ),
      )
    }
  }
  id = requestAnimationFrame(loop)
  const remove = bindInput(el, g, c)
  return () => {
    cancelAnimationFrame(id)
    remove()
  }
}
type Props = { g: Game; c: T.PerspectiveCamera }
function Live({ g, c }: Props) {
  const world = useMemo(() => buildWorld(g), [g]),
    { gl, advance, setDpr, scene } = useThree()
  const [post, toggle] = useState(false)
  useEffect(() => {
    let cancelled = false,
      dpr = 0,
      previousPost = false
    gl.transmissionResolutionScale = 0.46
    gl.toneMappingExposure = 1.05
    scene.fog = new T.FogExp2(0x284766, 0.0)
    g.ready = 0.62
    g.notify()
    const done = () => {
      if (!cancelled) {
        g.ready = 1
        g.notify()
      }
    }
    gl.compileAsync(scene, c)
      .catch(() => {
        if (!cancelled) gl.domElement.dispatchEvent(new Event('webglcontextlost'))
      })
      .then(() => {
        if (!cancelled) {
          g.ready = 0.9
          g.notify()
          requestAnimationFrame(() => requestAnimationFrame(done))
        }
      })
    const stop = run(g, c, gl.domElement, (w, h, ratio) => {
      if (ratio !== dpr) {
        setDpr(ratio)
        dpr = ratio
      }
      const hi = g.quality === 2 && !g.low
      gl.shadowMap.enabled = hi
      const bloom = hi && g.entry === 1 && !g.visit.outside
      if (previousPost !== bloom) {
        previousPost = bloom
        toggle(bloom)
      }
      ;(scene.fog as T.FogExp2).density = g.visit.outside ? 0 : g.entry * 0.018
      world.update(c)
      advance(performance.now() * 0.001)
    })
    return () => {
      cancelled = true
      stop()
      world.dispose()
    }
  }, [world])
  useFrame(() => {}, -1)
  return (
    <>
      <primitive object={world.root} />
      <Preload />
      {post && (
        <EffectComposer multisampling={0}>
          <Bloom
            luminanceThreshold={0.94}
            luminanceSmoothing={0.3}
            intensity={0.42}
            mipmapBlur
            radius={0.46}
          />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  )
}
function Painted({ g, c }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let stop: (() => void) | undefined, release: (() => void) | undefined
    const ac = new AbortController()
    prepare(g, ac.signal)
      .then((image) => {
        if (ac.signal.aborted) return
        const canvas = ref.current!,
          world = paintedWorld(canvas, g, image)
        release = world.dispose
        stop = run(g, c, canvas, (w, h, r) => {
          const scale =
            g.mode === 'globe'
              ? Math.min(g.low ? 0.9 : 1.4, devicePixelRatio, Math.sqrt(2500000 / (w * h)))
              : Math.min(
                  r,
                  Math.sqrt(
                    (g.quality === 0 ? (g.fps > 0 && g.fps < 15 ? 210000 : 410000) : 1024000) / (w * h),
                  ),
                )
          const x = Math.round(w * scale),
            y = Math.round(h * scale)
          if (canvas.width !== x || canvas.height !== y) {
            canvas.width = x
            canvas.height = y
          }
          world.draw(c)
          if (g.ready !== 1) {
            g.ready = 1
            g.notify()
          }
        })
      })
      .catch(() => {
        if (ac.signal.aborted) return
        g.retryLoad = () => {
          g.retryLoad = undefined
          g.ready = 0.08
          g.resetClock = true
          g.notify()
          retry((n) => n + 1)
        }
        g.notify()
      })
    return () => {
      ac.abort()
      g.retryLoad = undefined
      stop?.()
      release?.()
    }
  }, [g, c, attempt])
  return <canvas ref={ref} aria-label="Christmas village in illustrated mode" className="painted" />
}
class Safe extends React.Component<
  React.PropsWithChildren<{ fallback: React.ReactNode; onError: () => void }>,
  { lost: boolean }
> {
  state = { lost: false }
  static getDerivedStateFromError() {
    return { lost: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.lost ? this.props.fallback : this.props.children
  }
}
export default function Stage({ g, c }: Props) {
  // All rendered visits share one subscription, including shortened rides.
  useEffect(() => bindSnowMotion(g, c), [g, c, g.kingdom.motion, g.reduced])
  const backdrop = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = backdrop.current!,
      ctx = canvas.getContext('2d')!
    function draw() {
      const d = Math.min(devicePixelRatio, 1.55, Math.sqrt(2500000 / (innerWidth * innerHeight)))
      const width = Math.round(innerWidth * d),
        height = Math.round(innerHeight * d)
      if (!width || !height || (canvas.width === width && canvas.height === height && canvas.dataset.drawn))
        return
      canvas.dataset.drawn = '1'
      canvas.width = width
      canvas.height = height
      mantel(ctx, canvas.width, canvas.height)
    }
    draw()
    window.addEventListener('resize', draw)
    return () => window.removeEventListener('resize', draw)
  }, [])
  const lose = () => {
    g.webgl = false
    g.ready = 0.1
    g.notify()
  }
  return (
    <>
      <canvas className="mantel" ref={backdrop} aria-hidden="true" />
      <div className="stage">
        {g.webgl ? (
          <Safe fallback={<Painted g={g} c={c} />} onError={lose}>
            <Canvas
              camera={c}
              frameloop="never"
              gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
              shadows="soft"
              onCreated={({ gl }) => {
                gl.domElement.setAttribute('aria-label', 'Snow globe village')
                gl.domElement.addEventListener('webglcontextlost', lose, { once: true })
              }}
            >
              <Live g={g} c={c} />
            </Canvas>
          </Safe>
        ) : (
          <Painted g={g} c={c} />
        )}
      </div>
      <div className="lens" />
      <div className="crossing" />
    </>
  )
}
