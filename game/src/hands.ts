import { Vector3, type PerspectiveCamera } from 'three'
import { V, chimes, clamp, mix, smooth } from './layout.ts'
import type { Point, Round } from './challenges.ts'

// The same world anchors drive drawing, forgiving finger hit volumes and feedback.
// Only a manually opened activity uses this framing. Never move the visitor's feet.
export const hooks = [
  V(-0.52, 3.73, 0.73),
  V(0.58, 3.61, 0.83),
  V(-1.06, 2.88, 0.92),
  V(1.04, 2.78, 0.97),
  V(-0.51, 2.1, 1.31),
  V(0.56, 1.96, 1.34),
]
export const baubleColors = [0xde1f39, 0x0aaf89, 0x307bd9, 0xd2498e, 0x9359df, 0xf2a01d]
export const engravings = ['◆', '♥', '❄', '✿', '☾', '✦']
export const notes = ['Do', 'Re', 'Mi', 'Fa', 'Sol']
export const jointHeights = [
  [0.21, 0.59],
  [0.14, 0.42],
  [0.23, 0.53],
]
export const isDirect = (id: string) => ['stable', 'factory', 'tree', 'chimes'].includes(id)
const yAxis = V(0, 1, 0)
const center = (): Point => [0.5, 0.5]
const project = (point: Vector3, c: PerspectiveCamera): Point => {
  const v = point.clone().project(c)
  return [(1 + v.x) * 0.5, (1 - v.y) * 0.5]
}
export function fromLens(c: PerspectiveCamera, p: Point, depth: number) {
  const scale = depth * Math.tan((c.fov * Math.PI) / 360)
  return V((2 * p[0] - 1) * scale * c.aspect, (1 - 2 * p[1]) * scale, -depth)
    .applyQuaternion(c.quaternion)
    .add(c.position)
}
export class Hands {
  round: Round
  aspect = 1
  xUnit = 1
  yUnit = 1
  dock: Point[] = []
  target = center()
  stations: Point[] = []
  bellEnds: Point[] = []
  noses: Point[] = []
  chest = center()
  coat = center()
  buckle = center()
  ready = false
  cursor: Point | null = null
  picked = -1
  hover = false
  sparkAt = -20
  sparkPoint = center()
  lastHit = -1
  finishedAt = -20
  dipped = -1
  paint = 0
  lens: PerspectiveCamera | null = null
  brushAt = -20
  word = ''
  constructor(r: Round) {
    this.round = r
  }
  get direct() {
    return isDirect(this.round.id)
  }
  get celebrating() {
    const r = this.round
    return (
      r.done === 'won' &&
      r.g.time - this.finishedAt <
        (r.id === 'factory' ? 2.48 : r.id === 'stable' ? 1.65 : r.id === 'chimes' ? 1 : 0)
    )
  }
  get active() {
    return this.direct && (!this.round.done || this.celebrating)
  }
  get grooming() {
    return this.round.id === 'stable' && this.round.count === 1
  }
  get turn() {
    const r = this.round
    if (!this.grooming) return 0
    return r.g.reduced ? 1 : smooth((r.t - r.startTime - 0.14) / 0.63)
  }
  // Swivel to present a flank for grooming, leaving the antlers clear of the HUD.
  animal(i: number) {
    const r = this.round,
      j = ((i + 4 - r.g.kingdom.deer) % 3) - 1
    const sw = this.turn
    return {
      x: j ? j * 1.53 : -0.28 * sw,
      y: 0.026 * Math.sin(r.g.time * 3 + i),
      z: j ? -0.83 : 0.55 - 0.22 * sw,
      yaw: j ? -0.19 * j : 1.06 * sw,
    }
  }
  get follow() {
    if (!this.cursor || this.round.count !== 0) return 0
    return clamp((this.cursor[0] - 0.5) / this.xUnit, -0.21, 0.21)
  }
  get occupied() {
    return this.round.id === 'factory' && this.round.g.visit.busy
  }
  get locked() {
    const r = this.round
    return !this.ready || !!r.done || !!r.paused || this.occupied || r.g.round !== r
  }
  get need() {
    const r = this.round
    return r.id === 'factory'
      ? r.ticket[Math.max(0, r.phase - 1)]
      : r.id === 'tree'
        ? r.count
        : r.id === 'chimes'
          ? r.pitch
          : r.g.kingdom.deer
  }
  // Work in fractions of the short side, so touch areas stay circular on rotation.
  distance(p: Point, q: Point, rx = 1, ry = rx) {
    return Math.hypot((p[0] - q[0]) / this.xUnit / rx, (p[1] - q[1]) / this.yUnit / ry)
  }
  near(p: Point, sites: Point[], limit: number) {
    let best = -1
    sites.forEach((s, i) => {
      const d = this.distance(p, s)
      if (d < limit) {
        best = i
        limit = d
      }
    })
    return best
  }
  get gripping() {
    return this.cursor !== null
  }
  project(c: PerspectiveCamera) {
    if (!this.direct) return
    this.lens = c
    const r = this.round,
      g = r.g,
      a = c.aspect
    if (this.ready && Math.abs(a - this.aspect) > 0.07) this.cancel()
    this.aspect = a
    this.xUnit = Math.min(1, 1 / a)
    this.yUnit = Math.min(1, a)
    if (!this.active && !(r.id === 'tree' && r.done === 'won')) return
    let eye = V(),
      look = V(),
      tan = 1
    switch (r.id) {
      case 'tree': {
        const pull = r.done ? smooth((g.time - this.finishedAt - 0.48) / 2.05) : 0
        eye.set(0, mix(2.77, 1.85, pull), mix(5.15, 9.32, pull))
        look.set(0, mix(2.77, 9.4, pull), mix(0, -3, pull))
        tan = mix(Math.max(0.457 / a, 0.558), Math.max(0.69, 0.425 / a), pull)
        break
      }
      case 'chimes':
        eye.set(11.87, 1.39, 5)
        look.set(8.6, 1.39, 5)
        tan = Math.max(0.81 / a, 0.67)
        break
      case 'stable': {
        const { point } = g.kingdom.pose
        eye = point(0, 1.59, 4.62)
        look = point(0, 1.49, 0.39)
        tan = Math.max(0.427 / a, 0.54)
        break
      }
      default:
        eye.set(4.83, 1.61, 17)
        look.set(7.08, 1.43, 17)
        tan = Math.max(0.37 / a, 0.61)
    }
    // Blend only the manual lens. The original director runs unchanged underneath.
    if (!g.webgl && (r.id === 'stable' || r.id === 'factory')) tan = Math.min(tan, 1.32)
    const arrive = g.reduced || this.ready || g.lesson ? 1 : smooth(r.t / 0.38)
    const before = c.quaternion.clone(),
      from = c.position.clone(),
      fov = c.fov
    c.position.copy(eye)
    c.lookAt(look)
    c.quaternion.slerp(before, 1 - arrive)
    c.position.lerp(from, 1 - arrive)
    c.fov = mix(fov, (Math.atan(tan) * 360) / Math.PI, arrive)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.ready = arrive >= 0.99
    const count = r.id === 'factory' ? (r.phase < 2 ? 3 : 4) : 1
    const step = (count === 4 ? 0.224 : 0.282) * this.xUnit
    const base = a > 1.46 ? 0.788 : a > 0.86 ? 0.74 : 0.765
    this.dock = Array.from({ length: count }, (_, i) => [0.5 + (i - (count - 1) * 0.5) * step, base])
    const screen = (p: Vector3) => project(p, c)
    if (r.id === 'factory') {
      this.target = screen(
        V(6.955, 1.144 + (r.phase === 0 ? 0.008 : r.phase === 1 ? jointHeights[r.ticket[0]][1] : 0.335), 17),
      )
    } else if (r.id === 'stable') {
      const { point } = g.kingdom.pose
      this.noses = Array.from({ length: 3 }, (_, i) => {
        const a = this.animal(i)
        const world = (x: number, y: number, z: number) => {
          const q = V(x, y, z).applyAxisAngle(yAxis, a.yaw)
          return point(q.x + a.x, q.y + a.y, q.z + a.z)
        }
        if (i === g.kingdom.deer) {
          this.chest = screen(world(0, 1.084, 0.69))
          this.coat = screen(world(-0.24, 0.89, 0))
          this.buckle = screen(world(0, 1.217, 0.913))
        }
        return screen(world(0, 1.527, 1.164))
      })
      this.target = this.grooming ? this.coat : r.count === 0 ? this.noses[g.kingdom.deer] : this.buckle
    } else if (r.id === 'tree') {
      this.stations = hooks.map(screen)
      this.target = this.stations[Math.min(5, r.count)]
    } else {
      this.stations = chimes.slice(0, 5).map((p) => screen(V(p.x, 2.25, p.z)))
      this.bellEnds = chimes.slice(0, 5).map((p, i) => screen(V(p.x, 0.305 + 0.128 * i, p.z)))
      this.target = this.bellEnds[r.pitch] || center()
    }
    if (!this.locked && this.cursor) {
      this.hover = this.contact(this.cursor)
      if (r.id === 'stable' && r.count === 2 && this.hover && r.baking > 0.7) this.release(this.cursor)
    }
  }
  // The head and collar move independently of the body. Refine the anchors
  // from the posed model after the animation pass, before the scene is drawn.
  poseHead(i: number, nose: Vector3, buckle: Vector3, c: PerspectiveCamera) {
    this.noses[i] = project(nose, c)
    const r = this.round
    if (i === r.g.kingdom.deer) {
      this.buckle = project(buckle, c)
      if (!this.grooming) this.target = r.count === 0 ? this.noses[i] : this.buckle
    }
  }
  // Offer a bite with the carrot tip or its centre under a fingertip.
  offer(p: Point) {
    const direct = this.near(p, this.noses, 0.11)
    return direct >= 0
      ? direct
      : this.near([p[0] + 0.092 * this.xUnit, p[1] - 0.096 * this.yUnit], this.noses, 0.088)
  }
  contact(p: Point) {
    const r = this.round
    if (r.id === 'factory')
      return this.distance(p, this.target, r.phase === 0 ? 0.319 : 0.153, r.phase === 0 ? 0.124 : 0.155) < 1
    if (r.id === 'tree') return this.near(p, this.stations, 0.104) === r.count
    if (this.grooming) return this.onFur(p)
    return r.count === 0 ? this.offer(p) >= 0 : this.distance(p, this.target) < 0.093
  }
  onFur(p: Point) {
    const sw = this.turn
    return (
      this.distance(p, this.coat, 0.094 + 0.086 * sw, 0.102) < 1 ||
      this.distance(p, this.chest, 0.079, 0.091) < 1
    )
  }
  strikeAt(p: Point) {
    let hit = -1,
      closest = 0.084
    this.stations.forEach(([x, y], i) => {
      const d = Math.abs(x - p[0]) / this.xUnit
      if (d < closest && p[1] > y - 0.049 * this.yUnit && p[1] < this.bellEnds[i][1] + 0.087 * this.yUnit) {
        hit = i
        closest = d
      }
    })
    return hit
  }
  sparkle(p: Point, i = 0, word = '') {
    this.lastHit = i
    this.sparkPoint = p.slice() as Point
    this.sparkAt = this.round.g.time
    this.word = word
  }
  down(p: Point) {
    if (this.locked || this.cursor) return
    const r = this.round
    if (r.id === 'chimes') {
      const note = this.strikeAt(p)
      if (note < 0) return
      if (r.g.time - r.g.fx.struck[note] < 0.23) return
      const count = r.count
      r.change(note)
      if (r.count > count) {
        r.haptic()
        this.sparkle(p, note, notes[note])
      }
      return
    }
    if (r.id === 'stable' && r.count === 0) {
      const pet = this.near(p, this.noses, 0.128)
      if (pet !== -1) {
        r.change(10 + pet)
        this.sparkle(p, pet, '♥')
        return
      }
    }
    if (this.grooming) {
      if (!this.onFur(p)) {
        r.note('Stroke the fur along the side', 0.8)
        return
      }
      this.picked = 0
    } else if (r.id === 'factory' && r.phase === 2 && this.dipped !== -1 && this.contact(p)) {
      this.picked = this.dipped
    } else {
      this.picked = this.near(p, this.dock, r.id === 'factory' && r.phase >= 2 ? 0.11 : 0.134)
      if (this.picked === -1) {
        if (r.id === 'factory' || r.id === 'tree')
          r.note(r.id === 'tree' ? 'Start on the loose bauble below' : 'Pick up a piece from the shelf', 0.8)
        return
      }
      if (r.id === 'factory' && r.phase === 2) {
        this.dipped = this.picked
        r.cue('wood')
      } else r.cue('paper')
    }
    this.cursor = p
    this.hover = this.contact(p)
    r.haptic(7)
  }
  move(p: Point) {
    if (this.locked || !this.cursor) return
    const r = this.round,
      old = this.cursor
    this.cursor = p
    const touched = this.contact(p)
    if (touched && !this.hover) r.haptic(9)
    this.hover = touched
    if (!touched) return
    const travel = Math.min(0.066, this.distance(old, p))
    if (this.grooming) {
      if (!this.onFur(old)) return
      r.progress = clamp(r.progress + travel / 1.06)
      if (travel > 0.001 && r.t - this.brushAt > 0.16) {
        this.brushAt = r.t
        r.cue('paper')
        this.sparkle(p, 0, '♥')
      }
      if (r.progress >= 1) {
        r.g.kingdom.action(1)
        this.sparkle(p, 1, '♥')
        r.winStep('Look at that shine!')
        this.cancel()
      }
    } else if (r.id === 'factory' && r.phase === 2) {
      if (this.picked !== this.need) {
        r.fail('Check the paint')
        this.dipped = -1
        this.cancel()
        return
      }
      if (this.contact(old)) {
        this.paint = clamp(this.paint + travel / 0.34)
        if (travel > 0.001 && r.t - this.brushAt > 0.17) {
          this.brushAt = r.t
          r.cue('paper')
        }
      }
      if (this.paint >= 1) {
        this.sparkle(p, this.picked)
        r.change(this.picked)
        r.until = r.t
        r.cue('chime', 4)
        this.dipped = -1
        this.paint = 0
        this.cancel()
      }
    }
  }
  release(p: Point) {
    if (this.locked || !this.cursor) {
      this.cancel()
      return
    }
    const r = this.round,
      i = this.picked
    if (this.grooming || (r.id === 'factory' && r.phase === 2)) {
      if (r.id === 'factory' && this.dipped >= 0) r.note('Brush across the toy to colour it', 0.89)
      this.cancel()
      return
    }
    if (r.id === 'stable' && r.count === 0) {
      const deer = this.offer(p)
      if (deer !== -1) {
        if (deer !== r.g.kingdom.deer) r.change(deer + 10)
        this.sparkle(this.noses[deer], deer, '♥')
        r.change(0)
        r.cue('snuffle')
      } else r.note('Offer the carrot at a red nose')
    } else if (r.id === 'tree') {
      const at = this.near(p, this.stations, 0.104)
      if (at >= 0) {
        if (at === r.count) {
          this.sparkle(this.stations[at], at)
          r.g.fx.burst(hooks[at], 17, 0.8, 1, 0.52)
        }
        r.change(at)
      } else r.note('Bring it closer to the matching hook')
    } else if (this.contact(p)) {
      if (r.id === 'factory') {
        if (i === this.need) {
          this.sparkle(this.target, i)
          r.haptic()
          r.g.fx.burst(V(6.955, 1.49, 17), 11, 0.5, 1, 0.47)
        }
        r.change(i)
      } else {
        if (r.baking > 0.7) {
          this.sparkle(this.buckle, 2, '♥')
          r.cue('bell')
        }
        r.change(2)
      }
    } else r.note(r.id === 'factory' ? 'Drop it on the turntable' : 'Hold the bell on the red collar')
    this.cancel()
  }
  cancel() {
    this.cursor = null
    this.picked = -1
    this.hover = false
  }
}
