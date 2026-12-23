import { ringBox } from './winterBox.ts'
import { FinaleMusic } from './winterSound.ts'
import { Vector3, type Camera } from 'three'
import { motif, pitch, scores, type Note, type Song } from './score.ts'

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const rand = (min: number, max: number) => min + (max - min) * Math.random()
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const gain = (ctx: AudioContext, out: AudioNode, value = 1) => {
  const node = ctx.createGain()
  node.gain.value = value
  node.connect(out)
  return node
}
function target(param: AudioParam, value: number, at: number, ease = 0.028) {
  param.cancelScheduledValues(at)
  param.setTargetAtTime(value, at, ease)
}
type Tone = OscillatorType | PeriodicWave

/** One-shot instruments. Disconnection is driven by the actual audio clock. */
class Synth {
  readonly ctx: AudioContext
  readonly white: AudioBuffer
  readonly strings: PeriodicWave
  readonly horn: PeriodicWave
  readonly pluck: PeriodicWave
  readonly vowels = new Map<number, PeriodicWave>()
  readonly voices = new Set<AudioScheduledSourceNode>()

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    const wave = (partials: number[]) =>
      ctx.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials]))
    this.strings = wave([1, 0.49, 0.33, 0.18, 0.11, 0.075, 0.036, 0.026, 0.012])
    this.horn = wave([0.69, 1, 0.63, 0.41, 0.21, 0.11, 0.075, 0.044, 0.023, 0.01])
    this.pluck = wave([1, 0.36, 0.12, 0.08, 0.03])
    this.white = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const data = this.white.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = rand(-1, 1)
  }
  // A rounded "oo" with two close low formants and a faint singer's formant.
  vowel(f: number) {
    const key = Math.round(f / 5)
    let wave = this.vowels.get(key)
    if (!wave) {
      const partials = new Float32Array(32)
      const peak = (x: number, width: number) => Math.exp(-0.5 * (x / width) ** 2)
      for (let n = 1; n < partials.length; n++) {
        const h = n * f
        partials[n] =
          0.24 / n + 0.8 * peak(h - 340, 106) + 0.39 * peak(h - 790, 145) + 0.064 * peak(h - 2440, 220)
      }
      wave = this.ctx.createPeriodicWave(new Float32Array(32), partials)
      this.vowels.set(key, wave)
    }
    return wave
  }
  private envelope(
    source: AudioScheduledSourceNode,
    out: AudioNode,
    at: number,
    length: number,
    level: number,
    attack: number,
    sustain: number,
    filter?: BiquadFilterNode,
  ) {
    const env = gain(this.ctx, out, 0)
    const a = Math.min(attack, length * 0.39)
    const tail = at + length
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + a)
    if (sustain > 0) {
      env.gain.linearRampToValueAtTime(level * 0.84, at + Math.max(a, sustain * length))
      env.gain.linearRampToValueAtTime(0, tail)
    } else {
      env.gain.exponentialRampToValueAtTime(Math.max(0.000001, level * 0.001), tail)
      env.gain.linearRampToValueAtTime(0, tail + 0.003)
    }
    if (filter) source.connect(filter).connect(env)
    else source.connect(env)
    this.voices.add(source)
    source.onended = () => {
      source.disconnect()
      filter?.disconnect()
      env.disconnect()
      this.voices.delete(source)
    }
    source.start(at)
    source.stop(tail + 0.006)
  }
  tone(
    out: AudioNode,
    at: number,
    f: number,
    length: number,
    volume: number,
    wave: Tone = 'sine',
    attack = 0.004,
    sustain = 0,
    end = f,
  ) {
    if (f > this.ctx.sampleRate * 0.46 || volume <= 0) return
    const osc = this.ctx.createOscillator()
    if (typeof wave === 'string') osc.type = wave as OscillatorType
    else osc.setPeriodicWave(wave)
    osc.frequency.setValueAtTime(f, at)
    if (f !== end) osc.frequency.exponentialRampToValueAtTime(end, at + length)
    this.envelope(osc, out, at, length, volume, attack, sustain)
  }
  air(
    out: AudioNode,
    at: number,
    f: number,
    length: number,
    volume: number,
    q = 0.75,
    attack = 0.01,
    sustain = 0,
    end = f,
  ) {
    const source = this.ctx.createBufferSource()
    source.buffer = this.white
    source.loop = true
    source.playbackRate.value = rand(0.81, 1.23)
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(f, at)
    if (end !== f) filter.frequency.exponentialRampToValueAtTime(end, at + length)
    this.envelope(source, out, at, length, volume, attack, sustain, filter)
  }
  celesta(out: AudioNode, at: number, f: number, length: number, v: number) {
    this.tone(out, at, f, length, v, 'sine', 0.006)
    this.tone(out, at, f * 2.008, length * 0.55, v * 0.26)
    this.tone(out, at, f * 5.17, Math.min(0.46, length * 0.42), v * 0.105, 'sine', 0.002)
  }
  bell(out: AudioNode, at: number, f: number, length: number, v: number) {
    const partials = [1, 1.505, 2.002, 2.973, 4.17, 5.52]
    const amps = [1, 0.29, 0.48, 0.21, 0.16, 0.08]
    partials.forEach((ratio, i) =>
      this.tone(out, at, f * ratio, length / (1 + i * 0.36), v * amps[i], 'sine', 0.005),
    )
    this.air(out, at, f * 3, 0.083, v * 0.29, 1.9, 0.002)
  }
  jingle(out: AudioNode, at: number, f: number, v: number) {
    for (const r of [1, 1.48, 2.03])
      this.tone(out, at + rand(0, 0.027), f * r, rand(0.13, 0.31), v * rand(0.55, 1))
    this.air(out, at, 7700, 0.126, v * 1.21, 1.1, 0.003)
  }
  render(deck: Deck, note: Note, barTime: number, eighth: number) {
    const f = hz(note.midi)
    const t = barTime + note.at * eighth
    const v = note.strength
    const d = note.duration * eighth
    switch (note.voice) {
      case 'box': {
        const { osc, amp } = ringBox(deck.head, t, f, v)
        this.voices.add(osc)
        osc.onended = () => {
          this.voices.delete(osc)
          osc.disconnect()
          amp.disconnect()
        }
        break
      }
      case 'glass':
        this.celesta(deck.head, t, f, Math.max(0.94, d), 0.078 * v)
        break
      case 'bass':
        this.tone(deck.back, t, f, d, 0.072 * v, this.pluck, 0.055, 0.59)
        break
      case 'string':
        for (const ratio of [0.997, 1.003])
          this.tone(deck.back, t, f * ratio, d, 0.021 * v, this.strings, 0.27, 0.71, f * (2 - ratio))
        break
      case 'choir':
        this.tone(deck.head, t, f, d, 0.035 * v, this.vowel(f), 0.36, 0.66, f * 1.004)
        break
      case 'jingle':
        this.jingle(deck.back, t, f, 0.012 * v)
        break
      case 'pluck':
        this.tone(deck.back, t, f, d, 0.039 * v, this.pluck, 0.008)
        break
    }
  }
  dispose() {
    this.voices.forEach((voice) => {
      voice.onended = null
      voice.stop()
      voice.disconnect()
    })
    this.voices.clear()
    this.vowels.clear()
  }
}

