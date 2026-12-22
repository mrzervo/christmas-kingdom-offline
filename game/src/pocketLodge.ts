import { V, clamp, tau } from './layout.ts'
import { animated, furnish, type Part } from './lodge.ts'
import type { PerspectiveCamera, Vector3 } from 'three'
import type { Game } from './game.ts'
import { routeMarkers } from './roamingArt.ts'
const colors = new Map<number, string>()
function paint(n: number) {
  if (!colors.has(n)) colors.set(n, '#' + n.toString(16).padStart(6, '0'))
  return colors.get(n)!
}
let last = '',
  parts: Part[] = []
function shade(n: number, k: number) {
  return paint(
    (Math.min(255, (n >> 16) * k) << 16) +
      (Math.min(255, ((n >> 8) & 255) * k) << 8) +
      Math.floor(Math.min(255, (n & 255) * k)),
  )
}
const faces = [
  [0, 2, 6, 4],
  [1, 5, 7, 3],
  [0, 4, 5, 1],
  [2, 3, 7, 6],
  [0, 1, 3, 2],
  [4, 6, 7, 5],
]
type C = CanvasRenderingContext2D
export function inside(c: C, w: number, h: number, cam: PerspectiveCamera, g: Game) {
  const room = g.explore.room!
  if (last !== room.key) {
    last = room.key
    parts = furnish(room)
  }
  const transform = cam.matrixWorldInverse,
    f = h / (2 * Math.tan((cam.fov * Math.PI) / 360)),
    eye = cam.position
  const jobs: { d: number; draw: () => void }[] = []
  c.fillStyle = '#1a2d46'
  c.fillRect(0, 0, w, h)
  for (const p of parts) {
    const r = animated(p, g),
      x = r.w / 2,
      y = r.h / 2,
      z = r.d / 2,
      mid = V(r.x, r.y, r.z).applyMatrix4(transform)
    const radius = x + y + z
    if (
      mid.z >= radius ||
      Math.abs(mid.x) > (-mid.z * w) / (2 * f) + radius * 2 ||
      Math.abs(mid.y) > (-mid.z * h) / (2 * f) + radius * 2
    )
      continue
    if (p.shape) {
      if (mid.z > -0.07 || r.h < 0.005) continue
      const k = -f / mid.z,
        u = w / 2 + mid.x * k,
        v = h / 2 - mid.y * k,
        a = k * Math.max(x, z),
        b = k * y
      jobs.push({
        d: -mid.z - Math.min(x, z) * 0.55,
        draw: () => {
          c.fillStyle = paint(p.color)
          if (!p.light && a > 5) {
            const grad = c.createLinearGradient(u - 0.66 * a, v - b, u + 0.56 * a, v + b)
            grad.addColorStop(0, shade(p.color, 1.33))
            grad.addColorStop(1, shade(p.color, 0.64))
            c.fillStyle = grad
          }
          c.beginPath()
          if (p.shape === 1) c.ellipse(u, v, a, b, 0, 0, tau)
          else {
            c.moveTo(u, v - b)
            c.lineTo(u + a, v + b)
            c.lineTo(u - a, v + b)
          }
          c.fill()
        },
      })
      continue
    }
    const q = Array.from({ length: 8 }, (_, i) =>
      V(r.x + (i & 1 ? x : -x), r.y + (i & 2 ? y : -y), r.z + (i & 4 ? z : -z)).applyMatrix4(transform),
    )
    const delta = [eye.x - r.x, eye.y - r.y, eye.z - r.z]
    for (let i = 0; i < 6; i++) {
      const a = i >> 1
      if (delta[a] * (i % 2 ? 1 : -1) < [x, y, z][a]) continue
      const list = faces[i].map((j) => q[j]),
        poly: Vector3[] = []
      for (let j = 0; j < 4; j++) {
        const u = list[j],
          v = list[(j + 1) % 4]
        if (u.z < -0.045) poly.push(u)
        if (u.z < -0.045 !== v.z < -0.045) poly.push(u.clone().lerp(v, (-0.045 - u.z) / (v.z - u.z)))
      }
      if (poly.length < 3) continue
      const depth = poly.reduce((n, a) => n - a.z, 0) / poly.length
      const d =
        p.color === 0x193867
          ? 35
          : p.z === -12 || p.z === -5.96 || p.z === 6 || p.h > 7 || p.y > 6.82
            ? depth + 6
            : p.y <= 0.045
              ? depth + 3 - p.y * 10
              : depth
      const tone = shade(p.color, p.light ? 1.09 : [0.75, 0.83, 0.59, 1.2, 0.82, 1.04][i])
      jobs.push({
        d,
        draw: () => {
          c.fillStyle = tone
          c.beginPath()
          poly.forEach((v) => c.lineTo(w / 2 - (v.x * f) / v.z, h / 2 + (v.y * f) / v.z))
          c.closePath()
          c.fill()
        },
      })
    }
  }
  jobs.sort((a, b) => b.d - a.d).forEach((j) => j.draw())
  const vignette = c.createRadialGradient(
    w * 0.5,
    h * 0.43,
    h * 0.17,
    w * 0.5,
    h * 0.5,
    Math.hypot(w, h) * 0.59,
  )
  vignette.addColorStop(0, '#ffba5908')
  vignette.addColorStop(1, '#10072183')
  c.fillStyle = vignette
  c.fillRect(0, 0, w, h)
}
export function paintRoute(
  c: C,
  g: Game,
  project: (x: number, y: number, z: number) => { x: number; y: number; k: number; z: number } | null,
) {
  c.save()
  routeMarkers(g, (x, y, z, size, col, kind) => {
    const p = project(x, y, z)
    if (!p || p.z < 0.5 || p.z > 14) return
    const r = p.k * size
    if (kind === 1 && size === 0.12 && p.z < 9) {
      const w = p.k * 0.81,
        y = p.y + p.k * 0.93
      c.fillStyle = '#411f22'
      c.fillRect(p.x - w, y - p.k * 1.12, w * 2, p.k * 2.2)
      c.fillStyle = '#15504a'
      c.fillRect(p.x - 0.82 * w, y - 0.99 * p.k, w * 1.64, p.k * 2)
      c.fillStyle = '#ffde88'
      for (const s of [-1, 1]) c.fillRect(p.x + s * w - w * 0.09, y - w * 0.79, w * 0.18, w * 0.44)
      c.fillRect(p.x + w * 0.39, y, w * 0.17, w * 0.17)
      c.fillStyle = '#fff6f1'
      c.beginPath()
      c.moveTo(p.x - w * 1.39, p.y)
      c.lineTo(p.x, p.y - w * 0.65)
      c.lineTo(p.x + w * 1.39, p.y)
      c.fill()
    }
    c.fillStyle = c.strokeStyle = paint(col)
    c.globalAlpha = clamp((15 - p.z) / 8)
    c.beginPath()
    if (kind === 2) {
      c.ellipse(p.x, p.y, r, r * clamp(1.6 / p.z, 0.06, 0.56), 0, 0, tau)
      c.lineWidth = Math.max(1, r * 0.048)
      c.stroke()
      return
    }
    if (kind === 1)
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10
        c.lineTo(p.x + Math.sin(a) * r * (i % 2 ? 0.41 : 1), p.y - Math.cos(a) * r * (i % 2 ? 0.41 : 1))
      }
    else c.arc(p.x, p.y, r, 0, tau)
    c.fill()
  })
  c.restore()
}
