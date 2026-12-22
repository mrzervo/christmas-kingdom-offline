import { CatmullRomCurve3, PerspectiveCamera } from 'three'
import { V, clamp, mix, smooth } from './layout.ts'
import type { Game } from './game.ts'

// One invertible clock. Bookmarks, chapter jumps and the compact tour still
// refer to the same place even when entering a room halfway through a shot.
export const landing = 32,
  workshop = 52,
  firstGift = 70,
  extension = firstGift - 25
const segments = [
  [0, 0],
  [3, landing],
  [6, 40],
  [13, workshop],
  [25, firstGift],
]
function mapTime(time: number, from: 0 | 1) {
  const to = 1 - from
  for (let i = 1; i < segments.length; i++) {
    const a = segments[i - 1],
      b = segments[i]
    if (time <= b[from]) return mix(a[to], b[to], (time - a[from]) / (b[from] - a[from]))
  }
  return time + (from === 0 ? extension : -extension)
}
export const seconds = (trip: number) => mapTime(trip, 0)
export const advanceClock = (trip: number, dt: number) => mapTime(seconds(trip) + dt, 1) - trip
export const ease = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
export const windowAt = (t: number, a: number, b: number, c: number, d: number) =>
  ease(t, a, b) * (1 - ease(t, c, d))
export function heading(t: number) {
  return t < 9
    ? 'Christmas Eve'
    : t < 15
      ? 'A touch of magic'
      : t < 21
        ? 'Through the glass'
        : t < 27
          ? 'Above the kingdom'
          : 'Village gate'
}
const make = (...points: number[][]) => new CatmullRomCurve3(points.map((p) => V(...p)))
// The upper rail skirts the skyline. Cross it overhead, then follow the
// open street under the garlands. Decelerate on the final approach.
const pass = make(
  [-19, 33, 44],
  [-12, 28, 43],
  [2, 21, 42],
  [11, 16, 39],
  [11.8, 13, 35],
  [6.4, 10.3, 32.8],
  [1.6, 8.4, 30.6],
  [-0.8, 5.4, 28.1],
  [-0.78, 2.5, 26.34],
  [-0.44, 1.65, 24.66],
)
const gaze = make(
  [2, 10, 0],
  [5, 7, 3],
  [4, 6, 4],
  [0, 4, 5],
  [-3, 4, 6],
  [-1, 4, 8],
  [0, 4, 9],
  [0, 3, 12],
  [-0.35, 1.63, 20.66],
  [-0.35, 1.36, 21.53],
)
export function roomPose(c: PerspectiveCamera, t: number, reduced: boolean) {
  const dolly = ease(t, 0, 10),
    touch = ease(t, 9.2, 14.8),
    plunge = ease(t, 13.75, 18.85)
  const size = Math.min(mix(0.549, 0.79, dolly), c.aspect * mix(0.69, 0.963, dolly))
  c.fov = 52 + 9 * plunge
  const start = 56 * Math.sqrt(1 + 1 / (Math.tan((26 * Math.PI) / 180) * size) ** 2)
  const dist = mix(start * (1 - 0.11 * touch), 49, plunge)
  const angle = 0.201 + 0.097 * dolly + 0.084 * plunge
  const x = (reduced ? 0 : -0.109) * (1 - dolly)
  c.position.set(
    dist * Math.cos(angle) * Math.sin(x),
    16 + Math.sin(angle) * dist,
    dist * Math.cos(angle) * Math.cos(x),
  )
  c.lookAt(0, 16 + 2.7 * (1 - dolly) - 3 * plunge, 0)
  c.far = 2600
  c.near = 0.36
}
export function directCamera(g: Game, c: PerspectiveCamera) {
  const t = g.intro
  if (g.mode === 'globe' || t < 17.4) {
    roomPose(c, t, g.reduced)
  } else if (t < landing) {
    const u = clamp((t - 17.4) / (landing - 17.4))
    const a = 1 - (1 - u) ** 1.27
    c.position.copy(pass.getPoint(a))
    const look = gaze.getPoint(a)
    if (g.reduced) {
      c.position.lerp(V(-0.44, 1.65, 24.66), 0.92 + 0.08 * smooth(u))
      look.lerp(V(-0.35, 1.36, 21.53), 0.88 + 0.12 * smooth(u))
    }
    c.lookAt(look)
    const bank = g.reduced ? 0 : 0.046 * Math.sin(u * 7) * Math.sin(u * Math.PI)
    c.rotateZ(bank)
    c.fov += (g.reduced ? 0 : 12) * (1 - ease(u, 0, 0.85))
  } else if (g.kingdom.auto && g.trip >= 3 && g.trip < 16.8) {
    // A small dolly to Santa and then the workbench. Stay at walking
    // height throughout, including the half step over the brass sill.
    const close = windowAt(t, 32, 35.6, 39, 43)
    const step = windowAt(t, 40.2, 41.4, 49.3, 51.65)
    const bench = windowAt(t, 48, 52.5, 54, 57.6)
    c.fov -= (g.reduced ? 0 : 1) * (close * 11 + bench * 4)
    if (!g.reduced) c.rotateY(0.082 * windowAt(t, 48, 50.71, 52.26, 54.51))
    if (!g.reduced) c.position.y += step * 0.023 * Math.sin(t * 8.3)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    return
  } else return
  const amt = t < 17.4 ? 0.085 : 0.72 + 0.28 * ease(t, 27, 32)
  if (g.mode !== 'globe') {
    c.rotateY(clamp(g.look.x, -amt, amt))
    c.rotateX(clamp(g.look.y, -amt, amt))
  }
  c.updateProjectionMatrix()
  c.updateMatrixWorld()
}
export function openingSounds(g: Game, prev: number, t: number) {
  const hit = (n: number) => prev < n && t >= n
  if (t < 14 && Math.floor(prev * 3.8) !== Math.floor(t * 3.8)) g.audio.cue('hearth')
  if (hit(4.1)) g.audio.cue('miniature')
  if (hit(9.94)) g.audio.cue('chime', undefined, 4)
  if (hit(11.17)) g.audio.cue('chime', undefined, 7)
  if (hit(12.46)) g.audio.cue('phrase')
  if (hit(14.21)) g.audio.cue('portal')
  if (hit(17.45)) g.audio.cue('gust')
  if (hit(19.69) || hit(27.7)) g.audio.cue('glint')
  if (hit(25.26)) g.audio.cue('gust')
  if (hit(30.16)) {
    g.fx.burst(V(-0.45, 2.09, 22.03), 66, 1.55, 1)
    g.audio.cue('bell')
  }
  if (hit(46.58)) g.audio.cue('door', V(4, 1.5, 17))
  if (hit(50.4)) g.audio.cue('wood')
  if (hit(52.15)) g.audio.cue('phrase')
  if (hit(65.8)) {
    g.fx.burst(V(6.78, 1.65, 17), 45, 0.78, 1)
    g.audio.cue('glint')
  }
  if (heading(t) !== heading(prev)) g.notify()
}
