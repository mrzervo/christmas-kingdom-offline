// All notes use the game clock for placement and the audio clock for sound.
// There is no timer to outlive a skip, a pause, or a trip back to the globe.
type Instruments = {
  strings: PeriodicWave
  pluck: PeriodicWave
  vowel(pitch: number): PeriodicWave
  celesta(out: AudioNode, at: number, pitch: number, seconds: number, level: number): void
  tone(out: AudioNode, at: number, pitch: number, seconds: number, level: number,
    wave: PeriodicWave, attack: number, sustain: number): void
}
const sparkTimes = [0.14, 0.71, 1.27, 1.82, 2.35, 2.88, 3.4]
// A glint on one of the seven jewels coincides with its celesta note.
export function glint(age: number, i: number) {
  const dt = age - sparkTimes[i]
  return Math.abs(dt) > 0.33 ? 0 : Math.exp(-dt * dt * 49)
}
const beats = [-3.04, -2.05, -1.06, ...sparkTimes, 3.71, 4, 6.45, 9.03, 10.26]
const steps = [-7, -3, 0, 0, 2, 4, 7, 9, 11, 14]

export class FinaleMusic {
  private bus?: GainNode
  private previous = -Infinity
  private cursor = 0
  private level = 1
  get active() { return !!this.bus }

  private back(duck: GainNode, value: number, duration: number) {
    if (value === this.level) return
    const now = duck.context.currentTime
    duck.gain.cancelScheduledValues(now)
    duck.gain.setTargetAtTime(value, now, duration)
    this.level = value
  }
  stop(duck: GainNode) {
    if (!this.bus) return
    // Each pass owns its gain. A quick replay cannot unmute earlier notes.
    this.bus.gain.setTargetAtTime(0, this.bus.context.currentTime, 0.023)
    this.bus = undefined
    this.cursor = 0
    this.previous = -Infinity
    this.back(duck, 1, 0.24)
  }
  play(age: number, out: AudioNode, duck: GainNode, s: Instruments, frequency: (degree: number) => number) {
    if (age < this.previous - 0.015) this.stop(duck)
    if (!this.bus) {
      this.bus = out.context.createGain()
      this.bus.connect(out)
    }
    this.previous = age
    this.back(duck, age < 3.7 ? 0.18 : age < 8.9 ? 0.47 : 0.27, 0.34)
    const now = out.context.currentTime
    while (this.cursor < beats.length && beats[this.cursor] <= age + 0.085) {
      const i = this.cursor++
      const offset = beats[i] - age
      if (offset < -0.18) continue // Don't play a backlog after a suspended tab.
      const at = now + Math.max(0.006, offset)
      if (i < 3) {
        s.tone(this.bus, at, frequency(steps[i]), 1.56, 0.052, s.pluck, 0.014, 0.052)
      } else if (i < 10) {
        s.celesta(this.bus, at, frequency(steps[i]), 1.24, 0.044 + 0.003 * (i - 3))
      } else if (i === 10 || i === 12) {
        for (const degree of [-14, -7, -3, 2]) {
          const f = frequency(degree)
          s.tone(this.bus, at, f, 3.48, i === 10 ? 0.039 : 0.025, s.strings, 0.47, 0.4)
          s.tone(this.bus, at, f * 1.003, 3.35, i === 10 ? 0.036 : 0.021, s.vowel(f), 0.66, 0.44)
        }
      } else {
        s.celesta(this.bus, at, frequency(i === 11 ? 7 : i === 13 ? 4 : 0), 1.62, i === 11 ? 0.075 : 0.04)
      }
    }
  }
}
