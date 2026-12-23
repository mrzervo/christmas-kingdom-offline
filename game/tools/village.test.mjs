import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { walkable, ground, V, blocked } from '../src/layout.ts'
import { Game } from '../src/game.ts'
import { targets } from '../src/interactions.ts'
import { ride, lookAt } from '../src/tour.ts'
import { scores } from '../src/score.ts'
test('entire route and slope clearance at 100 samples/s', () => {
  let max = 0
  for (let j = 0; j <= 8500; j++) {
    const p = ride(j / 100)
    assert.ok(walkable(p.x, p.z), 'blocked at ' + j / 100)
    assert.ok(Math.abs(p.y - ground(p.x, p.z) - 1.65) < 1e-6)
    if (j) max = Math.max(max, p.distanceTo(ride((j - 1) / 100)))
  }
  assert(max < 0.06)
  assert.equal(walkable(-7, 14), false)
  assert.equal(blocked(V(-2, 1, 14), V(-12, 1, 14)), true)
})
test('ordered tour, pause and finale with each arrangement', () => {
  for (const song of ['carol', 'wish', 'silent', 'winter']) {
    const g = new Game('?song=' + song),
      cam = new PerspectiveCamera(),
      log = []
    g.audio.cue = (name, p, index) => log.push([name, index, g.trip])
    g.start('tour', true)
    for (let i = 0; i < 5460; i++) {
      if (i === 500) {
        g.paused = true
        const sec = g.trip
        g.step(0.16, cam, 1)
        assert.equal(g.trip, sec)
        g.paused = false
      }
      g.step(1 / 30, cam, 0.462)
    }
    assert(g.reading && g.fx.lit && g.auto)
    assert(Math.abs(g.trip - 178) < 0.04)
    assert.deepEqual(
      log.filter(([n, , t]) => n === 'chime' && t >= 89 && t < 96).map((a) => a[1]),
      [0, 1, 2, 3, 4, 5, 6, 7],
    )
    for (const cue of ['bell', 'paper', 'phrase', 'bridge', 'clink', 'sip', 'lever', 'fanfare'])
      assert.equal(log.filter((a) => a[0] === cue).length, 1, cue)
    for (const [name, count] of [
      ['door', 2],
      ['resolve', 2],
      ['throw', 5],
      ['steam', 3],
      ['echo', 2],
      ['boom', 4],
    ]) {
      assert.equal(log.filter((a) => a[0] === name).length, count, name)
    }
    assert.equal(log.filter((a) => a[0] === 'boom' && a[2] > 166).length, 3)
    assert.equal(g.visit.deliveries, 5)
    g.closeLetter()
    assert.equal(g.mode, 'walk')
    assert(g.fx.lit)
  }
})
test('all three loops have ranged scores and a melody on a common six-eighth clock', () => {
  for (const [key, s] of Object.entries(scores)) {
    if (key === 'winter') {
      assert.equal(s.bars.length, 16)
      assert(s.bars.flat().every(n => n.voice === 'box' && n.midi > 0 && n.at >= 0 && n.at < 6))
      continue
    }
    assert(s.bars.length >= 24)
    for (const n of s.bars.flat())
      assert(n.at >= 0 && n.at < 6 && n.midi < 128 && n.midi > 0 && n.duration > 0, key)
    for (const voice of ['glass', 'choir', 'bass', 'string'])
      assert(s.bars.flat().some((n) => n.voice === voice))
  }
})
test('tour takeover and optional letter keep position, gaze and mystery', () => {
  const g = new Game(''),
    c = new PerspectiveCamera()
  g.start('tour', true)
  for (let i = 0; i < 746; i++) g.step(0.1, c, 1.5)
  const p = c.position.clone(),
    q = c.quaternion.clone()
  g.takeOver(c)
  g.greet()
  g.closeLetter()
  g.step(0.025, c, 1.5)
  assert(c.position.distanceTo(p) < 0.004 && c.quaternion.angleTo(q) < 0.004)
  assert(!g.fx.lit)
  g.feet.keys.add('KeyW')
  for (let i = 0; i < 12; i++) g.step(0.05, c, 1.5)
  assert(c.position.distanceTo(p) > 0.1)
})
test('manual line-of-sight picks reach all targets, then resolve and replay', () => {
  const g = new Game(''),
    c = new PerspectiveCamera()
  g.start('walk', true)
  g.trip = 5
  g.explore.skip = true // This case covers Santa's assisted finale.
  targets.forEach((p, i) => {
    const e = g.feet.eye.copy(p)
    if (i === 8) e.x += 1.7
    else if (i === 10) e.z += 2
    else e.x += i === 9 ? -1.45 : 1.85
    e.y = 1.65 + ground(e.x, e.z)
    c.position.copy(e)
    c.lookAt(p)
    c.updateMatrixWorld()
    assert.ok(g.fx.pick(c, 0, 0, true), 'target ' + i)
    g.time += 0.5
  })
  for (let i = 0; i < 130; i++) g.step(0.1, c, 1.5)
  assert(g.fx.lit && g.reading)
  g.closeLetter()
  g.fx.action(10)
  assert(!g.fx.lit)
})
test('tree impacts leave a second shower, spent snowballs are pooled', () => {
  const g = new Game(''),
    c = new PerspectiveCamera()
  g.start('walk', true)
  g.trip = 14
  g.time = 14
  c.position.set(0, 1.65, 5.8)
  c.lookAt(0, 3.2, -3)
  c.updateMatrixWorld()
  g.fx.pick(c, 0, 0, true)
  assert(g.fx.shots.some((b) => b.life > 0))
  for (let i = 0; i < 120 && !g.fx.cursor; i++) {
    g.time += 0.01
    g.fx.update(0.01, c.position)
  }
  assert(g.fx.cursor >= 122)
  assert(!g.fx.shots.some((b) => b.life > 0))
})
test('close pass activates each chime once in reverse order', () => {
  const g = new Game(''),
    log = []
  g.start('walk', true)
  g.trip = 15
  g.time = 15
  g.audio.cue = (n, p, i) => {
    if (n === 'chime') log.push(i)
  }
  for (let i = 0; i <= 80; i++) {
    g.time += 0.05
    g.fx.update(0.05, V(9.7, 1.65, i / 10))
  }
  assert.deepEqual(log, [7, 6, 5, 4, 3, 2, 1, 0])
})
