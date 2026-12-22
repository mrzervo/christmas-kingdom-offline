import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Game } from '../src/game.ts'
import { walkable, tau } from '../src/layout.ts'
import { duration, activityAt, railAngle, stops, walkingEye, guidePose } from '../src/santaTour.ts'

function playback(reduced = false) {
  const g = new Game('?to=June&song=wish'),
    v = g.visit,
    s = g.santa,
    c = new PerspectiveCamera()
  g.reduced = reduced
  g.start('tour', true)
  const tick = (dt) => {
    // Include the variable frame lengths of a phone at low power.
    const ds = [0.014, 0.067, 0.028, 0.051]
    let i = 0
    while (dt > 1e-9) {
      const delta = Math.min(ds[i++ % 4], dt)
      g.step(delta, c, 0.46)
      dt -= delta
    }
  }
  return { g, v, s, tick, c }
}
test('Santa leads an uninterrupted circuit and his parcel is the first delivery', () => {
  const { g, v, s, tick } = playback()
  const original = { toy: 2, paint: 1 }
  v.presents.push(original)
  tick(4)
  assert.ok(s.host.wave > 0.8)
  tick(10)
  assert.equal(v.active, 'factory')
  const first = v.toy
  tick(4)
  assert.equal(first, 1)
  assert.equal(v.paint, 2)
  tick(6)
  assert.deepEqual(s.parcel, { toy: 1, paint: 2 })
  assert.equal(v.presents[1], s.parcel)
  tick(5)
  assert.ok(s.host)
  tick(3.05)
  assert.equal(v.active, 'train')
  const angles = [],
    views = new Set()
  for (let i = 0; i < 299; i++) {
    tick(0.1)
    angles.push(v.train)
    views.add(v.view)
  }
  assert.ok(angles[0] < 0.02 && angles.at(-1) > tau - 0.02)
  assert.ok(angles.every((a, i) => i === 0 || a >= angles[i - 1]))
  assert.equal(views.size, 4)
  tick(18)
  assert.ok(g.time - g.fx.mug < 1)
  tick(23.55)
  assert.ok(g.flight > 0)
  tick(11)
  assert.equal(v.active, 'sky')
  tick(9)
  assert.equal(v.parcels[0].toy, 1)
  assert.equal(v.parcels[0].color, 2)
  tick(31.4)
  assert.equal(v.deliveries, 5)
  assert.deepEqual(v.presents, [original])
  tick(23.9)
  assert.ok(g.reading && g.auto && g.fx.lit)
  assert.equal(g.trip, duration)
})
test('Any walkable handover frame is clear of collision solids, including the exit from the flight', () => {
  for (let i = 0; i <= duration * 100; i++) {
    const t = i / 100
    if (activityAt(t)) continue
    const p = walkingEye(t),
      h = guidePose(t, p)
    assert.ok(walkable(p.x, p.z), 'walking eye at ' + t)
    assert.ok(p.distanceTo(h.p) > 1.45)
  }
  assert.ok(Math.abs(railAngle(30) - tau) < 1e-12)
})
test('Immediate control and rejoin preserve the actual ride, including camera and toy motion', () => {
  for (const second of [
    4.55, 12.23, 16.4, 21.3, 28.62, 34.78, 39.87, 49.62, 54.3, 66.3, 80.4, 93.7, 102.2, 114.23, 119.84,
    126.72, 134.3, 139.38, 144.13, 156.87, 167.56,
  ]) {
    const { g, v, s, c, tick } = playback()
    tick(second)
    const xyz = c.position.clone(),
      rot = c.quaternion.clone(),
      time = v.elapsed,
      active = v.active,
      cam = v.view
    g.takeOver(c)
    g.step(0, c, 0.46)
    assert.equal(g.mode, 'walk')
    assert.equal(v.active, active)
    assert.ok(c.position.distanceTo(xyz) < 0.00001, 'eye on handover ' + second)
    assert.ok(c.quaternion.angleTo(rot) < 0.00001, 'gaze on handover ' + second)
    assert.ok(s.saved)
    assert.equal(v.view, cam)
    tick(0.29)
    if (active) assert.ok(v.elapsed > time)
    const eye = c.position.clone()
    s.resume()
    g.step(0, c, 0.46)
    assert.equal(g.mode, 'tour')
    assert.equal(s.saved, null)
    assert.equal(v.active, active)
    assert.ok(c.position.distanceTo(eye) < 0.003, 'eye on rejoin ' + second)
  }
})
test('Your own factory choice survives a pause, greeting, takeover and automatic wrapping', () => {
  const { g, v, tick, s, c } = playback()
  tick(14.5)
  g.takeOver(c)
  v.choose(2, 1)
  tick(4)
  g.greet()
  tick(8)
  g.closeLetter()
  s.resume()
  tick(8.8)
  assert.deepEqual(v.presents, [{ toy: 2, paint: 1 }])
  assert.equal(v.active, 'factory')
  g.paused = true
  const before = g.trip
  tick(3)
  assert.equal(g.trip, before)
  g.paused = false
  g.drawer('map')
  tick(2)
  assert.equal(g.trip, before)
  g.drawer('')
  tick(3.2)
  assert.equal(s.page, 2)
})
test('Side trips restore the bookmarked location, and leaving a ride advances to the next walking stop', () => {
  const { g, v, tick, s } = playback()
  tick(71.56)
  const p = g.feet.eye.clone()
  v.go('factory')
  tick(1)
  assert.equal(v.active, 'factory')
  v.choose(0, 3)
  v.pack()
  tick(3)
  s.resume()
  g.step(0, new PerspectiveCamera(), 0.5)
  assert.equal(v.active, '')
  assert.ok(g.feet.eye.distanceTo(p) < 0.0001)
  assert.deepEqual(v.presents.at(-1), { toy: 0, paint: 3 })
  tick(47)
  assert.equal(v.active, 'sky')
  g.takeOver()
  v.go('exit')
  tick(0.49)
  assert.equal(g.mode, 'walk')
  assert.equal(v.active, '')
  s.resume()
  tick(0.3)
  assert.equal(g.mode, 'tour')
  assert.equal(s.page, 8)
  assert.ok(g.trip >= 155 && g.trip < 156)
})
test('The map, pause and optional greeting stop both the shot clock and physics on every vehicle', () => {
  for (const second of [21.68, 44.86, 126.18]) {
    const { g, v, tick, s } = playback()
    tick(second)
    const state = () => [
      v.craftTime,
      v.train,
      v.elapsed,
      v.view,
      s.page,
      g.time,
      g.trip,
      v.deliveries,
      v.presents.length,
    ]
    const prev = state()
    g.drawer('map')
    tick(3)
    g.drawer('')
    g.paused = true
    tick(2.4)
    g.paused = false
    g.greet()
    tick(2)
    g.closeLetter()
    assert.deepEqual(state(), prev)
  }
})
test('Skipping stops and reduced motion do not strand the player inside a ride', () => {
  const { g, v, s, tick } = playback(true)
  for (let i = 1; i < stops.length; i++) {
    s.skip()
    tick(0.2)
    assert.equal(s.page, i)
    assert.equal(v.active, activityAt(stops[i][0]))
    assert.equal(s.veil, 0)
    assert.equal(v.view, 0)
  }
  s.skip()
  assert.ok(g.reading)
  g.closeLetter()
  assert.ok(g.mode === 'walk' && !s.saved)
  g.home()
  assert.equal(g.mode, 'globe')
})

