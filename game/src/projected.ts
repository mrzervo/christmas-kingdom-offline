// The lightweight renderer shares coordinates, time, hit tests and the game
// state with the WebGL scene. All additional plates come from that scene.
import type { Game } from './game.ts'
import { ribbonColors } from './eve.ts'
import { smooth, tau, clamp } from './layout.ts'
import { railRadius, trackPoint, giftPos, poseAt } from './excursions.ts'
import { glow } from './hearth.ts'
import { railPoint } from './kingdom.ts'
import { onAlpine, railShot } from './rideMounts.ts'
type C = CanvasRenderingContext2D
type Assets = Map<string, HTMLImageElement>
type P = { x: number; y: number; k: number; z: number }
type Project = (x: number, y: number, z: number) => P | null
type Point = { x: number; y: number; z: number }

export function surrounds(
  c: C,
  w: number,
  h: number,
  g: Game,
  pics: Assets,
  project: Project,
  q: { z: number; draw: () => void }[],
) {
  const v = g.visit
  const rail = (a: number, offset: number) => {
    const r = railRadius + offset
    return project(r * Math.sin(a), 0.145, r * Math.cos(a))
  }
  const line = (p: P | null, r: P | null, width: number, col: string) => {
    if (
      !p ||
      !r ||
      p.z < 0.45 ||
      r.z < 0.45 ||
      Math.max(p.x, r.x) < 0 ||
      Math.min(p.x, r.x) > w ||
      Math.min(p.y, r.y) > h
    )
      return
    c.lineWidth = Math.max(0.56, width * (p.k + r.k) * 0.5)
    c.strokeStyle = col
    c.beginPath()
    c.moveTo(p.x, p.y)
    c.lineTo(r.x, r.y)
    c.stroke()
  }
  c.save()
  const n = g.low ? 124 : 206,
    step = tau / n
  // The last stretch of the circuit goes through eight illuminated arches.
  const point = (a: number, r: number, alt: number) => project(r * Math.sin(a), alt, r * Math.cos(a))
  const light = (p: P | null, size: number) => {
    if (!p || p.z < 0.4 || p.x < -30 || p.x > w + 30 || p.y < 0 || p.y > h) return
    glow(c, p.x, p.y, p.k * size * 4, '#ffb85e', 0.72)
    c.fillStyle = '#fff4b1'
    c.beginPath()
    c.arc(p.x, p.y, p.k * size, 0, tau)
    c.fill()
  }
  for (let i = 0; i < 38; i++) {
    const a = (tau * i) / 38 + 0.097,
      r = railRadius - 1.115
    const head = point(a, r, 2.56)
    if (!head || head.z < 0.32) continue
    q.push({
      z: head.z,
      draw: () => {
        c.save()
        line(point(a, r, 0), head, 0.122, '#714233')
        for (let j = 0; j < 10; j++)
          line(point(a, r, 0.212 + j * 0.222), point(a, r, 0.285 + j * 0.222), 0.137, '#fceace')
        light(head, 0.157)
        if (i >= 11 && i <= 18) {
          const to = railRadius + 1.12
          line(point(a, to, 0), point(a, to, 4.24), 0.13, '#244137')
          line(head, point(a, r, 4.24), 0.13, '#244137')
          line(point(a, r, 4.24), point(a, to, 4.24), 0.214, '#214539')
          line(point(a, r, 4.38), point(a, to, 4.38), 0.09, '#d8f1ff')
          for (let j = -6; j <= 6; j++)
            light(point(a, railRadius + 0.173 * j, 3.83 + 0.049 * Math.abs(j)), 0.064)
        }
        c.restore()
      },
    })
  }
  for (let i = 0; i < n; i++) {
    const a = i * step
    line(rail(a, -0.83), rail(a, 0.83), 0.18, '#4f3436')
    for (const side of [-0.51, 0.51]) {
      const left = rail(a, side),
        right = rail(a + step, side)
      line(left, right, 0.122, '#25364a')
      line(left, right, 0.044, '#dab973')
    }
    if (i % 3 === 0) {
      const x = 26.32 * Math.sin(a),
        z = 26.32 * Math.cos(a),
        p = project(x, 0.47, z)
      if (p && p.x > -15 && p.x < w + 15 && p.y > 0 && p.y < h && p.z > 0.4) {
        line(p, project(x, 0.02, z), 0.066, '#5d4a37')
        glow(c, p.x, p.y, 0.46 * p.k, '#ffc157', 0.82)
        c.fillStyle = '#fff9aa'
        c.beginPath()
        c.arc(p.x, p.y, 0.074 * p.k, 0, tau)
        c.fill()
      }
    }
  }
  if (onAlpine(g)) {
    // Project the raised track with the same slope as the moving coach.
    const high = (a: number, offset = 0, y = 0) => project(...railPoint(a, offset, y).toArray())
    const step = tau / 196
    for (let i = 0; i < 196; i++) {
      const a = i * step,
        pier = railPoint(a)
      if (i % 5 === 0) line(high(a), project(pier.x, 0, pier.z), 0.32, '#253450')
      line(high(a, -1, -0.11), high(a, 1, -0.11), 0.22, '#743822')
      for (const side of [-1, 1]) {
        line(high(a, side * 0.53), high(a + step, side * 0.53), 0.115, '#26203a')
        line(high(a, side * 0.94, -0.14), high(a + step, side * 0.94, -0.14), 0.125, '#ffb14a')
        if (i % 2 === 0) light(high(a, side * 1.03), 0.1)
      }
      if (i > 61 && i < 80) {
        const arc = (angle: number) => high(a, 2.5 * Math.cos(angle), 1 + 2.61 * Math.sin(angle))
        for (let j = 0; j < 12; j++) {
          const p = arc((j * Math.PI) / 12)
          const next = arc(((j + 1) * Math.PI) / 12)
          line(p, next, 0.31, '#365390')
          line(p, next, 0.092, i % 3 ? '#88edff' : '#afffdb')
          if (p && p.z > 0.4 && j % 2 === 1 && p.x > -60 && p.x < w + 60)
            glow(c, p.x, p.y, p.k * 0.58, '#7dcaff', 0.82)
        }
      }
    }
  }
  c.restore()
  const image = (id: string, at: Point, height: number, rotate = 0) => {
    const p = project(at.x, at.y, at.z),
      img = pics.get(id)!
    if (!p || p.z < 0.5) return
    const H = Math.min(p.k * height, 4 * h),
      W = (H * img.width) / img.height
    if (p.x + W * 0.6 < 0 || p.x - W * 0.6 > w || p.y - H * 0.6 > h) return
    q.push({
      z: p.z,
      draw: () => {
        c.save()
        c.translate(p.x, p.y)
        c.rotate(rotate)
        c.drawImage(img, -W / 2, -H / 2, W, H)
        if (img === pics.get('workshop') && g.kingdom.auto && g.intro < 49.11) {
          const openness = smooth((g.intro - 46.55) / 2.54)
          for (const side of [-1, 1]) {
            c.save()
            c.translate(side * W * 0.149, H * 0.104)
            c.scale(-side * (1 - openness), 1)
            c.fillStyle = '#103a35'
            c.fillRect(0, 0, W * 0.149, H * 0.395)
            c.strokeStyle = '#d59041'
            c.lineWidth = H * 0.0045
            c.strokeRect(0.009 * W, 0.015 * H, W * 0.129, H * 0.367)
            c.beginPath()
            c.arc(0.071 * W, 0.141 * H, W * 0.045, 0, tau)
            c.stroke()
            glow(c, W * 0.127, H * 0.204, H * 0.021, '#ffd279', 1, 0.47)
            c.restore()
          }
        }
        c.restore()
      },
    })
  }
  image('workshop', { x: 5.32, y: 3.42, z: 17 }, 6.93)
  if (v.active !== 'train')
    for (const i of [0, 1, 2]) {
      const height = [2.54, 1.48, 2.4][i],
        p = trackPoint(v.train - (i * 3.147) / railRadius, railRadius, 0.13 + height * 0.5)
      image('locomotive' + i, p, height)
    }
  const board = (text: string, x: number, y: number, z: number) => {
    const point = project(x, y, z)
    if (!point || point.z < 0.45 || point.z > 18) return
    q.push({
      z: point.z,
      draw: () => {
        c.save()
        c.translate(point.x, point.y)
        c.scale(point.k, point.k)
        c.fillStyle = '#54271b'
        c.fillRect(-0.075, -0.5, 0.15, y + 0.5)
        c.fillStyle = '#0b3647'
        c.fillRect(-0.83, -0.34, 1.66, 0.68)
        c.strokeStyle = '#efbd61'
        c.lineWidth = 0.042
        c.strokeRect(-0.83, -0.34, 1.66, 0.68)
        c.scale(0.01, 0.01)
        c.fillStyle = '#ffeba8'
        c.font = 'bold 22px Georgia'
        c.textAlign = 'center'
        c.fillText(text, 0, 7, 146)
        c.restore()
      },
    })
  }
  board('RAILWAY', 2.16, 1.55, 23.14)
  board('SLEIGHS', -1.06, 1.44, -8.79)
  for (let i = 0; i < v.presents.length; i++) image('gift' + v.presents[i].paint, giftPos(i), 0.49)
  for (let i = 0; i < v.parcels.length; i++)
    image('gift' + v.parcels[i].color, v.parcel(i), 1.03, Math.sin(g.time * 4) * 0.4)
}
export function passengers(c: C, w: number, h: number, g: Game, pics: Assets, focal: number) {
  const v = g.visit,
    t = g.time
  if (!v.active || v.outside) return
  const train = v.active === 'train' || onAlpine(g)
  if (train && (v.view === 3 || railShot(g) > 0.35)) return
  const img = pics.get(train ? 'cabin0' : 'crew' + v.view + (Math.floor(t * 7) % 5))
  if (!img) return
  const size = (h / img.height) * (v.view === 1 ? 1.035 : 1)
  const turn = Math.atan2(Math.sin(g.look.x), Math.cos(g.look.x))
  c.save()
  if (!train && g.round?.id === 'sky') c.globalAlpha *= 1 - g.round.blend
  c.translate(w * 0.5 + turn * focal, h * 0.5 + g.look.y * focal)
  c.scale(size, size)
  if (!g.reduced) c.rotate(train ? 0.005 * Math.sin(v.wheels) : 0.017 * Math.sin(t * 2))
  if (train) {
    const force = clamp(1 - (t - v.toot) * 0.55)
    for (let i = 0; i < 14; i++) {
      const u = (i / 14 + t * 0.62) % 1
      glow(
        c,
        153 + 42 * Math.sin(12 * u) * u,
        -21 - (177 + force * 80) * u,
        12 + u * (58 + force * 69),
        '#fff3cd',
        (0.43 + 0.5 * force) * (1 - u),
      )
    }
  }
  c.drawImage(img, -img.width * 0.5, -img.height * 0.5 + (!train && !g.reduced ? Math.sin(t * 3) * 3 : 0))
  c.restore()
}
export function bench(c: C, w: number, h: number, g: Game, pics: Assets) {
  const v = g.visit,
    t = g.time,
    u = v.craftTime
  const scale = Math.max(w / 1152, h / 792) * 1.03
  c.save()
  c.translate(
    w * 0.5 + clamp(g.look.x * scale * 355, -(1152 * scale - w) * 0.5, (1152 * scale - w) * 0.5),
    h * 0.5 + clamp(g.look.y * scale * 320, -(792 * scale - h) * 0.5, (792 * scale - h) * 0.5),
  )
  c.scale(scale, scale)
  const frames = [0, 1, 2, 3, 2, 1],
    idx = g.reduced ? 0 : t * 2.5
  c.drawImage(pics.get('factory' + frames[Math.floor(idx) % 6])!, -576, -396)
  c.globalAlpha = idx % 1
  c.drawImage(pics.get('factory' + frames[(Math.floor(idx) + 1) % 6])!, -576, -396)
  c.globalAlpha = 1
  const present = u >= 0.92 && u <= 2.48,
    settled = v.packed < 0 || u > 2.48
  const shrink = settled
    ? 1
    : present
      ? smooth((u - 0.92) * 3.23) * (1 - smooth((u - 1.84) / 0.64))
      : 1 - smooth((u - 0.31) / 0.61)
  const img = pics.get((present ? 'gift' : 'plaything' + v.toy) + v.paint)!
  const lift = present ? smooth((u - 1.6) / 0.88) : 0
  c.save()
  c.translate(47 * lift, 69 - 295 * lift)
  c.rotate(lift * 0.6)
  c.scale(shrink * (g.reduced ? 1 : 0.98 + 0.026 * Math.sin(t * 3)), shrink)
  c.drawImage(img, -img.width * 0.5, -img.height)
  if (present && g.eve.ribbon) {
    c.fillStyle = '#' + ribbonColors[g.eve.ribbon].toString(16).padStart(6, '0')
    c.fillRect(-img.width * 0.076, -img.height * 0.74, img.width * 0.152, img.height * 0.72)
    for (const s of [-1, 1]) {
      c.beginPath()
      c.ellipse(
        s * img.width * 0.113,
        -img.height * 0.84,
        img.width * 0.137,
        img.height * 0.071,
        -s * 0.49,
        0,
        tau,
      )
      c.fill()
    }
  }
  c.restore()
  const sparkAge = t - g.kingdom.sparkAt
  if (g.kingdom.lastSpark === 'Kindness' && sparkAge < 3.48) {
    const lift = smooth(sparkAge / 1.15)
    c.save()
    c.translate(0, -42 - 155 * lift)
    c.globalAlpha = smooth(sparkAge / 0.5) * (1 - smooth((sparkAge - 2.84) / 0.64))
    c.rotate(0.18 * Math.sin(sparkAge * 3))
    c.fillStyle = '#ffdb72'
    glow(c, 0, 0, 95, '#ffa323', 0.89)
    c.beginPath()
    for (let j = 0; j < 10; j++) {
      const d = j % 2 ? 18 : 42
      c.lineTo(d * Math.sin((j * tau) / 10), -d * Math.cos((j * tau) / 10))
    }
    c.closePath()
    c.fill()
    c.restore()
  }
  if (!settled) {
    glow(c, 0, -11, 165, '#ffe26a', Math.exp(-Math.pow((u - 0.92) * 5, 2)))
    for (let i = 0; i < 38; i++) {
      const a = i * 2.4 + u,
        ratio = (u * 0.78 + i * 0.096) % 1
      glow(c, Math.cos(a) * (52 + ratio * 64), 63 - ratio * 262, 3.9 + 6 * (i % 4), '#fff28d', 1 - ratio)
    }
  }
  c.restore()
}
export function miniature(c: C, w: number, y: number, d: number, g: Game, pics: Assets) {
  const v = g.visit
  for (let i = 2; i >= 0; i--) {
    const a = v.train - i * 0.113
    if (Math.cos(a) < -0.39) continue
    const img = pics.get('locomotive' + i)!,
      width = d * 0.043
    const xx = w * 0.5 + Math.sin(a) * d * 0.219,
      yy = y + d * (0.632 + 0.059 * Math.cos(a))
    c.save()
    c.translate(xx, yy)
    c.scale(clamp(Math.cos(a) + 0.19, 0.47, 1), 1)
    c.drawImage(img, -width * 0.5, (-width * img.height) / img.width, width, (width * img.height) / img.width)
    c.restore()
  }
  if (v.active === 'sky') {
    const img = pics.get('santa' + (Math.floor(g.time * 4) % 2))!
    const p = poseAt(g).position
    c.drawImage(
      img,
      w * 0.5 + d * (p.x * 0.014 - 0.107),
      y + d * (0.54 - 0.015 * p.y + 0.002 * p.z),
      d * 0.214,
      (d * 0.214 * img.height) / img.width,
    )
  }
}
