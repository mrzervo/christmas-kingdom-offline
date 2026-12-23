import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { Game } from '../src/game.ts'
import { routes } from '../src/paths.ts'
import { views } from '../src/traveler.ts'
import { sparks } from '../src/kingdom.ts'
import { star } from '../src/layout.ts'
import { finaleAge, replayLights } from '../src/finale.ts'
import { FinaleMusic, glint } from '../src/winterSound.ts'

function run(aspect, reduced, mode = 'walk') {
  const g = new Game(''), camera = new PerspectiveCamera(65, aspect, 0.035, 230)
  g.reduced = reduced
  g.start(mode, true)
  function tick(seconds) {
    for (let j = 0; j < seconds * 30; j++) g.step(1 / 30, camera, aspect)
  }
  function visible(point) {
    const { x, y, z } = point.clone().project(camera)
    return Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= 1
  }
  return { g, camera, tick, visible }
}

for (const [id, name] of views.entries()) {
  test('Tree and skywriting in ' + name + ', including a return visit and a loan of seven sparks', () => {
    for (const [aspect, reduced, assist] of [[390/844, false, false], [844/390, true, true]]) {
      const { g, tick, visible } = run(aspect, reduced)
      if (assist) g.explore.skip = true
      else {
        for (const route of routes) g.explore.win(route[0])
        g.home()
        g.start('walk', true)
      }
      g.trip = 5
      g.feet.eye.set(0, 1.65, 3.15)
      g.feet.pitch = -0.4
      tick(0.1)
      g.player.switch(g, id)
      tick(0.4)
      g.fx.action(10)
      tick(1)
      assert.ok(g.explore.framing && !g.fx.lit && Math.abs(finaleAge(g) - 1) < 0.04)
      assert.ok(sparks.every(s => g.kingdom.hasLight(s)))
      tick(3.3)
      assert.ok(g.fx.lit && Math.abs(finaleAge(g) - 4.3) < 0.04)
      assert.equal(g.reduced, reduced)
      tick(5.25)
      assert.equal(g.eve.unlocked, 127)
      assert.ok(visible(star))
      for (const x of [-6.5, 0, 6.5]) assert.ok(visible(new Vector3(x, 21.76, -2.68)))
      tick(2.6)
      assert.ok(g.finalRead && g.reading)
      replayLights(g)
      assert.ok(!g.reading && !g.fx.lit && g.explore.ending)
      tick(12.2)
      assert.ok(g.finalRead && g.reading && g.fx.lit)
      g.explore.finish(false)
      tick(0.3)
      assert.ok(!g.reading && !g.explore.ending && !g.explore.framing && g.fx.lit)
      assert.equal(g.player.view, id)
      assert.equal(g.explore.earned.size, assist ? 0 : 7)
    }
  })
}

test('A movement cancels framing without cancelling the illumination', () => {
  const { g, camera, tick } = run(0.5, false)
  g.explore.skip = true
  g.trip = 7
  g.fx.action(10)
  g.feet.velocity.set(1, 0, 0)
  g.explore.frame(camera)
  assert.ok(!g.explore.framing && g.explore.ending)
  tick(4.3)
  assert.ok(g.fx.lit)
})

test('Skipped tour replays the full finale twice with no new rewards or early letter', () => {
  const { g, tick } = run(0.5, false, 'kingdom')
  assert.deepEqual(g.mix, [0.75, 0.12, 0.4])
  for (let n = 0; n < 32 && !g.reading; n++) g.santa.skip()
  const saved = [...g.explore.earned], collected = [...g.kingdom.fragments], song = g.wish.song
  for (let i = 0; i < 2; i++) {
    assert.ok(g.reading && g.finalRead)
    replayLights(g)
    assert.equal(g.trip, 162.8)
    assert.ok(sparks.every(s => g.kingdom.hasLight(s)))
    tick(3.1)
    assert.ok(Math.abs(finaleAge(g) + 0.1) < 0.04 && !g.fx.lit)
    assert.ok(g.eve.windows.every(v => v > 0.9))
    g.paused = true
    const frozen = finaleAge(g)
    tick(0.5)
    assert.deepEqual(finaleAge(g), frozen)
    g.paused = false
    tick(4.5)
    assert.ok(g.fx.lit && Math.abs(finaleAge(g) - 4.4) < 0.04 && !g.reading)
    tick(7.9)
    assert.equal(g.kingdom.progress, 391)
    assert.ok(g.reading && g.finalRead)
    assert.deepEqual([...g.explore.earned], saved)
    assert.deepEqual([...g.kingdom.fragments], collected)
    assert.equal(g.wish.song, song)
  }
  g.explore.finish(true)
  replayLights(g)
  assert.equal(g.mode, 'globe')
  assert.equal(g.sceneSong, 'winter')
})

test('Music cues follow the seven lights once, tolerate idle frames and release the backing track', () => {
  const score = new FinaleMusic()
  const notes = [], levels = []
  const context = { currentTime: 0, createGain() { return { context, connect() {}, gain: { setTargetAtTime() {} } } } }
  const duck = { context, gain: { cancelScheduledValues() {}, setTargetAtTime(v) { levels.push(v) } } }
  const sound = { tone() {}, vowel() {}, celesta(out, time, pitch) { notes.push([time, pitch]) } }
  function step(t) {
    context.currentTime = t + 4
    score.play(t, { context }, duck, sound, x => x)
  }
  for (let i = -95; i < 111; i++) { step(i/30); step(i/30) }
  assert.deepEqual(notes.map(n => n[1]), [0, 2, 4, 7, 9, 11, 14])
  notes.forEach(([t], i) => assert.ok(glint(t - 4, i) > 0.99))
  score.stop(duck)
  assert.equal(levels.at(-1), 1)
  assert.ok(!score.active)
  step(8.4)
  assert.equal(notes.length, 7)
  score.stop(duck)
})
