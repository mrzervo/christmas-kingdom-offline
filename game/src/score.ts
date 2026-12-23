import { winterScore } from './winterBox.ts'
// Instrumental settings of the traditional tunes and the 1916 Shchedryk.
// No recordings or modern commercial arrangements are sampled.
export type Song = 'carol' | 'wish' | 'silent' | 'winter'
export type Instrument = 'glass' | 'string' | 'choir' | 'bass' | 'jingle' | 'pluck' | 'box'
export interface Note {
  at: number // eighth notes from the start of a measure
  duration: number // eighth notes, including natural resonance for struck voices
  midi: number
  strength: number
  voice: Instrument
}
export interface Score {
  root: number
  scale: readonly number[]
  eighth: number
  bars: Note[][]
}
const major = [0, 2, 4, 5, 7, 9, 11]
const minor = [0, 2, 3, 5, 7, 8, 10]
const score = (root: number, scale: number[], eighth: number): Score => ({
  root,
  scale,
  eighth,
  bars: [],
})
export function pitch(key: Score, degree: number) {
  return key.root + key.scale[((degree % 7) + 7) % 7] + Math.floor(degree / 7) * 12
}
// Offsets are diatonic. Keep the homecoming note in reserve until the star lights.
export const motif = [4, 8, 9, 7]
function write(
  bar: Note[],
  voice: Instrument,
  midi: number,
  at: number,
  duration: number,
  strength: number,
) {
  bar.push({ voice, midi, at, duration, strength })
}

type Line = [number, number][] // [scale offset, length]
function melody(s: Score, bar: Note[], line: Line, volume: number, at = 0, octave = 0) {
  for (const [degree, length] of line) {
    const accent = at === 0 ? 1.05 : length === 1 ? 0.81 : 0.94
    write(bar, 'glass', pitch(s, degree) + 12 * octave, at, length + 3.1, accent * volume)
    at += length
  }
}

// Triad in a compact inversion, with the root assigned to the double bass.
// A zero in the minor score denotes a dominant chord with a raised third.
function harmony(s: Score, number: number) {
  const degree = (number || 5) - 1
  const root = pitch(s, degree)
  const voices = [root, pitch(s, degree + 2) + (number ? 0 : 1), pitch(s, degree + 4)]
    .map((n) => (n >= s.root + 7 ? n - 24 : n - 12))
    .sort((a, b) => a - b)
  const bass = root >= 70 ? root - 36 : root - 24
  return { bass, voices }
}
function bed(s: Score, chord: number, strings: number, choir: number, bass: number) {
  const bar: Note[] = []
  s.bars.push(bar)
  const h = harmony(s, chord)
  if (bass) write(bar, 'bass', h.bass, 0, 5.35, bass)
  for (const [i, n] of h.voices.entries()) {
    if (strings) write(bar, 'string', n, i * 0.035, 6.35, strings * (i === 1 ? 0.82 : 1))
    // Two upper voices keep an intimate choral texture underneath the lead.
    if (choir && i > 0) write(bar, 'choir', n, 0.04 * (2 - i), 6.6, choir)
  }
  return bar
}

