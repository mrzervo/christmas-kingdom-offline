// Carriages for the illustrated renderer. A single painted foreground image
// can't follow the passenger when the photo lens rotates behind the train.
import type { PerspectiveCamera, Vector3 } from 'three'
import { V, tau, clamp } from './layout.ts'
import { railFrame, onAlpine, benchTop, railShot } from './rideMounts.ts'
import { portrait } from './visitor.ts'
import { glow } from './hearth.ts'
import type { Game } from './game.ts'

type C = CanvasRenderingContext2D
type Pt = { x: number; y: number; k: number; z: number }
type Project = (x: number, y: number, z: number) => Pt | null
const brass = '#f4b252',
  wine = '#7e1426',
  ruby = '#bd2934',
  green = '#105150',
  navy = '#211b34'

export function paintCoaches(c: C, w: number, h: number, g: Game, cam: PerspectiveCamera, project: Project) {
  const alpine = onAlpine(g)
  const tasks: { z: number; draw: () => void }[] = []
  const screen = (p: Vector3) => project(p.x, p.y, p.z)
  const actor = screen(g.player.position.clone().add(V(0, 0.78, 0)))
  if (actor && g.player.visible) tasks.push({ z: actor.z, draw: () => portrait(c, g, w, h, cam) })
  const dot = (p: Pt, r: number, col: string) => {
    c.beginPath()
    c.arc(p.x, p.y, r * p.k, 0, tau)
    c.fillStyle = col
    c.fill()
  }
  for (let car = 0; car < 3; car++) {
    const { base, point, rotation } = railFrame(g, alpine, car)
    const local = cam.position
      .clone()
      .sub(base)
      .applyAxisAngle(V(0, 1, 0), -rotation.y)
      .applyAxisAngle(V(1, 0, 0), -rotation.x)
    const pt = (x: number, y: number, z: number) => screen(point(x, y, z))
    // Clip faces to the near plane to keep the edge of the seat in close photos.
    function face(coords: number[][], color: string, shade: string) {
      const verts = coords.map(([x, y, z]) => point(x, y, z).applyMatrix4(cam.matrixWorldInverse))
      const visible: Vector3[] = []
      for (let i = 0; i < verts.length; i++) {
        const a = verts[i],
          b = verts[(i + 1) % verts.length]
        if (a.z <= -0.075) visible.push(a)
        if (a.z < -0.075 !== b.z < -0.075) visible.push(a.clone().lerp(b, (-0.075 - a.z) / (b.z - a.z)))
      }
      if (visible.length < 3) return
      const f = h / (2 * Math.tan((cam.fov * Math.PI) / 360))
      const pts = visible.map((v) => [w / 2 - (v.x * f) / v.z, h / 2 + (v.y * f) / v.z])
      const z = -visible.reduce((a, v) => a + v.z, 0) / visible.length
      tasks.push({
        z,
        draw: () => {
          c.beginPath()
          pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
          c.closePath()
          c.fillStyle = color
          c.fill()
          if (shade) {
            c.fillStyle = shade
            c.fill()
          }
          c.lineWidth = 0.7
          c.strokeStyle = color
          c.stroke()
        },
      })
    }
    function box(
      x: number,
      y: number,
      z: number,
      width: number,
      height: number,
      length: number,
      color: string,
    ) {
      const l = x - width / 2,
        r = x + width / 2,
        b = y - height / 2,
        t = y + height / 2,
        a = z - length / 2,
        d = z + length / 2
      if (local.y > t || local.y < b) {
        const Y = local.y > t ? t : b
        face(
          [
            [l, Y, a],
            [r, Y, a],
            [r, Y, d],
            [l, Y, d],
          ],
          color,
          local.y > t ? '#ffdb932d' : '#060b2e80',
        )
      }
      if (local.x > r || local.x < l) {
        const X = local.x > r ? r : l
        face(
          [
            [X, b, a],
            [X, t, a],
            [X, t, d],
            [X, b, d],
          ],
          color,
          '',
        )
      }
      if (local.z > d || local.z < a) {
        const Z = local.z > d ? d : a
        face(
          [
            [l, b, Z],
            [l, t, Z],
            [r, t, Z],
            [r, b, Z],
          ],
          color,
          '#32091e49',
        )
      }
    }
    box(0, 0.53, 0, 1.47, 0.6, 2.91, wine)
    box(0, 0.85, 0, 1.5, 0.075, 2.94, brass)
    const side = local.x < 0 ? -1 : 1
    for (const z of [-0.94, 0, 0.94]) {
      const p = pt(side * 0.77, 0.31, z)
      if (p)
        tasks.push({
          z: p.z,
          draw: () => {
            dot(p, 0.289, navy)
            dot(p, 0.221, brass)
            dot(p, 0.19, ruby)
            dot(p, 0.079, brass)
          },
        })
    }
    if (car === 0) {
      box(0, 1.19, 0.54, 1.09, 0.92, 1.73, green)
      box(0, 1.85, 1, 0.39, 0.78, 0.4, navy)
      box(0, 2.22, 1, 0.51, 0.11, 0.49, brass)
      box(0, 1.32, -0.79, 1.37, 1.04, 1.29, ruby)
      box(0, 2.41, -1.43, 1.39, 1.13, 0.075, wine)
      for (const s of [-1, 1]) {
        box(s * 0.318, 2.43, -1.48, 0.54, 0.87, 0.043, '#ffc477')
        for (const z of [-1.38, 0.41]) box(s * 0.67, 2.39, z, 0.113, 1.29, 0.11, wine)
      }
      box(0, 3.02, -0.48, 1.68, 0.15, 2.04, brass)
      box(0, 3.145, -0.48, 1.73, 0.15, 2.1, green)
      const chimney = pt(0, 2.32, 1)
      if (chimney)
        tasks.push({
          z: chimney.z,
          draw: () => {
            for (let i = 0; i < 9; i++) {
              const u = (g.time * 0.6 + i / 9) % 1
              glow(
                c,
                chimney.x + u * chimney.k * 0.45,
                chimney.y - u * chimney.k * 2,
                chimney.k * (0.27 + 0.7 * u),
                '#ffe7ce',
                0.55 * (1 - u),
              )
            }
          },
        })
    } else if (car === 2) {
      box(0, 1.39, 0, 1.37, 1.14, 2.8, green)
      for (let j = -2; j <= 2; j++) box(side * 0.7, 1.53, 0.546 * j, 0.032, 0.59, 0.44, '#ffd787')
      box(0, 2, 0, 1.58, 0.15, 2.93, navy)
      box(0, 2.11, 0, 1.5, 0.11, 2.91, '#e3f5ff')
    } else {
      box(0, benchTop - 0.17, -0.73, 1.24, 0.34, 0.55, wine)
      box(0, 1.32, 1.33, 1.45, 0.08, 0.093, brass)
      for (const s of [-1, 1]) {
        box(s * 0.69, 1.01, 0, 0.083, 0.47, 2.84, ruby)
        box(s * 0.69, 1.24, 0, 0.11, 0.07, 2.86, brass)
        for (let i = -8; i <= 8; i++) {
          const p = pt(0.75 * s, 1.145 - 0.094 * Math.cos(0.71 * i), 0.16 * i)
          if (p)
            tasks.push({
              z: p.z - 0.02,
              draw: () => {
                dot(p, 0.096, green)
                if (!(i % 2)) dot(p, 0.047, i % 4 ? '#ffca5b' : '#ff4848')
              },
            })
        }
      }
    }
  }
  c.save()
  for (const task of tasks.sort((a, b) => b.z - a.z)) task.draw()
  c.restore()
}

