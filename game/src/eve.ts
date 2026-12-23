import { lights } from './finale.ts'
import { V, places, clamp, smooth } from './layout.ts'
import { sparks, site, type Place } from './kingdom.ts'
import type { Game } from './game.ts'
import type { Vector3 } from 'three'

// All the stories share the simulation clock. No callbacks survive a pause or a replay.
export const tones = [0xff8057, 0x72defa, 0xbb93ff, 0xffda58, 0x41efbd, 0xff628b, 0xffcb84]
export const districtsOfLight: Place[] = ['belt', 'sled', 'caves', 'dome', 'forest', 'wheel', 'cottage']
export const beacons = districtsOfLight.map((id) => site(id).point(0, 4, 0))
export const ribbonColors = [0xffc34f, 0xffefcd, 0xe03254, 0x24dabc]
export const ribbons = ['Gold', 'Ivory', 'Holly', 'Mint']
export const seals = ['✦', '♠', '❄', '♥']
export const stampNames = ['star', 'fir tree', 'snowflake', 'heart']
export const hatArc = (phase: number) => clamp(((phase % 10) - 3.5) / 3.8)
export function procession(g: Game) {
  if (g.kingdom.ending) return 26
  if (g.mode === 'walk' && g.explore.ending) return 11 + Math.max(0, g.time - g.fx.finale)
  const trip = g.mode === 'tour' ? g.trip : g.santa.saved?.time
  if ((g.kingdom.full || g.mode === 'tour') && trip !== undefined && trip >= 155) return trip - 155
  return g.fx.lit ? Math.max(0, g.time - g.fx.finale) + 11 : -1
}
export const districtLight = (t: number, i: number) => smooth((t - 0.3 - 1.23 * i) / 1.19)
export class Eve {
  ribbon = 0
  choices = new Set<string>()
  hatLost = false
  hatHome = false
  keepsakeStars: { x: number; y: number }[] = []
  keepsakeFriends = false
  finalSeal = -1
  litAt = new Float64Array(places.length).fill(-1000)
  // Lit districts stay earned while their rendered brightness falls for the countdown.
  windows = new Float32Array(places.length)
  windowGlow = new Float32Array(places.length)
  candles = new Float32Array(places.length)
  scene = -1
  unlocked = 0
  next = new Map<string, number>()
  deliver(p: Vector3, t: number) {
    let best = Infinity,
      house = 0
    for (let i = 0; i < places.length; i++) {
      const d = (places[i].x - p.x) ** 2 + (places[i].z - p.z) ** 2
      if (d < best) {
        house = i
        best = d
      }
    }
    this.litAt[house] = t
  }
  remember(g: Game) {
    this.keepsakeStars = g.kingdom.stars.map((p) => ({ ...p }))
    this.keepsakeFriends = g.kingdom.friend
    this.finalSeal = g.kingdom.sent ? g.kingdom.stamp : -1
  }
  update(g: Game, dt: number, eye: Vector3) {
    const k = g.kingdom,
      v = g.visit,
      t = g.time,
      s = k.state,
      where = k.selected ? k.id : null
    const finale = procession(g)
    this.scene = finale
    const cue = lights(g)
    const windowLight = 1 - cue.dusk * 0.76 + cue.bloom * 0.8
    if (where === 'sled' && k.sled >= 0.36 && !this.hatHome) this.hatLost = true
    if (finale >= 8.8 && this.hatLost) this.hatHome = true
    for (let i = 0; i < places.length; i++) {
      const age = t - this.litAt[i]
      const delivered =
        age < 0 || this.litAt[i] < 0 ? 0 : smooth(age / 0.28) * (0.7 + 1.35 * Math.exp(-age * 0.87))
      const sector = i % 7
      this.windows[i] =
        delivered +
        0.095 * this.candles[i] +
        (k.ending || k.hasLight(sparks[sector]) ? districtLight(finale, sector) : 0)
      this.windowGlow[i] = this.windows[i] * windowLight
    }
    if (!dt || g.mode === 'globe') return
    for (let i = 0; i < 7; i++) {
      if (finale < 0.3 + i * 1.23 || this.unlocked & (1 << i) || !k.hasLight(sparks[i])) continue
      this.unlocked |= 1 << i
      if (finale < 1.37 + i * 1.23)
        g.audio.cue('district', eye.clone().add(V((i % 2 ? 1 : -1) * 1.5, 0.8, -0.31)), i)
    }
    if (!g.active || g.muted || v.outside) return
    const once = (name: string, delay: number, p?: Vector3, n = 0) => {
      if (t < (this.next.get(name) ?? -1)) return
      this.next.set(name, t + delay)
      g.audio.cue(name, p, n)
    }
    const near = (name: string, delay: number, x: number, y: number, z: number, r: number) => {
      if ((eye.x - x) ** 2 + (eye.y - y) ** 2 + (eye.z - z) ** 2 < r * r) once(name, delay, V(x, y, z))
    }
    if (g.intro < 13) {
      once('clockTick', 0.99, undefined, Math.floor(g.intro) % 2)
      return
    }
    if (g.intro < 20) return
    if (v.active === 'factory' || where === 'belt') {
      once(
        'winder',
        0.77,
        where
          ? k.pose.point(Math.cos(s.phase * 4), 2, 5 - (s.phase % 10) * 1.36)
          : V(7.5, 1.7, 17 + Math.sin(t) * 2),
      )
    } else if (where === 'alpine' && k.rail > 1.85 && k.rail < 2.7) {
      once('underIce', 1.29, eye.clone().add(V(1, 1, 0.5)))
    } else if (where === 'forest' || where === 'stable') {
      once(
        where === 'forest' ? 'warble' : 'snuffle',
        where === 'forest' ? 4 : 3.2,
        k.pose.point(0, 1.8, 1.5),
        k.deer,
      )
    } else if (where === 'cottage') once('hearth', 0.62)
    else if (where === 'caves') once('iceDrop', 2.46, k.pose.point(1, 2, 1))
    else if (where === 'wheel' || where === 'carousel' || where === 'midway' || where === 'lake')
      once('giggle', 5.47, eye.clone().add(V(2, 0, -1)))
    else if (where === 'sled' || where === 'cable' || v.active === 'sky') {
      once('slipstream', 1.73, eye.clone().add(V(Math.sin(t) * 2, 1, 0)))
      if (v.active === 'sky' && v.view === 3 && v.elapsed > 18) once('iceDrop', 5)
    } else {
      near('platform', 8.4, 2.7, 2, 24, 4.2)
      near('giggle', 7.1, -1, 1.5, 18, 4.2)
      near('winder', 1.84, 5, 2, 17, 4)
      near('humming', 5.4, 2, 1.58, 9.76, 6)
      near('warble', 6.56, -1.5, 4, 22, 5)
      near('pour', 4.43, -5.9, 1.4, 5.3, 4.8)
      if (finale > 11.8 && finale < 14) once('celebrate', 15)
    }
  }
}
