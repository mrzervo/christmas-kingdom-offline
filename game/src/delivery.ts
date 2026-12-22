import * as T from 'three'
import { V, mix } from './layout.ts'
import { ease, roomPose } from './opening.ts'
import type { Game } from './game.ts'
export const releaseAt = 2.83,
  receiveAt = 6.6,
  unsealAt = 17.3,
  sheetAt = 19.5,
  settleAt = 21.35
export function mailFlight(t: number) {
  return 3.64 + t - 0.285
}
export class Delivery {
  time = 0
  skip = false
  inside = 1
  private origin?: T.PerspectiveCamera
  private aim = new T.PerspectiveCamera()
  private goal = new T.PerspectiveCamera()
  reset() {
    this.origin = undefined
    this.inside = 1
    this.skip = false
    this.time = 0
  }
  advance(g: Game, dt: number, c: T.PerspectiveCamera, aspect: number) {
    if (!this.origin) this.origin = c.clone()
    const from = this.origin,
      last = this.time
    this.time = this.skip || g.reduced ? Math.max(settleAt, last + dt) : last + dt
    const t = this.time
    const at = (n: number) => last < n && t >= n
    if (!this.skip && !g.reduced) {
      if (at(0.42)) g.audio.cue('distantChime', V(5, 13, 0))
      if (at(releaseAt)) g.audio.cue('glint')
      if (at(receiveAt)) g.audio.cue('paper')
      if (at(10.7)) g.audio.cue('gust')
      if (at(12.14)) g.audio.cue('echo', undefined, 5)
      if (at(unsealAt)) g.audio.cue('seal')
      if (at(sheetAt)) g.audio.cue('paper')
      if (at(settleAt)) g.audio.cue('resolve')
    }
    // Start from the actual last lens (including gaze offsets). A separate
    // curve clears the clock tower before crossing the spherical shell.
    const a = ease(t, 6.25, 12.2),
      b = ease(t, 11.85, 16.93)
    const goal = this.goal
    goal.aspect = aspect
    roomPose(goal, 0, g.reduced)
    const eye = c.position.copy(from.position)
    eye.lerp(V(0, 31.2, 54.5), a)
    eye.y += Math.sin(Math.PI * a) * 3.3
    eye.lerp(goal.position, b)
    const pole = this.aim
    pole.position.copy(eye)
    pole.lookAt(0, mix(8.54, 14.9, a), -3)
    c.quaternion
      .copy(from.quaternion)
      .slerp(pole.quaternion, ease(t, 0.01, 2.51))
      .slerp(goal.quaternion, b)
    c.fov = mix(mix(from.fov, 68, a), goal.fov, b)
    c.aspect = aspect
    c.near = 0.035
    c.far = 2600
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.inside = 1 - ease(eye.distanceTo(V(0, 16, 0)), 47, 56.1)
    g.time += dt
    g.fx.update(dt, eye)
    if (g.active) g.audio.update(dt, c, null, () => false, t >= 11.6 ? 'warm' : undefined)
    if (at(sheetAt)) {
      g.sealed = false
      g.notify()
    }
  }
}
export function letterPose(t: number, aspect: number) {
  const flight = ease(t, releaseAt, receiveAt),
    returnTrip = ease(t, 6.65, 8.35) * (1 - ease(t, 14.2, 16.87))
  const f = 1 - flight,
    shimmer = Math.sin(flight * Math.PI)
  const leave = ease(t, 19.14, 20.75)
  const width = Math.min(0.85 * aspect, 0.98)
  return {
    scale: width * (0.052 + 0.948 * flight) * (1 - 0.22 * returnTrip) * (1 - 0.24 * leave),
    x: 0.064 * f + shimmer * 0.11 * Math.sin(flight * 6.8),
    y: -0.315 * f + 0.034 * flight + 0.24 * returnTrip + leave * 0.93 - 0.053 * shimmer,
    roll: f * 0.44 + shimmer * 0.71 * Math.sin(flight * 8.12) + 0.052 * returnTrip,
    pitch: -0.09 + shimmer * 0.75 * Math.sin(flight * 5.9) - 0.39 * returnTrip,
    turn: Math.PI * 2 * flight,
    hands: ease(t, 5.1, 6.59),
    open: ease(t, 17.36, 18.64),
    seal: 1 - ease(t, 17.05, 17.62),
    leave,
  }
}
