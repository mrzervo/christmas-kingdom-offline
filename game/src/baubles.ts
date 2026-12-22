import type { Round } from './challenges.ts'

export const difficulties = ['Cosy', 'Classic', 'Expert']
export const stages = ['Catch the magic', 'Remember the lights', 'Save Christmas', 'Golden storm']
export const directions = [
  'Catch gold. Avoid cracked baubles.',
  'Watch the lights. Repeat each pattern.',
  'Drag to the matching hook or tap both shapes.',
  'Catch as many stars as you can.',
]
export const glyphs = ['★', '♥', '❄', '◆']
export class BaubleTrial {
  level = 1
  stage = 0
  waiting = true
  left = 0
  elapsed = 0
  hits = 0
  streak = 0
  multiplier = 1
  pick = -1
  target = 0
  hookOrder = [0, 1, 2]
  pattern: number[] = []
  played = -1
  flash = -1
  next = 0
  last = -1
  round: Round
  constructor(r: Round) {
    this.round = r
  }
  get lives() {
    return [5, 3, 2][this.level]
  }
  get need() {
    return [[4, 6, 8][this.level], 2, [3, 5, 6][this.level], 6][this.stage]
  }
  get duration() {
    return this.stage === 3
      ? 7
      : [
          [26, 17, 13],
          [34, 26, 21],
          [27, 20, 15],
        ][this.stage][this.level]
  }
  get pace() {
    return [0.86, 0.698, 0.545][this.level]
  }
  get showing() {
    return this.stage === 1 && this.elapsed < this.pattern.length * this.pace + 0.33
  }
  get hint() {
    return this.waiting
      ? stages[this.stage]
      : this.showing
        ? 'Watch and listen…'
        : this.stage === 1
          ? 'Your turn'
          : directions[this.stage]
  }
  get lit() {
    const p = (this.elapsed - 0.25) / this.pace
    return p < 0 || p % 1 > 0.73 ? -1 : (this.pattern[Math.floor(p)] ?? -1)
  }
  start() {
    if (!this.waiting || this.round.paused || this.round.done) return
    this.waiting = false
    this.left = this.duration
    this.hits = 0
    this.elapsed = 0
    this.last = -1
    this.round.until = 0
    this.pick = -1
    this.next = 0
    this.flash = -1
    this.newTarget()
    if (this.stage === 1) this.song()
  }
  newTarget() {
    this.target = (this.target + 1 + Math.floor(Math.random() * 2)) % 3
    this.hookOrder = [0, 1, 2].map((i) => (i + 1 + (this.hits % 2)) % 3)
  }
  song() {
    this.played = -1
    this.pattern = []
    this.elapsed = 0
    this.next = 0
    this.flash = -1
    for (let i = 0; i < 3 + this.level + this.hits; i++)
      this.pattern.push(((this.pattern[i - 1] ?? 0) + 1 + Math.floor(Math.random() * 3)) % 4)
  }
  tick(dt: number) {
    if (this.waiting) return
    this.elapsed += dt
    this.left = Math.max(0, this.left - dt)
    if (this.showing) {
      const i = Math.floor((this.elapsed - 0.25) / this.pace)
      if (i >= 0 && i < this.pattern.length && i !== this.played) {
        this.played = i
        this.round.cue('chime', this.pattern[i] * 2)
      }
    }
    if (!this.left) {
      if (this.stage === 3) this.bank()
      else this.round.finish(false)
    }
  }
  retryPattern() {
    if (this.stage !== 1 || this.showing || this.waiting || this.round.paused || this.round.done) return
    this.next = 0
    this.elapsed = 0
    this.played = -1
    this.flash = -1
    this.last = -1
  }
  miss() {
    this.streak = 0
    this.multiplier = 1
    this.pick = -1
    if (this.stage !== 3) this.round.fail('Try again', 0)
    if (this.stage === 1) this.retryPattern()
  }
  hit(i: number) {
    const r = this.round
    if (this.waiting || this.showing || r.paused || r.done || this.elapsed - this.last < 0.094) return
    this.last = this.elapsed
    if (this.stage === 1) {
      if (i !== this.pattern[this.next]) return this.miss()
      this.next++
      this.flash = i
      r.cue('chime', 2 * i)
      r.haptic()
      if (this.next < this.pattern.length) return
    } else {
      if (i !== this.target) return this.miss()
      if (this.stage === 2 && this.pick !== i) return
      r.cue('chime', (this.hits + 1) % 8)
      r.haptic()
    }
    this.pick = -1
    this.streak++
    this.hits++
    this.multiplier = Math.min(4, 1 + Math.floor(this.streak / 3))
    r.bonus += this.multiplier * (12 + this.level * 6)
    r.until = 0
    this.newTarget()
    if (this.stage === 3) return
    if (this.hits < this.need) {
      if (this.stage === 1) {
        this.song()
        this.last = -1
      }
      return
    }
    this.stage++
    r.count = this.stage
    this.hits = 0
    this.waiting = true
    this.left = 0
    r.cue('echo', 5)
    if (this.stage === 3) this.start()
  }
  bank() {
    if (this.stage !== 3 || this.round.done || this.round.paused) return
    if (this.hits >= this.need || this.round.errors === 0) this.round.g.passport.data.comet = true
    this.round.finish(true)
  }
  point(index: number) {
    const t = this.elapsed * (0.84 + 0.385 * this.level + 0.088 * Math.min(8, this.hits)),
      i = (index * 2 * Math.PI) / 3
    const a = t + 0.43 * Math.sin(0.91 * t) + i
    return [0.5 + 0.333 * Math.cos(a), 0.5 + 0.318 * Math.sin(a) + 0.052 * Math.cos(2.81 * t + i)] as const
  }
}
