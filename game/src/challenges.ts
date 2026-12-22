import { BaubleTrial } from './baubles.ts'
import { Hands } from './hands.ts'
import { wishFor, parts } from './wishes.ts'
import type { Game } from './game.ts'
import { games, here, type Task } from './activities.ts'
import { V, places, tau, clamp } from './layout.ts'
import { railRadius, poseAt } from './excursions.ts'
import type { PerspectiveCamera } from 'three'
export type Point = [number, number]
export const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
// Measure the distance to a stroke, including long spaces between waypoints.
// Fast swipes can cross a whole target between two pointer events.
export function gapToStroke(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}
export const carol = [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2, 3, 3, 3]
export const noteTimes = [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 14, 15, 16].map((v) => 1.65 + v * 0.91)
const echo = [
  [0, 2, 1],
  [2, 1, 0, 2],
  [1, 2, 0, 1, 2],
]
const tracks = [
  [0, 4, 2],
  [3, 1, 4, 0],
  [2, 5, 1, 3, 4],
]
const shuffle = (a: number[]) => {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[a[j], a[i]] = [a[i], a[j]]
  }
  return a
}
export const names = ['Bear', 'Engine', 'Drum'],
  dyes = ['Ruby', 'Pine', 'Blue', 'Gold'],
  toppings = ['Cream', 'Mint', 'Cinnamon', 'Mallows'],
  cutters = ['Heart', 'Tree', 'Star'],
  recipes = [
    [1, 0],
    [0, 3],
    [3, 1, 0],
    [2, 3, 0],
  ],
  emblems = ['◆', '♥', '❄']
