import { closeGame } from './challenges.ts'
import type { Game } from './game.ts'
import { V, clamp, smooth, tau, ground, blocked } from './layout.ts'
import { type Ray, type PerspectiveCamera } from 'three'
import { railAngle } from './santaTour.ts'
import { cameraPose } from './tour.ts'

import { isPlace, type Place } from './kingdom.ts'
export type Activity = BaseActivity | 'outing'
type BaseActivity = 'factory' | 'train' | 'sky'
export type Stop = BaseActivity | Place | 'kingdom' | 'tree' | 'bridge' | 'chimes' | 'cocoa' | 'gate' | 'tour'
export const spots: Record<BaseActivity, { at: ReturnType<typeof V>; name: string }> = {
  train: { at: V(2.16, 1.55, 23.14), name: 'Ride the train' },
  sky: { at: V(-0.28, 1.04, -8), name: 'Fly the sleigh' },
  factory: { at: V(4.04, 1.53, 17), name: 'Enter the factory' },
}
export const railRadius = 25.36
export const trackPoint = (a: number, r = railRadius, y = 0.13) => V(r * Math.sin(a), y, r * Math.cos(a))
const landings: Record<
  Exclude<Stop, Activity | Place | 'kingdom' | 'tour'>,
  [number, number, number, number]
> = {
  tree: [0, 4.7, 0, -0.14],
  cocoa: [-3.68, 5.85, 1.55, -0.18],
  bridge: [10.38, -2.63, -0.47, 0.13],
  chimes: [10.38, 3.5, 1.57, -0.08],
  gate: [-0.3, 23.77, 0, 0.14],
}
const rest: Record<BaseActivity, [number, number, number, number]> = {
  train: [0.03, 22.87, -1.65, 0.02],
  factory: [1.57, 17, -Math.PI / 2, 0.09],
  sky: [-2.79, -7.81, -1.52, 0.04],
}
export const toys = ['Teddy bear', 'Toy engine', 'Drum']
export const paints = [0xdb3546, 0x169888, 0x4487db, 0xffb737]
export const toyPos = V(6.955, 1.09, 17)
export const giftPos = (i: number) =>
  V((i % 2 === 0 ? -1 : 1) * (0.57 + 0.49 * Math.floor(i / 2)), 0.242, -0.035 - 0.16 * Math.cos(i * 1.57))
