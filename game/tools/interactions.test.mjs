import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Game } from '../src/game.ts'
import { V, ground, chimes, mug, lever, bell } from '../src/layout.ts'
import { views } from '../src/traveler.ts'
import { spots, railRadius, trackPoint } from '../src/excursions.ts'
import { districts, site, venues } from '../src/kingdom.ts'
import { doors, doorstep } from '../src/paths.ts'
import { gems, bob } from '../src/treasures.ts'
import { residents } from '../src/neighbours.ts'
import { games } from '../src/activities.ts'

function setup(aspect = 375 / 640, webgl = true) {
  const g = new Game('')
  const c = new PerspectiveCamera(65, aspect, 0.035, 230)
  g.start('walk', true)
  g.trip = 14
  g.time = 19
  g.reduced = true
  g.webgl = webgl
  function stand(x, z, p) {
    const f = g.feet
    f.eye.set(x, ground(x, z) + 1.65, z)
    f.yaw = Math.atan2(x - p.x, z - p.z)
    f.pitch = Math.atan2(p.y - f.eye.y, Math.hypot(x - p.x, z - p.z))
  }
  function view(i, spin = 0, zoom = 1) {
    g.player.switch(g, i)
    g.player.spin = spin
    g.player.zoom = zoom
    g.step(0, c, aspect)
    assert.equal(g.player.view, i)
  }
  function tap(p, fire = false) {
    const q = p.clone().project(c)
    if (q.z < 0 || q.z >= 1 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) return null
    return g.fx.pick(c, q.x, q.y, fire)
  }
  const interact = (fire = true) => g.fx.pick(c, 0, 0, fire, true)
  function verify(p, label) {
    for (const i of views.keys()) {
      const name = views[i] + ' · ' + label
      view(i)
      assert.equal(g.hint, label, name)
      assert.equal(interact(false), label, name)
      // Turn the selfie lens around for a direct tap as well.
      if (i === 3) view(i, Math.PI)
      assert.equal(tap(p), label, name + ' tap')
    }
  }
  return { g, c, stand, view, tap, interact, verify }
}

for (const [aspect, webgl] of [[375 / 640, true], [844 / 390, false]]) {
  const mode = webgl ? 'portrait 3D' : 'landscape illustrated'
  test(mode + ' · ring from the bridge landing and replay without restarting Santa', () => {
    const { g, view, tap, interact } = setup(aspect, webgl)
    g.visit.go('bridge')
    const p = webgl ? V(11.3, 2.8, -4.8) : bell
    const sounds = []
    g.audio.cue = name => sounds.push(name)
    for (const i of views.keys()) {
      g.time += 1
      view(i)
      assert.equal(g.hint, 'Ring the bell')
      assert.equal(interact(), g.hint)
      assert.equal(g.fx.swingAt, g.time)
      assert.equal(g.fx.bell, 20)
      assert.equal(g.flight, i / 12)
      assert.equal(g.fx.thrown, -100)
      assert.ok(g.fx.struck.every(t => t < 0))
      if (i === 3) view(i, Math.PI)
      for (const h of [2.37, 2.8, 3.16]) {
        const point = p.clone().setY(h)
        assert.equal(tap(point), 'Ring the bell', views[i] + ' height ' + h)
      }
    }
    assert.deepEqual(sounds, ['bridge', 'bell', 'bell', 'bell'])
    g.time += 14
    view(2, 0.41, 0.68)
    assert.equal(interact(), 'Ring the bell')
    assert.equal(g.flight, 0)
  })
  test(mode + ' · all doors, outdoor treasures, ride entrances and districts', () => {
    const { g, stand, verify } = setup(aspect, webgl)
    for (const d of doors()) {
      const { x, z } = doorstep(d, 1.51)
      const p = d.p.clone().setY(1.14)
      stand(x, z, p)
      verify(p, 'Enter ' + d.title)
    }
    for (const d of gems) {
      const p = d.p.clone().setY(bob(g.time, d.egg))
      stand(p.x, p.z + 1.6, p)
      verify(p, 'Collect ' + d.title)
    }
    for (const [id, x, z] of [['train', 0.03, 22.87], ['factory', 1.57, 17], ['sky', -2.79, -7.81]]) {
      stand(x, z, spots[id].at)
      verify(spots[id].at, spots[id].name)
    }
    for (const id of districts) {
      const s = site(id)
      const side = id === 'sled' ? 1.7 : id === 'cable' ? -1.7 : 0
      const p = s.point(side, 1.7, 2)
      const { x, z } = s.point(side, 0, 6.6)
      stand(x, z, p)
      verify(p, 'Visit ' + venues[id][1])
    }
  })
  test(mode + ' · each ice chime, mug, lever, delivered letter and hosts', () => {
    const { g, stand, verify, view, tap } = setup(aspect, webgl)
    for (const [i, p] of chimes.entries()) {
      stand(10.4, p.z, p)
      verify(p, 'Play ice chime')
      view(1)
      assert.equal(tap(p.clone().setY(0.39 + i * 0.128), true), 'Play ice chime')
      assert.equal(g.fx.struck[i], g.time)
      g.time += 1
    }
    stand(-3.68, 5.85, mug)
    verify(mug, 'Sip hot cocoa')
    stand(0, 4.7, lever)
    verify(lever, 'The seven stars')
    g.explore.skip = true
    verify(lever, 'Light the star')
    g.kingdom.sent = true
    const letter = V(1.49, 1.14, 1.54)
    stand(1.5, 5.8, letter)
    verify(letter, 'Open your letter')
    for (const [id, p, x, z] of [
      ['bakery', V(-3.65, 1.1, 13), -1, 13],
      ['factory', V(3.61, 1, 18), 1, 18],
      ['duel', V(2.4, 0.76, 11.8), 0, 11.8],
      ['skate', V(14, 1, 4), 11, 4],
      ['cocoa', V(-5.8, 1.55, 6), -3.5, 6],
    ]) {
      stand(x, z, p)
      verify(p, 'Talk to ' + games[id].host)
    }
  })
}

