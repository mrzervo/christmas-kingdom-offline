import * as T from 'three'
import type { Game } from './game.ts'
import { V, clamp, smooth, solids, ground, walkable } from './layout.ts'
import { cableFrame, lookoutFrame } from './rideMounts.ts'
import { hill, viaductTunnel } from './kingdom.ts'
import { poseAt } from './excursions.ts'
import { benchTop, railFrame, onAlpine, railShot } from './rideMounts.ts'
export const views = ['First person', 'Follow', 'Orbit', 'Selfie'] as const
export const poses = ['Smile', 'Wave', 'Heart', 'Cocoa'] as const
export const kit = {
  Character: ['Nonbinary', 'Female', 'Male'],
  Coat: [
    'Cranberry',
    'Fir',
    'Frost',
    'Orchid',
    'Conductor',
    'Northern lights',
    'Sunrise',
    'Starlight velvet',
  ],
  Skin: ['Peach', 'Honey', 'Umber', 'Chestnut', 'Almond'],
  Hair: ['Espresso', 'Chestnut', 'Copper', 'Wheat', 'Plum'],
  Hat: ['Pompom', 'Beanie', 'Ear muffs', 'Elf cap'],
  Scarf: ['Honey', 'Snow', 'Rose', 'Mint', 'Berry', 'Glacier', 'Aurora', 'Comet'],
  Pack: ['Satchel', 'Sapphire', 'Evergreen', 'None', 'Gift box'],
}
export const palette = {
  Coat: [0xcf2345, 0x06766d, 0x3178ba, 0x8247a3, 0x193364, 0x006380, 0xd67223, 0x69359d],
  Skin: [0xffc6a2, 0xd88955, 0x6d3525, 0x9d5138, 0xffdbad],
  Hair: [0x38202b, 0x692f21, 0xb54b25, 0xe99842, 0x482354],
  Scarf: [0xffb329, 0xffefd2, 0xff537a, 0x50d1ab, 0xb41329, 0x70dbff, 0x43eec0, 0xff8d23],
  Pack: [0x8f3821, 0x285b9f, 0x0c5c47, 0, 0xb91535],
}
export type Item = keyof typeof kit
export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0')
const storage = 'winter.traveller.1'
const novice = () => ({ Character: 0, Coat: 0, Skin: 0, Hair: 0, Hat: 0, Scarf: 0, Pack: 0 })
export function lock(g: Game, k: Item, i: number) {
  const p = g.passport,
    met = Object.keys(p.data.met).length
  if (k === 'Scarf' && i === 7 && !p.data.comet) return 'Win without mistakes or catch six bonus stars'
  if (k === 'Scarf' && i === 6 && g.explore.stamps.size < 8) return 'Find all eight winter treasures'
  if (k === 'Coat' && i === 7 && p.count < 24) return 'Complete every challenge · ' + p.count + '/24'
  if (k === 'Coat' && i === 4 && !p.data.wins.train) return 'Win the village railway challenge'
  if (k === 'Coat' && i === 5 && !p.data.wins.sky) return 'Win the sleigh delivery challenge'
  if (k === 'Coat' && i === 6 && met < 5) return 'Meet five neighbours · ' + met + '/5'
  if (k === 'Hat' && i === 3 && !p.data.wins.factory) return 'Finish the toy workshop'
  if (k === 'Scarf' && i === 5 && !p.data.snowpal) return 'Land three snowballs in a friendly rally'
  if (k === 'Pack' && i === 4 && p.count < 3) return 'Win three different games · ' + p.count + '/3'
  return ''
}
export class Traveler {
  outfit = novice()
  view = 0
  zoom = 1
  spin = 0
  tilt = 0
  pose = 0
  visible = false
  cameraDistance = 0
  position = V()
  heading = 0
  moving = 0
  stride = 0
  duckAt = -80
  waveTo = -80
  seated = false
  seatPitch = 0
  capture = false
  photo = ''
  error = ''
  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(storage) || '{}')
      for (const key of Object.keys(kit) as Item[]) {
        if (Number.isInteger(saved[key]) && kit[key][saved[key]]) this.outfit[key] = saved[key]
      }
    } catch {}
  }
  wear(g: Game, k: Item, i: number) {
    if (!kit[k][i] || lock(g, k, i)) return
    this.outfit[k] = i
    try {
      localStorage.setItem(storage, JSON.stringify(this.outfit))
    } catch {}
    g.audio.cue('pipNote', undefined, i % 6)
    g.notify()
  }
  reset() {
    this.visible = false
    this.view = this.pose = this.spin = this.tilt = 0
    this.zoom = 1
    this.photo = this.error = ''
    this.capture = false
    this.cameraDistance = 0
  }
  allowed(g: Game) {
    return (
      g.mode === 'walk' &&
      !g.explore.room &&
      !g.round &&
      !g.visit.pending &&
      !g.kingdom.overview &&
      g.entry > 0.984 &&
      (!g.visit.active ||
        (g.webgl && g.kingdom.selected && ['cable', 'wheel', 'sled', 'carousel'].includes(g.kingdom.id)) ||
        ((g.visit.active === 'train' || onAlpine(g) || g.visit.active === 'sky') && g.visit.view === 0))
    )
  }
  switch(g: Game, n: number) {
    if (!this.allowed(g)) return
    this.view = (n + views.length) % views.length
    this.spin = this.tilt = this.pose = this.cameraDistance = 0
    this.zoom = 1
    if (this.view === 3) this.pose = 1
    g.notify()
  }
  magnify(amount: number) {
    this.zoom = clamp(this.zoom * amount, 0.68, 2.65)
  }
  drag(dx: number, dy: number) {
    this.spin -= dx * 1.75
    this.tilt = clamp(this.tilt - dy * 1.37, -1.09, 0.68)
  }
  update(g: Game, c: T.PerspectiveCamera, dt: number) {
    const v = g.visit,
      alpine = onAlpine(g),
      train = v.active === 'train' || alpine
    this.visible = false
    this.seated = false
    this.seatPitch = 0
    const seat = train ? railFrame(g, alpine, 1) : null
    if (seat && !v.pending) {
      this.seated = true
      this.position.copy(seat.point(-0.09, benchTop - 0.514, -0.73))
      this.moving = 0
      this.seatPitch = seat.pitch
      // Keep the passenger in the open coach during the exterior tour
      // angles. This is independent of the user's selected photo lens.
      if (railShot(g) > 0.35 || v.outside) {
        this.visible = true
        this.heading = seat.yaw
      }
    }
    if (!this.allowed(g)) {
      this.cameraDistance = 0
      return
    }
    if (!this.view) {
      if (this.zoom !== 1) {
        c.fov = clamp((360 / Math.PI) * Math.atan(Math.tan((c.fov * Math.PI) / 360) / this.zoom), 28, 98)
        c.updateProjectionMatrix()
      }
      return
    }
    // Personal ride cameras are opt-in during free play. Keep the guided
    // camera, the ride timestep and the NPC's mount entirely independent.
    if (g.kingdom.selected && ['wheel', 'sled', 'cable', 'carousel'].includes(g.kingdom.id)) {
      const k = g.kingdom,
        s = k.state,
        a = k.pose.angle,
        wheel = k.id === 'wheel',
        lift = k.id === 'cable',
        slope = k.id === 'sled'
      const z = -9 + k.sled * 16
      const mount = wheel
        ? lookoutFrame(g).add(V(0.11, -0.122, 0.27))
        : lift
          ? cableFrame(g).base.add(V(-0.072, -1.004, -0.19))
          : slope
            ? V(
                1.25 + s.drift * 1.4,
                hill(z) + 0.113 + 1.6 * Math.sin(Math.PI * clamp((g.time - s.lift) / 1.08)),
                z - 0.192,
              )
            : V(-0.2, 1.198 + 0.19 * Math.sin(s.phase * 3 + s.score), 2.93).applyAxisAngle(
                V(0, 1, 0),
                k.pony + (s.score * Math.PI) / 3,
              )
      const self = this.view === 3,
        high = this.view === 2
      this.seated = true
      this.moving = 0
      this.visible = true
      this.position.copy(k.pose.point(...mount.toArray()))
      this.heading =
        a +
        (k.id === 'carousel'
          ? k.pony + (s.score * Math.PI) / 3 + Math.PI / 2 - (this.view === 3 ? 0.44 : 0)
          : 0)
      this.seatPitch = slope ? 0.41 : 0
      // Keep a view through the glass instead of the hub, roof or hillside.
      const theta =
        this.heading +
        (wheel || lift
          ? clamp(this.spin, -1.35, 1.35) + (self ? 0 : high ? -0.13 : 0.22)
          : k.id === 'carousel'
            ? clamp(this.spin, -0.98, 0.98) - Math.PI / 2 + (self ? 1.18 : 0)
            : this.spin + (self ? 0 : Math.PI))
      const aim = this.position.clone().add(V(0, self ? 1.09 : 0.882, 0))
      let radius = (self ? Math.max(1.91, 1.27 / c.aspect) : high ? 4.28 : 3.14) / this.zoom
      if (wheel || lift) radius = self ? Math.min(radius, 3.21) : Math.max(radius, 2.55)
      const rise = wheel
        ? clamp(-0.032 - this.tilt, -0.1, 0.02)
        : k.id === 'carousel'
          ? clamp(0.052 - this.tilt, -0.14, 0.13)
          : clamp(
              (slope && !self ? 0.86 : self ? 0.057 : wheel || lift ? 0.065 : 0.37) - this.tilt,
              -0.22,
              wheel || lift ? 0.132 : 1.6,
            )
      c.position.copy(aim).add(V(radius * Math.sin(theta), rise * radius, radius * Math.cos(theta)))
      if (slope) c.position.y = Math.max(c.position.y, hill(c.position.z + 40) + 0.64)
      this.cameraDistance = radius
      c.lookAt(aim)
      c.fov = clamp(61 / Math.max(0.78, Math.min(this.zoom, 1.45)), 37, 86)
      c.near = 0.035
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
      return
    }
    const f = g.feet
    this.seated = !!v.active
    let yaw = f.yaw
    if (!seat) this.position.set(f.eye.x, ground(f.eye.x, f.eye.z), f.eye.z)
    if (v.active === 'sky') {
      const p = poseAt(g)
      yaw = p.yaw + Math.PI
      this.position.copy(p.position).add(V(0.38, 0.44, 0.58).applyAxisAngle(V(0, 1, 0), p.yaw))
    } else if (seat) yaw = seat.yaw - Math.PI
    const speed = f.velocity.length()
    this.moving = this.seated ? 0 : clamp(speed / 2)
    this.stride += speed * dt * 4.97
    let heading = yaw + Math.PI + (this.view === 3 && train ? -0.97 : 0)
    if (this.view === 2 && !this.seated) {
      heading =
        speed > 0.09 ? Math.atan2(f.velocity.x, f.velocity.y) : this.cameraDistance ? this.heading : heading
    }
    const delta = heading - this.heading
    this.heading +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (this.cameraDistance ? 1 - Math.exp(-dt * 14) : 1)
    const selfie = this.view === 3,
      follow = this.view === 1
    const distance =
      (selfie ? Math.max(1.76, 1.04 / c.aspect) : seat ? 3.8 : this.seated ? 4.65 : 3.36) / this.zoom
    const az = yaw + this.spin + (selfie ? Math.PI : 0) + (train ? (selfie ? -1.2 : 0.92) : 0)
    let pitch = follow ? clamp(f.pitch - 0.29 + this.tilt, -1.16, 0.66) : this.tilt - (selfie ? 0.07 : 0.195)
    const aim = this.position
      .clone()
      .add(V(0, (selfie ? 1.19 : follow ? 1.39 : 1.04) - (this.seated ? 0.18 : 0), 0))
    // The end cars can occlude the sitter when the photo lens is dragged
    // along the rails. Ease above the roofs only on those two bearings.
    if (seat) {
      const along = Math.cos(az - seat.yaw)
      const lift = smooth((Math.abs(along) - 0.52) / 0.39)
      pitch = Math.min(pitch, -(0.115 + lift * (along > 0 ? 0.976 : 0.912)))
    }
    const dir = V(Math.cos(pitch) * Math.sin(az), -Math.sin(pitch), Math.cos(pitch) * Math.cos(az))
    if (seat) dir.applyAxisAngle(V(Math.cos(seat.yaw), 0, -Math.sin(seat.yaw)), seat.pitch)
    let safe = seat ? Math.min(distance, 3.8) : distance
    if (!this.seated) {
      const ray = new T.Ray(aim, dir),
        p = V()
      for (const { box } of solids) {
        const hit = ray.intersectBox(box, p)
        if (hit) safe = Math.min(safe, Math.max(0.19, aim.distanceTo(hit) - 0.21))
      }
      for (let d = 0.16; d < safe; d += 0.14) {
        p.copy(aim).addScaledVector(dir, d)
        if (Math.hypot(p.x, p.z) > 51.3 || (Math.hypot(p.x, p.z) > 33 && !walkable(p.x, p.z, 0.1))) {
          safe = d
          break
        }
      }
    }
    // Ease back out after the player clears a wall. Collision itself is immediate.
    this.cameraDistance =
      this.cameraDistance === 0 || g.reduced
        ? safe
        : Math.min(safe, T.MathUtils.lerp(this.cameraDistance, safe, 1 - Math.exp(-dt * 13)))
    c.position.copy(aim).addScaledVector(dir, this.cameraDistance)
    c.position.y = Math.max(c.position.y, ground(c.position.x, c.position.z) + 0.32)
    this.visible = this.cameraDistance > 0.56
    c.lookAt(aim)
    c.fov = selfie ? 58 : 64
    if (seat) {
      // Cut away only the ice between the personal lens and the visitor.
      // Elsewhere the normal near plane keeps Santa's entire silhouette.
      if (alpine) {
        const margin = 0.91 + 0.35 * Math.abs(Math.cos(az - seat.yaw))
        c.near = T.MathUtils.lerp(
          0.035,
          Math.max(0.035, this.cameraDistance - margin),
          viaductTunnel(g.kingdom.rail),
        )
      }
      if (distance > 3.8)
        c.fov = (2 * Math.atan((Math.tan((c.fov * Math.PI) / 360) * distance) / 3.8) * 180) / Math.PI
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
  act(g: Game) {
    const t = g.time
    const run = this.moving * Math.sin(this.stride)
    const step = this.moving * Math.sin(this.stride * 2)
    const duck = clamp(1 - Math.abs(t - this.duckAt - 0.26) / 0.34)
    const toss = clamp(1 - Math.abs(t - g.fx.thrown - 0.18) / 0.34)
    const cup = this.pose === 3 || t - g.fx.mug < 4.65
    const wave = this.pose === 1 || this.waveTo > t
    const heart = this.pose === 2
    const right = toss ? -2.28 * toss : cup ? -1.43 : heart ? -1.04 : wave ? -0.36 : run * 0.48
    return {
      run,
      step,
      duck,
      toss,
      cup,
      wave,
      heart,
      right,
      lift: heart ? -0.42 : wave ? 2.24 + 0.34 * Math.sin(7 * t) : 0.16,
      blink: (t + 0.073) % 3.7 < 0.137,
      bob: 0.017 * step + 0.007 * Math.sin(t * 2.65) - 0.23 * duck,
    }
  }
  saveFrame(g: Game, el: HTMLCanvasElement) {
    if (!this.capture) return
    this.capture = false
    try {
      this.photo = el.toDataURL('image/png')
      if (this.photo.length < 300) throw Error()
      g.focus()
    } catch {
      this.error = 'Could not save this frame. Try another angle.'
      this.photo = ''
    }
    g.notify()
  }
}