function winterBells() {
  const s = score(67, minor, 30 / 162) // G minor, 3/4
  const ostinato: Line = [
    [2, 2],
    [1, 1],
    [2, 1],
    [0, 2],
  ]
  const call: Line = [
    [4, 2],
    [3, 1],
    [4, 1],
    [2, 2],
  ]
  const rise: Line = [
    [5, 2],
    [4, 1],
    [5, 1],
    [3, 2],
  ]
  const crest: Line = [
    [6, 2],
    [5, 1],
    [6, 1],
    [4, 2],
  ]
  const climbing: Line = [
    [7, 2],
    [6, 1],
    [5, 1],
    [4, 2],
  ]
  const turns: Line[] = [
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [5, 1],
    ],
    [
      [6, 2],
      [5, 1],
      [4, 1],
      [3, 2],
    ],
    [
      [2, 1],
      [3, 1],
      [4, 1],
      [5, 1],
      [6, 1],
      [7, 1],
    ],
    [
      [8, 2],
      [6, 1],
      [5, 1],
      [4, 2],
    ],
  ]
  for (let i = 0; i < 64; i++) {
    const k = i % 8
    const section = Math.floor(i / 8)
    const volume =
      [0.65, 0.76, 0.88, 0.98, 0.64, 0.87, 1, 0.78][section] * (i >= 60 ? 1 - (i - 59) * 0.15 : 1)
    const chords = [
      [1, 1, 1, 1, 1, 1, 6, 6],
      [1, 1, 6, 6, 1, 1, 6, 6],
      [1, 1, 4, 4, 7, 7, 1, 1],
      [1, 4, 3, 0, 1, 4, 3, 0],
      [1, 1, 3, 3, 6, 6, 0, 0],
      [1, 1, 4, 4, 7, 7, 1, 1],
      [1, 4, 3, 0, 1, 4, 3, 0],
      [1, 1, 6, 6, 1, 0, 1, 1],
    ][section]
    const bar = bed(
      s,
      chords[k],
      i < 4 || i >= 62 ? 0 : volume * 0.72,
      i >= 12 && i < 59 ? volume * 0.68 : 0,
      i < 8 || i > 61 ? 0 : volume,
    )
    const running = section === 3 || section === 6
    const upper = section === 2 || section === 5
    const phrase = running ? turns[k % 4] : upper ? [call, rise, crest, climbing][k >> 1] : ostinato
    if (i === 63) {
      write(bar, 'glass', s.root, 0, 10, 0.42)
      continue
    }
    melody(s, bar, phrase, volume, 0, section === 4 ? -1 : 0)
    // The original four pulses pass under the rising line into the lower strings.
    if (running || upper || section === 1) {
      let at = 0
      for (const [degree, len] of ostinato) {
        write(bar, 'pluck', pitch(s, degree) - 12, at, len + 0.7, volume * 0.65)
        at += len
      }
    }
    if (section === 4 || section === 1 || (section === 7 && k < 4)) {
      const descant = [7, 6, 5, 4, 5, 4, 3, 2][k]
      write(bar, 'choir', pitch(s, descant) - 12, 0, 6.2, 0.84)
    }
    if (running || (upper && k % 2 === 0)) write(bar, 'jingle', 93, 0, 1.2, 0.6 * volume)
    if (running && k >= 4) write(bar, 'jingle', 97, 4, 0.8, 0.36)
  }
  return s
}

