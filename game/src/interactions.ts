import { Vector3, Vector2, Raycaster, Sphere, PerspectiveCamera } from 'three'
import {
  seed,
  V,
  clamp,
  lever,
  mug,
  bell,
  chimes,
  star,
  blocked,
  solids,
  ground,
  lantern,
  windAt,
} from './layout.ts'
import { residents as neighbours } from './neighbours.ts'
import { personAt, games } from './activities.ts'
import { speak, deliverByHand } from './challenges.ts'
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
      const d = this.g.explore.doorRay(ray, fire)
      if (d) return d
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
    if (this.g.mode === 'walk') {
      if (
        this.g.kingdom.sent &&
        ray.origin.distanceTo(V(1.49, 1.14, 1.54)) < 6 &&
        ray.distanceToPoint(V(1.49, 1.14, 1.54)) < 0.68
      ) {
        if (fire) this.g.greet()
        return 'Open your letter'
      }
      // A direct tap on a passer-by must beat the much larger boarding
      // area of the train, especially when it passes the gate.
      const local = this.g.people.pick(this.g, ray)
      if (local) {
        if (fire) this.g.people.meet(this.g, local)
        return 'Talk to ' + neighbours[local].name
      }
      const target = this.g.kingdom.pick(ray, fire) || visit.actionAt(ray, fire, key)
      if (target) return target
    }
    let best = Infinity,
      id = -1
    for (let i = 0; i < targets.length; i++) {
      const p = targets[i],
        d = (this.g.player.visible ? this.g.feet.eye : c.position).distanceTo(p)
      if (
        d > (i === 10 ? 5.2 : 3.85) ||
        blocked(c.position, p, i < 8 ? 'chime' : i === 8 ? 'mug' : i === 9 ? 'bell' : 'lever')
      )
        continue
      const closest = ray.closestPointToPoint(p, V())
      if (i < 8) closest.y -= clamp(closest.y - p.y, -0.58, 0.58)
      const diff = closest.distanceTo(p)
      if (diff < (i < 8 ? 0.36 : i === 8 ? 0.34 : 0.54) + (key ? 0.24 : 0) && diff < best) {
        best = diff
        id = i
      }
    }
    if (id >= 0) {
      if (fire) this.action(id)
      return id < 8
        ? 'Play ice chime'
        : id === 8
          ? 'Sip hot cocoa'
          : id === 9
            ? 'Ring the bell'
            : this.g.mode === 'walk' && !this.g.explore.unlocked
              ? 'The seven stars'
              : this.lit
                ? 'Replay the lights'
                : 'Light the star'
    }
    if (this.g.mode === 'walk' && !this.g.round) {
      const d = this.g.explore.doorRay(ray, fire)
      if (d) return d
      const npc = personAt(this.g, ray)
      if (npc) {
        if (fire) speak(this.g, npc)
        return 'Talk to ' + games[npc].host
      }
    }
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
        b.p.copy(this.g.player.visible ? this.g.feet.eye : ray.origin).y -= 0.27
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
      this.burst(star, 100, 1.55, 1)
    }
    if (f >= 4.28 && f - dt < 4.28) g.audio.cue('flypast', V(5, 14, -8))
    if (f >= 6.75 && f - dt < 6.75) g.audio.cue('distantChime', V(-3, 15, -9))
    if (f >= 9.24 && f - dt < 9.24) g.audio.cue('flypast', V(-4, 23, 2))
    if (f >= 4.55 && f - dt < 4.55) g.audio.cue('fanfare')
    if (g.wish.to.trim() && f >= 10.25 && f - dt < 10.25) g.audio.cue('glint', V(0, 21.76, -2.68))
    for (let i = 0; i < 3; i++) {
      const s = 5.82 + i * 1.33,
        p = V([-6.85, 6.9, 0.3][i], 19 + i * 2.4, -12.65)
      if (f > s - 0.9 && f < s) {
        p.y -= 14 * (s - f)
        this.burst(p, 4, 0.5, 1)
      }
      if (f >= s && f - dt < s) {
        this.burst(p, 195, 4.1, 3 + i, 1.35)
        if (g.mode === 'walk' && g.passport.count >= 24)
          for (const side of [-1, 1]) this.burst(V(side * 11, 17 + i * 2, -6), 88, 3.2, 1, 1.08)
        g.audio.cue('boom', p)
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