export const tracksFor = (id: Task, n: number): Point[] => {
  if (id === 'dome')
    return Array.from({ length: 5 + n }, (_, i) => {
      const a = tau * ((i * (n === 0 ? 2 : 1)) / (n + 5) + n * 0.21)
      return [0.5 + 0.355 * Math.sin(a), 0.5 - 0.38 * Math.cos(a)]
    })
  if (id === 'skate')
    return Array.from({ length: 10 + n * 3 }, (_, i) => {
      const a = (i * tau) / (9 + 3 * n)
      return [
        0.5 + 0.396 * Math.sin(a),
        0.5 - 0.36 * (n === 0 ? Math.cos(a) : n === 1 ? Math.sin(2 * a) : Math.cos(3 * a)),
      ]
    })
  return Array.from({ length: 7 + n * 2 }, (_, i) => [
    0.16 + (0.68 * i) / (6 + n * 2),
    0.5 + 0.15 * Math.sin(i * Math.PI * 0.5),
  ])
}
export function localGame(g: Game, id: Task) {
  const a = here(g)
  return id === a || ((id === 'skate' || id === 'duel') && a === 'lake')
}
export function takeControls(g: Game) {
  // A moving ride needs an immediate hand-off. At other stops there is
  // time to meet the host and choose a challenge.
  g.takeOver()
  const vehicle = g.visit.active
  if (vehicle === 'train' || vehicle === 'sky') begin(g, vehicle)
}
export function deliverByHand(g: Game) {
  begin(g, 'sky')
  if (g.round?.id === 'sky') g.round.aimGift()
}
export function begin(g: Game, id: Task) {
  if (g.explore.room?.game === id) return g.explore.playTable()
  if (g.explore.room) g.explore.leave()
  g.explore.clear()
  g.focus()
  closeGame(g)
  g.panel = ''
  if (g.mode === 'tour') g.takeOver()
  if (!localGame(g, id)) {
    g.visit.go(games[id].where)
    g.queued = id
    return
  }
  // A station may have been left in whole-globe sightseeing mode.
  if (g.visit.outside) g.visit.view = 0
  g.round = new Round(g, id)
  if (g.showLessons && !g.passport.data.learned.includes(id)) g.lesson = id
  g.notify()
}
export function teach(g: Game, id: Task) {
  if (g.explore.room?.game === id) return g.explore.playTable()
  g.focus()
  g.round?.cancel()
  g.lesson = id
  g.notify()
}
export function acceptLesson(g: Game) {
  if (g.explore.room && g.explore.room.game === g.lesson) return g.explore.playTable()
  const id = g.lesson
  if (!id) return
  const history = g.passport.data.learned
  if (!history.includes(id)) {
    history.push(id)
    g.passport.save()
  }
  g.lesson = null
  g.chat = null
  if (g.round?.id !== id || g.round.done) begin(g, id)
  else g.notify()
}
export function closeGame(g: Game) {
  g.lesson = null
  if (g.round) {
    g.round.cancel()
    if (['lake', 'skate'].includes(g.round.id)) g.kingdom.state.skate = false
    if (g.round.id === 'sky') g.visit.high = g.visit.height > 0.5
  }
  g.round = null
  g.chat = null
  g.queued = null
  g.free = false
  g.book = false
}
export function speak(g: Game, id: Task, hint = false) {
  g.focus()
  g.round?.cancel()
  g.chat = { id, hint }
  g.passport.visit(id, true)
  if (g.santa.dialogue.sound && !g.muted)
    g.audio.cue(games[id].host === 'Santa' ? 'santaNote' : 'pipNote', undefined, hint ? 5 : 2)
  g.notify()
}
export class Round {
  g: Game
  id: Task
  t = 0
  count = 0
  phase = 0
  progress = 0
  errors = 0
  bonus = 0
  penalty = 0
  done = '' as '' | 'won' | 'lost'
  msg = ''
  until = 0
  fresh = true
  hand: Point | null = null
  origin: Point = [0, 0]
  slot = -1
  idx = 0
  previous = -1
  startTime = 0
  highlight = -1
  lock = 0
  brake = 0
  throttle = 0
  speed = 0
  distance = 0
  horn = false
  boarded = -10
  platform = 0
  line = 0
  reel = 0
  held = false
  cover = false
  fair = new BaubleTrial(this)
  angle = 0
  shot: Point | null = null
  rect = { left: 0.03, top: 0.27, width: 0.94, height: 0.54 }
  shotAt = -100
  charge = 0
  open: number[] = []
  matched: number[] = []
  deck = shuffle([0, 0, 1, 1, 2, 2, 3, 3])
  path: Point[] = []
  plan = shuffle([0, 1, 2])
  order = shuffle([0, 1, 2, 3])
  fold = 0
  aim = false
  roof = -1
  flag: Point = [0.5, 0.5]
  drift: Point = [0, 0]
  destination = V()
  used = new Set<number>()
  rise = 0
  wait = 0
  blend = 0
  hands = new Hands(this)
  constructor(g: Game, id: Task) {
    this.g = g
    this.id = id
    const v = g.visit,
      k = g.kingdom,
      s = k.state
    g.passport.visit(id)
    v.message = ''
    g.look.set(0, 0)
    s.cinematic = false
    s.speed = false
    if (id === 'train') {
      this.speed = 4.77
      this.throttle = 0.42
      const interval = (tau * railRadius) / 3
      this.distance = ((tau - v.train) * railRadius) % interval
      if (this.distance < 23) this.distance += interval
    }
    if (id === 'alpine') s.phase = 0
    if (id === 'sled') {
      s.phase = 0
      s.turn = 0
      s.drift = 0
      s.lift = -10
      this.previous = 0
      s.score = 0
    }
    if (id === 'lake' || id === 'skate' || id === 'duel') {
      s.skate = id === 'skate'
      s.cast = -20
    }
    if (id === 'dome') k.stars = []
    if (id === 'sky') this.rise = v.height
    if (id === 'cottage') {
      this.lock = 2.5
      s.photo = 0
    }
    if (id === 'stable') this.idx = k.deer
    this.path = tracksFor(id, 0)
  }
  get config() {
    return games[this.id]
  }
  get remaining() {
    if (this.id === 'midway') return this.fair.waiting ? this.fair.duration : this.fair.left
    return Math.max(0, this.config.seconds - this.t - this.penalty)
  }
  get score() {
    return Math.max(10, this.count * 100 + Math.ceil(this.remaining) * 2 + this.bonus - this.errors * 13)
  }
  get ticket() {
    return [this.plan[this.count % 3], this.order[this.count % 4], this.order[(this.count + 2) % 4]]
  }
  get sequence() {
    return (this.id === 'forest' ? tracks : echo)[Math.min(2, this.count)]
  }
  get paused() {
    return this.g.lesson || this.g.chat || this.g.book || this.g.panel || this.g.reading || this.g.paused
  }
  get stopDist() {
    return (this.speed * this.speed) / 10.8
  }
  get isFlying() {
    return this.id === 'sky' && !this.done
  }
  get baking() {
    return 0.5 + 0.5 * Math.sin((this.t - this.startTime) * (1.65 + 0.34 * this.count) - Math.PI / 2)
  }
  get beatIn() {
    return noteTimes[this.idx] - this.t
  }
  get beat() {
    return Math.sin(this.angle)
  }
  get wind() {
    return (this.g.wind * 0.024 + 0.013 * this.count) * Math.sin(this.t * 0.64)
  }
  get zone() {
    return [0.15, 0.12, 0.093][Math.min(2, this.count)]
  }
  onTarget(p: Point) {
    const dx = p[0] + this.drift[0] - this.flag[0],
      dy = p[1] + this.drift[1] - this.flag[1]
    return Math.hypot(dx, dy * 1.32) < this.zone
  }
  get tray() {
    return (this.count + this.errors + this.plan[0]) % 3
  }
  get taskValue() {
    return this.id === 'post' ? this.plan[this.tray] : this.tray
  }
  get pitch() {
    return this.id === 'chimes' ? carol[this.idx] : this.sequence[this.idx]
  }
  peg(lead = 0): Point {
    const t = (this.t + lead) * (1 + this.count * 0.08)
    return [0.5 + 0.322 * Math.sin(t * 1.24), 0.33 + 0.096 * Math.cos(t * 1.74)]
  }
  get focus(): Point {
    if (this.id === 'carousel') return this.peg()
    if (this.id === 'duel')
      return [
        [0.2, 0.37],
        [0.48, 0.22],
        [0.8, 0.44],
      ][this.idx] as Point
    return this.bauble(0)
  }
  bauble(i: number): Point {
    const a = this.angle + (i * tau) / 3
    return [0.5 + 0.33 * Math.cos(a), 0.52 + 0.29 * Math.sin(a)]
  }
  get roundTime() {
    return this.t - this.startTime
  }
  get flash() {
    return this.t < this.until ? this.msg : ''
  }
  cue(key: string, n = 0) {
    this.g.audio.cue(key, undefined, n)
  }
  note(msg: string, seconds = 1.15) {
    this.msg = msg
    this.until = this.t + seconds
  }
  haptic(n = 13) {
    if (typeof navigator !== 'undefined' && !this.g.reduced && !this.g.muted) navigator.vibrate?.(n)
  }
  fail(msg: string, cost = 2) {
    if (this.done) return
    this.errors++
    this.penalty += cost
    this.cue('wood')
    this.haptic(25)
    this.note(msg)
    if (this.errors >= this.maxMiss) this.finish(false, msg)
  }
  get maxMiss() {
    if (this.id === 'midway') return this.fair.lives
    return ['duel', 'belt', 'midway'].includes(this.id) ? 3 : this.id === 'chimes' ? 5 : Infinity
  }
  winStep(msg = 'Perfect!', silent = false) {
    if (this.done) return
    this.count++
    this.idx = this.phase = this.progress = this.fold = 0
    this.previous = -1
    this.startTime = this.t
    this.path = tracksFor(this.id, this.count)
    if (!silent) this.cue('chime', this.count % 8)
    this.haptic()
    this.note(msg, 0.86)
    if (this.count >= this.config.goal) this.finish(true)
  }
  finish(won: boolean, msg = 'Time’s up') {
    if (this.done) return
    this.hands.finishedAt = this.g.time
    this.done = won ? 'won' : 'lost'
    this.cancel()
    this.aim = false
    const g = this.g,
      k = g.kingdom,
      p = g.passport,
      d = p.data
    if (!won) {
      this.msg = msg
      this.cue('wood')
      g.notify()
      return
    }
    g.explore.win(this.id)
    this.msg = this.config.stamp
    this.cue('resolve')
    switch (this.id) {
      case 'train':
        k.collect('Courage')
        break
      case 'caves':
        k.crystal = true
        k.collect('Wonder')
        break
      case 'dome':
        k.collect('Hope')
        break
      case 'forest':
        g.eve.hatLost = g.eve.hatHome = true
        k.action(0)
        k.lights = 3
        break
      case 'midway':
      case 'carousel':
      case 'wheel':
        d.ornaments = k.baubles = Math.min(12, Math.max(k.baubles, d.ornaments) + 3)
        k.collect('Joy')
        break
      case 'lake':
      case 'skate':
        k.state.skate = false
        break
      case 'post':
        k.action(2)
        break
      case 'cottage':
        k.drawer = true
        k.collect('Love')
        break
      case 'stable':
        d.lead = k.deer
        k.collect('Friendship')
        break
      case 'bakery':
        d.icing = k.icing
        k.sweets = 4
        k.build = 3
        break
      case 'chimes':
      case 'bridge':
        d.melody++
        g.audio.layers |= 128
        if (this.id === 'bridge') g.fx.action(9)
        break
      case 'cocoa':
        g.fx.action(8)
        break
      case 'tree':
        d.ornaments = k.baubles = 12
        if (g.explore.unlocked) g.fx.action(10)
        break
    }
    const w = wishFor(this.id),
      before = parts(p, w)
    p.record(this.id, this.score)
    g.eve.candles[w.home] = parts(p, w)
    if (before < 4 && g.eve.candles[w.home] === 4) {
      g.eve.litAt[w.home] = g.time
      this.cue('echo', w.home % 6)
    }
    g.notify()
  }
  cancel() {
    this.hands.cancel()
    if (this.id === 'cocoa' && this.held && !this.phase) this.progress = 0
    this.hand = null
    this.slot = -1
    this.held = this.cover = false
    this.brake = 0
  }
  // All timers follow the same simulation clock as the journey.
  tick(dt: number) {
    if (!dt || this.paused) return
    if (this.done) {
      this.blend = clamp(this.blend - dt / 0.72)
      return
    }
    const g = this.g,
      k = g.kingdom,
      s = k.state,
      id = this.id
    this.t += dt
    if (id === 'midway') {
      this.fair.tick(dt)
      return
    }
    if (this.remaining <= 0) {
      this.finish(false)
      return
    }
    switch (id) {
      case 'train': {
        const force = 2.7 * this.throttle - 0.28 - this.speed * 0.135 - this.brake * 5.12
        this.speed = clamp(this.speed + force * dt, 0, 10.8)
        if (this.speed > 0.1) this.fresh = false
        this.distance -= dt * this.speed
        if (this.distance < -5) {
          this.fail('Past the platform. Try the next stop.')
          this.distance += (tau * railRadius) / 3
          this.horn = false
        }
        if (this.speed < 0.09 && !this.fresh && Math.abs(this.distance) <= 5 && this.throttle <= 0.1) {
          if (!this.horn) {
            this.note('Sound the whistle to board', 0.5)
            return
          }
          this.speed = 0
          this.throttle = 0
          this.fresh = true
          this.bonus += Math.round(10 * (5 - Math.abs(this.distance)))
          this.platform = g.visit.train + this.distance / railRadius
          this.boarded = this.t
          this.winStep('All aboard!')
          this.horn = false
          this.distance += (tau * railRadius) / 3
          this.cue('platform')
        }
        break
      }
      case 'caves':
      case 'forest': {
        const beat = Math.floor((this.roundTime - 0.46) / 0.78)
        const mark =
          beat >= 0 && beat < this.sequence.length && this.roundTime - 0.46 - beat * 0.78 < 0.55
            ? this.sequence[beat]
            : -1
        this.highlight = mark
        if (mark >= 0 && beat !== this.previous) {
          this.cue(id === 'forest' ? 'warble' : 'chime', mark * 2)
          s.last = mark
          s.hit = g.time
          this.previous = beat
        }
        break
      }
      case 'chimes': {
        if (this.idx >= carol.length) {
          this.finish(false, 'Try the phrase again')
          break
        }
        if (this.t > noteTimes[this.idx] + 0.53) {
          this.idx++
          this.fail('A beat late', 0)
        }
        break
      }

      case 'alpine':
      case 'bridge':
        this.angle += dt * (0.87 + this.count * 0.082) * (id === 'bridge' ? 2.01 : 1.66)
        break
      case 'cottage':
        if (this.open.length === 2 && this.t >= this.lock) this.open = []
        break
      case 'lake': {
        if (this.phase === 1 && this.roundTime > 1.6 + this.count * 0.42) {
          this.phase = 2
          this.cue('clink')
          this.startTime = this.t
        }
        if (this.phase === 2 && this.roundTime > 1.42) {
          this.phase = 0
          s.cast = -20
          this.fail('It got away. Cast again.')
        }
        if (this.phase === 3) {
          this.line = clamp(
            this.line + dt * ((this.held ? 0.43 : -0.54) + this.count * 0.062 + 0.14 * Math.sin(5 * this.t)),
          )
          this.reel = clamp(this.reel + dt * (this.held ? 0.42 : -0.095))
          if (this.line > 0.985) {
            this.fail('Line snapped!')
            this.phase = 0
            this.held = false
            s.cast = -20
            break
          }
          if (this.reel >= 1) {
            s.hit = g.time
            s.cast = -12
            s.fish++
            g.fx.burst(k.pose.point(0, 0.23, 1.9), 29, 1.48, 0, 4)
            this.held = false
            this.winStep(['Silver trout!', 'Arctic char!', 'Golden fish!'][this.count])
          }
        }
        break
      }
      case 'duel':
      case 'carousel': {
        if (this.shot && this.t - this.shotAt >= 0.45) {
          const hit = dist(this.shot, this.focus) < (id === 'duel' ? 0.166 : 0.13)
          this.shot = null
          if (hit && (id !== 'duel' || this.roundTime < 2.32)) {
            this.winStep(id === 'duel' ? 'Snowy hit!' : 'Right over the peg!')
            this.cue(id === 'duel' ? 'snow' : 'bell')
            this.idx = (this.count * 2 + this.errors) % 3
          } else {
            this.note('Just wide!')
            this.penalty += 1
          }
        }
        if (id === 'duel' && this.roundTime > 2.82) {
          if (!this.cover) this.fail('Pip got you!', 0)
          else {
            this.note('Safe behind the fort')
            this.cue('snow')
          }
          this.startTime = this.t
          this.idx = (this.idx + 1) % 3
        }
        break
      }
      case 'cocoa':
        if (this.held && !this.phase) {
          this.progress += dt * (0.365 + 0.064 * this.count)
          if (this.progress >= 1) {
            this.held = false
            this.fail('Overflow!')
            this.progress = 0
          }
        }
        break
      case 'belt':
      case 'post':
        if (this.roundTime > (id === 'belt' ? 5 : 6.4) - 0.23 * this.count) {
          this.startTime = this.t
          this.fail('One slipped by')
          this.cancel()
        }
        break
      case 'sled': {
        const n = Math.floor(s.phase / 10) * 4 + Math.min(4, Math.floor((s.phase % 10) / 2))
        if (s.score > this.count) {
          this.count = s.score
          this.cue('clink')
          this.note('Gate cleared!', 0.48)
        }
        if (n > this.idx) {
          if (this.count === this.previous) this.note('Outside the flags', 0.53)
          this.previous = this.count
          this.idx = n
        }
        const part = s.phase % 10
        if (part >= 5.1 && part < 5.55 && this.fold !== Math.floor(s.phase / 10) + 1) {
          this.fold = Math.floor(s.phase / 10) + 1
          if (g.time - s.lift < 0.98 && g.time - s.lift > 0.065) {
            this.bonus += 75
            this.note('Clean jump  +75')
          } else {
            this.penalty += 1
            this.note('Jump the log for a bonus')
          }
        }
        if (s.phase >= 19.36) this.finish(this.count >= 6, 'Clear six of eight gates')
        break
      }
      case 'sky':
        this.wait = this.aim ? this.wait + dt : 0
        this.blend = clamp(this.blend + (this.aim ? dt / 0.62 : -dt / 0.72))
        break
    }
  }
  get listening() {
    return this.roundTime < 0.46 + 0.78 * this.sequence.length
  }
  get pull() {
    return [0.64, 0.76, 0.54, 0.7][Math.min(this.count, 3)]
  }
  get sweetSpot() {
    return Math.abs(this.beat) < 0.34 && this.t > 0.59 && this.t > this.lock
  }
  change(i: number) {
    if (this.done || this.paused) return
    const g = this.g,
      k = g.kingdom,
      v = g.visit,
      s = k.state
    switch (this.id) {
      case 'train':
        if (i === 0) {
          v.soundHorn()
          if (this.distance <= 38) {
            this.horn = true
            this.note('Signal received')
          } else this.note('Whistle inside 38 m')
        } else if (i === 1) {
          this.throttle = 0
          this.brake = 1
        }
        break
      case 'alpine':
      case 'bridge':
        if (this.t < this.lock) return
        if (this.sweetSpot) {
          this.winStep(this.id === 'alpine' ? 'Clear track' : 'On the beat')
          this.cue(this.id === 'alpine' ? 'steam' : 'bell')
          this.lock = this.t + 0.62
        } else {
          this.fail('Wait for the centre band')
          this.lock = this.t + 0.35
        }
        break
      case 'stable':
        if (i >= 10) {
          k.deer = i - 10
          this.idx = k.deer
          this.count = 0
          this.progress = 0
          this.cue('snuffle')
          break
        }
        if (this.count === 0 && i === 0) {
          k.action(0)
          this.winStep('A happy crunch!')
        } else if (this.count === 2 && i === 2) {
          if (this.baking > 0.7) {
            k.action(1)
            this.winStep()
          } else this.fail('Wait for the glow')
        }
        break
      case 'chimes': {
        const good = this.t >= noteTimes[this.idx] - 0.46 && this.pitch === i
        g.fx.action(i)
        if (good) {
          this.idx++
          this.count++
          this.note('On the beat', 0.37)
          if (this.count >= 10) this.finish(true)
        } else this.fail('Follow the light', 0)
        break
      }
      case 'forest':
      case 'caves': {
        if (this.listening) return
        if (i !== this.pitch) {
          this.fail('Watch it once more')
          this.idx = 0
          this.previous = -1
          this.startTime = this.t
          return
        }
        if (this.id === 'caves') k.action(i)
        else this.cue('warble', i)
        this.idx++
        if (this.idx === this.sequence.length)
          this.winStep(this.id === 'forest' ? 'Tracks found!' : 'A perfect echo')
        break
      }
      case 'cottage': {
        if (this.t < this.lock || this.matched.includes(i) || this.open.includes(i)) return
        this.open.push(i)
        this.cue('paper')
        if (this.open.length === 2) {
          if (this.deck[this.open[0]] === this.deck[i]) {
            this.matched.push(...this.open)
            this.open = []
            this.winStep('A pair!')
          } else {
            this.penalty += 1
            this.lock = this.t + 0.79
          }
        }
        break
      }
      case 'midway':
        this.fair.hit(i)
        break
      case 'wheel':
      case 'cable':
        if (this.lock > this.t) return
        this.lock = this.t + 0.22
        if (i === this.taskValue) this.winStep('Found it!')
        else this.fail('Look again')
        break
      case 'factory': {
        if (v.busy) return
        const [toy, paint, ribbon] = this.ticket
        if (this.phase < 2) {
          if (i !== toy) {
            this.fail('Check the shape')
            return
          }
          this.phase++
          v.choose(toy, v.paint)
          this.cue('wood')
        } else if (this.phase === 2) {
          if (i !== paint) {
            this.fail('Check the paint')
            return
          }
          v.choose(toy, paint)
          this.phase++
        } else {
          if (i !== ribbon) {
            this.fail('Check the ribbon')
            return
          }
          g.eve.ribbon = i
          v.pack()
          g.passport.data.toy = { toy, paint, ribbon: i }
          g.passport.save()
          this.winStep('Wrapped and ready!')
        }
        break
      }
      case 'post':
      case 'belt':
        if (i === this.taskValue) {
          if (this.id === 'post') {
            k.stamp = i
            k.sent = true
            g.eve.choices.add('post0')
            this.cue('paper')
          } else {
            v.choose(i, (this.count + 1) % 4)
            s.speed = this.count > 2
          }
          this.winStep('Sorted!')
        } else {
          this.fail('Wrong bag')
          this.startTime = this.t
        }
        break
      case 'cocoa':
        if (!this.phase) return
        if (recipes[this.count][this.idx] === i) {
          if (++this.idx === recipes[this.count].length) {
            g.fx.mug = g.time
            this.winStep('Served!')
          } else this.cue('pour')
        } else {
          this.fail('Wrong topping')
          this.idx = 0
        }
        break
      case 'bakery':
        if (this.phase === 1) {
          if (i !== this.plan[this.count]) {
            this.fail('Check the cutter')
            return
          }
          this.phase = 2
          this.startTime = this.t
        } else if (this.phase === 2) {
          if (this.baking > 0.55 && this.baking < 0.86) {
            this.phase = 3
            this.cue('clink')
            this.idx = 0
          } else {
            this.fail('Wait for the green band')
            this.startTime = this.t
          }
        } else if (this.phase === 4) {
          k.icing = this.plan[this.count]
          k.sweets = this.count + 1
          k.build = this.count + 1
          g.eve.choices.add('bakery0')
          g.eve.choices.add('bakery2')
          this.winStep('Fresh from the oven')
        }
        break
      case 'tree':
        if (i === this.count) {
          k.baubles = Math.max(k.baubles, this.count + 1)
          this.winStep('Hung with care')
        } else this.fail('Try the matching branch')
        break
      case 'sky':
        if (this.aim) this.aim = false
        else this.aimGift()
        break
    }
  }

