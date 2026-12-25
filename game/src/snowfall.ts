import type { Game } from './game.ts'
import { places, ground, V, seed, clamp, smooth, tau } from './layout.ts'

// One finite, seeded cloud in village coordinates. A new gust reuses the cloud
// as it rises. Its centre stays at the original location as the player moves.
export const snowLimit = 5600
export const snowDuration = (power: number) => 10 + 5 * power
const rand = seed(246801)
const grains = Array.from({ length: snowLimit }, (_, i) => {
  const a = tau * rand()
  const wide = i % 5 === 0
  const r = Math.sqrt(rand()) * (wide ? 49 : 12.4)
  return { wide, x: r * Math.sin(a), z: r * Math.cos(a), phase: rand() * tau,
    wait: rand(), life: rand(), size: rand(), loft: rand(), spin: rand() * 2 - 1 }
})

// Cache the chalet footprints including the eaves. Lookup stays constant time
// even with the high quality particle budget.
const cover = new Uint8Array(192 * 192)
for (const house of places) {
  const half = house.kind === 'tower' ? 2.35 : 3.27
  for (let z = Math.floor((house.z - half + 24) * 4); z < (house.z + half + 24) * 4; z++)
    for (let x = Math.floor((house.x - half + 24) * 4); x < (house.x + half + 24) * 4; x++)
      cover[z * 192 + x] = house.kind === 'tower' ? 15 : 6
}
export function snowFloor(x: number, z: number) {
  const roof = Math.abs(x) < 24 && Math.abs(z) < 24
    ? cover[Math.floor((z + 24) * 4) * 192 + Math.floor((x + 24) * 4)] : 0
  return roof || ground(x, z)
}
export function outdoors(g: Game) {
  return !g.explore.room && g.visit.active !== 'factory' &&
    !(g.kingdom.selected && ['belt', 'cottage', 'post', 'bakery', 'caves'].includes(g.kingdom.id))
}
export function protectedScene(g: Game) {
  return g.reading || g.delivering || g.explore.ending ||
    (g.mode === 'tour' && g.trip >= 162.8) || (g.time - g.fx.finale >= 0 && g.time - g.fx.finale < 12)
}
export function acceptsMotion(g: Game) {
  return g.ready === 1 && g.kingdom.motion && !g.reduced && !g.paused && !g.panel && !g.frozen &&
    !g.round && !protectedScene(g) && outdoors(g)
}
export type SnowEmitter = (x: number, y: number, z: number, radius: number) => void
export class Snowfall {
  origin = V()
  start = -100
  until = -100
  power = 0
  reset() {
    this.start = this.until = -100
    this.power = 0
  }
  stir(time: number, strength: number, eye: { x: number; y: number; z: number }) {
    const next = clamp(strength, .32, 1)
    if (time >= this.until || time < this.start || time - this.start > 4.5) {
      this.start = time
      this.origin.set(eye.x, clamp(eye.y - 1.65, 0, 37), eye.z)
      this.power = next
    } else this.power = Math.max(next, this.power * .93)
    this.until = Math.max(this.until, time + snowDuration(next))
  }
  intensity(time: number) {
    return this.power * smooth((time - this.start) / .32) * smooth((this.until - time) / 4.6)
  }
  draw(g: Game, emit: SnowEmitter, illustrated = false) {
    const t = g.time - this.start
    if (t < 0 || g.time >= this.until || g.reduced || g.mode === 'globe' ||
        protectedScene(g) || !outdoors(g)) return
    const power = this.power
    const budget = illustrated ? (g.low || g.quality === 0 ? 520 : 1180)
      : g.low || g.quality === 0 ? 1450 : g.quality === 1 ? 3800 : snowLimit
    const count = Math.floor(budget * (.24 + .76 * power))
    const remaining = this.until - g.time
    const fade = smooth(remaining / 3.2)
    const gust = Math.exp(-t * .35)
    const shelter = g.visit.active === 'train' ||
      (g.kingdom.selected && (g.kingdom.id === 'alpine' || g.kingdom.id === 'cable'))
    const strength = .54 + .46 * power
    for (let i = 0; i < count; i++) {
      const p = grains[i]
      const age = t - p.wait * (i % 4 === 0 ? 2.2 : .44)
      if (age <= 0) continue
      const a = p.phase + p.spin * strength * (4 * (1 - gust) + age * .51)
      const radius = (.2 + p.loft * 1.35) * strength
      const x = (p.wide ? 0 : this.origin.x) + p.x + Math.sin(a) * radius +
        g.wind * (.51 + p.size) + strength * (1 - gust) * 1.26
      const z = (p.wide ? 0 : this.origin.z) + p.z + Math.cos(a) * radius + .26 * Math.sin(age * 1.64 + p.phase)
      if (x*x + z*z > 52*52) continue
      const floor = snowFloor(x,z)
      // Some flakes lift off the snow bed, others sweep in from above.
      // Wind drag caps the descent after the initial acceleration.
      const low = i % 4 === 1
      const lift = 1 - (1 - clamp(age / (.48 + .91 * p.loft))) ** 3
      const air = Math.max(0, age - (low ? .87 : 0))
      const fall = (air - .58 * (1 - Math.exp(-air / .58))) * (.53 + .65 * p.size)
      const base = p.wide ? 0 : this.origin.y
      let y = base + .08 + (low
        ? (1.2 + 5.2 * p.life) * strength * lift
        : .6 + p.life * (p.wide ? 21 : 11) + lift * strength * .72) - fall
      // Airborne flakes that reach the ground return above the scene. They
      // fade in at altitude. Flakes lifted from the snow bed settle only once.
      let arrival = 1
      if (!low && y < 0) {
        const ceiling = base + (p.wide ? 22 : 12)
        y += Math.ceil(-y / ceiling) * ceiling
        arrival = smooth((ceiling - y) / .85)
      }
      if (y <= floor || x*x + z*z + (y-16)*(y-16) >= 54*54) continue
      if (shelter && g.feet.eye.distanceToSquared(temp.set(x,y,z)) < 3.5) continue
      const tail = smooth((remaining - p.wait * 1.25) / 1.1)
      const size = (.022 + p.size * .047) * strength * fade * tail * arrival *
        smooth(age / .26) * smooth((y - floor) / .21)
      if (size > .002) emit(x, y, z, size)
    }
  }
}
const temp = V()