test('a direct tap and the action prompt select the same neighbour in every view', () => {
  const { g, stand, verify } = setup()
  const p = V(0.7, 1.044, 12)
  // Stay inside the town square, where the outer patrols don't move our fixture.
  stand(0.7, 14.4, p)
  for (const [key, person] of Object.entries(residents)) {
    g.people.clear()
    g.people.place(key, p.x, 0, p.z, 1.8, g.time)
    verify(p, 'Talk to ' + person.name)
  }
})
test('the camera cannot extend reach or let the player reach through a wall', () => {
  const { g, c, stand, tap } = setup()
  const p = spots.train.at
  stand(0, 14, p)
  c.position.copy(p).add(V(0, 0, -1))
  c.lookAt(p)
  c.updateMatrixWorld()
  assert.notEqual(tap(p, true), spots.train.name)
  assert.equal(g.visit.active, '')
  // A lamp stands on the line between the traveller and this neighbour.
  stand(3, 16.8, V(3, 1.1, 12.8))
  g.people.place('rory', 3, 0, 12.8, 1.8, g.time)
  c.position.set(2, 1.65, 13)
  c.lookAt(3, 1.044, 12.8)
  c.updateMatrixWorld()
  assert.notEqual(tap(V(3, 1.044, 12.8), true), 'Talk to Rory')
  assert.equal(g.chat, null)
})
test('tap the passing engine from a pulled-back camera, keep empty taps separate from the prompt', () => {
  const { g, c, stand, view, tap } = setup()
  const p = trackPoint(g.visit.train, railRadius, 1.37)
  stand(0, 20, p)
  view(2, 0, 0.68)
  assert.ok(c.position.distanceTo(p) > 9)
  assert.equal(tap(p, true), spots.train.name)
  assert.equal(g.visit.active, 'train')
  g.visit.go('exit')
  g.visit.go('bridge')
  view(1)
  assert.equal(g.hint, 'Ring the bell')
  assert.equal(g.fx.pick(c, -0.95, 0.98, true), '')
  assert.equal(g.fx.bell, -100)
})