function christmasWaltz() {
  const s = score(67, major, 30 / 114) // G major, 3/4
  const phrases: Line[] = [
    [
      [0, 2],
      [0, 1],
      [1, 1],
      [0, 1],
      [-1, 1],
    ],
    [
      [-2, 2],
      [-2, 2],
      [-2, 2],
    ],
    [
      [1, 2],
      [1, 1],
      [2, 1],
      [1, 1],
      [0, 1],
    ],
    [
      [-1, 2],
      [-3, 2],
      [-3, 2],
    ],
    [
      [2, 2],
      [2, 1],
      [3, 1],
      [2, 1],
      [1, 1],
    ],
    [
      [0, 2],
      [-2, 2],
      [-3, 1],
      [-3, 1],
    ],
    [
      [-2, 2],
      [1, 2],
      [-1, 2],
    ],
    [
      [0, 4],
      [-3, 2],
    ],
    [
      [0, 2],
      [0, 2],
      [0, 2],
    ],
    [
      [-1, 4],
      [-1, 2],
    ],
    [
      [0, 2],
      [-1, 2],
      [-2, 2],
    ],
    [
      [-3, 4],
      [1, 2],
    ],
    [
      [2, 2],
      [1, 2],
      [0, 2],
    ],
    [
      [4, 4],
      [-3, 1],
      [-3, 1],
    ],
    [
      [-2, 2],
      [1, 2],
      [-1, 2],
    ],
    [
      [0, 4],
      [-3, 2],
    ],
  ]
  const chords = [1, 4, 2, 5, 3, 6, 5, 1, 1, 5, 6, 5, 1, 5, 5, 1]
  // A two-beat introduction leads straight into the anacrusis.
  const pickup = bed(s, 5, 0.46, 0, 0.56)
  melody(s, pickup, [[-3, 2]], 0.84, 4)
  for (let i = 0; i < 32; i++) {
    const k = i % 16
    const volume = [0.87, 0.79, 0.99, 0.94][i >> 3]
    const chord = chords[k]
    const { voices } = harmony(s, chord)
    const bar = bed(s, chord, i >= 8 ? 0.54 : 0.24, k >= 8 ? 0.91 : 0.4, volume * 0.91)
    melody(s, bar, i === 31 ? [[0, 6]] : phrases[k], volume)
    if (i === 31) {
      write(bar, 'glass', s.root + 12, 0.065, 9, 0.5)
      break
    }
    for (const beat of [2, 4]) {
      for (const [j, n] of voices.entries())
        write(bar, 'pluck', n, beat + j * 0.042, 1.84, beat === 2 ? 0.54 : 0.42)
      if (i < 8 || i > 15 || k % 2 === 0) write(bar, 'jingle', 95, beat, 0.83, 0.5)
    }
    if (i >= 16) {
      write(bar, 'glass', voices[2] + 24, 0.08, 4, 0.26)
      write(bar, 'jingle', 93, 0, 1.1, 0.71)
    }
  }
  return s
}

function candlelight() {
  const s = score(65, major, 20 / 50) // F major, 6/8 at 50 dotted quarters/min
  const rocking: Line = [
    [4, 3],
    [5, 1],
    [4, 2],
  ]
  const phrases: Line[] = [
    rocking,
    [[2, 6]],
    rocking,
    [[2, 6]],
    [
      [8, 4],
      [8, 2],
    ],
    [[6, 6]],
    [
      [7, 4],
      [7, 2],
    ],
    [[4, 6]],
    [
      [5, 4],
      [5, 2],
    ],
    [
      [7, 3],
      [6, 1],
      [5, 2],
    ],
    rocking,
    [[2, 6]],
    [
      [5, 4],
      [5, 2],
    ],
    [
      [7, 3],
      [6, 1],
      [5, 2],
    ],
    rocking,
    [[2, 6]],
    [
      [8, 4],
      [8, 2],
    ],
    [
      [10, 3],
      [8, 1],
      [6, 2],
    ],
    [[7, 6]],
    [[9, 6]],
    [
      [7, 2],
      [4, 2],
      [2, 2],
    ],
    [
      [4, 3],
      [3, 1],
      [1, 2],
    ],
    [[0, 6]],
    [],
  ]
  const chords = [1, 1, 1, 1, 5, 5, 1, 1, 4, 4, 1, 1, 4, 4, 1, 1, 5, 5, 1, 1, 1, 5, 1, 1]
  phrases.forEach((line, i) => {
    const volume = [0.66, 0.76, 0.71, 0.81, 0.94, 0.6][i >> 2]
    const bar = bed(s, chords[i], volume * 0.78, i >= 4 ? volume : 0.32, i === 23 ? 0 : volume * 0.87)
    melody(s, bar, line, volume)
    if (i === 23) return
    const { voices } = harmony(s, chords[i])
    write(bar, 'pluck', voices[0], 0, 3, 0.54)
    write(bar, 'pluck', voices[2], 3, 3, 0.48)
    if (line.length === 1 && i < 22) write(bar, 'glass', voices[1] + 12, 4, 4, 0.25)
    if (i >= 12 && i < 20 && i % 2 === 0) write(bar, 'jingle', 92, 0, 2.1, 0.32)
  })
  return s
}

export const scores: Record<Song, Score> = {
  winter: winterScore,
  carol: winterBells(),
  wish: christmasWaltz(),
  silent: candlelight(),
}
