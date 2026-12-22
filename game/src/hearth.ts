import { seed, tau, clamp } from './layout.ts'
import { globePose } from './tour.ts'
type C = CanvasRenderingContext2D
export function glow(c: C, x: number, y: number, r: number, color: string, alpha: number, solid = 0) {
  if (r <= 0) return
  const f = c.createRadialGradient(x, y, 0, x, y, r)
  f.addColorStop(0, color)
  if (solid) f.addColorStop(solid, color)
  f.addColorStop(1, color + '00')
  c.save()
  c.globalAlpha *= clamp(alpha)
  c.fillStyle = f
  c.fillRect(x - r, y - r, r * 2, r * 2)
  c.restore()
}
function stroke(c: C, x: number, y: number, a: number, b: number, color: string, w: number) {
  c.strokeStyle = color
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(a, b)
  c.stroke()
}
// Static layer painted at the current screen size. Pairs of reflected fairy lights
// sit just outside the glass so the eye can see the contour of the globe.
export function mantel(c: C, w: number, h: number) {
  const rnd = seed(730),
    unit = Math.min(h, w * 1.3),
    r = globePose(w / h).size * h * 0.5
  const y = h * 0.5 + r * 0.72
  const bg = c.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#030e1b')
  bg.addColorStop(0.46, '#102e38')
  bg.addColorStop(0.79, '#122634')
  bg.addColorStop(1, '#04121e')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  glow(c, w * 0.5, h * 0.47, r * 2.73, '#26647a', 0.74)
  glow(c, w * 0.5, h * 0.46, r * 1.45, '#66a2a8', 0.52)
  for (const s of [-1, 1]) {
    const x = w * 0.5 + s * r * 1.59
    glow(c, x, y - unit * 0.094, unit * 0.41, '#d66b24', 0.215)
    for (let i = 0; i < 64; i++) {
      const v = rnd(),
        x = w * 0.5 + s * (r * 0.45 + rnd() * (w / 2 - r * 0.25)),
        z = y - v * (y + 5)
      const a = (0.004 + rnd() ** 3 * 0.024) * unit
      if (x < w * 0.23 || x > w * 0.77 || z > y * 0.3) {
        glow(c, x, z, a * 3.25, '#f99832', 0.081)
        glow(c, x, z, a, rnd() < 0.31 ? '#fc8741' : '#ffd683', rnd() * 0.31 + 0.05, 0.62)
      }
    }
  }
  const table = c.createLinearGradient(0, y - 12, 0, h)
  table.addColorStop(0, '#0b192100')
  table.addColorStop(0.15, '#58311f')
  table.addColorStop(0.44, '#342021')
  table.addColorStop(1, '#06131e')
  c.fillStyle = table
  c.fillRect(0, y - 12, w, h - y + 12)
  for (let i = 0; i < 1100; i++) {
    const a = rnd() * w,
      b = y + 4 + rnd() * (h - y)
    stroke(
      c,
      a,
      b,
      a + rnd() * w * 0.62 - w * 0.31,
      b + rnd() * 0.97,
      'rgba(255,177,92,' + rnd() * 0.053 + ')',
      rnd() * 1.3,
    )
  }
  c.save()
  c.translate(w / 2, h / 2 + r * 0.894)
  c.scale(1, 0.155)
  glow(c, 0, 0, r * 1.65, '#060d15', 1, 0.55)
  c.restore()
  function branch(x: number, y: number, a: number, len: number, depth: number) {
    const dx = Math.cos(a),
      dy = Math.sin(a),
      X = x + dx * len,
      Y = y + dy * len
    stroke(c, x, y, X, Y, '#28271c', len * 0.029)
    if (depth) {
      for (let j = 0; j < 8; j++) {
        const u = 0.09 + j * 0.106
        branch(
          x + len * u * dx,
          y + len * u * dy,
          a + (j % 2 ? 1 : -1) * (0.41 + 0.51 * rnd()),
          len * (0.52 - u * 0.26),
          depth - 1,
        )
      }
    }
    for (let j = 0; j < 80; j++) {
      const v = rnd(),
        t = a + (j % 2 ? 1 : -1) * (0.16 + rnd() * 1.23),
        sx = x + len * dx * v,
        sy = y + len * dy * v,
        L = (0.11 + 0.33 * rnd()) * len
      stroke(
        c,
        sx,
        sy,
        sx + L * Math.cos(t),
        sy + L * Math.sin(t),
        ['#052427', '#0b3530', '#16473c', '#265a4b', '#163831', '#43705d'][Math.floor(rnd() * 6)],
        0.4 + rnd() * 0.95,
      )
    }
  }
  for (const s of [-1, 1]) {
    c.save()
    c.translate(s === 1 ? 0 : w, 0)
    c.scale(s, 1)
    const l = Math.min(w * 0.24, h * 0.43)
    for (let j = 0; j < 3; j++)
      branch(-10, y - r * 0.04 + unit * 0.051 * j, -0.4 + 0.52 * j, l * (0.67 + 0.19 * rnd()), 2)
    branch(-10, -5, 0.67, l * 0.88, 2)
    branch(-10, 0, 0.08, l * 0.96, 2)
    for (let i = 0; i < 20; i++) {
      const t = i / 19,
        x = l * t,
        z =
          i % 2
            ? y + unit * (rnd() - 0.5) * 0.087
            : unit * 0.042 * (1 + Math.sin(t * 3.14)) + rnd() * 0.035 * unit
      const f = 0.0014 + rnd() * 0.0033
      glow(c, x, z, unit * f * 11, '#ff8b1b', 0.38)
      glow(c, x, z, unit * f * 3.7, '#ffac36', 0.65)
      glow(c, x, z, unit * f, '#ffeca6', 1, 0.7)
    }
    for (let i = 0; i < 3; i++) {
      const x = l * (0.33 + i * 0.16),
        z = y + 0.009 * unit + Math.sin(i * 1.8) * 0.03 * unit
      const rad = (i === 0 ? 0.046 : 0.033) * unit
      const g = c.createRadialGradient(x - rad * 0.36, z - rad * 0.42, 0, x, z, rad)
      g.addColorStop(0, '#ffedba')
      g.addColorStop(0.078, i === 1 ? '#ffd881' : '#ff8272')
      g.addColorStop(0.42, i === 1 ? '#d49132' : '#9c1922')
      g.addColorStop(0.95, i === 1 ? '#412813' : '#2b0d1a')
      g.addColorStop(1, '#e1af6b')
      c.fillStyle = g
      c.beginPath()
      c.arc(x, z, rad, 0, tau)
      c.fill()
    }
    c.restore()
  }
  for (let i = 0; i < 360; i++) {
    const x = w * rnd(),
      z = y * rnd(),
      a = unit * (0.0005 + 0.0019 * rnd())
    glow(c, x, z, a, '#ffe0aa', 0.1 + rnd() * 0.71, 0.25)
  }
  const dim = c.createRadialGradient(w / 2, h * 0.5, r, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.58)
  dim.addColorStop(0, '#00141d00')
  dim.addColorStop(1, '#020812af')
  c.fillStyle = dim
  c.fillRect(0, 0, w, h)
}
