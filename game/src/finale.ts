import type { Game } from './game.ts'
import { clamp, smooth } from './layout.ts'

// The director owns the tour clock. No wall time, camera cuts or timers here.
// Zero is the lever, four the star, twelve the handoff to the letter.
export function finaleAge(g: Game) {
  if (g.mode === 'globe' || g.delivering || g.visit.active) return 100
  if (g.mode === 'tour') return g.trip >= 162.8 ? g.trip - 166 : 100
  if (g.explore.ending || (g.santa.saved?.time ?? 0) >= 166) return g.time - g.fx.finale
  return 100
}

export function lightCue(age: number, gentle: boolean, manual: boolean) {
  if (age < -3.2 || age >= 12) return { dusk: 0, rise: -12, bloom: 0, sky: 0, pulse: 0 }
  const approach = manual ? smooth(age / 0.48) : smooth((age + 3.2) / 2.88)
  const dusk = approach * (1 - smooth((age - 3.94) / 0.85))
  const climb = clamp((age - (manual ? 0.35 : 0)) / (manual ? 3.65 : 4))
  const bloom = smooth((age - 3.84) / 0.37) * (1 - smooth((age - 4.21) / 1.75))
  const sky = smooth((age - 3.84) / 1.23) * (1 - smooth((age - 9.1) / 2.9))
  const pulse = dusk * (gentle ? 0.28 : 0.22 + 0.58 * Math.pow((1 + Math.cos(age * 5.6)) / 2, 4))
  return { dusk, rise: -0.9 + 15.15 * climb, bloom: bloom * (gentle ? 0.28 : 1), sky, pulse }
}

export function lights(g: Game) {
  const age = finaleAge(g)
  const wave = age >= 4 && age < 7 && !g.reduced ? (age - 4) * 11 : -20
  return { age, wave, ...lightCue(age, g.reduced, g.mode === 'walk') }
}

// Reuse the completed run. A replay does not mint stars, reset a quest,
// replay a delivery reward, or replace the player's chosen soundtrack.
export function replayLights(g: Game) {
  if (!g.finalRead || !g.reading || g.mode === 'globe') return
  g.focus()
  g.reading = g.finalRead = g.paused = false
  g.delivery.reset()
  g.audio.letter(false)
  g.sound()
  g.fx.finale = -100
  g.fx.lit = false
  for (const bit of g.fx.bits) bit.life = 0
  if (g.mode === 'tour') {
    g.trip = 162.8
    g.look.set(0, 0)
    g.lastLook = -8
    g.santa.dialogue.clear()
    g.santa.advance(0)
  } else {
    g.fx.action(10)
  }
  g.resetClock = true
  g.notify()
}
