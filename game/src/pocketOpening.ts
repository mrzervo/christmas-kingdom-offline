import { flurry } from './glass.ts'
// Reuse separate geometry passes from the same room for browsers without WebGL.
// Every layer is animated from the director and the world state, including the
// train, touch points and foreground snow. No media playback drives navigation.
import type { Game } from './game.ts'
import { starDrawing } from './pocketLife.ts'
import { ease, windowAt } from './opening.ts'
import { mix, tau, seed, clamp } from './layout.ts'
import { glow } from './hearth.ts'
type C = CanvasRenderingContext2D
type Art = Map<string, HTMLImageElement>
const random = seed(257)
const motes = Array.from({ length: 328 }, () => [random(), random(), random(), random()])
const { sin, cos } = Math
export function christmasEve(c: C, w: number, h: number, g: Game, art: Art, globe: HTMLImageElement) {
  const t = g.delivering ? 17.39 * (1 - ease(g.delivery.time, 10, 16.85)) : g.intro,
    time = g.time,
    ratio = w / h
  const dolly = ease(t, 0, 10),
    zoom = ease(t, 9.2, 14.8),
    plunge = ease(t, 13.75, 17.39)
  const tall = ratio < 0.658,
    glass = tall ? 0.319 : 0.549
  const close = Math.min(0.79, ratio * 0.963)
  const size = mix(Math.min(glass, ratio * 0.737), close, dolly) * (1 + 0.11 * zoom + 1.75 * plunge)
  const magnify = g.mode === 'globe' ? g.glass.zoom : 1
  const scale = Math.max(size / glass, ratio / 2.333, 1) * Math.max(1, magnify)
  const room = art.get(tall ? 'firesideTall' : 'firesideWide')!
  const mid = w * 0.5,
    cy = h * (0.51 - 0.01 * dolly)
  const shiftX = clamp(g.look.x, -0.085, 0.085) * w * 0.53,
    shiftY = clamp(g.look.y, -0.085, 0.085) * h * 0.47
  c.save()
  const around = g.mode === 'globe' ? g.glass.yaw : 0
  const elevation = g.mode === 'globe' ? g.glass.tilt : 0
  const sizePx = h * size * 1.047 * magnify
  const px = g.mode === 'globe' ? (-g.glass.focusX * sizePx) / 104 : 0,
    py = g.mode === 'globe' ? (-g.glass.focusY * sizePx) / 104 : 0
  c.translate(mid + shiftX + px, cy + shiftY + py)
  c.save()
  c.translate(-sin(around) * w * 0.19, Math.max(0, elevation) * h * 0.067)
  const widen = 1 + Math.min(0.34, Math.abs(around) * 0.12 + Math.max(0, elevation) * 0.18)
  c.scale(widen, widen)
  const H = scale * h
  c.drawImage(room, (-H * 7) / 6, -H * 0.51, (H * 7) / 3, H)
  const light = tall ? -0.282 : -0.431
  c.save()
  c.globalCompositeOperation = 'lighter'
  glow(c, light * H, -0.028 * H, 0.16 * H, '#ff5712', 0.17 + 0.036 * sin(time * 8.6) + 0.014 * sin(time * 20))
  for (let i = 0; i < 70; i++) {
    const [a, b, d, e] = motes[i]
    const z = (time * (0.17 + d * 0.31) + b) % 1
    const px = (0.037 + (a - 0.5) * 0.13) * H,
      py = H * (z * 0.253 - 0.415)
    c.fillStyle = '#fffce6'
    c.globalAlpha = 0.88 * sin(Math.PI * z)
    c.beginPath()
    c.arc(px + 1.85 * sin(3 * z + time), py, 0.3 + e * H * 0.0011, 0, tau)
    c.fill()
  }
  c.restore()
  c.restore()
  const D = h * size * 1.047 * magnify
  const yaw = g.mode === 'globe' ? g.glass.yaw : 0
  const tilt = g.mode === 'globe' ? g.glass.tilt : 0
  if (g.mode === 'globe' && !g.reduced) {
    const age = time - g.kingdom.stormAt
    c.rotate(0.095 * sin(age * 22) * Math.exp(-age * 3.4))
  }
  c.drawImage(globe, -D / 2, -D / 2, D, D)
  c.save()
  c.beginPath()
  c.arc(0, 0, D * 0.476, 0, tau)
  c.clip()
  if (yaw || tilt) {
    const u = (((yaw / tau) % 1) + 1) * 16,
      i = Math.floor(u)
    const orbit = (n: number) => art.get('orbit' + (n % 16))!
    c.save()
    const blend = Math.min(1, Math.abs(yaw) * 3 + Math.abs(tilt) * 5)
    c.globalAlpha = blend
    c.drawImage(
      orbit(i),
      -D * 0.5,
      -D * (0.5 + Math.min(0.33, tilt) * 0.54),
      D,
      D * (1 + Math.min(0.33, tilt) * 0.62),
    )
    const phase = clamp((u - i - 0.2) / 0.6)
    c.globalAlpha = phase * phase * (3 - 2 * phase) * blend
    c.drawImage(
      orbit(i + 1),
      -D * 0.5,
      -D * (0.5 + Math.min(0.33, tilt) * 0.54),
      D,
      D * (1 + Math.min(0.33, tilt) * 0.62),
    )
    c.restore()
  }
  if (tilt > 0.24) miniature(c, D, art, yaw, tilt, time, g)
  if (tilt < 0.49) {
    for (let i = 2; i >= 0; i--) {
      const a = g.kingdom.rail - i * 0.125 - yaw
      if (cos(a) < 0) continue
      const obj = art.get('locomotive' + i)!,
        s = D * 0.057
      c.drawImage(
        obj,
        (sin(a) * 0.278 - 0.022) * D,
        (0.111 + 0.072 * cos(a)) * D,
        s,
        (s * obj.height) / obj.width,
      )
      if (!i) glow(c, (sin(a) * 0.278 + 0.024) * D, 0.17 * D, 0.028 * D, '#ffce73', 0.71)
    }
    const tiny = art.get('host0' + (Math.floor(g.time * 5) % 5))!
    c.drawImage(tiny, -0.048 * D, 0.142 * D, 0.096 * D, 0.096 * D)
  }
  if (g.mode === 'globe' || g.delivering) {
    if (g.flight >= 0) {
      const a = g.flight,
        x = (0.44 - a * 0.88) * D,
        y = -(0.15 + 0.16 * sin(Math.PI * a)) * D
      const icon = art.get('santa' + (Math.floor(time * 3) % 2))!
      c.drawImage(icon, x - 0.064 * D, y, 0.128 * D, 0.075 * D)
      glow(c, x + 0.063 * D, y + 0.035 * D, D * 0.029, '#ffd770', 0.83)
    }
    c.save()
    c.lineCap = 'round'
    c.beginPath()
    c.arc(0, 0, D * 0.44, 3.83 + sin(yaw) * 0.35, 4.29 + sin(yaw) * 0.35)
    c.strokeStyle = '#f4fdff4c'
    c.lineWidth = D * 0.016
    c.stroke()
    glow(c, D * 0.41 * cos(around + 1.08), -D * 0.29, D * 0.06, '#fffce1', 0.28)
    c.restore()
  }
  if (g.kingdom.ending) {
    starDrawing(c, g, 0, -0.17 * D, D * 0.198, true)
    glow(c, 0, 0.075 * D, D * 0.15, '#ffd56e', 0.55)
    const buddy = art.get('person3')!
    c.drawImage(buddy, 0.039 * D, 0.174 * D, 0.043 * D, 0.061 * D)
  }
  c.fillStyle = '#fffce7'
  for (const [a, b, d, e] of motes) {
    const z = (b + time * (0.08 + 0.087 * e) + plunge * 0.65) % 1
    const r = (0.86 + 0.32 * sin(d + 2.1 * time)) * (0.0008 + d * 0.0029) * D
    c.globalAlpha = 0.21 + 0.61 * d
    c.beginPath()
    c.arc((a - 0.5 + sin(time + e * 57) * 0.014) * D, (z * 0.83 - 0.473) * D, r, 0, tau)
    c.fill()
  }
  c.globalAlpha = 1
  flurry(g, 1500, (x, y, z, r) => {
    const near = sin(yaw) * x + cos(yaw) * z
    const k = D / (120 - near * 0.27)
    const px = (cos(yaw) * x - sin(yaw) * z) * k,
      py = ((16 - y) * cos(0.2 + tilt) + near * sin(0.2 + tilt)) * k
    if (near < 0 && py > 0) return
    c.beginPath()
    c.arc(px, py, Math.max(0.12, r * k * 0.63), 0, tau)
    c.fill()
  })
  if (t > 9.94 && !g.delivering) {
    c.globalCompositeOperation = 'lighter'
    for (const side of [-1, 1]) {
      const u = t - (side === 1 ? 9.94 : 11.17)
      if (u < 0) continue
      const x = side === 1 ? 0.178 * D : -0.29 * D,
        y = side === 1 ? 0.075 * D : 0.156 * D
      for (let j = 0; j < 4; j++) {
        const r = (u - 0.24 * j) * 0.235 * D
        if (r <= 0) continue
        c.strokeStyle = '#ffd475'
        c.lineWidth = D * (0.003 + 0.003 * j)
        c.globalAlpha = clamp(0.73 - u * 0.16 + 0.04 * j)
        c.beginPath()
        c.arc(x, y, r, 0, tau)
        c.stroke()
      }
      for (let j = 0; j < 147; j++) {
        const [a, b, d, e] = motes[j],
          s = clamp((u - e * 0.9) * 0.48)
        if (!s) continue
        const theta = tau * a + u * (0.7 + b)
        c.globalAlpha = s * (1 - 0.47 * b)
        c.fillStyle = j % 2 === 1 ? '#ffcb45' : '#fff9d4'
        c.beginPath()
        c.arc(
          mix(x, D * cos(theta) * 0.47 * d, s),
          mix(y, D * sin(theta) * 0.47 * d, s),
          D * (0.0016 + e * 0.003),
          0,
          tau,
        )
        c.fill()
      }
    }
  }
  c.restore()
  if (g.delivering) {
    c.restore()
    return
  }
  for (const side of [-1, 1]) {
    const end = side > 0 ? 9.94 : 11.17,
      u = 1 - ease(t, end - (side > 0 ? 3.9 : 3.47), end),
      v = ease(t, 13.38, 15.81)
    if (u >= 1 || v >= 1) continue
    const layer = art.get(side > 0 ? 'knitRight' : 'knitLeft')!
    const S = D * 1.57
    c.save()
    c.translate(D * side * (0.46 * u + 0.085 * sin(u * 3.14) + 0.56 * v), D * (0.95 * u + 0.86 * v))
    c.rotate((u + v) * -side * 0.23)
    c.drawImage(layer, -S * 0.5, -S * 0.5, S, S)
    c.restore()
    if (t > end)
      glow(
        c,
        D * (side > 0 ? 0.18 : -0.29),
        D * (side > 0 ? 0.071 : 0.16),
        0.14 * D,
        '#ffc53c',
        windowAt(t, end, end + 0.19, 13.65, 14.36),
      )
  }
  c.restore()
}
export function paintPortal(c: C, w: number, h: number, g: Game, art: Art) {
  const t = g.intro
  if (t <= 13.26 || t >= 21.37) return
  const power = windowAt(t, 13.26, 16.5, 18.44, 21.37)
  const alpha = windowAt(t, 13.86, 16.66, 17.64, 19.81)
  c.save()
  c.translate(w * 0.5, h * 0.5)
  c.save()
  c.rotate(g.reduced ? 0 : t * 0.49)
  const side = Math.hypot(w, h) * (1 + 0.24 * ease(t, 14, 19))
  c.globalAlpha = alpha
  c.drawImage(art.get('starpass')!, -side / 2, -side / 2, side, side)
  c.restore()
  if (!g.reduced) {
    c.globalCompositeOperation = 'lighter'
    const r = h * 0.66 * power
    for (const [a, b, d, e] of motes) {
      const z = (d + t * (0.83 + b * 0.58)) % 1
      const p = tau * a + t * 0.28
      const x = cos(p) * r,
        y = sin(p) * r,
        u = (z * z * 0.99 + 0.05) * (1.6 - e)
      c.globalAlpha = power * 0.82 * z
      c.lineWidth = h * (0.001 + e * 0.0022)
      c.strokeStyle = b < 0.46 ? '#ffce6a' : '#d4fcff'
      c.beginPath()
      c.moveTo(x * u, y * u)
      c.lineTo(x * u * (1 + 0.44 * e * power), y * u * (1 + 0.44 * e * power))
      c.stroke()
    }
    glow(c, 0, 0, h * 0.32, '#fff2a6', power * 0.7)
  }
  c.restore()
}