interface Deck {
  song: Song
  bar: number
  main: GainNode
  head: GainNode
  back: GainNode
  expires: number
}
interface Spot {
  input: GainNode
  filter: BiquadFilterNode
  pan: PannerNode
  point: Vector3
  clearance: number
  closeBell: boolean
  expires: number
}
type Place = 'bakery' | 'stove' | 'market' | 'skates' | 'tower' | 'fountain' | 'team'
const tower = new Vector3(-8, 14, -11)
const locations: Record<Place, [Vector3, number]> = {
  bakery: [new Vector3(-4, 1.5, 15), 2.15],
  stove: [new Vector3(-5.76, 0.86, 5), 2.1],
  market: [new Vector3(4, 1.4, 12), 2.8],
  skates: [new Vector3(14, 0.16, 4), 3],
  fountain: [new Vector3(6, 1.45, 4), 2.3],
  tower: [tower, 10],
  team: [new Vector3(), 12],
}

function impulse(ctx: AudioContext) {
  const ir = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.2), ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c)
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate
      if (t > 0.021) data[i] = rand(-1, 1) * Math.exp(-5.65 * t) * Math.min(1, (t - 0.021) * 64)
    }
    for (const t of [0.042, 0.068, 0.113, 0.194])
      data[Math.floor((t + c * 0.002) * ctx.sampleRate)] += 4 * Math.exp(-3 * t)
  }
  return ir
}

/** Call unlock in a browser gesture. All scheduling is independent of render FPS. */
export class VillageAudio {
  bass = 0
  energy = 0
  treble = 0

