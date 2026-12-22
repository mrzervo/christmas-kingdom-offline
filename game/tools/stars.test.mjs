import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.ts'
import { doors, findTrail, stations, routes, residentsAt } from '../src/paths.ts'
import { walkable } from '../src/layout.ts'
import { PerspectiveCamera } from 'three'
import { ids } from '../src/activities.ts'

import { furnish } from '../src/lodge.ts'
import { closeGame } from '../src/challenges.ts'
function start(mode = 'walk') {
  const g = new Game(''),
    c = new PerspectiveCamera()
  g.start(mode, true)
  if (mode === 'walk') g.trip = 5
  const tick = (n = 1) => {
    for (let j = 0; j < n * 30; j++) g.step(1 / 30, c, 0.46)
  }
  tick(0.1)
  return { g, c, tick, e: g.explore }
}
test('44 doors, 24 distinct stations and all travelling friends can be reached on foot from the gate', () => {
  const { g } = start()
  const stops = stations()
  assert.equal(stops.length, 24)
  assert.equal(doors().length, 44)
  assert.equal(new Set(stops.map((s) => s.p.toArray().join(','))).size, 24)
  for (const l of [...doors(), ...stops, ...residentsAt(0)]) {
    const path = findTrail(g.feet.eye, l)
    assert.ok(path.length, l.title)
    assert.ok(path.at(-1).distanceTo(l.p) < 1.94, l.title)
    path.forEach((p, i) => {
      assert.ok(walkable(p.x, p.z), l.title)
      if (i) assert.ok(p.distanceTo(path[i - 1]) < 0.7)
    })
    if (l.house !== undefined) assert.ok(furnish(l).length > 450)
  }
})
test('Each map launch arrives at its own playable station, including all three piers', () => {
  for (const l of stations()) {
    const { g, tick, e } = start()
    e.guide(l, true)
    tick(0.85)
    assert.equal(g.round?.id, l.game, l.title)
  }
})
test('Quest can be bypassed without minting stars or recording a false win', () => {
  const { g, tick, e } = start()
  g.fx.action(10)
  assert.ok(e.dialog && !g.fx.lit)
  tick(4)
  assert.ok(!g.fx.lit)
  e.help()
  tick(0.8)
  assert.ok(!e.dialog && e.unlocked)
  g.fx.action(10)
  tick(12.2)
  assert.ok(g.reading && g.fx.lit)
  assert.equal(e.earned.size, 0)
  assert.equal(g.passport.count, 0)
  e.finish(false)
  assert.ok(!g.reading && g.fx.lit && g.mode === 'walk' && g.controlling)
  tick(5)
  assert.ok(!g.reading)
})
test('Alternate achievements unlock the switch and keep the letter as a decision point', () => {
  for (let variant = 0; variant < 3; variant++) {
    const { g, tick, e } = start()
    routes.forEach((r, i) => {
      e.win(r[variant])
      e.win(r[variant])
      assert.equal(e.earned.size, i + 1)
    })
    assert.equal(e.unlocked, true)
    g.fx.action(10)
    tick(13)
    assert.ok(g.reading && g.finalRead)
    e.finish(true)
    assert.ok(g.kingdom.ending && g.fx.lit && g.mode === 'globe')
    g.start('walk', true)
    assert.equal(e.earned.size, 7)
  }
  assert.deepEqual([...new Set(routes.flat())].sort(), ids.filter((id) => id !== 'tree').sort())
})
test('Every house has a walkable exit, a loft, a host and a connected passage', () => {
  const { g, e, tick } = start()
  for (const l of doors()) {
    e.guide(l, true)
    tick(0.1)
    assert.equal(e.room, l)
    e.interact('talk')
    assert.equal(g.chat?.id, l.game)
    closeGame(g)
    e.interact('drawer')
    assert.ok(e.drawer)
    e.interact('loft')
    assert.ok(e.treasures.has(l.key))
    e.interact('passage')
    e.interact('passage')
    assert.notEqual(e.room, l)
    e.leave()
    assert.ok(!e.room && walkable(g.feet.eye.x, g.feet.eye.z))
  }
})
test('Physical staircase can be climbed, crossed, descended and left without falling', () => {
  const { g, e, tick } = start()
  e.guide(doors()[0], true)
  g.feet.eye.set(0, 1.65, 4.25)
  g.feet.yaw = 0
  const step = (x, z, seconds) => {
    g.feet.stick.set(x, z)
    tick(seconds)
    g.feet.release()
  }
  step(1, 0, 1.48)
  step(0, -1, 2.65)
  step(-1, 0, 1.42)
  assert.ok(g.feet.eye.y > 4.8 && g.feet.eye.x < 1)
  step(1, 0, 1.42)
  step(0, 1, 2.65)
  step(-1, 0, 1.43)
  assert.ok(Math.abs(g.feet.eye.y - 1.65) < 0.05 && Math.abs(g.feet.eye.x) < 0.5)
})
test('Both guided tours reach the letter without quest input, both exits keep the light', () => {
  for (const mode of ['tour', 'kingdom'])
    for (const leave of [false, true]) {
      const { e, g, tick } = start(mode)
      tick(mode === 'kingdom' ? 392 : 179)
      assert.ok(g.reading && g.finalRead && !e.dialog)
      assert.equal(e.earned.size, 0)
      e.finish(leave)
      tick(0.12)
      assert.equal(g.mode, leave ? 'globe' : 'walk')
      assert.ok(g.fx.lit && !g.reading)
    }
})
test('Call off a walking route or leave a house to resume the same guided tour', () => {
  const { g, e, tick } = start('kingdom')
  tick(48)
  const trip = g.trip
  e.guide(doors()[4], true)
  assert.ok(e.room && g.santa.saved)
  g.santa.resume()
  tick(0.08)
  assert.ok(!e.room && g.mode === 'tour' && Math.abs(g.trip - trip) < 0.16)
})
test('Tabletop orbit allows a high view, focus and smooth return', () => {
  const { g, c, tick } = start()
  g.home()
  tick(0.1)
  const first = c.position.clone()
  g.glass.drag(g, -120, -330, 200, 340)
  g.glass.focus(0.3, -0.24)
  tick(0.2)
  assert.ok(c.position.y > first.y * 3 && c.fov < 34)
  g.glass.recenter()
  tick(0.55)
  assert.ok(c.position.distanceTo(first) < 0.001)
})
test('A saved passport carries earlier wins into the quest without crediting sightseeing', () => {
  const { g, e } = start()
  g.passport.data.seen.push('train', 'sky')
  g.passport.data.wins.post = 1
  e.restoreWins()
  assert.deepEqual([...e.earned], ['Kindness'])
})
test('Manual finale frames the gold lettering in phone portrait and landscape', () => {
  for (const aspect of [390 / 844, 844 / 390]) {
    const { g, c, e } = start()
    g.feet.eye.set(0, 1.65, 3.15)
    g.feet.pitch = -0.4
    e.skip = true
    g.fx.action(10)
    for (let i = 0; i < 288; i++) g.step(1 / 30, c, aspect)
    for (const x of [-6.5, 6.5]) {
      const p = g.feet.eye.clone().set(x, 21.76, -2.68).project(c)
      assert.ok(Math.abs(p.x) < 0.96 && Math.abs(p.y) < 0.95)
    }
  }
})