// Warm trim and a bank of brass pressure dials around the moving landscape.
export function paintWindow(c: C, w: number, h: number, g: Game) {
  const windowSeat = g.visit.view === 3
  const u = Math.min(w, h),
    pillar = 0.054 * u,
    top = 0.106 * h,
    ledge = h * (windowSeat ? 0.8 : 0.755)
  c.save()
  c.globalAlpha = clamp(1 - railShot(g) * 3)
  const gradient = (x: number, y: number, dx: number, dy: number, colors: string[]) => {
    const gr = c.createLinearGradient(x, y, x + dx, y + dy)
    colors.forEach((color, i) => gr.addColorStop(i / (colors.length - 1), color))
    return gr
  }
  const wood = ['#230f1c', '#732532', '#892232', '#461529', '#220d1a']
  const metal = ['#834114', '#ffe394', '#b46124', '#653413']
  for (const side of [0, 1]) {
    c.save()
    if (side) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    const a = windowSeat ? pillar * 1.62 : pillar
    c.fillStyle = gradient(0, 0, a, 0, wood)
    c.fillRect(0, 0, a, h)
    c.fillStyle = gradient(a, 0, u * 0.021, 0, metal)
    c.fillRect(a, 0, u * 0.021, h)
    for (const y of [top * 1.18, ledge - u * 0.045]) c.fillRect(a - u * 0.006, y, u * 0.034, u * 0.032)
    if (windowSeat) {
      c.fillStyle = gradient(0, 0, 0.163 * u, 0, ['#570e26', '#b52536', '#721526', '#c63641', '#701227'])
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(u * 0.2, 0)
      c.quadraticCurveTo(0, h * 0.44, u * 0.09, ledge)
      c.lineTo(0, ledge)
      c.fill()
    }
    c.restore()
  }
  c.fillStyle = gradient(0, 0, 0, top, wood)
  c.fillRect(0, 0, w, top)
  c.fillStyle = gradient(0, top, 0, 0.024 * u, metal)
  c.fillRect(0, top, w, 0.024 * u)
  const n = Math.round(w / (0.03 * u))
  for (let i = 0; i <= n; i++) {
    const x = (w * i) / n,
      y = top + u * (0.023 + 0.056 * Math.sin((i / n) * Math.PI))
    c.beginPath()
    c.arc(x, y, u * 0.027, 0, tau)
    c.fillStyle = i % 2 ? '#0b473e' : '#175547'
    c.fill()
    if (i % 2 === 0) {
      glow(c, x, y + 0.011 * u, u * 0.052, i % 4 ? '#fff387' : '#ff5c3c', 0.76)
      c.beginPath()
      c.arc(x, y + u * 0.016, u * 0.009, 0, tau)
      c.fillStyle = i % 4 ? '#ffecaf' : '#ff644a'
      c.fill()
    }
  }
  c.fillStyle = gradient(0, ledge, 0, h - ledge, ['#703417', '#371724', '#0f0f21'])
  c.fillRect(0, ledge, w, h - ledge)
  c.fillStyle = gradient(0, ledge, 0, 0.04 * u, metal)
  c.fillRect(0, ledge, w, u * 0.04)
  if (!windowSeat) {
    for (let i = -1; i <= 1; i++) {
      const x = w / 2 + i * 0.253 * u,
        y = ledge + 0.145 * u
      c.save()
      c.translate(x, y)
      c.scale(u * 0.096, u * 0.096)
      const circle = (r: number, color: string | CanvasGradient) => {
        c.beginPath()
        c.arc(0, 0, r, 0, tau)
        c.fillStyle = color
        c.fill()
      }
      circle(1, gradient(-1, -1, 1, 1.54, metal))
      circle(0.87, navy)
      circle(0.78, '#ffdb96')
      for (let j = -5; j <= 5; j++) {
        c.save()
        c.rotate(0.42 * j)
        c.fillStyle = navy
        c.fillRect(-0.023, -0.704, 0.046, 0.145)
        c.restore()
      }
      c.rotate(
        0.76 * i + (g.visit.fast || g.kingdom.state.speed ? 0.41 : -0.27) + 0.054 * Math.sin(3 * g.time),
      )
      c.fillStyle = wine
      c.fillRect(-0.039, -0.58, 0.078, 0.75)
      circle(0.116, navy)
      c.restore()
    }
  }
  c.restore()
}
