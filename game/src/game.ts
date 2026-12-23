import { Delivery, mailFlight } from './delivery.ts'
import { PerspectiveCamera, Vector2 } from 'three'
import { V, clamp, blocked, windAt, flightAt, smooth } from './layout.ts'
import { parse, type Wish } from './url.ts'
import { finaleAge } from './finale.ts'
import { VillageAudio } from './audio.ts'
import { Actions } from './interactions.ts'
import { Feet } from './controls.ts'
import { Expedition } from './expedition.ts'
import { cameraPose, cueTimes } from './tour.ts'
import { SantaTour } from './santaTour.ts'
import { Excursions } from './excursions.ts'
import { directCamera, seconds, ease } from './opening.ts'
import { Kingdom } from './kingdom.ts'
import { Eve } from './eve.ts'
import { Passport, here, type Task } from './activities.ts'
import { Round, closeGame, begin } from './challenges.ts'
import { Village, type Resident } from './neighbours.ts'
import { Social } from './social.ts'
import { Traveler } from './traveler.ts'
import { Glass } from './glass.ts'
export class Game {
  explore = new Expedition(this)
  social = new Social()
  player = new Traveler()
  lensAvailable = false
  glass = new Glass()
  people = new Village()
  rideHands = true
  showLessons = false
  lesson: Task | null = null
  passport = new Passport()
  round: Round | null = null
  chat: { id: Task; hint: boolean; local?: Resident; contacts?: Resident[] } | null = null
  free = false
  book = false
  queued: Task | null = null
  area?: Task
  chimneys: ReturnType<typeof V>[] = []
  eve = new Eve()
  kingdom = new Kingdom(this)
  visit = new Excursions(this)
  santa = new SantaTour(this)
  wish: Wish
  audio = new VillageAudio()
  directProof=false
  sessionTitle=''
  previewExit?:()=>void
  recordingSrc = ''
  starsSource = ''
  private recordChange = 0
  received = false
  recordingRequested: boolean
  recordFailed = false
  async recording(enable: boolean, restart = false) {
    this.recordingRequested = enable
    this.recordFailed = false
    this.notify()
    const change = ++this.recordChange
    const src = this.wish.custom && this.wish.mp3 ? this.wish.mp3.file
      : this.wish.starsTrack ? this.starsSource : this.recordingSrc
    if (!this.active || (enable && (!src || (this.mode === 'globe' && !restart)))) return
    const ok = await this.audio.selectRecording(src, enable, restart)
    if (change !== this.recordChange) return
    if (!ok && enable) {
      this.recordingRequested = false
      this.recordFailed = true
    }
    this.notify()
  }
  feet = new Feet()
  fx = new Actions(this)
  look = new Vector2()
  mode: 'globe' | 'walk' | 'tour' = 'globe'
  panel: '' | 'edit' | 'settings' | 'map' = ''
  paused = false
  reading = false
  auto = false
  sealed = true
  reduced = false
  low = false
  muted = false
  // The snow globe has its own theme. Sender and gameplay choices live on the wish.
  globeTheme: Wish['song'] = 'winter'
  genericGreeting = false
  get sceneSong() {
    return this.mode === 'globe' && (!this.reading || this.genericGreeting)
      ? this.globeTheme : this.wish.song
  }
  quality = 1
  retryLoad?: () => void
  ready = 0
  mix = [0.75, 0.12, 0.4]
  active = false
  resetClock = false
  lastLook = -8
  energy = 0
  treble = 0
  bass = 0
  time = 0
  trip = 0
  age = 0
  hint = ''
  wind = 0
  testDrive = { visible: true, open: false, savedPause: false, stats: false, draws: 0, fps: 0, samples: 0 }
  fps = 0
  webgl = true
  letterStart = 0
  delivery = new Delivery()
  get delivering() {
    return this.reading && this.finalRead
  }
  get skyTime() {
    return this.delivering
      ? this.reduced || this.delivery.time > 4.8
        ? 20
        : mailFlight(this.delivery.time)
      : this.time - this.fx.finale
  }
  finalRead = false
  constructor(search: string) {
    this.wish = parse(search)
    this.audio.recordingFailed = () => {
      this.recordChange++
      this.recordingRequested = false
      this.recordFailed = true
      this.notify()
    }
    this.explore.restoreWins()
    if (this.explore.isLit) this.fx.lit = true
    this.recordingRequested = !!this.wish.recording || !new URLSearchParams(search).has('song')
  }
  private subs = new Set<() => void>()
  version = 0
  subscribe = (fn: () => void) => {
    this.subs.add(fn)
    return () => {
      this.subs.delete(fn)
    }
  }
  notify = () => {
    this.version++
    this.subs.forEach((f) => f())
  }
  snapshot = () => this.version
  get frozen() {
    return (
      !this.delivering &&
      !!(
        this.explore.dialog ||
        this.explore.table ||
        this.explore.album ||
        this.player.photo ||
        this.lesson ||
        this.chat ||
        this.book ||
        this.paused ||
        this.panel ||
        this.reading
      )
    )
  }
  get controlling() {
    return (
      !this.explore.dialog &&
      !this.explore.table &&
      !this.explore.album &&
      !this.player.photo &&
      !this.chat &&
      !this.lesson &&
      !this.book &&
      !this.visit.pending &&
      this.mode !== 'globe' &&
      !this.paused &&
      !this.reading &&
      !this.panel
    )
  }
  get intro() {
    return this.mode === 'globe' ? 0 : this.kingdom.auto ? seconds(this.trip) : Infinity
  }
  get entry() {
    if (this.delivering) return this.delivery.inside
    if (this.kingdom.auto) return ease(this.intro, 16.6, 18.5)
    return this.mode === 'globe' ? 0 : this.reduced ? 1 : clamp(this.trip / 2.95)
  }
  get flight() {
    if (this.mode === 'globe' || (this.delivering && this.delivery.time > 13))
      return ((this.time + 4) % 23) / 14 < 1 ? ((this.time + 4) % 23) / 14 : -1
    const p = (this.time - this.fx.bell) / 12
    return p >= 0 && p < 1 ? p : -1
  }
  get warmth() {
    let t = this.time - this.fx.mug
    return smooth((t - 1.6) / 1.2) * smooth((13 - t) / 7)
  }
  focus() {
    this.feet.release()
    if (typeof document !== 'undefined' && document.pointerLockElement) document.exitPointerLock()
  }
  drawer(panel: Game['panel']) {
    if (panel === 'edit' && this.received) return this.greet(false)
    this.focus()
    this.panel = panel
    this.notify()
  }
  sound(song = this.sceneSong) {
    this.audio.stage(this.mode === 'globe', finaleAge(this), this.frozen)
    if (!this.muted) {
      this.audio.unlock(song)
      this.active = true
    }
    this.adjust()
  }
  adjust() {
    this.audio.setMix(
      this.mix[0] * (this.explore.room?.key ? 0.59 : 1),
      this.mix[1] * (this.explore.room?.key ? 0.72 : 1),
      this.mix[2],
      this.muted,
    )
  }
  start(mode: 'walk' | 'tour' | 'kingdom', mute = this.muted) {
    closeGame(this)
    this.people.clear()
    this.explore.reset()
    this.glass.reset()
    this.player.reset()
    this.social = new Social()
    this.santa.reset()
    this.visit.reset()
    this.eve = new Eve()
    this.muted = mute
    this.sound(this.wish.song)
    this.feet = new Feet()
    this.kingdom.reset(mode === 'kingdom')
    if (this.recordingRequested && !this.muted) void this.recording(true, true)
    if (mode === 'kingdom') {
      this.visit.toy = 1
      this.visit.paint = 0
    }
    this.passport.restore(this)
    this.mode = mode === 'kingdom' ? 'tour' : mode
    this.audio.stage(false, 100, false)
    this.look.set(0, 0)
    this.lastLook = -8
    this.trip = 0
    this.paused = false
    this.fx = new Actions(this)
    this.hint = ''
    if (mode === 'walk' && this.explore.isLit) this.fx.lit = true
    this.notify()
  }
  home() {
    this.kingdom.reset(false)
    closeGame(this)
    this.people.clear()
    this.explore.reset()
    this.glass.reset()
    this.player.reset()
    this.social = new Social()
    this.santa.reset()
    this.visit.reset()
    this.focus()
    this.mode = 'globe'
    this.audio.stage(true, 100, false)
    this.globeTheme = 'winter'
    this.recordChange++
    if (this.active) void this.audio.selectRecording(this.recordingSrc, false)
    this.paused = false
    this.reading = false
    this.trip = 0
    this.audio.letter(false)
    this.audio.setSong(this.sceneSong)
    this.fx = new Actions(this)
    if (this.explore.isLit) this.fx.lit = true
    this.notify()
  }
  takeOver(_camera?: PerspectiveCamera) {
    this.santa.take()
  }
  greet(final = false) {
    if (this.reading) return
    this.focus()
    this.panel = ''
    this.reading = true
    this.sealed = true
    this.auto = final || this.reduced
    this.delivery.reset()
    this.finalRead = final
    this.letterStart = performance.now()
    if (!final) {
      this.sound()
      if (this.mode === 'globe' && (this.wish.custom || this.wish.session) && this.recordingRequested && !this.muted)
        void this.recording(true, true)
      this.audio.cue('phrase')
    }
    this.audio.stage(this.mode === 'globe', 100, true)
    this.audio.letter(true)
    this.notify()
  }
  closeLetter() {
    this.reading = false
    this.audio.letter(false)
    if (this.mode === 'globe') this.audio.setSong(this.sceneSong)
    if (this.mode === 'globe' && (this.wish.custom || this.wish.session) && this.active) {
      this.recordChange++
      void this.audio.selectRecording('', false)
    }
    if (this.mode === 'tour' && this.finalRead) {
      if (this.kingdom.full) {
        const souvenir = this.santa.parcel ?? { toy: this.visit.toy, paint: this.visit.paint }
        this.eve.remember(this)
        this.home()
        this.kingdom.ending = true
        this.kingdom.keepsake = souvenir
        this.notify()
        return
      }
      this.mode = 'walk'
      this.look.set(0, 0)
    }
    this.notify()
  }
  step(dt: number, c: PerspectiveCamera, aspect: number) {
    if (this.resetClock) {
      dt = 0
      this.resetClock = false
    }
    if (this.delivering) {
      this.delivery.advance(this, dt, c, aspect)
      return
    }
    if (this.mode === 'tour' && (this.chat || this.round || this.book || this.free)) {
      closeGame(this)
      this.notify()
    }
    if (this.frozen) dt = 0
    if (this.active) this.audio.stage(this.mode === 'globe', finaleAge(this), this.frozen)
    this.audio.hold(this.paused || this.panel === 'map')
    this.age += dt
    this.time += dt
    this.wind = windAt(this.age)
    const ex = this.explore
    if (this.mode === 'tour' && (ex.room || ex.target || ex.dialog || ex.album || ex.ending)) ex.clear()
    if (ex.room && this.mode === 'walk' && !this.visit.pending) {
      this.feet.move(dt, this)
      c.near = 0.035
      cameraPose(c, this.feet.eye, this.feet.yaw, this.feet.pitch, 1, aspect)
      const hint = this.fx.pick(c, 0, 0, false, true)
      if (this.hint !== hint) {
        this.hint = hint
        this.notify()
      }
      if (ex.localLine && this.time - ex.lineAt > 5) {
        ex.localLine = ''
        this.notify()
      }
      if (this.active) this.audio.update(dt, c, null, () => true, ex.fire ? 'warm' : 'quiet')
      return
    }
    const guiding = this.mode === 'tour'
    if (guiding) {
      this.santa.advance(dt)
      if (this.intro >= 32) {
        const stop = here(this)
        if (stop) this.passport.visit(stop)
      }
    }
    this.round?.tick(dt)
    this.visit.tick(dt)
    if (this.mode === 'walk' && !this.visit.pending && !this.kingdom.overview) {
      if (this.queued) {
        const id = this.queued
        this.queued = null
        begin(this, id)
      }
      const spot = here(this)
      if (this.area !== spot) {
        this.area = spot
        if (spot) this.passport.visit(spot)
        this.notify()
      }
    }
    const f = this.feet
    if (this.mode === 'walk' && !this.visit.active && !this.kingdom.overview && !this.visit.pending) {
      const prev = this.trip
      this.trip += dt
      if (!this.santa.saved)
        cueTimes.forEach((s, i) => {
          if (prev >= s || s > this.trip) return
          switch (i) {
            case 0:
              this.audio.cue('bell', f.eye.clone().add(V(0.55, 0.55, -1)))
              this.fx.shower = this.time
              this.fx.burst(V(0, 3.87, 22), 120, 1.45, 0, 2)
              break
            case 1:
              this.audio.cue('phrase')
              break
            case 2:
              this.fx.door = this.time
              this.audio.cue('door', V(-4, 1.6, 15))
              break
            case 3:
              this.fx.action(2)
              break
            case 4:
              this.fx.action(5)
              break
            case 5:
              this.fx.gust = this.time
              this.audio.cue('gust')
              this.fx.glint = this.time
              this.audio.cue('glint', V(0, 14, -3))
              break
          }
        })
      f.move(dt, this)
    }
    c.near = 0.035
    cameraPose(c, f.eye, f.yaw, f.pitch, this.entry, aspect)
    this.visit.orbit(c, aspect)
    directCamera(this, c)
    if (this.mode === 'globe') this.glass.compose(this, c, dt)
    ex.outdoor(dt)
    this.player.update(this, c, dt)
    ex.frame(c)
    if (this.lensAvailable !== this.player.allowed(this)) {
      this.lensAvailable = !this.lensAvailable
      this.notify()
    }
    this.round?.project(c)
    if (!this.reduced && !this.visit.outside && this.kingdom.selected && this.kingdom.id === 'sled') {
      c.rotateZ(-this.kingdom.state.drift * [0.045, 0.073, 0.106][this.kingdom.gear])
      c.updateMatrixWorld()
    }
    if (this.mode === 'walk') this.social.populate(this)
    this.people.locate(this, c)
    if (this.mode === 'walk') this.social.update(this, dt, c)
    else if (this.social.guest || this.social.opponent || this.social.speaker) {
      this.social.guest = null
      this.social.hush()
    }
    if (dt > 0) this.fx.update(dt, f.eye)
    if (
      this.mode === 'walk' &&
      this.controlling &&
      !this.visit.active &&
      !this.kingdom.overview &&
      !this.visit.pending
    ) {
      const hint = this.fx.pick(c, 0, 0, false, true)
      if (hint !== this.hint) {
        this.hint = hint
        this.notify()
      }
    }
    if (dt > 0) this.eve.update(this, dt, c.position)
    if (this.active) this.audio.update(dt, c, this.flight < 0 ? null : flightAt(this.flight), blocked)
    for (const k of ['bass', 'energy', 'treble'] as const)
      this[k] =
        this.active && !this.muted
          ? this.audio[k]
          : 0.19 + 0.14 * Math.sin(this.time * (k === 'treble' ? 4.8 : k === 'bass' ? 2.4 : 0.54))
  }
}
