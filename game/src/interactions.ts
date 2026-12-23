import { Vector3, Vector2, Raycaster, PerspectiveCamera } from 'three'
import {
  seed,
  V,
  clamp,
  lever,
  mug,
  bell,
  chimes,
  star,
  solids,
  ground,
  lantern,
  windAt,
} from './layout.ts'
import { residents as neighbours } from './neighbours.ts'
import { hostSpots, personAt, games } from './activities.ts'
import { speak, deliverByHand } from './challenges.ts'
import { WalkAim } from './aim.ts'
import type { Game } from './game.ts'
export const targets = [...chimes, mug, bell, lever]
const rnd = seed(8200)
const ball = () => ({ p: V(), v: V(), life: 0, len: 0, size: 0.1, color: 0, gravity: 0 })
export const colours = ['#ecf9ff', '#ffb441', '#ffe6a4', '#f53e59', '#4debff', '#efe0ff', '#becbdc']
export class Actions {
  g: Game
  constructor(game: Game) {
    this.g = game
  }
  bell = -100
  private repeatRing = -100
  get swingAt() {
    return this.g.mode === 'walk' ? Math.max(this.bell, this.repeatRing) : this.bell
  }
  mug = -100
  finale = -100
  lit = false
  door = -100
  gust = -100
  glint = -100
  shower = -100
  thrown = -100
  struck = chimes.map(() => -100)
  near = -1
  run: number[] = []
  last = -100
  shots = Array.from({ length: 9 }, ball)
  bits = Array.from({ length: 1450 }, ball)
  cursor = 0
  marks = Array.from({ length: 130 }, () => ({ p: V(), yaw: 0, size: 0, dent: false, life: 0 }))
  m = 0
  mark(p: Vector3, yaw: number, size: number, dent: boolean) {
    const o = this.marks[this.m++ % this.marks.length]
    o.p.copy(p)
    Object.assign(o, { yaw, size, dent, life: 1 })
  }
  emit(p: Vector3, vel: Vector3, life: number, size: number, color: number, gravity = 1.8) {
    const b = this.bits[this.cursor++ % this.bits.length]
    b.p.copy(p)
    b.v.copy(vel)
    b.life = b.len = life
    b.size = size
    b.color = color
    b.gravity = gravity
  }
  burst(p: Vector3, n: number, speed: number, color: number, gravity = 2) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2,
        u = 2 * rnd() - 1,
        r = Math.sqrt(1 - u * u),
        f = color >= 3 && color <= 5
      const v = V(r * Math.cos(a), u + (f ? 0.13 : 0.33), r * Math.sin(a)).multiplyScalar(
        speed * (f ? 0.84 + 0.2 * rnd() : rnd()),
      )
      this.emit(
        p,
        v,
        (f ? 2 : 0.6) + rnd() * 0.65,
        (0.023 + rnd() * 0.046) * (f ? 2.89 : 1),
        i % 6 === 0 ? 2 : color,
        gravity,
      )
    }
  }
  action(i: number) {
    const g = this.g,
      t = g.time,
      A = g.audio
    if (i < 8) {
      if (t - this.struck[i] < 0.35) return
      this.struck[i] = t
      A.cue('chime', chimes[i], i)
      this.burst(chimes[i], 22, 1.2, 1)
      if (t - this.last > 2 || Math.abs(this.run.at(-1)! - i) !== 1) this.run = []
      this.last = t
      this.run.push(i)
      if (this.run.length === 4) {
        A.cue('echo')
        this.run = []
      }
    } else if (i === 8 && t - this.mug > 6) {
      this.mug = t
      A.cue('clink', mug)
    } else if (i === 9 && t - this.bell > 13) {
      this.bell = t
      A.cue('bridge', bell)
      this.burst(V(11.72, 1.9, -4.85), 95, 1.55, 0, 3.5)
    } else if (i === 10 && t - this.finale > 11.99) {
      if (g.mode === 'walk') {
        if (!g.explore.unlocked) {
          g.explore.quest(true)
          return
        }
        g.focus()
        g.explore.framing = !g.round
        g.explore.ending = true
        g.notify()
        g.explore.isLit = true
        g.explore.save()
        g.explore.target = undefined
        g.explore.path = []
      }
      this.finale = t
      this.lit = false
      A.cue('lever', lever)
      this.burst(lever, 25, 1.1, 1)
    }
  }
  private ringBell() {
    const g = this.g
    // The flyover has its own clock. Ringing again must not rewind Santa.
    if (g.time - this.swingAt < 0.35) return
    if (g.time - this.bell > 13) return this.action(9)
    this.repeatRing = g.time
    g.audio.cue('bell', bell)
    this.burst(bell, 22, 1.2, 1)
  }
  private offerProps(aim: WalkAim) {
    const g = this.g
    for (let i = 0; i < chimes.length; i++) {
      if (chimes[i].distanceToSquared(aim.eye) > 3.85 ** 2) continue
      aim.offer(chimes[i], {
        range: 3.85, radius: 0.36, padding: 0.24, nearby: 2.2, ignore: 'chime',
        vertical: [0.305 + i * 0.128, g.webgl ? 2.26 : 2.55],
        label: 'Play ice chime', use: () => this.action(i),
      })
    }
    aim.offer(mug, {
      range: 3.85, radius: 0.34, padding: 0.24, nearby: 2.8, ignore: 'mug',
      label: 'Sip hot cocoa', use: () => this.action(8),
    })
    // The 3D bell hangs left of the post. Include its crown, flared lip
    // and clapper as well as the centre of the illustrated sprite.
    const gong = g.webgl ? V(11.3, 2.8, -4.8) : bell
    aim.offer(gong, {
      range: 3.85, radius: 0.55, padding: 0.16, nearby: 3.4, ignore: 'bell',
      vertical: [2.4, 3.02], label: 'Ring the bell', use: () => this.ringBell(),
    })
    aim.offer(lever, {
      range: 5.2, radius: 0.54, padding: 0.24, nearby: 3.8, ignore: 'lever',
      vertical: [0.48, 1.24],
      label: !g.explore.unlocked ? 'The seven stars' : this.lit ? 'Replay the lights' : 'Light the star',
      use: () => this.action(10),
    })
  }
  ray = new Raycaster()
  hit = V()
  pick(c: PerspectiveCamera, x: number, y: number, fire = false, key = false) {
    if (this.g.entry < 0.99) return ''
    const { ray } = this.ray
    this.ray.setFromCamera(new Vector2(x, y), c)
    const visit = this.g.visit
    if (this.g.explore.room) return this.g.explore.indoorPick(ray, fire)
    if (this.g.kingdom.overview) return ''
    if (visit.active && this.g.mode === 'walk' && !this.g.round) {
      const resident = this.g.people.pick(this.g, ray)
      if (resident) {
        if (fire) this.g.people.meet(this.g, resident)
        return 'Talk to ' + neighbours[resident].name
      }
      const npc = personAt(this.g, ray)
      if (npc) {
        if (fire) speak(this.g, npc)
        return 'Talk to ' + games[npc].host
      }
    }
    if (visit.active === 'outing') {
      if (fire) this.g.kingdom.action(0, x, y)
      return ''
    }
    if (visit.active) {
      if (fire) {
        if (visit.active === 'sky') deliverByHand(this.g)
        if (visit.active === 'train') visit.soundHorn()
        if (visit.active === 'factory') visit.choose((visit.toy + 1) % 3, visit.paint)
      }
      return ''
    }
    const g = this.g
    if (g.mode !== 'walk' || g.round || g.visit.pending || g.explore.framing) return ''
    const aim = new WalkAim(g, ray, key)
    if (g.kingdom.sent)
      aim.offer(V(1.49, 1.14, 1.54), {
        range: 6, radius: 0.68, nearby: 2.5, label: 'Open your letter', use: () => g.greet(),
      })
    this.offerProps(aim)
    g.explore.offerDoors(aim)
    if (g.people.available(g)) {
      for (const { key, p, h, t } of g.people.actors.values()) {
        if (g.time - t > 0.4 || aim.eye.distanceToSquared(p) > 10.5 ** 2) continue
        aim.offer(p, {
          range: 10.5, radius: 0.245 + aim.ray.origin.distanceTo(p) * 0.032, nearby: 2.2,
          vertical: [p.y - 0.29 * h, p.y + 0.27 * h],
          label: 'Talk to ' + neighbours[key].name, use: () => g.people.meet(g, key),
        })
      }
    }
    for (const [id, x, y, z] of hostSpots(g)) {
      aim.offer(V(x, y, z), {
        range: 6.4, radius: 0.63, nearby: 2.3,
        label: 'Talk to ' + games[id].host, use: () => speak(g, id),
      })
    }
    visit.offerRides(aim)
    g.kingdom.offerVisits(aim)
    const chosen = aim.resolve(fire)
    if (chosen) return chosen
    if (!fire || key || this.g.time - this.thrown < 0.43) return ''
    let d = ray.direction.y < -0.01 ? -ray.origin.y / ray.direction.y : Infinity
    let nearest = 'snow'
    for (const { box, kind } of solids)
      if (ray.intersectBox(box, this.hit) && this.hit.distanceTo(c.position) < d) {
        nearest = kind
        d = this.hit.distanceTo(c.position)
      }
    if (d < 28 && (nearest === 'snow' || nearest === 'pine')) {
      const b = this.shots.find((o) => o.life <= 0)
      if (b) {
        this.thrown = this.g.time
        b.life = 2.4
        const goal = ray.at(d, V())
        b.p.copy(g.player.view ? g.feet.eye : ray.origin).y -= 0.27
        const duration = clamp(b.p.distanceTo(goal) / 12, 0.23, 1.42)
        b.v.subVectors(goal, b.p).divideScalar(duration)
        b.v.y += 4.9 * duration
        this.g.audio.cue('throw')
      }
    }
    return ''
  }
  update(dt: number, eye: Vector3) {
    const g = this.g,
      t = g.time
    if (g.mode === 'walk' && !g.visit.active && g.entry >= 0.99) {
      let i = 7 - Math.round(eye.z)
      if (Math.abs(eye.x - 8.6) > 1.58 || i < 0 || i > 7 || Math.abs(eye.z - (7 - i)) > 0.47) i = -1
      if (i !== this.near && i >= 0) this.action(i)
      this.near = i
    }
    // A second dusting breaks free as the traveller actually passes the beam.
    if (g.trip >= 2.61 && g.trip - dt < 2.61)
      for (let j = 0; j < 7; j++) this.burst(V(-1.28 + 0.43 * j, 3.74, 22.14), 16, 0.65, 0, 2.6)
    if (t - this.mug >= 1.5 && t - dt - this.mug < 1.5) g.audio.cue('sip')
    const f = t - this.finale
    if (f >= 4 && f - dt < 4) {
      this.lit = true
      g.audio.cue('resolve', star)
      if (!g.reduced) this.burst(star, 100, 1.55, 1)
    }
    if (f >= 4.28 && f - dt < 4.28) g.audio.cue('flypast', V(5, 14, -8))
    if (f >= 6.75 && f - dt < 6.75) g.audio.cue('distantChime', V(-3, 15, -9))
    if (f >= 9.24 && f - dt < 9.24) g.audio.cue('flypast', V(-4, 23, 2))
    if (f >= 4.55 && f - dt < 4.55) g.audio.cue('fanfare')
    if (g.wish.to.trim() && f >= 10.25 && f - dt < 10.25) g.audio.cue('glint', V(0, 21.76, -2.68))
    for (let i = 0; i < 3; i++) {
      const s = 5.82 + i * 1.33,
        p = V([-6.85, 6.9, 0.3][i], 19 + i * 2.4, -12.65)
      if (!g.reduced && f > s - 0.9 && f < s) {
        p.y -= 14 * (s - f)
        this.burst(p, 4, 0.5, 1)
      }
      if (f >= s && f - dt < s) {
        g.audio.cue('boom', p)
        if (g.reduced) continue
        this.burst(p, 195, 4.1, 3 + i, 1.35)
        if (g.mode === 'walk' && g.passport.count >= 24)
          for (const side of [-1, 1]) this.burst(V(side * 11, 17 + i * 2, -6), 88, 3.2, 1, 1.08)
        for (let j = 0; j < 18; j++) this.emit(p, V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), 4, 0.32, 6, -0.21)
      }
    }
    if (
      f >= 12 &&
      g.mode === 'walk' &&
      !g.visit.active &&
      !g.reading &&
      !g.round &&
      !g.visit.pending &&
      g.explore.ending
    ) {
      g.explore.ending = false
      g.greet(true)
    }
    for (const b of this.shots)
      if (b.life > 0) {
        const n = Math.ceil(dt / 0.011)
        for (let i = 0; i < n; i++) {
          b.life -= dt / n
          b.p.addScaledVector(b.v, dt / n)
          b.v.y -= (9.8 * dt) / n
          const y = ground(b.p.x, b.p.z)
          const obj = solids.find((o) => o.box.distanceToPoint(b.p) < 0.095)
          if (this.g.social.impact(g, b) || obj || b.p.y <= y + 0.09) {
            b.life = 0
            g.audio.cue('snow', b.p)
            this.burst(b.p, 46, 2.8, 0, 5.1)
            if (obj?.kind === 'pine') this.burst(b.p.clone().add(V(0, 1.4, 0)), 76, 1.9, 0, 2.8)
            if (!obj) this.mark(V(b.p.x, y + 0.013, b.p.z), 0, 0.245, true)
            else
              for (let k = 0; k < 22; k++)
                this.emit(
                  b.p.clone().add(V(rnd() * 0.24 - 0.12, rnd() * 0.24 - 0.12, rnd() * 0.24 - 0.12)),
                  V(),
                  3,
                  0.047,
                  0,
                  0,
                )
            break
          }
        }
      }
    for (const m of this.marks) if (m.life > 0) m.life -= dt / (m.dent ? 13 : 38)
    const wind = windAt(t)
    for (const b of this.bits)
      if (b.life > 0) {
        b.life -= dt
        b.p.addScaledVector(b.v, dt)
        b.v.y -= b.gravity * dt
        if (b.gravity !== 0) b.v.x += wind * 0.32 * dt
        if (b.p.y < 0.01) b.life = 0
      }
  }
}
export function sparkAt(t: number) {
  if (t < 3) return lantern.clone()
  const p = clamp((t - 3) / 5)
  return V(-1.2 + 1.38 * p + 0.54 * Math.sin(6 * p), 1.99 + 0.38 * Math.sin(9 * p) + 0.48 * p, 22 - 10 * p)
}