test('all ten indoor actions can be aimed at in every house', () => {
  const { g, c } = setup()
  const positions = {
    desk: [-0.4, 1.65, 0.4], talk: [-2.9, 1.65, -0.56], books: [-2.98, 1.65, -2],
    drawer: [-2.5, 1.65, 0.4], chair: [-2.6, 1.65, 2.92], fire: [0.2, 1.65, -3.51],
    gift: [2.44, 1.65, -2.6], loft: [-0.9, 4.85, -2.5], passage: [-2.84, 4.85, -3.34],
    exit: [0, 1.65, 4.12],
  }
  for (const d of doors()) {
    g.explore.enter(d)
    for (const o of g.explore.objects()) {
      g.feet.eye.set(...positions[o.id])
      assert.ok(g.explore.move(g.feet.eye.x, g.feet.eye.z))
      c.position.copy(g.feet.eye)
      c.lookAt(o.p)
      c.updateMatrixWorld()
      assert.equal(g.fx.pick(c, 0, 0), o.label, d.title + ' · ' + o.id)
    }
    g.fx.pick(c, 0, 0, true, true)
    assert.equal(g.explore.room, undefined)
  }
})
test('rotating and zooming a personal lens preserves the bell prompt and projected taps', () => {
  for (const webgl of [true, false]) {
    const { g, c, tap } = setup(375 / 640, webgl)
    g.visit.go('bridge')
    const p = webgl ? V(11.3, 2.78, -4.8) : bell.clone().setY(2.7)
    for (const i of [1, 2, 3]) {
      for (const zoom of [0.68, 1, 2.65]) {
        for (const tilt of [-0.58, 0, 0.34]) {
          let visible = 0
          for (let angle = 0; angle < 24; angle++) {
            g.player.switch(g, i)
            g.player.zoom = zoom
            g.player.spin = angle * Math.PI / 12
            g.player.tilt = tilt
            g.step(0, c, c.aspect)
            assert.equal(g.hint, 'Ring the bell')
            const hit = tap(p)
            if (hit === null) continue
            visible++
            assert.equal(hit, 'Ring the bell')
          }
          if (tilt === 0 && zoom === 1) assert.ok(visible > 0)
        }
      }
    }
  }
})

test('turning in Orbit and walking onto the bridge updates the action without rotating the camera', () => {
  for (const webgl of [true, false]) {
    const aspect = webgl ? 375 / 640 : 844 / 390
    const { g, c, interact, tap } = setup(aspect, webgl)
    const f = g.feet
    // Before the turn the traveller was looking towards the last ice chime.
    const towardBell = -0.42
    f.eye.set(10.38 + 3.05 * Math.sin(towardBell), 1.65, -2.63 + 3.05 * Math.cos(towardBell))
    f.yaw = 2.56
    f.pitch = -0.08
    g.player.switch(g, 2)
    g.player.drag((f.yaw - towardBell) / 1.75, 0)
    g.step(0, c, aspect)
    const heading = c.getWorldDirection(V())
    if (webgl) f.stick.set(0, -1)
    else f.keys.add('KeyW')
    for (let i = 0; i < 60; i++) g.step(1 / 60, c, aspect)
    f.keys.clear()
    f.stick.set(0, 0)
    for (let i = 0; i < 40; i++) g.step(1 / 60, c, aspect)
    assert.ok(Math.abs(f.eye.z + 2.63) < 0.01)
    assert.ok(Math.abs(f.eye.x - 10.38) < 0.01)
    assert.ok(c.getWorldDirection(V()).distanceTo(heading) < 0.001)
    assert.ok(Math.cos(f.yaw - towardBell) > 0.999)
    assert.ok(Math.cos(f.yaw + Math.PI - g.player.heading) > 0.999)
    assert.equal(tap(webgl ? V(11.3, 2.8, -4.8) : bell), 'Ring the bell')
    assert.equal(g.hint, 'Ring the bell')
    const chimesBefore = [...g.fx.struck]
    assert.equal(interact(), g.hint)
    assert.equal(g.fx.swingAt, g.time)
    assert.deepEqual([...g.fx.struck], chimesBefore)
    g.player.drag(Math.PI / 1.75, 0)
    g.player.magnify(2)
    g.step(0, c, aspect)
    assert.equal(g.hint, 'Ring the bell')
    for (const mode of [3, 1, 0]) {
      g.player.switch(g, mode)
      g.step(0, c, aspect)
      assert.equal(g.hint, 'Ring the bell', views[mode])
      assert.equal(interact(false), g.hint)
    }
  }
})

test('in Orbit and Selfie a distant chime cannot take the bridge action when looking back', () => {
  for (const webgl of [true, false]) {
    const { g, view, tap, interact } = setup(375 / 640, webgl)
    g.visit.go('bridge')
    const target = webgl ? V(11.3, 2.8, -4.8) : bell
    for (let i = 0; i < 36; i++) {
      const yaw = i * Math.PI / 18
      g.feet.yaw = yaw
      g.feet.pitch = -0.08
      for (const mode of [2, 3]) {
        view(mode, -yaw - (mode === 3 ? Math.PI : 0))
        assert.equal(g.hint, 'Ring the bell')
        assert.equal(interact(false), g.hint)
        assert.equal(tap(target), g.hint)
      }
    }
    // Deliberate aim in Follow must still reach that chime.
    g.feet.yaw = 2.56
    view(1)
    assert.equal(g.hint, 'Play ice chime')
    assert.equal(interact(), g.hint)
    assert.equal(g.fx.struck[7], g.time)
  }
})
