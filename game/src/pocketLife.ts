// Small animated drawings for phones where hardware acceleration is unavailable.
import { glow } from './hearth.ts'
import { smooth, clamp, places, tau } from './layout.ts'
import { hatArc, districtLight, tones } from './eve.ts'
import { glint } from './winterSound.ts'
import { sparks } from './kingdom.ts'
import type { Game } from './game.ts'
type C = CanvasRenderingContext2D
type P = { x: number; y: number; z: number; k: number }
type Projection = (x: number, y: number, z: number) => P | null
const { sin, cos, PI } = Math
const lights = tones.map((n) => '#' + n.toString(16).padStart(6, '0'))
function dot(c: C, x: number, y: number, r: number, col: string) {
  c.fillStyle = col
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function blink(c: C, x: number, y: number, r: number, col: string) {
  glow(c, x, y, r * 2.71, col, 0.64)
  c.fillStyle = '#ffedb3'
  c.beginPath()
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4,
      s = (j % 2 ? 0.23 : 1) * r
    c.lineTo(x + cos(a) * s, y + sin(a) * s)
  }
  c.fill()
  dot(c, x, y, 0.23 * r, '#fff')
}
function cap(c: C, x: number, y: number, w: number, turn = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.scale(w, w)
  c.fillStyle = '#00855c'
  c.beginPath()
  c.moveTo(-0.5, 0)
  c.quadraticCurveTo(-0.46, -0.43, 0.37, -0.71)
  c.quadraticCurveTo(0.17, -0.51, 0.5, 0)
  c.fill()
  dot(c, 0.38, -0.68, 0.111, '#fff5ce')
  c.fillStyle = '#fff1d8'
  c.beginPath()
  c.roundRect(-0.53, -0.09, 1.06, 0.21, 0.08)
  c.fill()
  c.restore()
}
export function starDrawing(c: C, g: Game, x: number, y: number, r: number, home = false) {
  const stars = home ? g.eve.keepsakeStars : g.kingdom.stars
  if (!stars.length) return
  c.save()
  c.lineWidth = Math.max(0.69, r * 0.008)
  c.strokeStyle = '#ffe898ba'
  c.setLineDash([r * 0.014, r * 0.028])
  c.beginPath()
  for (const p of stars) c.lineTo(x + p.x * r, y - p.y * r * 0.76)
  c.stroke()
  stars.forEach((p, i) =>
    blink(
      c,
      x + r * p.x,
      y - p.y * r * 0.76,
      (i === 0 ? 1.31 : 1) * r * (0.064 + 0.023 * sin(g.time * 4 + i)),
      '#ffba39',
    ),
  )
  c.restore()
}
export function districtMoments(c: C, w: number, h: number, x: number, y: number, scale: number, g: Game) {
  const k = g.kingdom,
    t = g.time
  if (k.id === 'sled') {
    const f = hatArc(k.state.phase)
    if (f > 0 && f < 1) cap(c, w * (0.64 - 0.32 * f), h * (0.58 - 0.32 * sin(PI * f)), scale * 0.091, f * 9)
  }
  if (k.id === 'forest' && g.eve.hatLost && !g.eve.hatHome)
    cap(c, x + 0.044 * scale, y + 0.187 * scale, 0.061 * scale, 0.088)
  if (k.id === 'stable') {
    for (let i = 0; i < 8; i++) {
      const f = (t * 0.532 + i * 0.029) % 1
      if (f < 0.54)
        glow(
          c,
          x + (0.026 + f * 0.048) * scale,
          y + (0.045 - f * 0.134) * scale,
          (0.012 + 0.049 * f) * scale,
          '#cff1ff',
          0.19 * sin(f * 5.78),
        )
    }
  }
  if (k.id === 'post') {
    for (let i = 0; i < 6; i++) {
      const a = t * 0.65 + i * 2.399
      c.save()
      c.translate(x + 0.175 * scale * cos(a), y + 0.044 * scale * sin(2 * a) - 0.345 * scale)
      c.rotate(0.39 * sin(a))
      c.fillStyle = '#ffe4b6'
      c.fillRect(-scale * 0.018, -0.012 * scale, 0.036 * scale, 0.024 * scale)
      dot(c, 0, 0, 0.0046 * scale, '#b32132')
      c.restore()
    }
  }
  if (k.id === 'lake' && k.state.fish > 0) {
    const f = clamp((g.time - k.state.hit) / 1.3)
    if (f > 0 && f < 1) {
      c.save()
      c.translate(w * 0.5 + f * w * 0.17, h * (0.58 - 0.24 * sin(f * PI)))
      c.rotate(f * 4.7)
      c.fillStyle = '#e9fdff'
      c.beginPath()
      c.ellipse(0, 0, 0.045 * scale, 0.021 * scale, 0, 0, tau)
      c.fill()
      dot(c, 0.028 * scale, 0, 0.004 * scale, '#172532')
      c.beginPath()
      c.moveTo(-scale * 0.036, 0)
      c.lineTo(-scale * 0.063, -0.019 * scale)
      c.lineTo(-scale * 0.063, 0.019 * scale)
      c.fill()
      c.restore()
    }
  }
}
export function localLights(c: C, w: number, h: number, g: Game, project: Projection) {
  const k = g.kingdom,
    t = g.time,
    scene = g.eve.scene
  c.save()
  if (g.intro >= 19 && g.intro < 32) {
    for (let i = 0; i < 12; i++) {
      const x = (g.intro - 21.55) * 0.18 - 0.27 + i * 0.056
      c.strokeStyle = '#182341'
      c.lineWidth = Math.max(0.85, w * 0.0034)
      const flap = sin(i + g.time * 10) * 0.71
      c.beginPath()
      c.moveTo(w * x, h * (0.27 + 0.007 * Math.abs(i - 6)))
      c.lineTo(w * (x + 0.023), h * (0.27 + 0.007 * Math.abs(i - 6) + 0.015 * flap))
      c.lineTo(w * (x + 0.046), h * (0.27 + 0.007 * Math.abs(i - 6)))
      c.stroke()
    }
  }
  places.forEach(({ x, z }, i) => {
    const n = g.eve.windowGlow[i]
    if (n < 0.1 && !g.eve.candles[i]) return
    const r = project(x, 6.9, z)
    if (r && r.z > 2) {
      glow(c, r.x, r.y, r.k * 1.78, '#ffb240', n * 0.19)
      for (let j = 0; j < g.eve.candles[i]; j++) {
        const x0 = r.x + (j - 1.5) * r.k * 0.35,
          y0 = r.y + r.k * (0.85 + 0.04 * sin(5 * t + j))
        glow(c, x0, y0, r.k * 0.3, '#ffab36', 0.56)
        dot(c, x0, y0, 0.078 * r.k, '#fff5be')
      }
      if (g.eve.litAt[i] >= 0) blink(c, r.x, r.y - r.k * 0.59, r.k * 0.36, '#ffdb85')
    }
  })
  if (scene >= 0) {
    for (let i = 0; i < 7; i++) {
      const v = districtLight(scene, i),
        rise = smooth((scene - 10.91) / 4.03),
        a = (i * tau) / 7 + scene * 0.537 + rise * 10.3
      if (!v || !k.hasLight(sparks[i]) || scene > 15.9) continue
      const ring = (1.36 + 3.1 * sin(PI * rise)) * (1 - rise)
      const pt = g.reduced
        ? project(1.46 * sin(i * tau / 7), 2.4 + 1.68 * i, -0.2 - 0.33 * i)
        : project(ring * cos(a), 1.93 + sin(a) * 0.44 + rise * 12.37,
          1.52 + 0.12 * sin(a) - rise * 4.48)
      const note = g.reduced ? 0 : glint(scene - 11, i)
      if (pt && pt.z > 1) blink(c, pt.x, pt.y, (0.137 + note * 0.105) * pt.k * v, lights[i])
    }
    const hat = project(0.48, 1.01, 2.16)
    if (k.friend && hat && hat.z > 1 && scene > 1.31) {
      const { x, y, k: r } = hat
      c.save()
      c.translate(x, y + 0.34 * r)
      c.scale(r, r)
      const fur = '#ce5025'
      dot(c, 0, 0.08, 0.148, fur)
      for (const s of [-1, 1]) {
        c.fillStyle = fur
        c.beginPath()
        c.moveTo(0.17 * s, -0.15)
        c.lineTo(0.16 * s, -0.39)
        c.lineTo(0, -0.2)
        c.fill()
        dot(c, 0.067 * s, 0.204, 0.05, '#3b2330')
      }
      dot(c, 0, -0.14, 0.182, fur)
      dot(c, 0, -0.057, 0.093, '#ffebc8')
      for (const s of [-1, 1]) dot(c, s * 0.073, -0.143, 0.024, '#191627')
      dot(c, 0, -0.089, 0.043, '#191523')
      if (g.eve.hatLost && !g.eve.hatHome) cap(c, 0, -0.27, 0.34, 0.18 * cos(2.1 * t))
      c.restore()
    }
    if (k.build || k.sweets) {
      const p = project(-0.82, 0.31, 1.05)
      if (p && p.z > 1) {
        c.save()
        c.translate(p.x, p.y)
        c.scale(p.k, p.k)
        c.fillStyle = '#ad542b'
        c.fillRect(-0.36, -0.171, 0.72, 0.445)
        c.fillStyle = '#ffcb70'
        c.fillRect(-0.07, -0.005, 0.14, 0.27)
        for (let j = -5; j < 6; j++)
          dot(
            c,
            j * 0.072,
            -0.44 + Math.abs(j) * 0.053,
            0.057,
            ['#ffdb9f', '#f793ac', '#78dfcd', '#fff9de'][k.icing],
          )
        for (let j = 0; j < k.sweets * 3; j++) dot(c, -0.32 + j * 0.054, 0.17, 0.023, lights[j % 7])
        c.restore()
      }
    }
  }
  c.restore()
}
