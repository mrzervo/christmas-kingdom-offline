import { useEffect, useRef } from 'react'

const W = 992,
  H = 220
const duration = 4500
// Original pen centre lines in a common, unslanted coordinate system.
// Each exit is the next letter's entrance (baseline 125, join height 105).
const strokes = {
  M: 'M -37 62 C -52 91 -66 46 -21 32 C 5 24 -2 57 -6 80 C -12 106 -13 133 -27 133 C -64 133 -39 95 -20 118 C 5 147 24 33 37 28 C 45 26 40 113 48 126 C 57 107 72 26 84 26 C 101 26 74 125 99 125 Q 110 125 120 105',
  e: 'M 0 105 C 26 104 34 78 20 78 C -2 78 -10 125 12 125 C 24 125 33 115 40 105',
  r: 'M 0 105 C 8 90 13 72 6 75 C -3 82 13 90 25 78 C 16 95 10 125 23 125 Q 32 125 42 105',
  y: 'M 0 105 Q 7 94 10 80 C 7 98 -1 125 11 125 C 26 125 38 90 39 79 C 36 123 37 183 18 183 C -8 183 22 137 59 142 C 116 150 -14 194 -103 170 C -182 149 -124 116 -87 154',
  C: 'M 62 47 C 25 98 95 61 81 31 C 73 15 52 19 41 26 C 12 41 0 100 17 118 C 38 137 73 126 76 104 C 79 85 52 90 63 109 Q 83 140 111 105',
  h: 'M 0 105 C 15 82 39 26 17 26 C 1 26 8 88 7 124 C 9 98 21 79 33 79 C 48 79 22 125 38 125 Q 48 125 57 105',
  i: 'M 0 105 Q 8 92 11 79 C 10 97 1 125 13 125 Q 21 125 30 105',
  s: 'M 0 105 Q 12 90 13 78 C 17 97 37 92 30 114 C 26 127 3 131 2 116 Q 1 110 5 111 C 12 132 36 118 44 105',
  t: 'M 0 105 Q 13 82 16 46 C 11 76 6 125 15 125 Q 22 125 37 105',
  m: 'M 0 105 Q 8 92 8 80 L 8 124 C 10 105 20 79 30 79 C 41 79 33 105 33 124 C 37 103 44 79 56 79 C 71 79 46 125 62 125 Q 71 125 81 105',
  a: 'M 0 105 C 14 82 31 69 39 90 C 29 66 3 83 6 113 C 9 144 43 110 40 80 C 38 96 30 125 43 125 Q 51 125 60 105',
  S: 'M 0 105 Q 12 90 13 78 C 17 97 37 92 30 114 C 26 127 3 131 2 116 Q 1 110 5 111 C 12 134 70 84 87 100 C 126 136 72 172 -1 154 C -38 144 -83 137 -98 159 C -111 182 -62 163 -69 156',
  cross: 'M -3 76 Q 21 70 39 74',
} as const

const line: [keyof typeof strokes, number][] = [
  ['M', 63],
  ['e', 183],
  ['r', 223],
  ['r', 265],
  ['y', 307],
  ['C', 388],
  ['h', 499],
  ['r', 556],
  ['i', 598],
  ['s', 628],
  ['t', 672],
  ['m', 709],
  ['a', 790],
  ['S', 850],
  ['cross', 672],
]
type Point = { x: number; y: number; width: number; time: number }
const dot = { x: 630.5, y: 69 }
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const noise = (n: number) => (Math.sin(n * 135.7 + 3.2) * 37531.29) % 1
let cached: Point[] | undefined

function sampleLetters() {
  if (cached) return cached
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  const samples: Point[] = []
  let travel = 0
  for (const [name, left] of line) {
    path.setAttribute('d', strokes[name])
    const length = path.getTotalLength()
    const count = Math.ceil(length / 1.5)
    for (let j = 0; j <= count; j++) {
      const p = path.getPointAtLength((length * j) / count)
      const x = left + p.x + (125 - p.y) * 0.5,
        y = p.y + 8
      const prev = samples[samples.length - 1]
      if (j === 0 && prev) {
        if (name !== 'C' && name !== 'cross') continue
        // Lift the nib between words and before crossing the t.
        travel += name === 'C' ? 190 : 130
      }
      const dx = j ? x - prev.x : 0,
        dy = j ? y - prev.y : 0
      const speed = Math.hypot(dx + dy * 0.5, dy) || 1
      const pressure = Math.pow(Math.max(0, dy / speed), 1.6)
      // Downstrokes press harder and move slightly more slowly.
      travel += speed * (1 + 0.21 * pressure)
      samples.push({ x, y, width: j === 0 ? 0 : 2.6 + pressure * 6.3, time: travel })
    }
  }
  for (const p of samples) p.time = 100 + (p.time * 3660) / travel
  return (cached = samples)
}

