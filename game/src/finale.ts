import type { Game } from './game.ts'

// The director owns the tour clock. No wall time, camera cuts or timers here.
// Zero is the lever, four the star, twelve the handoff to the letter.
export function finaleAge(g: Game) {
  if (g.mode === 'globe' || g.delivering || g.visit.active) return 100
  if (g.mode === 'tour') return g.trip >= 162.8 ? g.trip - 166 : 100
  if (g.explore.ending || (g.santa.saved?.time ?? 0) >= 166) return g.time - g.fx.finale
  return 100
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
