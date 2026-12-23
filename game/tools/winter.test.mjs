import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.ts'
import { chooseTheme, themeKey } from '../src/soundtrack.ts'
import { blankCard, parse } from '../src/url.ts'
import { scores } from '../src/score.ts'
import { ringBox, winterScore } from '../src/winterBox.ts'

test('The studio music box retains the full phrase, timing and envelope', () => {
  assert.equal(scores.winter, winterScore)
  const { bars, eighth } = winterScore
  assert.equal(bars.length, 16)
  assert.equal(bars.flat().length, 133)
  assert.equal(Math.round(6000 * bars.length * eighth), 29760)
  assert.deepEqual(bars[0].map(n => n.midi), [50, 57, 62, 66, 78, 81, 85, 83, 81, 78])
  assert.deepEqual(bars[0].map(n => n.at), [0, 2, 2.1, 4, 0, 1, 2, 3, 4, 5])
  assert.ok(bars.flat().every(n => n.voice === 'box' && n.at >= 0 && n.at < 6))
  const shape = [], times = []
  const osc = { frequency: {}, connect: n => n, start: t => times.push(t), stop: t => times.push(t) }
  const amp = { connect: n => n, gain: {
    setValueAtTime: (...args) => shape.push(args),
    exponentialRampToValueAtTime: (...args) => shape.push(args),
  } }
  ringBox({ context: { createGain: () => amp, createOscillator: () => osc } }, 1, 880, .1)
  assert.equal(osc.frequency.value, 880)
  assert.deepEqual(times, [1, 3])
  assert.deepEqual(shape, [[.00005, 1], [.05, 1.012], [.00005, 3]])
})

test('A fresh adventure has a separate opening theme, including map entry and return home', () => {
  const g = new Game('')
  g.wish = blankCard('en')
  g.genericGreeting = true
  assert.equal(themeKey(g.wish), 'carol')
  const played = []
  g.audio.unlock = song => played.push(song)
  g.audio.setSong = song => played.push(song)
  g.sound()
  g.greet()
  g.closeLetter()
  assert.deepEqual(played, ['winter', 'winter', 'winter'])
  for (const mode of ['kingdom', 'walk']) {
    g.start(mode)
    assert.equal(played.at(-1), 'carol')
    g.home()
    assert.equal(played.at(-1), 'winter')
  }
  g.visit.go('bridge')
  assert.equal(played.at(-1), 'carol')
  assert.equal(g.wish.song, 'carol')
})

test('The sender’s selection survives reading, travel, mute and return', () => {
  for (const song of ['winter', 'wish', 'silent']) {
    const g = new Game('?song=' + song)
    assert.equal(themeKey(chooseTheme(blankCard('en'), song)), song)
    assert.equal(parse('?song=' + song).song, song)
    const played = [], reading = []
    g.audio.unlock = key => played.push(key)
    g.audio.setSong = key => played.push(key)
    g.audio.letter = open => reading.push(open)
    g.muted = true
    g.sound()
    assert.deepEqual(played, [])
    g.muted = false
    g.sound()
    g.greet()
    g.closeLetter()
    g.start('kingdom')
    g.greet(true)
    assert.equal(g.sceneSong, song)
    assert.deepEqual(reading, [true, false, true])
    assert.deepEqual(played, ['winter', song, 'winter', song])
    assert.equal(g.wish.song, song)
  }
})
