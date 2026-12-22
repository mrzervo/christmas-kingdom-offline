import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.ts'
import { PerspectiveCamera } from 'three'
import { districts, journey, site, total } from '../src/kingdom.ts'
import { V, walkable } from '../src/layout.ts'
const play = (mode = 'kingdom', aspect = 390 / 844) => {
  const g = new Game('?to=Holly&from=Sam'),
    camera = new PerspectiveCamera(70, aspect, 0.035, 720)
  const k = g.kingdom,
    v = g.visit
  g.start(mode, true)
  const step = (dt) => g.step(dt, camera, aspect)
  const advance = (seconds) => {
    while (seconds > 1e-8) {
      const dt = Math.min(0.05, seconds)
      step(dt)
      seconds -= dt
    }
  }
  const go = (id) => {
    v.go(id)
    advance(0.4)
  }
  return { g, k, v, advance, step, go, camera }
}
test('Complete automatic kingdom tour, every block, full orchestra, all rings, greeting and mantel', () => {
  const { g, k, v, camera, step } = play(),
    blocks = new Set(),
    cast = new Set()
  let time = 0
  while (!g.reading && time < total + 3) {
    const dt = [0.018, 0.053, 0.047, 0.068][Math.floor(time * 15) % 4]
    step(dt)
    time += dt
    if (k.selected) blocks.add(k.id)
    if (g.santa.dialogue.current) cast.add(g.santa.dialogue.current.by)
    assert.ok(camera.position.toArray().every(Number.isFinite))
    if (g.trip > 3.05 && !v.outside)
      assert.ok(camera.position.distanceTo(V(0, 16, 0)) < 56, 'camera inside ' + time + ' ' + k.id)
  }
  assert.deepEqual(
    [...blocks],
    journey.map((r) => r.id),
  )
  assert.equal(cast.size, 7)
  assert.ok(Math.abs(time - total) < 1.5, 'duration ' + time)
  assert.equal(k.rings, 6)
  assert.equal(g.audio.layers, 255)
  assert.ok(g.fx.lit && g.finalRead && g.reading && g.auto)
  const parcel = g.santa.parcel
  assert.ok(parcel)
  assert.equal(v.deliveries, 5)
  g.closeLetter()
  assert.ok(k.ending && g.mode === 'globe')
  assert.deepEqual(k.keepsake, parcel)
})
test('The map, every exit and every action are usable on foot', () => {
  const { g, k, v, go, advance, step, camera } = play('walk')
  for (const id of districts) {
    go(id)
    assert.equal(v.active, 'outing')
    assert.equal(k.id, id)
    advance(0.8)
    for (let i = 0; i < 3; i++) {
      k.action(i)
      advance(0.4)
      if (g.panel) g.drawer('')
      if (k.id !== id || !k.selected) go(id)
    }
    go('exit')
    assert.equal(v.active, '')
    const { x, z } = g.feet.eye
    assert.ok(walkable(x, z), 'land ' + id)
    step(0)
    assert.ok(g.fx.pick(camera, 0, 0), id + ' close enough on foot')
  }
})
test('All 24 stops can be skipped or interrupted and resumed from a detour', () => {
  const { g, k, v, advance, go, step } = play()
  const seen = []
  for (let i = 0; i < 24; i++) {
    advance(0.88)
    const id = k.selected ? k.id : g.santa.page
    seen.push(id)
    const p = g.feet.eye.clone(),
      elapsed = k.state.elapsed
    g.drawer('map')
    advance(0.6)
    assert.equal(k.state.elapsed, elapsed)
    g.drawer('')
    g.takeOver()
    step(0)
    assert.ok(g.feet.eye.distanceTo(p) < 0.07, 'handoff ' + id)
    if (k.selected) {
      go('post')
      advance(0.5)
      g.santa.resume()
      step(0)
      assert.equal(k.id, id)
      assert.equal(k.state.elapsed, elapsed)
    } else g.santa.resume()
    g.santa.skip()
    step(0.02)
  }
  assert.equal(new Set(seen).size, 24, seen.join(','))
  assert.ok(g.reading)
})
test('Free play responds to the right notes, fishing, stamps, skating, steering, toys and camera control', () => {
  const { k, go, g, advance, camera } = play('walk')
  go('caves')
  ;[0, 2, 1].forEach((i) => k.action(i))
  assert.ok(k.crystal)
  go('dome')
  k.action(0, 0.2, 0.27)
  assert.deepEqual(k.stars, [{ x: 0.2, y: 0.27 }])
  go('lake')
  k.action(2)
  advance(2.04)
  k.action(2)
  assert.equal(k.state.fish, 1)
  go('post')
  k.action(0)
  k.action(2)
  assert.ok(k.sent)
  go('midway')
  k.action(k.target)
  assert.ok(k.baubles)
  go('stable')
  k.action(2)
  k.action(0)
  assert.equal(k.fed[1], 1)
  k.zoom()
  advance(0.05)
  const p = camera.position.clone()
  k.azimuth += 1
  advance(0.1)
  assert.ok(p.distanceTo(camera.position) > 100)
  k.zoom()
  k.shake()
  advance(0.5)
  assert.ok(k.storm > 0.6)
  advance(5)
  assert.equal(k.storm, 0)
  go('sky')
  k.steer(-1)
  advance(8.25)
  assert.equal(k.rings, 1)
})
test('A reduced motion tour with repeated changes of activity rejoins and completes', () => {
  const { k, g, advance, go } = play('kingdom', 844 / 390)
  g.reduced = true
  advance(74)
  g.takeOver()
  go('lake')
  go('cottage')
  g.santa.resume()
  assert.equal(k.id, 'belt')
  advance(334)
  assert.ok(g.finalRead)
})