test('Long detours return to the cocoa, reindeer and lighting cues on Santa’s clock', () => {
  for (const [second, fx, at] of [
    [81.7, 'mug', 79.9],
    [106.7, 'bell', 101.2],
    [167.12, 'finale', 166],
    [170.57, 'finale', 166],
  ]) {
    const { g, s, tick } = playback()
    tick(second)
    g.takeOver()
    tick(21)
    assert.equal(g.reading, false)
    s.resume()
    tick(0.05)
    assert.ok(Math.abs(g.time - g.fx[fx] - (second + 0.05 - at)) < 0.00001, fx)
    if (fx === 'bell') assert.ok(g.flight > 0.4 && g.flight < 0.6)
    if (fx === 'finale') {
      assert.equal(g.fx.lit, second > 170)
      tick(178 - second)
      assert.ok(g.fx.lit && g.auto && g.reading)
    }
  }
})
test('Santa stays in the carriage and a late custom toy gets wrapped just once', () => {
  const { g, v, s, tick } = playback()
  tick(24.01)
  g.takeOver()
  v.choose(2, 3)
  s.resume()
  tick(15.8)
  assert.deepEqual(v.presents, [
    { toy: 1, paint: 2 },
    { toy: 2, paint: 3 },
  ])
  assert.equal(s.parcel, v.presents[1])
  assert.equal(v.active, 'train')
  const p = s.host.p.clone()
  g.takeOver()
  assert.ok(p.distanceTo(s.host.p) < 1e-9)
  tick(2)
  assert.ok(s.host.p.distanceTo(p) > 1)
})
