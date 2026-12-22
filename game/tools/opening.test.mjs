import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.ts'
import { PerspectiveCamera, Vector3 } from 'three'
import { seconds, advanceClock } from '../src/opening.ts'
import { sparks, total } from '../src/kingdom.ts'

function init(aspect = 390 / 844, options = '?to=Alba') {
  const g = new Game(options),
    c = new PerspectiveCamera(65, aspect, 0.035, 720)
  g.start('kingdom', true)
  const run = (duration) => {
    let left = duration
    do {
      const dt = Math.min(left, 1 / 48)
      g.step(dt, c, aspect)
      left -= dt
    } while (left > 1e-8)
  }
  run(0)
  return { g, c, run }
}
test('Director clock is reversible across entry, encounter, doorway and the first gift', () => {
  let t = 0
  for (const [s, expected] of [
    [0, 0],
    [32, 3],
    [40, 6],
    [52, 13],
    [70, 25],
    [77, 32],
    [107, 62],
  ]) {
    t += advanceClock(t, s - seconds(t))
    assert.ok(Math.abs(t - expected) < 1e-9)
    assert.ok(Math.abs(seconds(t) - s) < 1e-9)
  }
})
test('Hands, train, gate and workbench are on a single unprompted clock in both orientations', () => {
  for (const aspect of [390 / 844, 844 / 390]) {
    const { g, c, run } = init(aspect)
    const cues = []
    g.audio.cue = (name) => cues.push(name)
    const old = c.position.clone(),
      orient = c.quaternion.clone()
    let through = false
    for (let frame = 1; frame <= 69 * 48; frame++) {
      run(1 / 48)
      const at = frame / 48
      if (at < 13) assert.equal(g.entry, 0)
      if (at > 18.5) {
        assert.equal(g.entry, 1)
        assert.ok(c.position.distanceTo(new Vector3(0, 16, 0)) < 55)
        // Flight under 14 m/s, walking under 2 m/s. The turn at the door must stay continuous.
        assert.ok(c.position.distanceTo(old) < (at < 32 ? 14 : 2) / 48, 'camera step at ' + at)
        assert.ok(orient.angleTo(c.quaternion) < 0.025, 'pan at ' + at)
      }
      if (at === 34) assert.match(g.santa.dialogue.chunks.join(' '), /Alba/)
      if (at > 45 && at < 52 && old.x < 4 && c.position.x >= 4) through = true
      if (at === 55) assert.equal(g.visit.active, 'factory')
      old.copy(c.position)
      orient.copy(c.quaternion)
    }
    assert.ok(through)
    assert.equal(cues.filter((n) => n === 'portal').length, 1)
    assert.equal(cues.filter((n) => n === 'door').length, 1)
    assert.equal(g.santa.parcel.toy, 1)
    assert.deepEqual([...g.kingdom.fragments], ['Kindness'])
  }
})
test('Taking over during the warp lands safely and rejoins on the same frame', () => {
  const { g, c, run } = init()
  run(16.7)
  const p = c.position.clone(),
    q = c.quaternion.clone()
  const t = g.intro
  g.paused = true
  run(1.4)
  assert.equal(g.intro, t)
  g.takeOver()
  run(0)
  assert.equal(g.mode, 'walk')
  assert.equal(g.entry, 1)
  assert.ok(Math.abs(c.position.y - 1.65) < 1e-6)
  g.visit.go('cocoa')
  run(0.6)
  g.santa.resume()
  run(0)
  assert.ok(Math.abs(g.intro - t) < 1e-5)
  assert.ok(c.position.distanceTo(p) < 0.001)
  assert.ok(c.quaternion.angleTo(q) < 0.001)
  run(17.4)
  assert.equal(g.santa.dialogue.current.by, 'Santa')
})
test('Taking over on the workshop sill hands off to the bench and preserves a customised toy', () => {
  const { g, run } = init()
  run(51.5)
  g.takeOver()
  run(0.1)
  assert.equal(g.visit.active, 'factory')
  g.visit.choose(2, 3)
  g.visit.pack()
  run(2.65)
  assert.ok(g.visit.wrapped)
  g.santa.resume()
  run(3)
  assert.match(g.santa.dialogue.chunks.join(' '), /drum/)
  run(13)
  assert.deepEqual(g.santa.parcel, { toy: 2, paint: 3 })
  assert.equal(g.kingdom.fragments.size, 1)
  assert.equal(g.visit.toy, 2)
})
test('One copy of every spark arrives at the tree, even with variable frame pacing', () => {
  const { g, c } = init()
  for (let i = 0; i < total * 31 && !g.reading; i++) g.step(i % 2 ? 0.061 : 0.015, c, 390 / 844)
  assert.ok(g.reading && g.fx.lit)
  assert.deepEqual([...g.kingdom.fragments], sparks)
  g.closeLetter()
  assert.equal(g.kingdom.fragments.size, 0)
  assert.ok(g.kingdom.ending)
})