// Tilt the painted camera around a projected model assembled from the same
// individual sprites as the walking renderer. Depth order changes with orbit.
function miniature(c: C, D: number, art: Art, a: number, tilt: number, t: number, g: Game) {
  const angle = 0.201 + tilt,
    k = sin(angle),
    e = cos(angle),
    scale = D * 0.0081
  c.save()
  c.globalAlpha = clamp((tilt - 0.24) / 0.24)
  const sky = c.createLinearGradient(0, -D / 2, 0, D / 2)
  sky.addColorStop(0, '#171439')
  sky.addColorStop(0.36, '#30778b')
  sky.addColorStop(1, '#1a3157')
  c.fillStyle = sky
  c.fillRect(-D / 2, -D / 2, D, D)
  c.translate(0, D * 0.107 * e)
  const path = (r: number, col: string, w: number) => {
    c.beginPath()
    c.ellipse(0, 0, r * scale, r * scale * k, 0, 0, tau)
    if (!w) {
      c.fillStyle = col
      c.fill()
    } else {
      c.strokeStyle = col
      c.lineWidth = w * scale
      c.stroke()
    }
  }
  path(53, '#c8dbf5', 0)
  path(48, '#dbeaff', 0)
  for (const radius of [25, 26.1, 31, 32]) path(radius, '#745264', 0.38)
  const jobs: { z: number; draw: () => void }[] = []
  function put(id: string, r: number, phi: number, size: number) {
    const icon = art.get(id)
    if (!icon) return
    const x = sin(phi - a) * r,
      z = cos(phi - a) * r
    const w = scale * size,
      h = w * (0.62 + 0.65 * e)
    jobs.push({
      z,
      draw: () => {
        c.fillStyle = '#34547c50'
        c.beginPath()
        c.ellipse(x * scale, z * k * scale, w * 0.51, h * 0.19, 0, 0, tau)
        c.fill()
        c.drawImage(icon, x * scale - w * 0.5, z * k * scale - h * 0.85, w, h)
      },
    })
  }
  for (let i = 0; i < 28; i++) {
    put('chalet10' + [0, 1, 2, 5, 6, 7, 8, 9][i % 8], i % 2 ? 40 : 44, (tau * i) / 28, 10.9)
    put('pine0', 48, (tau * (i + 0.5)) / 28, 6.9)
    if (i % 2 === 0) put('chalet10' + [0, 1, 2, 5, 6, 7][i % 6], 16, (tau * i) / 28, 9.7)
    else put('person' + (i % 4), 21, (tau * i) / 28 + t * 0.036, 2.8)
  }
  for (let j = 0; j < 3; j++) put('locomotive' + j, 25.5, g.kingdom.rail - j * 0.18, 6.25)
  put('pine0', 0, 0, 18)
  jobs.sort((a, b) => a.z - b.z).forEach((o) => o.draw())
  glow(c, 0, -D * 0.089, D * 0.062, '#ffb947', 0.83)
  c.restore()
}
