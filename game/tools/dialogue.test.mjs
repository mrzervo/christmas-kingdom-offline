import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Game } from '../src/game.ts'
import { script } from '../src/dialogue.ts'
import { duration } from '../src/santaTour.ts'
import { readFileSync } from 'node:fs'

function trip(query = '', options = {}) {
  const g = new Game(query)
  const camera = new PerspectiveCamera()
  const notes = []
  g.audio.cue = (name, pos, pitch) => {
    if (name === 'pipNote' || name === 'santaNote') notes.push([name, pitch])
  }
  g.reduced = options.reduced ?? false
  g.start('tour', !!options.muted)
  const advance = (seconds) => {
    let i = 0
    while (seconds > 1e-9) {
      const dt = Math.min(seconds, [0.026, 0.051, 0.014, 0.06][i++ % 4])
      g.step(dt, camera, 0.48)
      seconds -= dt
    }
  }
  return { g, d: g.santa.dialogue, notes, advance }
}

test('The whole trip has a single dialogue sound per phrase, including the final countdown', () => {
  const { g, notes, advance } = trip('?song=wish')
  advance(duration + 0.05)
  assert.ok(g.reading && g.auto)
  const expected = script.flatMap((c) => c.degrees.map((n) => [c.by === 'Pip' ? 'pipNote' : 'santaNote', n]))
  assert.deepEqual(notes, expected)
  for (const [i, line] of script.entries()) {
    assert.ok(line.start >= (script[i - 1]?.end ?? 0))
    const text = typeof line.words === 'function' ? line.words(g) : line.words
    assert.equal(text.length, line.degrees.length)
    assert.ok(line.end - line.start - (text.length - 1) * line.spacing > 0.92)
  }
})
test('Pausing, taking over or opening the map preserves text without replaying a note', () => {
  const { g, d, advance, notes } = trip('?to=Snow+Bell')
  advance(3.14)
  assert.equal(d.visible, 1)
  assert.ok(d.chunks[0].includes('Snow Bell'))
  assert.equal(notes.length, 1)
  g.paused = true
  advance(2)
  g.paused = false
  g.drawer('map')
  advance(3)
  g.drawer('')
  g.takeOver()
  advance(6)
  assert.equal(d.visible, 1)
  g.santa.resume()
  advance(0.05)
  assert.equal(notes.length, 1)
  advance(0.5)
  assert.equal(d.visible, 2)
  assert.equal(notes.length, 2)
})
test('Choosing a drum changes the workshop dialogue and the first delivery', () => {
  const { g, d, advance } = trip()
  advance(13.9)
  assert.equal(d.current.by, 'Pip')
  assert.match(d.chunks.join(' '), /tiny train/)
  g.takeOver()
  g.visit.choose(2, 3)
  g.santa.resume()
  assert.match(d.chunks.join(' '), /drum/)
  advance(4)
  assert.equal(d.current.by, 'Santa')
  assert.match(d.chunks.join(' '), /ribbon/)
  advance(104.3)
  assert.match(d.chunks.join(' '), /drum/)
})
test('Dialogue respects sound controls independently, showing each line at once under reduced motion', () => {
  const { g, d, advance, notes } = trip('?to=' + encodeURIComponent('❄️'.repeat(45)), {
    muted: true,
    reduced: true,
  })
  advance(3.09)
  assert.equal(d.visible, d.chunks.length)
  assert.ok(!d.chunks[0].includes('❄'))
  advance(4.9)
  assert.equal(notes.length, 0)
  g.muted = false
  d.sound = false
  advance(6)
  assert.equal(d.current.by, 'Pip')
  assert.equal(notes.length, 0)
  d.sound = true
  advance(4.5)
  assert.equal(notes.length, 2)
  g.home()
  assert.equal(d.current, undefined)
  assert.equal(d.visible, 0)
})
test('Dialogue has no dependency on OS speech or voice selection', () => {
  for (const file of ['FollowSanta.tsx', 'UI.tsx', 'santaTour.ts', 'dialogue.ts', 'audio.ts']) {
    assert.doesNotMatch(
      readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'),
      /speechSynthesis|SpeechSynthesisUtterance|\.getVoices\(/,
    )
  }
})