  down(p: Point, slot = -1) {
    if (this.done || this.paused || this.hand) return
    this.origin = this.hand = p
    this.slot = slot
    this.charge = this.t
    switch (this.id) {
      case 'cocoa':
        if (!this.phase) this.held = true
        break
      case 'lake':
        if (this.phase === 2) {
          this.phase = 3
          this.line = 0.24
          this.reel = 0
          this.held = true
          this.cue('trot')
        } else if (this.phase === 3) this.held = true
        else if (this.phase === 1) this.note('Wait for the dip')
        break
      case 'dome':
      case 'skate':
      case 'bakery':
        this.trace(p)
        break
    }
  }
  trace(p: Point) {
    const k = this.g.kingdom
    if (this.id === 'bakery' && this.phase !== 3) return
    const next = this.path[this.idx]
    if (!next || dist(p, next) > 0.104) return
    if (this.id === 'dome') {
      if (!this.idx) k.stars = []
      k.action(0, next[0] * 2 - 1, 1 - 2 * next[1])
    } else this.cue('chime', this.idx % 8)
    this.idx++
    if (this.idx === this.path.length) {
      if (this.id === 'bakery') {
        this.phase = 4
        this.idx = 0
        return
      }
      this.hand = null
      this.winStep(this.id === 'dome' ? 'Written in the stars!' : 'Beautiful turn!')
    }
  }
  traceStroke(last: Point, p: Point) {
    const path = this.path
    // Consume points in order. Never apply a finishing stroke to the next shape.
    let cursor = last
    while (this.path === path && !this.done) {
      const next = path[this.idx]
      if (!next || gapToStroke(next, cursor, p) > 0.076) break
      this.trace(next)
      if (this.phase === 4 || this.path !== path || this.done) return
      cursor = next
    }
    if (this.idx > 0 && this.id === 'skate' && gapToStroke(p, path[this.idx - 1], path[this.idx]) > 0.144) {
      this.idx = 0
      this.fail('Start again at the gold dot', 1)
    }
  }
  move(p: Point) {
    const last = this.hand
    if (!last || this.done || this.paused) return
    this.hand = p
    const k = this.g.kingdom
    const dx = p[0] - last[0],
      dy = p[1] - last[1]
    switch (this.id) {
      case 'stable':
      case 'bakery':
        if ((this.id === 'stable' && this.count === 1) || (this.id === 'bakery' && this.phase === 0)) {
          if (p[0] > 0.11 && p[0] < 0.89 && p[1] > 0.13 && p[1] < 0.87) {
            this.progress += Math.min(0.19, Math.hypot(dx, dy)) * 0.64
            if (this.progress >= 1) {
              if (this.id === 'stable') {
                k.action(1)
                this.winStep('Brushed and ready')
              } else {
                this.phase = 1
                this.cue('paper')
              }
            }
          }
        } else if (this.id === 'bakery' && this.phase === 3) this.traceStroke(last, p)
        break
      case 'skate':
      case 'dome': {
        this.traceStroke(last, p)
        break
      }
      case 'sky':
        if (!this.aim) {
          k.lane = clamp(k.lane - dx * 3, -1, 1)
          this.rise = clamp(this.rise - dy * 2.42)
        }
        break
      case 'sled':
        k.state.turn = clamp(k.state.turn - dx * 3.5, -1, 1)
        if (this.origin[1] - p[1] > 0.105 && this.g.time - k.state.lift > 1.06) {
          k.action(1)
          this.origin = p
        }
        break
    }
  }
  up(p: Point, slot = -1) {
    if (!this.hand || this.done || this.paused) {
      this.cancel()
      return
    }
    const k = this.g.kingdom
    const start = this.slot
    if (
      (this.id === 'skate' || this.id === 'dome' || (this.id === 'bakery' && this.phase === 3)) &&
      dist(p, this.hand) > 0.001
    )
      this.traceStroke(this.hand, p)
    switch (this.id) {
      case 'cocoa':
        if (!this.phase && this.held) {
          if (Math.abs(this.progress - this.pull) < 0.101) {
            this.phase = 1
            this.cue('clink')
          } else {
            this.progress = 0
            this.fail('Stop at the cream line')
          }
        }
        break
      case 'lake':
        if (!this.phase && this.origin[1] - p[1] > 0.1) {
          this.startTime = this.t
          this.phase = 1
          k.state.cast = this.g.time
          this.cue('throw')
        }
        break
      case 'tree':
      case 'belt':
      case 'post':
        if (start === -2 && slot >= 0) this.change(slot)
        break
      case 'factory':
        if (start >= 0 && this.phase < 2 && p[1] < 0.63 && Math.abs(p[0] - 0.5) < 0.31) this.change(start)
        break
      case 'carousel':
      case 'duel':
        if (!this.shot && p[1] < 0.75 && this.origin[1] > 0.61) {
          this.shotAt = this.t
          this.shot = p
          this.cue('throw')
        }
        break
      case 'sky':
        if (this.aim && this.wait > 0.63 && dist(this.origin, p) > 0.042) this.releaseGift(p)
        else if (this.aim) this.note('Drag the gift to the golden circle')
        break
    }
    this.hand = null
    this.slot = -1
    this.held = false
  }
  aimGift() {
    const g = this.g,
      v = g.visit
    if (v.elapsed < 5.2 || v.elapsed > 36.2) {
      this.note('Wait until we clear the roofs')
      return
    }
    const pos = poseAt(g).position
    let d = Infinity
    this.roof = -1
    for (let i = 0; i < places.length; i++) {
      if (i === 4 || i === 1 || (!g.webgl && i === 3) || this.used.has(i)) continue
      const a = places[i]
      const socket = g.chimneys.find((p) => Math.hypot(p.x - a.x, p.z - a.z) < 2.75)
      const to = socket ?? V(a.x, a.kind === 'cocoa' ? 5 : 7.5, a.z)
      const distance = to.distanceTo(pos) + (Math.hypot(to.x - pos.x, to.z - pos.z) < 4 ? 6 : 0)
      if (distance < d) {
        d = distance
        this.roof = i
        this.destination.copy(to)
      }
    }
    if (v.view === 2) {
      v.view = 0
      v.cut = g.time
    }
    this.aim = true
    this.wait = 0
    g.look.set(0, 0)
    this.cue('paper')
  }
  project(c: PerspectiveCamera) {
    this.hands.project(c)
    if (!this.aim && this.blend <= 0) return
    const f = this.destination.clone().project(c)
    this.flag = [0.5 + 0.5 * f.x, 0.5 - 0.5 * f.y]
    this.drift = [this.wind, -0.08 - 0.01 * this.rise]
  }
  releaseGift(p: Point) {
    const g = this.g,
      v = g.visit
    if (!this.aim || this.wait < 0.63 || this.done) return
    const dx = p[0] + this.drift[0] - this.flag[0],
      dy = p[1] + this.drift[1] - this.flag[1]
    const hit = this.onTarget(p)
    const to = this.destination.clone()
    if (!hit) {
      to.x += Math.sign(dx || 1) * 2
      to.y -= 1.1
      to.z += Math.sign(dy || 1) * 1.43
    }
    const origin = poseAt(g).position.add(V(0, 1.26, 0))
    const gift = hit ? v.presents.shift() : undefined
    v.parcels.push({
      start: g.time,
      p: origin,
      to,
      color: gift?.paint ?? 1,
      toy: gift?.toy,
      ribbon: gift?.ribbon,
      miss: !hit,
      physical: true,
    })
    this.aim = false
    this.wait = 0
    this.cue('throw')
    if (hit) {
      this.used.add(this.roof)
      const houses = g.passport.data.houses
      if (!houses.includes(this.roof)) houses.push(this.roof)
      if (gift && !v.presents.length) delete g.passport.data.toy
      g.passport.save()
      this.winStep('Down the chimney!')
    } else this.fail('Missed! Aim into the breeze.')
  }
}
