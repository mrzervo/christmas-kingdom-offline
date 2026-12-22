import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Quaternion } from 'three'
import { Game } from '../src/game.ts'
import { begin, closeGame } from '../src/challenges.ts'
import { railFrame, benchTop, cabDeck } from '../src/rideMounts.ts'
import { hill } from '../src/kingdom.ts'
import { V } from '../src/layout.ts'

const close = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b)
function board(id, aspect = 390 / 844) {
  const g = new Game(''),
    c = new PerspectiveCamera()
  const run = (seconds) => {
    for (let i = 0; i < Math.round(seconds * 40); i++) g.step(0.025, c, aspect)
  }
  g.start('walk', true)
  g.trip = 15
  g.visit.go(id)
  run(1.1)
  assert.ok(!g.visit.pending)
  return { g, c, run }
}
function coordinates(g, index, p) {
  const frame = railFrame(g, g.kingdom.selected, index)
  return p.clone().sub(frame.base).applyQuaternion(new Quaternion().setFromEuler(frame.rotation).invert())
}
for (const id of ['train', 'alpine']) {
  test(id + ' cab, observation window and rider stay inside the moving car throughout a lap', () => {
    for (const aspect of [390 / 844, 844 / 390]) {
      const { g, c, run } = board(id, aspect)
      const v = g.visit
      const key = id === 'train' ? 'wren' : 'gil'
      for (let i = 0; i < 18; i++) {
        v.view = 0
        run(0.9)
        const cab = coordinates(g, 0, c.position)
        assert.ok(
          Math.abs(cab.x) < 0.616 && cab.z > -1.4 && cab.z < 0.35 && cab.y > cabDeck && cab.y < 3.03,
          JSON.stringify(cab),
        )
        const crew = g.social.guest
        assert.equal(crew?.key, key)
        const boots = coordinates(g, 0, crew.foot)
        close(boots.y, cabDeck)
        assert.ok(Math.abs(boots.x) < 0.7 && boots.z > -0.016 && boots.z < 0.51)
        assert.equal(g.player.visible, false)
        v.changeView()
        run(0.48)
        assert.ok(g.player.visible && g.player.seated)
        assert.equal(g.people.markers.length, 0)
        assert.ok(g.people.closeBy(g).includes(key))
        const feet = coordinates(g, 1, g.player.position)
        close(feet.z, -0.73)
        close(feet.y + 0.514, benchTop)
        close(g.player.seatPitch, railFrame(g, id === 'alpine', 1).pitch)
        v.changeView()
        run(0.075)
        assert.ok(v.outside && g.player.seated && g.player.visible)
        v.changeView()
        run(0.47)
        const window = coordinates(g, 1, c.position)
        assert.ok(
          window.x > -0.69 &&
            window.x < 0.6 &&
            Math.abs(window.z) < 0.39 &&
            window.y > 1.46 &&
            window.y < 2.46,
          JSON.stringify(window),
        )
        assert.equal(g.player.visible, false)
        assert.equal(v.view, 3)
      }
    }
  })
  test(id + ' personal lenses and the ride selector share a seat and release each other cleanly', () => {
    const { g, c, run } = board(id)
    for (let view = 1; view <= 3; view++) {
      assert.ok(g.player.allowed(g))
      g.player.switch(g, view)
      g.player.magnify(1.12)
      run(0.64)
      assert.ok(g.player.visible && g.player.seated)
      assert.ok(Math.abs(g.player.position.clone().project(c).x) < 1)
      close(coordinates(g, 1, g.player.position).z, -0.73)
      g.visit.changeView()
      run(0.08)
      assert.equal(g.player.view, 0)
      assert.equal(g.player.zoom, 1)
      for (let i = 0; i < 3; i++) g.visit.changeView()
      run(0.08)
    }
    begin(g, id)
    run(0.2)
    assert.equal(g.social.guest, null)
    closeGame(g)
    run(0.2)
    assert.ok(g.social.guest)
  })
}
test('Alba stays on the same gondola bench, uphill, downhill and when turning around', () => {
  const { g, run } = board('cable')
  const k = g.kingdom
  for (let j = 0; j < 48; j++) {
    k.state.reverse = j % 2 === 1
    run(0.5)
    const z = 6 - 15 * k.gondola
    const seat = k.pose.point(-2.78 + 0.49, hill(z) + 3.36 - 0.685 + 0.12, z + 2.24)
    assert.equal(g.social.guest?.key, 'alba')
    close(g.social.guest.foot.distanceTo(seat), 0)
    if (k.state.reverse) assert.ok(!g.people.markers.some((p) => p.key === 'alba'))
  }
  begin(g, 'cable')
  run(0.16)
  assert.equal(g.social.guest, null)
  closeGame(g)
  run(0.2)
  assert.equal(g.social.guest?.key, 'alba')
  g.visit.go('wheel')
  run(1.3)
  for (let j = 0; j < 30; j++) {
    run(0.5)
    const pod = V(0, -6.5, 0).applyAxisAngle(V(0, 0, 1), k.wheel)
    const deck = k.pose.point(pod.x - 0.34, 8.35 + pod.y + 0.076 + 0.091 / 2, 1.29 + 1.94)
    assert.equal(g.social.guest?.key, 'rue')
    close(g.social.guest.foot.distanceTo(deck), 0)
  }
  g.visit.go('exit')
  run(1.3)
  assert.equal(g.social.guest, null)
})

test('photo orbit clears both coach roofs and the Alpine tunnel without leaking into the cab', () => {
  for (const id of ['train', 'alpine']) {
    const { g, c, run } = board(id)
    g.player.switch(g, 2)
    const k = g.kingdom
    for (const angle of [0, Math.PI]) {
      g.player.spin = angle - 0.92
      run(0.21)
      assert.ok(coordinates(g, 1, c.position).y > 3.2)
    }
    g.player.spin = Math.PI / 2 - 0.92
    k.state.phase = 7.1
    run(0.1)
    assert.ok(id === 'alpine' ? c.near > 1 : c.near < 0.1)
    const fov = c.fov
    g.player.magnify(0.8)
    run(0.1)
    assert.ok(c.fov > fov)
    g.player.switch(g, 0)
    run(0.1)
    close(c.near, 0.035)
    assert.equal(g.player.visible, false)
    if (id === 'alpine') {
      g.visit.changeView()
      run(0.2)
      assert.ok(c.position.distanceTo(g.player.position) < 3)
      assert.ok(g.player.visible)
    }
  }
})