function cursor(points: Point[], i: number, t: number) {
  const a = points[Math.max(0, i - 1)],
    b = points[i]
  if (!i) return { x: a.x + (1 - t / 100) * 57, y: (a.y * t) / 100 }
  if (b) {
    const u = clamp((t - a.time) / (b.time - a.time))
    return {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u - (b.width ? 0 : 56 * Math.sin(Math.PI * u)),
    }
  }
  // From the t crossbar, circle back, leave the last point of gold on the i.
  const u = clamp((t - 3760) / 520)
  const theta = 2 * Math.PI * u + 0.22
  const fall = (1 - u) ** 1.6
  return {
    x: dot.x + ((a.x - dot.x) * Math.cos(theta) * fall) / Math.cos(0.22),
    y: dot.y + ((a.y - dot.y) * Math.sin(theta) * fall) / Math.sin(0.22),
  }
}

function glint(c: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  c.fillStyle = '#fffdea'
  c.beginPath()
  for (let i = 0; i < 8; ++i) {
    const angle = (i * Math.PI) / 4,
      r = radius * (i % 2 ? 0.17 : 1)
    c.lineTo(x + Math.cos(angle) * r * 0.76, y + Math.sin(angle) * r)
  }
  c.fill()
}

export default function Calligraphy({ start, reduced }: { start: number; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ink = document.createElement('canvas')
    ink.width = canvas.width
    ink.height = canvas.height
    const c = canvas.getContext('2d')!,
      g = ink.getContext('2d')!
    c.setTransform(2, 0, 0, 2, 0, 0)
    g.scale(2, 2)
    const points = sampleLetters()
    const gold = g.createLinearGradient(0, 15, 0, 195)
    gold.addColorStop(0, '#fffde4')
    gold.addColorStop(0.34, '#ffc666')
    gold.addColorStop(0.59, '#fff7bd')
    gold.addColorStop(0.78, '#ffcc60')
    gold.addColorStop(1, '#fff2bc')
    g.strokeStyle = gold
    g.lineCap = 'round'
    const flare = document.createElement('canvas')
    flare.width = flare.height = 96
    const glow = flare.getContext('2d')!
    const light = glow.createRadialGradient(48, 48, 0, 48, 48, 48)
    light.addColorStop(0, '#fff4be')
    light.addColorStop(0.22, '#ffc34eab')
    light.addColorStop(0.58, '#ff9a2438')
    light.addColorStop(1, '#ff8f0000')
    glow.fillStyle = light
    glow.fillRect(0, 0, 96, 96)
    let next = 0,
      frame = 0
    function draw(now: number) {
      const t = reduced ? duration : Math.min(duration, now - start)
      c.clearRect(0, 0, W, H)
      if (t < 0) {
        frame = requestAnimationFrame(draw)
        return
      }
      // Accumulate only new ink in a high-DPI buffer. Nothing runs after the seal appears.
      while (next < points.length && points[next].time <= t) {
        const p = points[next++]
        if (!p.width) continue
        const prev = points[next - 2]
        if (next % 5 === 0) {
          g.globalAlpha = 0.17
          g.drawImage(flare, p.x - 15, p.y - 15, 30, 30)
          g.globalAlpha = 1
        }
        g.lineWidth = p.width
        g.beginPath()
        g.moveTo(prev.x, prev.y)
        g.lineTo(p.x, p.y)
        g.stroke()
      }
      c.drawImage(ink, 0, 0, W, H)
      // Each ember comes to rest on a sampled point of the actual stroke.
      for (let j = Math.max(0, next - 48); j < points.length; j++) {
        const p = points[j],
          lead = p.time - t
        if (lead > 680) break
        if (j % 4 || lead < -74) continue
        const a = Math.max(0, lead / 680)
        const x = p.x + noise(j) * 123 * a * a
        const y = p.y + noise(j + 1) * a * 157 + 12 * Math.sin(a * 7)
        c.globalAlpha = (1 - a) * clamp((lead + 74) / 74)
        const r = 1 + Math.abs(noise(j + 2)) * 3
        c.drawImage(flare, x - 3 * r, y - 3 * r, 6 * r, 6 * r)
        glint(c, x, y, r)
      }
      c.globalAlpha = 1
      const pen = cursor(points, next, t)
      const radius = 10 + 34 * clamp((duration - t) / 180)
      c.drawImage(flare, pen.x - radius, pen.y - radius, radius * 2, radius * 2)
      glint(c, pen.x, pen.y, radius * 0.43)
      if (t >= 4280) {
        c.fillStyle = '#ffea9f'
        c.beginPath()
        c.arc(dot.x, dot.y, 4.9, 0, 2 * Math.PI)
        c.fill()
        glint(c, dot.x, dot.y, 8)
      }
      if (t < duration) frame = requestAnimationFrame(draw)
    }
    draw(performance.now())
    return () => cancelAnimationFrame(frame)
  }, [start, reduced])
  return (
    <canvas
      ref={ref}
      aria-label="Merry Christmas"
      role="img"
      width={2 * W}
      height={2 * H}
      style={{
        display: 'block',
        width: '100%',
        height: 'auto',
        pointerEvents: 'none',
        filter: 'drop-shadow(0 2px 3px #351607c9)',
      }}
    />
  )
}
