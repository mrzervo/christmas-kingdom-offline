// Little Worlds · Inside the studio. Four accompaniment pitches and six
// melody slots per bar. Zero is a rest. Keep the original 310 ms clock.
export const winterTitle = 'Little Worlds — A Winter Night'
const rows = [
  [50, 57, 62, 66, 78, 81, 85, 83, 81, 78],
  [47, 54, 59, 62, 76, 78, 81, 0, 0, 0],
  [43, 50, 55, 59, 79, 83, 86, 85, 83, 79],
  [45, 52, 57, 61, 81, 0, 76, 0, 73, 0],
  [50, 57, 62, 66, 78, 81, 85, 83, 81, 78],
  [42, 49, 54, 57, 76, 0, 73, 74, 76, 0],
  [43, 50, 55, 59, 74, 0, 79, 78, 76, 74],
  [45, 52, 57, 61, 73, 0, 0, 69, 71, 73],
  [47, 54, 59, 62, 74, 78, 83, 0, 81, 78],
  [42, 49, 54, 57, 73, 76, 81, 0, 0, 0],
  [43, 50, 55, 59, 71, 74, 79, 81, 83, 86],
  [50, 57, 62, 66, 85, 0, 81, 0, 78, 0],
  [40, 47, 52, 55, 79, 0, 83, 81, 79, 76],
  [45, 52, 57, 61, 73, 76, 81, 79, 78, 76],
  [50, 57, 62, 66, 74, 0, 78, 0, 81, 0],
  [50, 57, 62, 66, 86, 0, 0, 0, 0, 0],
]
const tick = 0.31
const bassTimes = [0, 2, 2.1, 4]
export const winterScore = {
  root: 62,
  scale: [0, 2, 4, 5, 7, 9, 11],
  meter: '6/8' as const,
  bpm: 60 / (3 * tick),
  eighth: tick,
  beatsInEighths: 6,
  motion: rows.map(row => ({ chord: row.slice(0, 4), pace: 1, chorus: false, dynamic: 1 })),
  bars: rows.map(row => row.flatMap((midi, j) => midi ? [{
    voice: 'box' as const,
    midi,
    at: j < 4 ? bassTimes[j] : j - 4,
    strength: j < 4 ? 0.038 : 0.1,
    duration: 2 / tick,
    pan: 0,
  }] : [])),
}

// The studio's sine, 12 ms attack and two-second decay, routed through the
// game mixer so mute, reading, crossfades and tab visibility work together.
export function ringBox(out: AudioNode, at: number, hz: number, peak: number) {
  const ctx = out.context
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.frequency.value = hz
  amp.gain.setValueAtTime(0.00005, at)
  amp.gain.exponentialRampToValueAtTime(peak * 0.5, at + 0.012)
  amp.gain.exponentialRampToValueAtTime(0.00005, at + 2)
  osc.connect(amp).connect(out)
  osc.start(at)
  osc.stop(at + 2)
  return { osc, amp }
}