const lap = 42
// One circuit has a short runway, a high curve over the station and a long,
// shallow descent between the tower and the tree. The team faces local +Z.
export function airPose(seconds: number, high = 0) {
  const t = clamp(seconds / lap),
    a = t * tau,
    b = Math.sin(a),
    c = Math.cos(a)
  const up = smooth(t / 0.208) * smooth((1 - t) / 0.142)
  const h = up * (13.3 + 4.1 * (1 - c) * 0.5 + high * 3.54 + 1.35 * Math.sin(a * 2))
  const pitch =
    -0.48 * Math.sin(Math.PI * clamp(t / 0.218)) + 0.16 * Math.sin(Math.PI * clamp((t - 0.849) / 0.106))
  const yaw =
    Math.atan2(14.45 * c, 12 * b) -
    0.42 * smooth((t - 0.162) / 0.153) * smooth((0.728 - t) / 0.145) -
    0.375 * smooth((t - 0.705) / 0.099) * smooth((0.945 - t) / 0.061)
  return {
    position: V(14.45 * b, 0.196 + h, -8 + 12 * (1 - c)),
    yaw,
    pitch,
    bank: 0.084 * up * (1 + Math.cos(a * 3)),
    up,
  }
}
export const poseAt = (g: Game) => {
  const p = airPose(g.visit.active === 'sky' ? g.visit.elapsed : 0, g.visit.height)
  const drift = g.kingdom.steering * p.up * 2.35
  p.position.x += Math.cos(p.yaw) * drift
  p.position.z -= Math.sin(p.yaw) * drift
  return p
}
const facing = (yaw: number) => V(Math.sin(yaw), 0, Math.cos(yaw))
const setEye = (g: Game, p: ReturnType<typeof V>, q: ReturnType<typeof V>) => {
  const vec = q.clone().sub(p).normalize()
  g.feet.eye.copy(p)
  g.feet.pitch = clamp(Math.asin(vec.y) + g.look.y, -1.26, 1.18)
  g.feet.yaw = Math.atan2(-vec.x, -vec.z) + g.look.x
}
export class Excursions {
  g: Game
  active: Activity | '' = ''
  elapsed = 0
  height = 0
  high = false
  fast = false
  view = 0
  train = 0
  wheels = 0
  toot = -100
  nextClack = 0
  toy = 0
  paint = 0
  presents: { toy: number; paint: number; ribbon?: number }[] = []
  packed = -100
  wrapped = false
  message = ''
  msgUntil = -1
  parcels: {
    start: number
    miss?: boolean
    physical?: boolean
    p: ReturnType<typeof V>
    to: ReturnType<typeof V>
    color: number
    toy?: number
    ribbon?: number
  }[] = []
  deliveries = 0
  pending: Stop | 'exit' | null = null
  cut = -100
  crossing = -10
  constructor(game: Game) {
    this.g = game
  }
  get outside() {
    return this.g.kingdom.overview || (this.active !== '' && this.view === 2)
  }
  get craftTime() {
    return this.g.time - this.packed
  }
  get busy() {
    return this.craftTime < 2.48
  }
  get veil() {
    if (this.g.reduced) return 0
    const transition = Math.exp(-Math.pow((this.g.time - this.crossing - 0.34) * 6.18, 2))
    return Math.max(transition, 0.84 * Math.exp(-Math.pow((this.g.time - this.cut) * 10.2, 2)))
  }
  note(text: string, seconds = 2.85) {
    this.message = text
    this.msgUntil = this.g.time + seconds
    this.g.notify()
  }
  reset() {
    this.cut = -100
    this.pending = null
    this.active = ''
    this.view = 0
    this.elapsed = 0
    this.crossing = -100
    this.message = ''
    this.packed = -100
    this.wrapped = false
    this.height = 0
    this.high = this.fast = false
    this.parcels = []
    this.g.look.set(0, 0)
    this.g.feet.release()
  }
  go(where: Stop | 'exit') {
    const g = this.g
    if (this.pending) return
    g.explore.clear()
    closeGame(g)
    g.kingdom.overview = false
    if (g.mode === 'tour') g.takeOver()
    if (where !== 'tour') g.santa.leaving(where === 'exit')
    this.message = ''
    g.focus()
    g.panel = ''
    g.paused = false
    g.hint = ''
    g.sound()
    if (g.mode === 'globe' && where !== 'kingdom' && where !== 'tour' && g.recordingRequested && !g.muted)
      void g.recording(true, true)
    this.pending = where
    this.crossing = g.time
    g.audio.cue(where === 'factory' ? 'door' : 'gust')
    if (g.reduced) this.arrive()
    g.notify()
  }
  arrive() {
    const g = this.g,
      where = this.pending
    if (!where) return
    this.pending = null
    if (where === 'tour' || where === 'kingdom') {
      g.start(where, g.muted)
      return
    }
    const before = this.active
    this.view = 0
    this.active = ''
    this.elapsed = 0
    this.height = 0
    this.high = this.fast = false
    g.mode = 'walk'
    g.trip = 13
    g.hint = ''
    g.look.set(0, 0)
    g.feet.release()
    const land = ([x, z, yaw, pitch]: number[]) => {
      g.feet.eye.set(x, 1.65 + ground(x, z), z)
      g.feet.yaw = yaw
      g.feet.pitch = pitch
    }
    if (isPlace(where)) {
      g.kingdom.enter(where)
    } else if (where === 'exit') {
      land(before === 'outing' ? g.kingdom.land() : before ? rest[before] : landings.gate)
      if (before === 'sky' && this.deliveries)
        this.note(this.deliveries + (this.deliveries === 1 ? ' present delivered' : ' presents delivered'))
    } else if (where === 'train' || where === 'sky' || where === 'factory') {
      this.active = where
      if (where === 'train') {
        this.train = 0
        this.soundHorn()
        this.nextClack = 0
        this.note('Snowbell Express · Drag to look around')
      } else if (where === 'sky') {
        g.kingdom.rings = g.kingdom.lane = g.kingdom.steering = 0
        this.deliveries = 0
        this.parcels = []
        g.fx.bell = -100
        g.audio.cue('bridge')
        this.note(
          this.presents.length
            ? 'Tap a rooftop to deliver your ' + toys[this.presents[0].toy].toLowerCase()
            : 'Tap a rooftop to send a present',
          4.6,
        )
      } else {
        this.packed = -100
        this.wrapped = false
        g.audio.cue('phrase')
      }
    } else land(landings[where])
    g.notify()
  }
  actionAt(ray: Ray, fire: boolean, key: boolean) {
    const g = this.g
    for (const id of ['train', 'sky', 'factory'] as BaseActivity[]) {
      const item = spots[id],
        d = ray.origin.distanceTo(item.at)
      if (
        d > 5.1 ||
        blocked(ray.origin, item.at, id === 'train' ? 'station' : id === 'factory' ? 'workshop' : '')
      )
        continue
      if (ray.distanceToPoint(item.at) < (id === 'train' ? 0.76 : 1.06) + (key ? 0.22 : 0)) {
        if (fire) this.go(id)
        return item.name
      }
    }
    if (
      fire &&
      !key &&
      g.feet.eye.length() > 19 &&
      ray.distanceToPoint(trackPoint(this.train, railRadius, 1.37)) < 1.8 &&
      ray.origin.distanceTo(trackPoint(this.train)) < 9
    ) {
      this.go('train')
      return spots.train.name
    }
    return ''
  }
  soundHorn() {
    if (this.g.time - this.toot < 0.67) return
    this.toot = this.g.time
    this.g.audio.cue('steam')
    this.g.fx.burst(trackPoint(this.train + 0.044, railRadius, 2.42), 22, 1.38, 0, 1.2)
  }
  changeView() {
    this.cut = this.g.time
    this.view = (this.view + 1) % 4
    if (this.g.player.view) this.g.player.reset()
    this.g.look.set(0, 0)
    this.note(
      ['On board', 'Scenic view', 'The whole globe', this.active === 'sky' ? 'Facing Santa' : 'Window seat'][
        this.view
      ],
      1.5,
    )
  }
  choose(toy: number, paint: number) {
    if (this.busy) return
    this.packed = -100
    if (this.g.santa.saved) this.g.santa.picked = true
    this.wrapped = false
    this.toy = toy
    this.paint = paint
    this.g.audio.cue('chime', undefined, 1 + toy * 2 + (paint % 2))
    this.g.notify()
  }
  pack() {
    if (this.busy) return
    this.packed = this.g.time
    this.wrapped = false
    this.g.audio.cue('paper')
    this.g.fx.burst(toyPos.clone().add(V(0, 0.39, 0)), 58, 1.45, 1, 0.93)
    this.g.notify()
  }
  drop(ray?: Ray) {
    const g = this.g
    if (this.parcels.some((x) => g.time - x.start < 0.56)) return
    if (this.elapsed < 2 || this.elapsed > lap - 2) {
      this.note('Presents can fly once we’re above the roofs', 1.65)
      return
    }
    const p = poseAt(g).position
    const buildings = [
      [-7, 14],
      [7, 17],
      [10.8, 13],
      [-10, -2],
      [-15, 12],
      [-17, 4],
      [-18, -4],
      [17, -5],
      [13, -14],
      [5, -17],
      [-2, -18],
      [-14, -12],
      [17.5, 10],
    ]
    let best = Infinity,
      to = V()
    for (let i = 0; i < buildings.length; i++) {
      const [x, z] = buildings[(i + this.deliveries) % buildings.length],
        q = V(x, 6.7, z)
      const d = ray
        ? ray.distanceToPoint(q)
        : q.distanceTo(p.clone().addScaledVector(facing(poseAt(g).yaw), 6)) +
          Math.abs(Math.sin(this.deliveries * 7 + i)) * 4
      if (d < best) {
        best = d
        to = q
      }
    }
    if (ray && g.mode === 'walk' && best > 1.92) {
      this.note('Missed the roof. Aim at a chimney.')
      g.audio.cue('snow')
      return
    }
    // A guided run only consumes the workshop toy from this run. Santa
    // supplies the other parcels. Personal presents stay on the tree.
    const i = g.mode === 'tour' ? (g.santa.parcel ? this.presents.indexOf(g.santa.parcel) : -1) : 0
    const gift = i >= 0 ? this.presents.splice(i, 1)[0] : undefined
    const dir = facing(poseAt(g).yaw)
    const launch = p
      .clone()
      .addScaledVector(dir, 2.54)
      .add(V(-0.43 * dir.z, 1.25, 0.43 * dir.x))
    this.parcels.push({
      start: g.time,
      p: launch,
      to,
      color: gift?.paint ?? (this.deliveries + this.parcels.length) % 4,
      toy: gift?.toy,
      ribbon: gift?.ribbon,
    })
    g.audio.cue('throw')
    g.notify()
  }
  parcel(i: number) {
    const o = this.parcels[i]
    const a = clamp((this.g.time - o.start) / 1.47)
    if (o.physical) {
      const p = o.p.clone().lerp(o.to, a)
      p.y += 0.5 * 9.81 * 1.47 * 1.47 * a * (1 - a)
      p.x += this.g.wind * a * (1 - a)
      return p
    }
    const p = o.p.clone().lerp(o.to, a * a)
    p.y += Math.sin(a * Math.PI) * 1.92
    return p
  }
  tick(dt: number) {
    const g = this.g,
      t = g.time
    if (this.pending && t - this.crossing >= 0.34) this.arrive()
    if (this.message && t >= this.msgUntil) {
      this.message = ''
      g.notify()
    }
    if (!this.wrapped && this.packed >= 0 && this.craftTime >= 2.48) {
      this.wrapped = true
      g.kingdom.collect('Kindness')
      const toy = { toy: this.toy, paint: this.paint, ...(g.eve.ribbon ? { ribbon: g.eve.ribbon } : {}) }
      this.presents.push(toy)
      if (g.mode === 'tour' || g.santa.saved?.active === 'factory') g.santa.parcel = toy
      if (this.presents.length > 8) this.presents.shift()
      const at = giftPos(this.presents.length - 1)
      g.fx.burst(at, 78, 1.9, 1)
      g.audio.cue('resolve')
      if (this.active === 'factory')
        this.note('Your ' + toys[this.toy].toLowerCase() + ' is under the tree', 3.25)
      g.notify()
    }
    if (dt > 0)
      for (let j = 0; j < this.parcels.length; j++) {
        const p = this.parcel(j)
        g.fx.emit(p, V(0, 0.24, 0), 0.53, 0.07, 1, 0.62)
      }
    this.parcels = this.parcels.filter((o) => {
      if (t - o.start < 1.47) return true
      if (o.miss) {
        g.fx.burst(o.to, 25, 1.4, 0)
        g.audio.cue('snow', o.to)
        return false
      }
      g.fx.burst(o.to, 80, 2.8, 1, 1)
      g.audio.cue('chime', undefined, this.deliveries % 8)
      g.eve.deliver(o.to, t)
      this.deliveries++
      if (o.toy !== undefined && this.active === 'sky') this.note(toys[o.toy] + ' delivered', 1.8)
      if (this.active === 'sky' && this.deliveries % 5 === 0) {
        const pose = poseAt(g),
          p = pose.position.clone().addScaledVector(facing(pose.yaw), 9)
        p.y += 0.42
        g.fx.burst(p, 179, 3.35, 3 + ((this.deliveries / 5) % 3), 1.29)
        g.audio.cue('boom', p)
        this.note(this.deliveries + ' presents delivered!', 1.7)
      }
      g.notify()
      return false
    })
    const guiding = g.mode === 'tour'
    const speed =
      guiding && this.active === 'train'
        ? ((tau * railRadius) / 30) * (1 - 0.8 * Math.cos(((g.trip - 32) * tau) / 30))
        : this.active === 'train'
          ? g.round?.id === 'train'
            ? g.round.speed
            : (this.fast ? 9.3 : 4.77) * (0.36 + 0.64 * smooth(this.elapsed / 1.85))
          : 2.61
    if (guiding && g.kingdom.full && g.trip < 25 && this.active !== 'outing')
      this.train = (tau + ((((g.intro - 77) * 2.61) / railRadius) % tau)) % tau
    else if (guiding && g.trip <= 32 && this.active !== 'outing')
      this.train = (tau + ((g.trip - 32) * 2.61) / railRadius) % tau
    else if (guiding && this.active === 'train') this.train = railAngle(g.trip - 32)
    else this.train = (this.train + (dt * speed) / railRadius) % tau
    this.wheels += (dt * speed) / 0.29
    if (!this.active) return
    if (!g.paused && g.time - g.lastLook > 2.6) g.look.multiplyScalar(Math.exp(-dt * 1.39))
    if (this.active === 'outing') {
      g.kingdom.tick(dt)
      return
    }
    const old = this.elapsed
    const challenge = g.round
    this.elapsed += dt * (challenge?.isFlying && challenge.aim ? 0.14 : 1)
    if (challenge?.isFlying && challenge.aim) this.elapsed = Math.min(36.65, this.elapsed)
    if (this.active === 'factory') {
      setEye(g, V(4.83, 1.61, 17), V(7.08, 1.43, 17))
      return
    }
    if (this.active === 'train') {
      const a = this.train
      if (speed > 0.09 && t >= this.nextClack) {
        this.nextClack = t + 1.55 / Math.max(1, speed)
        g.audio.cue('rail')
      }
      if (this.view === 3) {
        const car = a - 3.147 / railRadius
        setEye(g, trackPoint(car, railRadius + 0.27, 2.086), trackPoint(car + 0.092, 9, 2.49))
      } else if (this.view === 1) {
        setEye(
          g,
          trackPoint(a - 0.299, railRadius + 1.65, 5.72),
          trackPoint(a - 0.104, railRadius - 0.22, 1.85),
        )
      } else {
        const eye = trackPoint(
          a - 0.022,
          railRadius - 0.18,
          2.67 + (g.reduced ? 0 : 0.026 * Math.sin(this.wheels * 2)),
        )
        setEye(g, eye, trackPoint(a + 0.282, railRadius - 0.78, 1.29))
      }
      return
    }
    this.height +=
      ((challenge?.isFlying ? challenge.rise : this.high ? 1 : 0) - this.height) * (1 - Math.exp(-dt * 1.26))
    const k = g.kingdom
    if (guiding) k.lane = (clamp(Math.floor((this.elapsed - 5.5) / 5), 0, 5) % 3) - 1
    k.steering += (k.lane - k.steering) * (1 - Math.exp(-dt * 3))
    for (let i = 0; i < 6; i++) {
      const mark = 8 + 5 * i
      if (old < mark && this.elapsed >= mark && Math.abs(k.steering - ((i % 3) - 1)) < 0.64) {
        k.rings++ // retain the original invisible flight waypoints
      }
    }
    const pose = poseAt(g),
      p = pose.position,
      dir = facing(pose.yaw),
      up = pose.up
    if (this.view === 3) {
      const eye = p
        .clone()
        .addScaledVector(dir, 3.285)
        .add(V(0, 2.05 - 2.46 * pose.pitch, 0))
      setEye(g, eye, p.clone().add(V(0, 1.43, 0)))
    } else if (this.view === 1) {
      const eye = p
        .clone()
        .addScaledVector(dir, -6.48)
        .add(V(0, 3.35 + 1.97 * up, 0))
      eye.addScaledVector(V(dir.z, 0, -dir.x), 2.58)
      // Approach the platform on the near side of the clock tower. Pull up
      // over the chalet roof, then ease down into the main lane.
      const landing = smooth((this.elapsed - 35.13) / 4.11)
      const roof = 1 - smooth((this.elapsed - 40.43) / 1.52)
      eye.lerp(p.clone().add(V(-4.57, 5.72 + 5.46 * roof, 1.95)), landing)
      const offset = eye
        .clone()
        .sub(V(0, 8, 0))
        .clampLength(0, 26.44)
      setEye(g, offset.add(V(0, 8, 0)), p.clone().addScaledVector(dir, 1.71))
    } else {
      const eye = p
        .clone()
        .addScaledVector(dir, 1.07 + 0.32 * pose.pitch)
        .add(V(0, 2.023, 0))
      const forward = p
        .clone()
        .addScaledVector(dir, 5.2)
        .add(V(0, 1.39 - 4.31 * pose.pitch - 1.38 * up, 0))
      setEye(g, eye, forward)
    }
    if (challenge?.id === 'sky' && challenge.blend > 0) {
      // Only used while the player is steering. Let the roofs drift through
      // the frame and ease back to the chosen seat when the gift is away.
      const u = smooth(challenge.blend)
      const pos = p.clone().add(V(0, 3, 0))
      const to = challenge.destination.clone().sub(pos)
      const span = Math.hypot(to.x, to.z)
      if (span < 5) {
        const back = span > 0.1 ? V(to.x / span, 0, to.z / span) : facing(pose.yaw)
        pos.addScaledVector(back, span - 5)
      }
      const f = g.feet
      const aim = challenge.destination.clone().sub(pos).normalize()
      const sway = g.reduced ? 0 : Math.sin(challenge.t * (0.72 + 0.17 * challenge.count))
      const diff = Math.atan2(-aim.x, -aim.z) - f.yaw + (0.11 + 0.032 * challenge.count) * sway
      f.eye.lerp(pos, u)
      f.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * u
      f.pitch += (Math.asin(aim.y) - f.pitch + 0.054 * sway) * u
    }
    if (Math.floor(this.elapsed / 0.517) !== Math.floor(old / 0.517)) g.audio.cue('trot')
    if (challenge?.id === 'sky' && this.elapsed >= lap) {
      this.elapsed = 0
      challenge.note('Another lap · keep delivering')
      return
    }
    if (!guiding && old < lap - 5.1 && this.elapsed >= lap - 5.1) this.note('Returning to the sleigh landing')
    if (!guiding && this.elapsed >= lap && !this.pending && challenge?.id !== 'sky') this.go('exit')
  }
  orbit(c: PerspectiveCamera, aspect: number) {
    if (!this.outside) return
    cameraPose(c, V(), 0, 0, 0, aspect)
    const a = this.g.kingdom.overview
      ? this.g.kingdom.azimuth - this.g.look.x
      : this.active === 'sky'
        ? Math.atan2(this.g.feet.eye.x, this.g.feet.eye.z)
        : this.g.kingdom.selected && this.g.kingdom.id === 'alpine'
          ? this.g.kingdom.rail
          : this.train
    const offset = c.position.clone().sub(V(0, 16, 0))
    offset
      .applyAxisAngle(V(1, 0, 0), -0.147 - this.g.kingdom.elevation)
      .applyAxisAngle(V(0, 1, 0), a + this.g.look.x)
    c.position.copy(offset.add(V(0, 16, 0)))
    c.lookAt(0, 16, 0)
    c.updateMatrixWorld()
  }
}
