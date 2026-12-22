import { V, clamp, mix, ground, smooth, tau } from './layout.ts'
import { ride, lookAt } from './tour.ts'
import { advanceClock, seconds, openingSounds } from './opening.ts'
import { Dialogue, arrival } from './dialogue.ts'
import { railRadius, trackPoint, type Activity } from './excursions.ts'
import type { Game } from './game.ts'

// Seconds on the director's clock. Simulation and camera time stop together
// whenever the card, map or settings are open, or when the tour is paused.
export const stops = [
  [0, 'Village gate'],
  [13, 'Santa’s factory'],
  [25, 'Snowbell station'],
  [32, 'Snowbell Express'],
  [62, 'Cocoa lane'],
  [84, 'Ice chimes'],
  [97, 'Bell bridge'],
  [113, 'Reindeer flight'],
  [155, 'Grand tree'],
] as const
export const duration = 178
export const chapter = (t: number) => stops.reduce((n, s, i) => (s[0] <= t ? i : n), 0)
export const activityAt = (t: number): Activity | '' =>
  t >= 13 && t < 25 ? 'factory' : t >= 32 && t < 62 ? 'train' : t >= 113 && t < 155 ? 'sky' : ''
const shots: [number, number][] = [
  [32, 0],
  [37.9, 1],
  [42, 0],
  [48.8, 3],
  [52.85, 2],
  [58.4, 1],
  [113, 0],
  [118.26, 1],
  [125.31, 0],
  [131.75, 3],
  [137.65, 2],
  [141.56, 1],
  [146.29, 0],
  [150.6, 1],
]
export function railAngle(s: number) {
  const a = tau * clamp(s / 30)
  return a - 0.8 * Math.sin(a)
}
const railSecond = (angle: number) => {
  let lo = 0,
    hi = 30
  for (let i = 0; i < 20; i++) {
    const d = (lo + hi) / 2
    if (railAngle(d) < angle) lo = d
    else hi = d
  }
  return (hi + lo) / 2
}
const ease = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
const at = (x: number, z: number, h = 1.65) => V(x, ground(x, z) + h, z)
const point = (a: number[], b: number[], u: number) => at(mix(a[0], b[0], u), mix(a[1], b[1], u))
const coreTime = (t: number) => (t >= 155 ? t - 101 : t - 59)
// The walkable portion of each transition ends just outside the doorway or rail.
// The same eye coordinates are handed to free roam, even in mid-stride.
export function walkingEye(t: number) {
  if (t < 13) {
    const lead = ease(t, 3.07, 6.35)
    const p = point([-0.44, 24.66], [-0.44, 23.69], lead)
    const a = ease(t, 6.14, 12.96)
    p.x += 3.98 * a * a
    p.z -= 6.69 * (a * (2 - a))
    return p
  }
  if (t >= 25 && t < 32) {
    const u = ease(t, 25, 31.72)
    return at(3.37 - 3.18 * (1 - (1 - u) ** 2), 17 + 5.71 * u)
  }
  const p = ride(coreTime(t))
  if (t >= 155) p.x += 0.97 * ease(t, 155, 157.15) * (1 - ease(t, 158.5, 160.46))
  return p
}
function guideFoot(t: number) {
  if (t < 13) {
    const u = ease(t, 5.73, 12.63)
    return at(-0.35 + 6.49 * u * u, 21.53 - 4.51 * (2 - u) * u, 0)
  }
  if (t >= 25 && t < 32) {
    const u = ease(t, 25.06, 29.84)
    return at(1.32 - 0.68 * Math.sin(u * Math.PI), 18.82 + 5.39 * u, 0)
  }
  const x = coreTime(t)
  if (t >= 155 && x >= 61.5) {
    const p = ride(63.5)
    const u = ease(x, 61.5, 64.96)
    return at(mix(p.x, -1.11, u), mix(p.z, 1.87, u), 0)
  }
  // Walk ahead on the same curved street and keep clear of a visitor
  // pausing at a shop window or taking the inside edge of a bend.
  const lead =
    2 +
    (1 - ease(x, 7.5, 10)) * 0.66 +
    1.04 * ease(x, 32, 34) +
    0.82 * ease(x, 34, 36) -
    1.86 * ease(x, 39, 41)
  const p = ride(x + lead)
  if (t >= 155) p.x += 0.91 * (1 - ease(t, 156, 158.2))
  if (x > 16 && x < 26) {
    const a = ease(x, 16, 18.91) * (1 - ease(x, 21.15, 24.69))
    p.lerp(V(-3.4, 0, 4.32), a)
  }
  if (x > 38 && x < 43) p.z -= 0.53 * ease(x, 38, 40)
  return at(p.x, p.z, 0)
}
export function guidePose(t: number, eye: ReturnType<typeof V>, waiting = false) {
  const p = guideFoot(t),
    b = guideFoot(t + 0.035),
    a = guideFoot(t - 0.035)
  const diff = b.sub(a)
  const speed = waiting ? 0 : clamp(diff.length() / 0.056)
  const toward = Math.atan2(eye.x - p.x, eye.z - p.z)
  const away = Math.atan2(diff.x, diff.z)
  const turn = waiting ? 0 : speed * ease(t, 5.94, 6.74)
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  const yaw = toward + wrap(away - toward) * turn
  const wave = waiting ? 0.5 : 1 - ease(t, 5.54, 6.3)
  const point = t >= 155 ? ease(t, 162.4, 163.5) * (1 - ease(t, 166, 168)) : 0
  return { p, yaw, wave, motion: speed, point, head: clamp(wrap(toward - yaw), -0.57, 0.57) }
}
const viewAt = (time: number, reduced: boolean) => {
  let view = 0
  for (const [t, n] of shots) if (t <= time) view = n
  return reduced ? 0 : view
}
interface Bookmark {
  time: number
  active: Activity | ''
  view: number
  left: boolean
  deliveries: number
  high: boolean
  angle: number
}
export class SantaTour {
  g: Game
  saved: Bookmark | null = null
  page = 0
  dialogue = new Dialogue()
  picked = false
  parcel: { toy: number; paint: number } | null = null
  nextPaw = 0
  constructor(g: Game) {
    this.g = g
  }
  reset() {
    this.parcel = null
    this.saved = null
    this.page = 0
    this.dialogue.clear()
    this.nextPaw = 0
    this.picked = false
  }
  get host() {
    const g = this.g,
      v = g.visit
    if (v.active === 'train') {
      // The conductor is riding the open carriage immediately behind the engine.
      if (v.view === 3) return null
      const a = v.train - 3.14 / railRadius
      return { p: trackPoint(a, railRadius, 0.98), yaw: a - 1.06, wave: 0.92, motion: 0, point: 0, head: 0.1 }
    }
    if (g.kingdom.ending) return { p: V(-2, 0, 19), yaw: 0, wave: 1, motion: 0, point: 0, head: 0 }
    if (
      g.kingdom.selected &&
      ['forest', 'bakery', 'post', 'stable', 'cottage', 'lake', 'caves'].includes(g.kingdom.id)
    ) {
      const k = g.kingdom,
        p = k.pose.point(-1.36, 0, 0.36)
      return {
        p,
        yaw: Math.atan2(g.feet.eye.x - p.x, g.feet.eye.z - p.z),
        wave: 0.6,
        motion: 0,
        point: 0.24,
        head: 0.12,
      }
    }
    if (g.kingdom.auto && g.trip < 14.48) {
      const a = guidePose(Math.min(g.trip, 12.44), g.feet.eye)
      const turn = ease(g.intro, 30, 32.86)
      a.yaw += 1.73 * (1 - turn)
      a.wave *= ease(g.intro, 31.44, 33)
      a.head -= 0.44 * (1 - turn)
      if (g.trip > 10.5) {
        const t = g.trip
        a.p.x = mix(a.p.x, 6.17, ease(t, 10.5, 12.6))
        a.p.z -= 1.72 * ease(t, 11.23, 12.95)
        a.p.x += 1.77 * ease(t, 12.48, 13.85)
        a.p.z += 1.094 * ease(t, 13.62, 14.46)
        a.p.y += 0.3 * ease(t, 12.93, 13.83)
        a.motion = mix(a.motion, 0.7, ease(t, 11.48, 12.45)) * (1 - ease(t, 13.96, 14.46))
        a.yaw =
          mix(1.61, 2.46, ease(t, 10.5, 11.76)) - 0.92 * ease(t, 11.88, 13.14) - 2.77 * ease(t, 13.25, 14.44)
        a.wave = ease(t, 13.95, 14.46)
        a.head = 0
      }
      return a
    }
    if (v.active || g.flight >= 0 || g.mode === 'globe') return null
    const t =
      g.mode === 'tour'
        ? g.trip
        : this.saved && !this.saved.left && !this.saved.active
          ? this.saved.time
          : -10
    if (t < 0 || (t > 101.17 && t < 113)) return null
    return guidePose(t, g.feet.eye, g.mode !== 'tour')
  }
  get veil() {
    const g = this.g
    if (g.mode !== 'tour' || g.reduced || g.paused || g.reading) return 0
    const t = g.trip
    if (g.kingdom.selected) return g.kingdom.veil
    let nearest = 100
    for (const cut of [13, 25, 32, 62, 113, 155])
      if (cut !== 13 || !g.kingdom.full) nearest = Math.min(nearest, Math.abs(t - cut))
    const close = Math.exp(-(nearest * nearest) * 26)
    let camera = 0
    for (const [time] of shots) camera = Math.max(camera, 0.76 * Math.exp(-((t - time) ** 2) * 93))
    return Math.max(close, camera)
  }
  take() {
    const g = this.g,
      v = g.visit
    if (g.mode !== 'tour') return
    g.kingdom.save()
    this.saved = {
      time: g.trip,
      active: v.active,
      view: v.view,
      left: false,
      deliveries: v.deliveries,
      high: v.high,
      angle: v.train,
    }
    if (g.kingdom.full && g.trip < 3) {
      g.trip = 3
      g.feet.eye.copy(walkingEye(3))
      g.feet.pitch = -0.092
      g.feet.yaw = -0.028
      g.fx.burst(V(-0.38, 2, 22.52), 90, 1.5, 1)
      g.audio.cue('gust')
    }
    // Once the eye crosses the sill a takeover owns the workbench controls.
    if (
      g.kingdom.full &&
      !v.active &&
      g.trip < 13 &&
      g.feet.eye.x >= 3.63 &&
      Math.abs(g.feet.eye.z - 17) < 0.93
    ) {
      g.trip = 13
      this.saved.time = 13
      this.saved.active = 'factory'
      this.begin('factory')
    }
    g.mode = 'walk'
    g.paused = false
    v.message = ''
    v.cut = -100
    g.hint = ''
    // Keep the live camera and the very same car, workbench and flying parcels.
    if (!v.active) g.look.set(0, 0)
    g.feet.release()
    g.notify()
  }
  leaving(exit: boolean) {
    const b = this.saved
    if (!b || b.left) return
    b.left = true
    if (exit && b.active && b.active !== 'outing' && !this.g.kingdom.full) {
      b.time = b.active === 'sky' ? 155 : b.active === 'train' ? 62 : 25
      b.active = ''
    }
  }
  resume() {
    const g = this.g,
      v = g.visit,
      b = this.saved
    if (!b || v.pending) return
    g.focus()
    g.panel = ''
    g.paused = false
    g.sound()
    g.kingdom.restore()
    let t = b.time
    const same = !b.left && v.active === b.active
    if (same && v.active === 'sky') t = 113 + clamp(v.elapsed, 0, 41.999)
    if (same && v.active === 'train') t = 32 + railSecond(v.train)
    g.mode = 'tour'
    g.trip = t
    g.hint = ''
    v.message = ''
    if (!same || !v.active) {
      g.look.set(0, 0)
      v.cut = g.time
      if (!same) {
        v.active = b.active
        v.view = b.view
        v.high = b.high
        v.height = b.high ? 1 : 0
        v.fast = false
        v.train = b.angle
        v.elapsed = b.active === 'sky' ? t - 113 : b.active === 'train' ? t - 32 : 0
        v.deliveries = b.deliveries
        v.parcels = []
      }
    }
    // A detour outlasts the live effects. Return the flyover, cocoa glow and
    // lighting sequence to their point in the tour without clearing toys.
    if (t >= 79.9 && t < 92.9) g.fx.mug = g.time - (t - 79.9)
    if (t >= 101.2 && t < 113) g.fx.bell = g.time - (t - 101.2)
    else if (t >= 97 && t < 101.2) g.fx.bell = -100
    if (t >= 166) {
      g.fx.finale = g.time - (t - 166)
      g.fx.lit = t >= 170
    }
    this.saved = null
    this.dialogue.clear()
    this.advance(0)
    g.notify()
  }
  skip() {
    const g = this.g
    if (g.mode !== 'tour' || g.reading) return
    const next = stops[this.page + 1]?.[0]
    g.paused = false
    if (g.kingdom.skip(next)) return
    if (next === undefined) {
      g.fx.lit = true
      g.fx.finale = g.time - 13
      g.trip = duration
      g.greet(true)
      return
    }
    g.trip = next
    g.look.set(0, 0)
    if (g.flight >= 0) g.fx.bell = -100
    this.begin(activityAt(next))
    this.advance(0)
    g.visit.cut = g.time
    g.notify()
  }
  private begin(id: Activity | '') {
    const g = this.g,
      v = g.visit
    g.look.set(0, 0)
    g.feet.release()
    v.active = id
    v.view = 0
    v.elapsed = 0
    v.height = 0
    v.high = v.fast = false
    v.message = ''
    v.parcels = []
    if (id === 'factory') {
      v.packed = -100
      v.wrapped = false
      v.toy = 1
      v.paint = 0
      this.picked = false
      if (!g.kingdom.full) g.audio.cue('door')
    } else if (id === 'train') {
      v.train = 0
      v.nextClack = 0
      v.soundHorn()
    } else if (id === 'sky') {
      g.kingdom.rings = g.kingdom.lane = g.kingdom.steering = 0
      g.fx.bell = -100
      v.deliveries = 0
      g.audio.cue('gust')
    }
    g.notify()
  }
  advance(dt: number) {
    const g = this.g,
      v = g.visit,
      prev = g.trip
    if (g.kingdom.full && prev < 25 && dt > 0) dt = advanceClock(prev, dt)
    if (g.kingdom.direct(dt)) return
    const t = (g.trip = Math.min(duration, prev + dt))
    const hit = (s: number) => prev < s && s <= t
    const id = activityAt(t)
    if (v.active !== id) this.begin(id)
    if (g.kingdom.full && prev < 25) openingSounds(g, seconds(prev), seconds(t))
    const changed = this.dialogue.sync(g, prev, t, g.kingdom.full && t < 25 ? arrival : undefined)
    const page = chapter(t)
    if (this.page !== page || changed) {
      this.page = page
      g.notify()
    }
    if (!g.kingdom.full && hit(0.07)) {
      g.audio.cue('bell', V(0, 3, 22))
      g.fx.shower = g.time
    }
    if (!g.kingdom.full && hit(1.14)) g.audio.cue('phrase')
    if (hit(11.97) || hit(24.41) || hit(31.51) || hit(61.51) || hit(112.61) || hit(154.51))
      g.audio.cue('gust')
    if (id === 'factory') {
      if (hit(16.99) && !this.picked && !v.busy && !v.wrapped) v.choose(1, 2)
      if (t >= 20.51 && v.packed < 0 && !v.wrapped) v.pack()
    }
    if (hit(27.92) || hit(43.67)) v.soundHorn()
    if (id === 'train' || id === 'sky') {
      const start = id === 'train' ? 32 : 113
      v.elapsed = Math.max(0, t - start) - dt
      if (viewAt(prev, g.reduced) !== viewAt(t, g.reduced) || hit(start)) {
        v.view = viewAt(t, g.reduced)
        g.look.set(0, 0)
      }
    }
    if (hit(63.84)) {
      g.fx.door = g.time
      g.audio.cue('door', V(-4, 1.6, 15))
    }
    if (hit(79.9)) {
      g.fx.mug = -100
      g.fx.action(8)
    }
    for (let i = 0; i < 8; i++) if (hit(89.65 + i * 0.749)) g.fx.action(i)
    if (hit(101.2)) {
      g.fx.bell = -100
      g.fx.action(9)
    }
    if (id === 'sky') {
      if (hit(119.74) && !g.reduced) v.high = true
      if (hit(141.4)) v.high = false
      for (const drop of [122.9, 127.52, 130.24, 143.1, 147.3]) if (hit(drop)) v.drop()
    }
    if (g.kingdom.full && hit(162.9)) g.audio.layers = 255
    if (hit(166)) {
      g.fx.finale = -100
      g.fx.action(10)
    }
    if (hit(duration)) {
      g.greet(true)
    }
    if (id) return
    const p = walkingEye(t)
    if (g.kingdom.full && t < 13) {
      // approach a little to the left so the brass handle and Santa share the frame
      p.x += 1.29 * ease(t, 11.18, 13) - 0.29 * ease(t, 6.61, 8.6) * (1 - ease(t, 8.66, 10.5))
      p.y -= 0.04 * ease(t, 11.18, 13)
    }
    const host = guideFoot(t)
    const dir = host
      .clone()
      .add(V(0, 1.36, 0))
      .sub(p)
      .normalize()
    if (t < 13) {
      dir.lerp(V(1, g.kingdom.full ? -0.08 : -0.035, 0), ease(t, 10.68, 12.91)).normalize()
      if (g.kingdom.full && !g.reduced) {
        dir.y += 0.18 * ease(t, 8, 9.67) * (1 - ease(t, 9.75, 11.27))
        dir.normalize()
      }
    } else if (t < 32) {
      dir.lerp(V(2.16, 1.62, 23.14).sub(p).normalize(), 0.61 * ease(t, 29.4, 31.89)).normalize()
    } else {
      const core = coreTime(t),
        scenic = lookAt(core).sub(p).normalize()
      const follow =
        t < 155
          ? 0.51 * ease(t, 62.1, 64) * (1 - ease(t, 72, 77)) +
            0.21 * ease(t, 80.85, 83) * (1 - ease(t, 86, 89))
          : (0.55 + 0.45 * (1 - ease(t, 158.45, 159.78))) * (1 - ease(t, 162, 165.6))
      dir.copy(scenic.lerp(dir, follow)).normalize()
    }
    if (g.time - g.lastLook > 1.4) g.look.multiplyScalar(Math.exp(-dt * 1.85))
    g.feet.eye.copy(p)
    g.feet.pitch = clamp(Math.asin(clamp(dir.y, -1, 1)) + g.look.y, -1.4, 1.4)
    g.feet.yaw = Math.atan2(-dir.x, -dir.z) + g.look.x
    if (dt > 0 && g.time >= this.nextPaw && t > 5.83 && t < 165.8) {
      this.nextPaw = g.time + 0.49
      const q = host.clone()
      q.x += 0.13 * Math.sin(t * 6.4)
      g.fx.mark(q, 0, 0.099, false)
      g.audio.cue(t > 98 && t < 107 ? 'wood' : 'step', q)
    }
  }
}
