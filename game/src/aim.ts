import { Ray, type Vector3 } from 'three'
import { blocked, V } from './layout.ts'
import type { Game } from './game.ts'

type Target = {
  range: number
  radius: number
  label: string
  use: () => void
  ignore?: string
  vertical?: [number, number]
  padding?: number
  bias?: number
  nearby?: number
}

// A tap points through the displayed pixel. The labelled action and E point
// from the traveller, even when a photo lens is looking back at their face.
// Distance and line of sight always belong to the traveller on foot.
export class WalkAim {
  ray: Ray
  eye: Vector3
  key: boolean
  private assist: boolean
  private freeLook: boolean
  private score = Infinity
  private target?: Target
  private offset = V()
  private a = V()
  private b = V()

  constructor(g: Game, ray: Ray, key: boolean) {
    this.eye = g.feet.eye
    this.key = key
    this.assist = key && !!g.player.view
    this.freeLook = key && g.player.view >= 2
    if (this.assist) {
      const { yaw, pitch } = g.feet
      const horizontal = Math.cos(pitch)
      this.ray = new Ray(this.eye, V(-Math.sin(yaw) * horizontal, Math.sin(pitch), -Math.cos(yaw) * horizontal))
    } else this.ray = ray
  }

  offer(p: Vector3, t: Target) {
    const d = this.eye.distanceTo(p)
    if (d > t.range) return
    const ray = this.ray
    const depth = this.offset.subVectors(p, ray.origin).dot(ray.direction)
    let miss: number
    if (t.vertical) {
      this.a.copy(p).setY(t.vertical[0])
      this.b.copy(p).setY(t.vertical[1])
      // Three can return a tiny negative value on an exact hit.
      miss = Math.sqrt(Math.max(0, ray.distanceSqToSegment(this.a, this.b)))
    } else miss = ray.distanceToPoint(p)
    const direct = depth > 0 && miss <= t.radius + (this.key ? t.padding || 0 : 0)
    // Only an explicit action may fall back to a nearby object. A tap on
    // empty snow must still throw a snowball, even right next to the bell.
    const nearby = this.assist && t.nearby !== undefined && d <= t.nearby
    if (!direct && !nearby) return
    // Orbit and Selfie can look in a different direction from the body.
    // Prefer precise aim within reach of a target’s edge. Farther targets
    // compete by distance so they cannot override a much closer prompt.
    const aimed = direct && (!this.freeLook || t.nearby === undefined || d - t.radius <= t.nearby)
    const score = aimed ? miss + d * 0.012 + (t.bias || 0) : 5 + d + miss * 0.1
    if (score >= this.score || blocked(this.eye, p, t.ignore)) return
    if (!this.key && !ray.origin.equals(this.eye) && blocked(ray.origin, p, t.ignore)) return
    this.target = t
    this.score = score
  }

  resolve(fire: boolean) {
    if (!this.target) return ''
    if (fire) this.target.use()
    return this.target.label
  }
}