  private ctx?: AudioContext
  private synth!: Synth
  private master!: GainNode
  private reflections!: GainNode
  private music!: GainNode
  private duck!: GainNode
  private ensemble!: GainNode
  private recording?: HTMLAudioElement
  private activeSrc: string | Blob = ''
  private objectURL = ''
  private previewing = false
  recordingFailed?: () => void
  // Keep the normal score and the editor's preview mutually exclusive.
  previewMusic(enabled: boolean) {
    if (this.disposed || this.previewing === enabled) return
    this.previewing = enabled
    this.syncRecording()
    this.applyMix()
  }
  private releaseLocalTrack() {
    if (!this.objectURL) return
    URL.revokeObjectURL(this.objectURL)
    this.objectURL = ''
    this.activeSrc = ''
    this.recording?.removeAttribute('src')
    this.recording?.load()
  }
  private failRecording() {
    if (this.disposed || !this.playingRecord) return
    void this.selectRecording('', false)
    this.recordingFailed?.()
  }
  private selection = 0
  private recordMix?: GainNode
  private recordSource?: MediaElementAudioSourceNode
  playingRecord = false
  private score = new FinaleMusic()
  stage(globe: boolean, age: number, paused: boolean) {
    if (this.globe !== globe) {
      this.globe = globe
      this.applyMix()
    }
    if (!this.ctx || this.disposed) return
    if (age < -3.201 || age >= 12 || paused || this.reading || this.playingRecord ||
        this.away || this.previewing || this.muted || !this.levels[0]) {
      this.score.stop(this.duck)
      return
    }
    const key = scores[this.key()]
    this.score.play(age, this.analyser, this.duck, this.synth, degree => hz(pitch(key, degree)))
  }
  private held = false
  hold(pause: boolean) {
    if (this.held === pause) return
    this.held = pause
    this.syncRecording()
  }
  // A suspended AudioContext silences the mix but the media element has its own clock.
  private syncRecording() {
    if (!this.recording || !this.playingRecord || this.disposed) return
    if (this.held || this.away || this.previewing) this.recording.pause()
    else {
      const change = this.selection
      void this.recording.play().catch(() => {
        if (change === this.selection && !this.held && !this.away && !this.previewing) this.failRecording()
      })
    }
  }
  async selectRecording(src: string | Blob, enable: boolean, restart = false) {
    const ctx = this.ctx
    if (!ctx || this.disposed) return false
    const change = ++this.selection
    if (!this.recording) {
      if (!enable) return true
      let player: HTMLAudioElement | undefined
      try {
        player = new Audio()
        player.onerror = () => {
          if (player?.error && this.activeSrc) this.failRecording()
        }
        player.preload = 'auto'
        player.loop = true
        this.recordMix = gain(ctx, this.duck, 0)
        this.recordSource = ctx.createMediaElementSource(player)
        this.recordSource.connect(this.recordMix)
        this.recording = player
      } catch {
        player?.pause()
        this.recordSource?.disconnect()
        this.recordMix?.disconnect()
        this.recordSource = this.recordMix = undefined
        return false
      }
    }
    try {
      if (enable) {
        if (src !== this.activeSrc) {
          this.recording.pause()
          this.releaseLocalTrack()
          const url = typeof src === 'string' ? src : (this.objectURL = URL.createObjectURL(src))
          this.activeSrc = src
          this.recording.src = url
          this.recording.load()
        }
        if (restart) this.recording.currentTime = 0
        if (!this.away && !this.previewing) await this.recording.play()
        if (change !== this.selection) return true
        if (this.held || this.away || this.previewing || this.disposed) this.recording.pause()
        if (this.disposed) return false
      } else {
        this.recording.pause()
        this.releaseLocalTrack()
      }
      this.playingRecord = enable
      target(this.ensemble.gain, enable ? 0 : 1, ctx.currentTime, 0.19)
      target(this.recordMix!.gain, enable ? (this.reading ? 0.19 : 0.49) : 0, ctx.currentTime, 0.21)
      return true
    } catch {
      if (change !== this.selection) return true
      this.playingRecord = false
      this.releaseLocalTrack()
      target(this.ensemble.gain, 1, ctx.currentTime, 0.19)
      target(this.recordMix!.gain, 0, ctx.currentTime, 0.19)
      return false
    }
  }
  private ambience!: GainNode
  private crowd!: GainNode
  private effects!: GainNode
  private wet!: GainNode
  onceEnded(callback:()=>void) {
    if (this.recording) { this.recording.loop=false; this.recording.onended=callback }
  }
  meter() {
    if(this.analyser){ this.analyser.getByteFrequencyData(this.spectrum); return this.spectrum }
  }
  private analyser!: AnalyserNode
  private spectrum = new Uint8Array(1024)
  private easeHigh = 0
  private globe = false
  private levels = [0.75, 0.12, 0.4]
  private muted = false
  private away = false
  private reading = false
  private disposed = false
  private scheduler: number | undefined
  private sleep: number | undefined
  private desired: Song = 'carol'
  private current!: Deck
  private old: Deck[] = []
  private startOfBar = 0
  private transitionTime = -1
  private oldKey: Song = 'carol'
  private bars = 0
  layers = 0
  private totalNotes = 0
  private calls: Record<string, number> = {}
  private spots = new Set<Spot>()
  private permanent = {} as Record<Place, Spot>
  private next: Record<string, number> = {}
  private eye = new Vector3(0, 1.65, 24)
  private forward = new Vector3(0, 0, -1)
  private up = new Vector3(0, 1, 0)
  private end = new Vector3()
  private right = new Vector3()
  private flying = false
  private nextOcclusion = -1
  private elapsed = 0
  private key() {
    return !this.current
      ? this.desired
      : this.ctx && this.ctx.currentTime < this.transitionTime
        ? this.oldKey
        : this.current.song
  }
  onPlaybackChange(callback: () => void) {
    const ctx = this.ctx
    ctx?.addEventListener('statechange', callback)
    return () => ctx?.removeEventListener('statechange', callback)
  }
  get stats() {
    return {
      state: this.ctx?.state ?? (this.disposed ? 'closed' : 'locked'),
      song: this.key(),
      queued: this.desired,
      muted: this.muted,
      scheduler: this.scheduler !== undefined,
      liveVoices: this.synth?.voices.size ?? 0,
      totalNotes: this.totalNotes,
      bars: this.bars,
      calls: { ...this.calls },
      spots: this.spots.size,
      time: this.ctx?.currentTime ?? 0,
    }
  }
  unlock(song: Song) {
    this.setSong(song)
    if (this.disposed || typeof window === 'undefined') return
    if (!this.ctx) {
      const Context =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Context) return
      let ctx: AudioContext
      try {
        ctx = new Context({ latencyHint: 'interactive' })
      } catch {
        return
      }
      this.ctx = ctx
      // Resume immediately within the trusted gesture, before generating the impulse.
      void ctx.resume().catch(() => {})
      this.synth = new Synth(ctx)
      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -15
      compressor.knee.value = 12
      compressor.ratio.value = 2.6
      compressor.attack.value = 0.008
      compressor.release.value = 0.28
      this.master = gain(ctx, ctx.destination, 0)
      compressor.connect(this.master)
      this.music = gain(ctx, compressor)
      this.ambience = gain(ctx, compressor)
      this.crowd = gain(ctx, this.ambience)
      this.effects = gain(ctx, compressor)
      this.analyser = ctx.createAnalyser()
      this.analyser.fftSize = 2048
      this.analyser.smoothingTimeConstant = 0.12
      this.analyser.minDecibels = -88
      this.analyser.maxDecibels = -22
      this.analyser.connect(this.music)
      this.duck = gain(ctx, this.analyser)
      this.ensemble = gain(ctx, this.duck)
      const hall = ctx.createConvolver()
      hall.buffer = impulse(ctx)
      this.wet = gain(ctx, compressor, 0.11)
      hall.connect(this.wet)
      this.reflections = gain(ctx, hall, 0.44)
      this.music.connect(this.reflections)
      this.ambience.connect(gain(ctx, hall, 0.58))
      this.effects.connect(hall)
      for (const place of Object.keys(locations) as Place[]) {
        const [p, radius] = locations[place]
        this.permanent[place] = this.emitter(
          place === 'market' ? this.crowd : this.ambience,
          p,
          radius,
          Infinity,
          true,
        )
        if (place === 'tower') this.permanent[place].clearance = 3.7
      }
      this.current = this.deck(this.desired, true)
      this.startOfBar = ctx.currentTime + 0.055
      this.applyMix()
      this.next.tower = this.startOfBar + 16
      this.clock()
    } else if (!this.away) {
      void this.ctx.resume().catch(() => {})
      this.clock()
    }
  }
  setSong(song: Song) {
    this.desired = Object.hasOwn(scores, song) ? song : 'carol'
    if (this.ctx && !this.disposed) target(this.reflections.gain,
      this.desired === 'winter' ? 0 : 0.44, this.ctx.currentTime)
  }
  setMix(music: number, ambience: number, effects: number, muted: boolean) {
    this.levels = [clamp(music), clamp(ambience), clamp(effects)]
    this.muted = muted
    this.applyMix()
  }
  private applyMix() {
    if (!this.ctx || this.disposed) return
    const t = this.ctx.currentTime
    if (this.desired === 'winter') this.reflections.gain.value = 0
    target(this.music.gain, this.levels[0], t)
    target(this.ambience.gain, this.globe ? 0 : this.levels[1] * (this.reading ? 0.27 : 1), t, 0.18)
    target(this.effects.gain, this.levels[2], t)
    target(this.master.gain, this.muted || this.away || this.previewing ? 0 : 0.91, t, 0.033)
  }
  letter(open: boolean) {
    this.reading = open
    if (this.ctx && this.playingRecord && this.recordMix)
      target(this.recordMix.gain, open ? 0.19 : 0.49, this.ctx.currentTime, 0.31)
    if (!this.ctx || this.disposed) return
    const t = this.ctx.currentTime
    for (const d of [this.current, ...this.old]) {
      target(d.head.gain, open ? 0.66 : 1, t, 0.41)
      target(d.back.gain, open ? 0 : 1, t, 0.27)
    }
    this.applyMix()
  }
  hidden(hidden: boolean) {
    if (this.away === hidden) return
    this.away = hidden
    if (!this.ctx || this.disposed) return
    this.syncRecording()
    this.applyMix()
    window.clearTimeout(this.sleep)
    if (hidden) {
      window.clearInterval(this.scheduler)
      this.scheduler = undefined
      this.sleep = window.setTimeout(() => {
        if (this.away && !this.disposed) void this.ctx?.suspend().catch(() => {})
      }, 185)
    } else {
      void this.ctx.resume().catch(() => {})
      this.clock()
    }
  }
  private deck(song: Song, first = false): Deck {
    const ctx = this.ctx!
    const main = gain(ctx, this.ensemble, first ? 1 : 0)
    // Leave space for the first bell and the unfinished motif before the tune enters.
    if (first && song === 'winter') {
      main.gain.setValueAtTime(0.35, ctx.currentTime)
      main.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.55)
    }
    const bar = first && song !== 'winter' ? -Math.ceil(8 / (6 * scores[song].eighth)) : 0
    return {
      song,
      main,
      head: gain(ctx, main, this.reading ? 0.66 : 1),
      back: gain(ctx, main, this.reading ? 0 : 1),
      bar,
      expires: Infinity,
    }
  }
  private skippedBar = false
  private playBar(d: Deck, at: number) {
    const s = scores[d.song]
    // Keep musical time, but do not construct a silent orchestra beneath a recording.
    if (this.playingRecord || this.muted || this.levels[0] === 0) {
      d.bar = (d.bar + 1) % s.bars.length
      this.skippedBar = true
      return
    }
    const events: Note[] =
      d.bar < 0
        ? [
            { voice: 'string', midi: s.root - 12, at: 0, duration: 6.7, strength: 0.66 },
            { voice: 'choir', midi: s.root - 5, at: 0, duration: 6.7, strength: 0.62 },
            { voice: 'bass', midi: s.root - 24, at: 0, duration: 5.9, strength: 0.29 },
          ]
        : s.bars[d.bar]
    for (const note of events) this.synth.render(d, note, at, s.eighth)
    if (d.song === 'winter') {
      d.bar = (d.bar + 1) % s.bars.length
      this.totalNotes += events.length
      return
    }
    if (this.layers && d.bar >= 0) {
      const f = hz((events.find((note) => note.voice === 'bass')?.midi ?? s.root - 24) + 12)
      const m = this.synth,
        e = s.eighth
      if (this.layers & 1) m.tone(d.back, at + e, f * 2, 0.16, 0.022, m.pluck)
      if (this.layers & 2) m.tone(d.back, at, f * 0.5, 2.8 * e, 0.023, 'triangle', 0.08)
      if (this.layers & 4) m.tone(d.head, at + 2 * e, f * 3, 0.64, 0.012, 'sine', 0.11)
      if (this.layers & 8) m.bell(d.head, at + 3 * e, f * 2, 0.72, 0.012)
      if (this.layers & 16) m.jingle(d.back, at + 4 * e, 1470, 0.009)
      if (this.layers & 32) m.tone(d.back, at + 1.5 * e, f * 1.5, 2 * e, 0.011, m.strings, 0.11)
      if (this.layers & 64) m.tone(d.head, at, f * 2, 5 * e, 0.011, m.vowel(f * 2), 0.19)
      if (this.layers & 128) m.tone(d.back, at + 4.5 * e, f, 1.3 * e, 0.014, m.horn, 0.06)
    }
    if (this.reading && !events.some((note) => note.voice === 'choir')) {
      const root = events.find((note) => note.voice === 'bass')?.midi
      const f = hz(root ? root + 12 : s.root - 12)
      this.synth.tone(d.head, at, f, 6.5 * s.eighth, 0.022, this.synth.vowel(f), 0.31, 0.66)
    }
    d.bar = (d.bar + 1) % s.bars.length
    this.totalNotes += events.length
  }
  private clock() {
    if (this.scheduler !== undefined || this.away || this.disposed) return
    this.schedule()
    this.scheduler = window.setInterval(() => this.schedule(), 47)
  }
  private schedule() {
    if (!this.ctx || this.away || this.disposed) return
    const now = this.ctx.currentTime
    if (this.skippedBar && !this.playingRecord && !this.muted && this.levels[0] > 0) {
      this.startOfBar = now + 0.035
      this.skippedBar = false
    }
    // If a device slept without pausing AudioContext, rebase instead of stacking late notes.
    if (this.startOfBar < now - 0.04) this.startOfBar = now + 0.035
    // Start the entrance crossfade immediately instead of waiting for a full bar.
    if (this.desired !== this.current.song && (this.current.song === 'winter' || this.desired === 'winter'))
      this.startOfBar = now + 0.035
    if (this.startOfBar <= now + 0.27) {
      const t = Math.max(now + 0.006, this.startOfBar)
      if (this.desired !== this.current.song) {
        const old = this.current
        this.oldKey = old.song
        this.transitionTime = t
        this.current = this.deck(this.desired)
        // Overlap a single downbeat and sustain the previous chord under the entrance.
        const duration = Math.min(1.25, scores[this.desired].eighth * 4)
        const root = hz(scores[old.song].root - 12)
        if (old.song !== 'winter' && this.desired !== 'winter')
          this.synth.tone(old.head, t, root, duration, 0.029, this.synth.vowel(root), 0.14, 0.57)
        old.main.gain.setValueAtTime(1, t)
        old.main.gain.linearRampToValueAtTime(0, t + duration)
        old.expires = t + duration + 0.01
        this.old.push(old)
        this.current.main.gain.setValueAtTime(0.32, t)
        this.current.main.gain.linearRampToValueAtTime(1, t + duration)
      }
      this.playBar(this.current, t)
      this.bars++
      this.startOfBar = t + 6 * scores[this.current.song].eighth
    }
    this.old = this.old.filter((d) => {
      if (d.expires > now) return true
      d.head.disconnect()
      d.back.disconnect()
      d.main.disconnect()
      return false
    })
    for (const spot of this.spots) {
      if (spot.expires >= now) continue
      spot.input.disconnect()
      spot.filter.disconnect()
      spot.pan.disconnect()
      this.spots.delete(spot)
    }
    if (!this.globe && !this.muted && this.levels[1] > 0) this.environment(now + 0.032)
  }
  private emitter(out: AudioNode, p: Vector3, distance: number, expires: number, detailed = false) {
    const ctx = this.ctx!
    const pan = ctx.createPanner()
    pan.distanceModel = 'inverse'
    pan.refDistance = distance
    pan.rolloffFactor = 0.92
    pan.maxDistance = 112
    pan.panningModel = detailed ? 'HRTF' : 'equalpower'
    pan.connect(out)
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 15800
    filter.Q.value = 0.5
    filter.connect(pan)
    const input = gain(ctx, filter)
    const spot = { point: p.clone(), input, filter, pan, expires, clearance: 0.1, closeBell: false }
    this.locate(spot, p, ctx.currentTime, true)
    this.spots.add(spot)
    return spot
  }
  private locate(s: Spot, p: Vector3, t: number, direct = false) {
    s.point.copy(p)
    const pan = s.pan
    if (!pan.positionX) pan.setPosition(p.x, p.y, p.z)
    else if (direct) {
      pan.positionX.value = p.x
      pan.positionY.value = p.y
      pan.positionZ.value = p.z
    } else {
      pan.positionX.setTargetAtTime(p.x, t, 0.024)
      pan.positionY.setTargetAtTime(p.y, t, 0.024)
      pan.positionZ.setTargetAtTime(p.z, t, 0.024)
    }
  }
  private mumble(out: AudioNode, time: number, v: number) {
    const synth = this.synth
    const f = rand(116, 214)
    const syllables = Math.floor(rand(2, 6))
    for (let i = 0; i < syllables; i++) {
      const pitch = f * rand(0.89, 1.14)
      synth.tone(
        out,
        time,
        pitch,
        rand(0.106, 0.225),
        v * rand(0.51, 1),
        synth.vowel(pitch),
        0.033,
        0.58,
        f * rand(0.84, 1.16),
      )
      if (Math.random() < 0.39) synth.air(out, time, rand(1900, 4100), 0.143, v * 0.3)
      time += rand(0.117, 0.19)
    }
  }
  private environment(t: number) {
    const p = this.permanent
    const synth = this.synth
    const due = (name: string, wait: number, max: number) => {
      if ((this.next[name] ?? 0) > t) return false
      this.next[name] = t + rand(wait, max)
      return true
    }
    if (due('wind', 2.1, 2.55))
      synth.air(this.ambience, t, rand(280, 430), 3.3, 0.011, 0.84, 0.91, 0.55, rand(190, 450))
    for (const fire of ['bakery', 'stove'] as const) {
      const out = p[fire].input
      if (due(fire, 0.5, 1.4)) {
        synth.air(out, t, rand(740, 2400), rand(0.073, 0.22), rand(0.011, 0.027), 0.91, 0.012)
        if (Math.random() < 0.6) synth.tone(out, t, rand(240, 460), 0.089, 0.031, 'triangle', 0.002, 0, 80)
      }
      if (due(fire + '-bed', 1.4, 1.68)) synth.air(out, t, 440, 2.2, 0.019, 0.72, 0.54, 0.59, 790)
    }
    if (due('market', 0.31, 0.91)) this.mumble(p.market.input, t, rand(0.025, 0.046))
    if (due('ice', 0.83, 2.61)) {
      synth.air(p.skates.input, t, 1800, 0.71, 0.026, 2.1, 0.19, 0.43, 5270)
      synth.air(p.skates.input, t + 0.21, 880, 0.3, 0.028, 1.2, 0.015)
    }
    if (due('trickle', 1.57, 2.04)) synth.air(p.fountain.input, t, 2190, 2.49, 0.014, 0.56, 0.61, 0.64, 4760)
    const key = scores[this.key()]
    if (due('drop', 0.46, 1.34)) {
      const f = hz(pitch(key, Math.random() > 0.5 ? motif[0] : motif[1]))
      synth.tone(p.fountain.input, t, f * 0.74, 0.17, 0.023, 'sine', 0.003, 0, f * 1.9)
    }
    if (due('tower', 24, 40) && !this.reading) {
      synth.bell(p.tower.input, t, hz(pitch(key, motif[0]) - 24), 5.8, 0.083)
      synth.bell(p.tower.input, t + 1.13, hz(pitch(key, motif[1]) - 24), 4.4, 0.06)
    }
    if (this.flying && due('team', 0.116, 0.22)) {
      synth.jingle(p.team.input, t, rand(1300, 1940), 0.046)
      if (Math.random() < 0.44) synth.jingle(p.team.input, t + 0.082, rand(1850, 2500), 0.035)
    }
  }

  cue(name: string, position?: Vector3, index = 0) {
    if (!this.ctx || this.away || this.disposed || this.muted) return
    if (name === 'hearth') {
      if (this.globe || !this.levels[1] || (this.next.hearth ?? 0) > this.ctx.currentTime) return
      this.next.hearth = this.ctx.currentTime + 1.52
    }
    this.calls[name] = (this.calls[name] ?? 0) + 1
    const t = this.ctx.currentTime + 0.012
    const s = this.synth
    const key = scores[this.key()]
    const frequency = (degree: number, octave = 0) => hz(pitch(key, degree) + 12 * octave)
    const point = position ?? (name === 'echo' ? tower : undefined)
    const local =
      name === 'snow' ||
      name === 'throw' ||
      name === 'step' ||
      name === 'wood' ||
      name === 'clink' ||
      name === 'sip'
    const large =
      name === 'resolve' || name === 'boom' || name === 'fanfare' || name === 'echo' || name === 'glint'
    const radius = large ? 18 : local ? 1.85 : name === 'door' ? 5 : name === 'chime' ? 7.2 : 3.8
    const duration = local ? 1.8 : large || name === 'bridge' ? 7.7 : name === 'chime' ? 2.9 : 4.8
    let out = this.effects
    if (point) {
      const spot = this.emitter(
        this.effects,
        point,
        radius,
        t + duration,
        name === 'bridge' || name === 'bell',
      )
      spot.clearance = name === 'echo' ? 3.7 : name === 'chime' ? 0.44 : name === 'lever' ? 0.53 : 0.25
      spot.closeBell = name === 'bell'
      if (spot.closeBell) this.nearListener(spot, this.ctx.currentTime, true)
      out = spot.input
    }
    if (
      !this.score.active &&
      ['bell', 'phrase', 'bridge', 'chime', 'resolve', 'fanfare', 'lever', 'sip'].includes(name) &&
      (!point || large || name === 'bell' || this.eye.distanceTo(point) < 10)
    ) {
      const duck = this.duck.gain
      const hold = name === 'chime' ? 0.29 : name === 'phrase' ? 1.66 : 0.84
      target(duck, name === 'chime' ? 0.61 : 0.39, t, 0.042)
      duck.setTargetAtTime(1, t + hold, 0.29)
    }
    switch (name) {
      // A felt mallet and a tiny music box. Notes follow the active song,
      // with no voice synthesis, music ducking or background dialogue loop.
      case 'clockTick':
        s.tone(out, t, index ? 720 : 930, 0.057, 0.018, s.pluck, 0.001, 0, 330)
        s.air(out, t, 2620, 0.038, 0.017, 0.77, 0.002)
        break
      case 'district':
        s.celesta(out, t, frequency([0, 2, 4, 5, 7, 9, 11][index % 7]), 1.65, 0.057)
        s.jingle(out, t + 0.12, 1510 + index * 111, 0.014)
        break
      case 'underIce':
        for (let i = 0; i < 4; i++) {
          const v = 0.06 / (1 + i),
            a = t + i * 0.225
          s.air(out, a, 290, 1.04, v, 0.7, 0.07, 0.22, 83)
          s.bell(out, a, frequency(4, 1), 1.8, v * 0.5)
        }
        break
      case 'winder':
        s.tone(out, t, 192, 0.19, 0.029, s.pluck, 0.004, 0.02, 72)
        for (let i = 0; i < 3; i++)
          s.air(out, t + 0.12 + i * 0.061, 1960 + i * 250, 0.063, 0.024, 0.85, 0.002, 0, 571)
        s.tone(out, t + 0.38, 460, 0.12, 0.031, 'triangle', 0.005, 0, 302)
        break
      case 'platform':
        for (let i = 0; i < 2; i++) s.bell(out, t + i * 0.31, frequency(i ? 4 : 2), 2.2, 0.054)
        s.air(out, t + 0.45, 970, 1.33, 0.05, 0.55, 0.1, 0.25, 277)
        break
      case 'snuffle':
        s.air(out, t, 320 + index * 65, 0.66, 0.116, 1.1, 0.063, 0.25, 119)
        s.air(out, t + 0.23, 910, 0.28, 0.054, 0.64, 0.032, 0.24, 418)
        s.jingle(out, t + 0.39, 2100 - index * 260, 0.021)
        break
      case 'slipstream':
        s.air(out, t, 224, 2.45, 0.073, 0.67, 0.43, 0.44, 640)
        s.air(out, t + 0.61, 1306, 1.5, 0.021, 0.35, 0.25, 0.09, 330)
        break
      case 'warble':
        for (const i of [0, 1, 2])
          s.tone(out, t + i * 0.18, 1721 + i * 175, 0.166, 0.014, 'sine', 0.029, 0.23, i === 2 ? 1553 : 2650)
        break
      case 'iceDrop':
        s.celesta(out, t, frequency(7, 1), 1.48, 0.033)
        s.bell(out, t + 0.31, frequency(4, 1), 2.2, 0.022)
        break
      case 'pour':
        s.air(out, t, 772, 1.4, 0.065, 0.58, 0.2, 0.64, 1157)
        for (let i = 0; i < 8; i++)
          s.tone(out, t + 0.21 + i * 0.094, 420 + 12 * i, 0.097, 0.01, 'sine', 0.006, 0.1, 720)
        break
      case 'celebrate':
        for (let i = 0; i < 11; i++) s.jingle(out, t + i * 0.094, 1540 + i * 181, 0.013)
        s.air(out, t, 860, 1.57, 0.09, 0.54, 0.31, 0.44, 450)
        break
      case 'giggle':
        for (let i = 0; i < 3; i++)
          s.tone(
            out,
            t + i * 0.18,
            frequency(i === 1 ? 7 : 5),
            0.15,
            0.023,
            'triangle',
            0.038,
            0.11,
            frequency(3),
          )
        break
      case 'humming':
        for (const j of [0, 2, 4]) {
          const f = frequency(j, -1)
          s.tone(out, t + j * 0.07, f, 2.95, 0.031, s.vowel(f), 0.32, 0.64)
          s.tone(out, t + 2.2, frequency(j + 1, -1), 2.4, 0.022, s.vowel(f), 0.34, 0.43)
        }
        break
      case 'Holly':
        s.bell(out, t, frequency(index, 1), 0.45, 0.045)
        break
      case 'Pebble':
        s.tone(out, t, frequency(index), 0.18, 0.05, 'sine', 0.01, 0, frequency(index + 2))
        break
      case 'Mrs Claus':
        s.tone(out, t, frequency(index, -1), 0.48, 0.06, s.strings, 0.1)
        break
      case 'Chestnut':
        s.jingle(out, t, frequency(index, 1), 0.038)
        break
      case 'Buttons':
        s.tone(out, t, frequency(index), 0.14, 0.063, 'triangle', 0.015, 0, frequency(index, -1))
        break
      case 'santaNote': {
        const f = frequency(index, -1)
        s.tone(out, t, f, 0.31, 0.081, s.pluck, 0.011, 0, f * 0.993)
        s.tone(out, t, f * 2.01, 0.178, 0.04, 'sine', 0.007)
        s.tone(out, t, f * 3.98, 0.094, 0.012, 'sine', 0.004)
        break
      }
      case 'pipNote': {
        const f = frequency(index)
        s.celesta(out, t, f, 0.39, 0.053)
        s.tone(out, t, f * 0.5, 0.16, 0.027, 'sine', 0.008)
        break
      }
      case 'steam':
        for (const f of [392, 494, 587]) {
          s.tone(out, t, f * 0.922, 1.26, 0.046, 'sine', 0.08, 0.41, f)
          s.tone(out, t + 0.05, f * 1.986, 1.02, 0.008, 'triangle', 0.09, 0.35, f * 2)
        }
        s.air(out, t, 1170, 1.69, 0.074, 0.65, 0.076, 0.16, 354)
        break
      case 'rail':
        s.tone(out, t, 95, 0.16, 0.035, s.pluck, 0.002, 0, 53)
        s.tone(out, t + 0.077, 145, 0.086, 0.024, s.pluck, 0.003, 0, 87)
        s.air(out, t, 1590, 0.22, 0.042, 0.83, 0.006, 0, 399)
        break
      case 'trot':
        s.jingle(out, t, rand(1500, 1950), 0.012)
        s.jingle(out, t + 0.104, rand(2000, 2580), 0.009)
        break
      case 'distantChime':
      case 'bell':
        s.bell(out, t, frequency(4), 3.8, 0.14)
        s.jingle(out, t + 0.17, 1840, 0.024)
        break
      case 'phrase':
        motif
          .slice(0, 3)
          .forEach((degree, i) => s.celesta(out, t + [0, 0.53, 1.21][i], frequency(degree), 1.76, 0.132))
        break
      case 'glint':
        s.bell(out, t, frequency(8), 2.71, 0.062)
        s.celesta(out, t + 0.37, frequency(9), 1.47, 0.054)
        break
      case 'door':
        s.tone(out, t, 214, 0.55, 0.025, s.pluck, 0.091, 0.48, 331)
        s.air(out, t, 304, 0.13, 0.131)
        s.air(out, t + 0.17, 760, 2.4, 0.052, 0.76, 0.28, 0.57)
        for (let i = 0; i < 4; i++) this.mumble(out, t + 0.25 + i * 0.47, 0.055)
        break
      case 'hearth': {
        const base = this.ambience
        s.air(base, t, rand(330, 580), 0.86, 0.017, 0.84, 0.11, 0.59, 730)
        if (Math.random() < 0.8)
          s.air(base, t, rand(1190, 2300), rand(0.071, 0.14), rand(0.009, 0.022), 0.81, 0.014)
        if (Math.random() < 0.46) s.tone(base, t, rand(284, 472), 0.1, 0.018, 'triangle', 0.012, 0.01, 81)
        break
      }
      case 'miniature':
        s.air(out, t, 1300, 1.56, 0.064, 0.98, 0.12, 0.8, 230)
        for (const degree of [4, 6]) s.tone(out, t, frequency(degree), 1.22, 0.023, 'sine', 0.23, 0.46)
        break
      case 'portal':
        s.air(out, t, 210, 4.65, 0.052, 1.04, 2.59, 0.25, 3320)
        s.air(out, t + 1.02, 2460, 3.81, 0.017, 0.91, 1.66, 0.36, 520)
        s.tone(out, t + 0.37, frequency(0, -3), 3.9, 0.066, 'sine', 2, 0.26, frequency(0, -2))
        for (let i = 0; i < 16; i++)
          s.bell(out, t + 0.21 * i, frequency([0, 2, 4, 7][i % 4], Math.floor(i / 6) - 1), 1.37, 0.042)
        break
      case 'gust':
        s.air(out, t, 580, 1.75, 0.034, 0.63, 0.31, 0.53, 227)
        s.air(out, t + 0.07, 3020, 1.28, 0.012, 0.77, 0.18, 0.27, 1480)
        break
      case 'chime': {
        const f = frequency(Math.min(7, Math.max(0, Math.floor(index))))
        s.tone(out, t, f, 2.74, 0.124)
        s.tone(out, t, f * 2.001, 1.61, 0.048)
        s.tone(out, t, f * 2.758, 0.76, 0.024)
        s.tone(out, t, f * 5.403, 0.3, 0.021)
        s.air(out, t, 5710, 0.096, 0.037, 1.13, 0.001)
        break
      }
      case 'echo':
        motif
          .slice(0, 3)
          .forEach((degree, i) => s.bell(out, t + 0.43 + i * 0.36, frequency(degree, -2), 3.7, 0.084))
        break
      case 'flypast':
      case 'bridge':
        s.air(out, t, 190, 0.152, 0.25)
        s.bell(out, t + 0.027, frequency(0, -1), 7.2, 0.19)
        s.bell(out, t + 0.57, frequency(4, -1), 4.94, 0.068)
        for (let i = 0; i < 8; i++) s.jingle(out, t + 0.78 + 0.165 * i, rand(1460, 1960), 0.004 + 0.0022 * i)
        break
      case 'snow':
        s.air(out, t, 420, 0.36, 0.26, 0.94, 0.006, 0, 107)
        s.air(out, t, 4020, 0.67, 0.097, 1.1, 0.063, 0, 1100)
        break
      case 'throw':
        s.air(out, t, 340, 0.4, 0.17, 1.3, 0.072, 0.28, 1070)
        break
      case 'wood':
        s.tone(out, t, rand(104, 149), 0.22, 0.112, s.pluck, 0.003, 0, 81)
        s.air(out, t, 680, 0.15, 0.14, 0.79, 0.004)
        s.tone(out, t + 0.041, rand(410, 520), 0.14, 0.021)
        break
      case 'step':
        s.air(out, t, rand(215, 370), 0.26, 0.172, 0.72, 0.014, 0, 110)
        s.air(out, t + 0.031, rand(1200, 2400), 0.264, 0.062, 0.91, 0.04, 0.32, 520)
        s.air(out, t + 0.074, 3610, 0.094, 0.034)
        break
      case 'clink':
        s.bell(out, t, 1135, 0.71, 0.073)
        break
      case 'sip':
        s.air(out, t, 2140, 0.43, 0.069, 1, 0.11, 0.59, 481)
        s.tone(out, t + 0.32, 217, 0.14, 0.031, 'sine', 0.023, 0, 105)
        s.air(out, t + 0.53, 530, 0.78, 0.043, 0.91, 0.18, 0.49, 370)
        break
      case 'lever':
        target(this.crowd.gain, 0, t, 0.032)
        this.crowd.gain.setTargetAtTime(1, t + key.eighth * (this.key() === 'silent' ? 3 : 2), 0.33)
        for (let i = 0; i < 3; i++) {
          s.tone(out, t + i * 0.058, 470 - i * 145, 0.15, 0.082, s.pluck)
          s.air(out, t + i * 0.058, 1710, 0.085, 0.153, 0.96, 0.002)
        }
        s.tone(out, t + 0.177, 124, 0.34, 0.118, 'triangle', 0.006, 0, 64)
        for (let i = 0; i < 12; i++)
          s.celesta(
            out,
            t + 0.32 + i * 0.29,
            frequency([0, 2, 4, 6][i % 4], Math.floor(i / 4) - 1),
            0.84,
            0.027 + i * 0.002,
          )
        break
      case 'resolve':
        s.celesta(out, t, frequency(motif[3]), 3.94, 0.154)
        s.bell(out, t + 0.025, frequency(motif[3], -1), 5.73, 0.097)
        for (const degree of [0, 2, 4]) {
          const f = frequency(degree, -1)
          s.tone(out, t, f, 3.48, 0.047, s.vowel(f), 0.24, 0.57)
        }
        break
      case 'fanfare':
        for (const [i, degree] of [0, 2, 4, 7].entries()) {
          const when = t + [0, 0.28, 0.56, 1.08][i]
          const duration = [0.26, 0.26, 0.48, 1.29][i]
          const f = frequency(degree, -1)
          s.tone(out, when, f, duration, 0.083, s.horn, 0.044, 0.59, f * 1.002)
          s.tone(out, when + 0.014, frequency(i === 3 ? 4 : 0, -2), duration, 0.058, s.horn, 0.04, 0.61)
        }
        break
      case 'boom':
        s.air(out, t + 0.38, 152, 2.47, 0.137, 1.12, 0.012, 0, 46)
        s.tone(out, t + 0.38, 85, 1.64, 0.084, 'sine', 0.015, 0, 36)
        for (let i = 0; i < 17; i++)
          s.air(out, t + rand(0.51, 1.66), rand(1060, 4810), rand(0.05, 0.19), rand(0.009, 0.026))
        break
      case 'paper':
        for (let i = 0; i < 3; i++)
          s.air(out, t + 0.25 * i, rand(1240, 3020), 0.31, 0.052, 0.9, 0.079, 0.36, 930)
        break
      case 'seal':
        s.air(out, t, 1130, 0.158, 0.144, 0.71, 0.002)
        s.tone(out, t, 354, 0.132, 0.06, s.pluck, 0.002, 0, 99)
        break
    }
  }

  // The first bell is beside the visitor as the globe grows around them.
  private nearListener(spot: Spot, time: number, direct = false) {
    this.right.crossVectors(this.forward, this.up).normalize()
    this.end
      .copy(this.eye)
      .addScaledVector(this.forward, 1.2)
      .addScaledVector(this.right, 0.57)
      .addScaledVector(this.up, 0.42)
    this.locate(spot, this.end, time, direct)
  }
  update(
    dt: number,
    camera: Camera,
    sleigh: Vector3 | null,
    occluded: (from: Vector3, to: Vector3) => boolean,
    interior?: 'warm' | 'quiet',
  ) {
    if (this.disposed || this.away) return
    this.elapsed += dt
    const ease = (value: number, target: number, attack: number, release: number) =>
      target + (value - target) * Math.exp(-dt / (target > value ? attack : release))
    const t = this.elapsed
    // A breathing floor keeps snow and lanterns alive before audio is authorised.
    let bass = 0.17 + 0.087 * Math.cos(t * 2.5)
    let energy = 0.19 + 0.094 * Math.sin(t * 0.83)
    let treble = 0.14 + 0.17 * Math.pow(0.5 + 0.5 * Math.cos(t * 4.6), 9)
    const ctx = this.ctx
    if (ctx && !this.muted) {
      const now = ctx.currentTime
      const l = ctx.listener
      camera.getWorldPosition(this.eye)
      camera.getWorldDirection(this.forward)
      this.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
      if (l.positionX) {
        l.positionX.setTargetAtTime(this.eye.x, now, 0.011)
        l.positionY.setTargetAtTime(this.eye.y, now, 0.011)
        l.positionZ.setTargetAtTime(this.eye.z, now, 0.011)
        l.forwardX.setTargetAtTime(this.forward.x, now, 0.011)
        l.forwardY.setTargetAtTime(this.forward.y, now, 0.011)
        l.forwardZ.setTargetAtTime(this.forward.z, now, 0.011)
        l.upX.setTargetAtTime(this.up.x, now, 0.011)
        l.upY.setTargetAtTime(this.up.y, now, 0.011)
        l.upZ.setTargetAtTime(this.up.z, now, 0.011)
      } else {
        l.setPosition(this.eye.x, this.eye.y, this.eye.z)
        l.setOrientation(this.forward.x, this.forward.y, this.forward.z, this.up.x, this.up.y, this.up.z)
      }
      this.flying = !!sleigh
      if (sleigh) this.locate(this.permanent.team, sleigh, now)
      for (const spot of this.spots) if (spot.closeBell) this.nearListener(spot, now)
      if (now >= this.nextOcclusion) {
        this.nextOcclusion = now + 0.12
        this.locate(this.permanent.stove, interior ? new Vector3(0.2, 1, -5.18) : locations.stove[0], now)
        for (const spot of this.spots) {
          if (spot === this.permanent.team && !sleigh) continue
          // Stop before the source's own housing. A bell inside the tower
          // should not always be muffled by the tower's collision volume.
          const distance = this.eye.distanceTo(spot.point)
          const blocked =
            !spot.closeBell &&
            distance > spot.clearance + 0.6 &&
            occluded(this.eye, this.end.copy(spot.point).lerp(this.eye, spot.clearance / distance))
          target(spot.filter.frequency, blocked ? 860 : 15800, now, 0.066)
          target(
            spot.input.gain,
            interior && spot === this.permanent.stove ? (interior === 'warm' ? 1 : 0) : blocked ? 0.39 : 1,
            now,
            0.085,
          )
        }
        const open = clamp((20 - this.eye.z) / 13)
        target(this.wet.gain, 0.085 + 0.047 * open, now, 0.19)
      }
      if (ctx.state === 'running' && !this.muted && this.levels[0] > 0) {
        this.analyser.getByteFrequencyData(this.spectrum)
        const bin = ctx.sampleRate / this.analyser.fftSize
        const read = (low: number, high: number) => {
          const a = Math.max(1, Math.floor(low / bin))
          const b = Math.min(this.spectrum.length, Math.ceil(high / bin))
          let sum = 0
          for (let i = a; i < b; i++) sum += this.spectrum[i] ** 2
          return Math.sqrt(sum / Math.max(1, b - a)) / 255
        }
        const hi = read(2100, 9600)
        this.easeHigh = ease(this.easeHigh, hi, 0.21, 0.31)
        bass = clamp(0.06 + read(44, 168) * 1.62)
        energy = clamp(0.09 + read(135, 1760) * 1.92)
        treble = clamp(0.057 + hi * 2.1 + Math.max(0, hi - this.easeHigh) * 10)
      }
    }
    this.bass = ease(this.bass, bass, 0.065, 0.42)
    this.energy = ease(this.energy, energy, 0.49, 1.28)
    this.treble = ease(this.treble, treble, 0.024, 0.19)
  }
  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.score.stop(this.duck)
    this.selection++
    this.recording?.pause()
    this.releaseLocalTrack()
    if (this.recording) this.recording.onerror = null
    this.recordingFailed = undefined
    this.recordSource?.disconnect()
    this.recordMix?.disconnect()
    if (!this.ctx) return
    window.clearInterval(this.scheduler)
    this.scheduler = undefined
    window.clearTimeout(this.sleep)
    this.synth.dispose()
    for (const s of this.spots) {
      s.input.disconnect()
      s.filter.disconnect()
      s.pan.disconnect()
    }
    this.spots.clear()
    this.master.disconnect()
    void this.ctx.close().catch(() => {})
    this.ctx = undefined
  }
}
