import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Euler, PerspectiveCamera } from 'three'
import { Game } from '../src/game.ts'
import { airPose, spots, trackPoint, railRadius, paints } from '../src/excursions.ts'
import { walkable, V, places, lamps, pines, tau } from '../src/layout.ts'

function world() {
  const g = new Game('?to=Pip&song=silent'),
    c = new PerspectiveCamera(70, 390 / 844, 0.035, 230)
  g.muted = true
  const v = g.visit
  const tick = (t) => {
    while (t > 0) {
      const dt = Math.min(t, 1 / 30)
      g.step(dt, c, 390 / 844)
      t -= dt
    }
  }
  const go = (id) => {
    g.drawer('map')
    v.go(id)
    tick(0.45)
    assert.equal(v.pending, null)
  }
  return { g, v, c, tick, go }
}
test('All three entrances are usable on foot, including after stepping off', () => {
  for (const id of Object.keys(spots)) {
    const { v, g, c, tick, go } = world()
    go(id)
    assert.equal(v.active, id)
    go('exit')
    const { x, z } = g.feet.eye
    assert.equal(g.mode, 'walk')
    assert.ok(walkable(x, z), id + ' on foot')
    assert.equal(v.active, '')
    assert.equal(g.fx.pick(c, 0, 0), spots[id].name)
    g.fx.pick(c, 0, 0, true, true)
    tick(0.45)
    assert.equal(v.active, id)
  }
})
test('Map destinations, greeting and original guided tour stay accessible', () => {
  const { g, v, tick, go } = world()
  for (const stop of ['tree', 'bridge', 'chimes', 'cocoa', 'gate']) {
    go(stop)
    const { x, z } = g.feet.eye
    assert.ok(walkable(x, z), stop)
  }
  go('train')
  g.greet()
  const angle = v.train
  tick(1)
  assert.equal(v.train, angle)
  g.closeLetter()
  go('tour')
  assert.equal(v.active, '')
  assert.equal(g.mode, 'tour')
  assert.equal(g.wish.to, 'Pip')
})
test('Twelve paint and toy combinations, single wrap, parcel queue, pause and delivery', () => {
  const { v, g, tick, go } = world()
  go('factory')
  for (const toy of [1, 2, 0])
    for (let i = 0; i < paints.length; i++) {
      v.choose(toy, i)
      tick(0.1)
      assert.ok(!v.wrapped)
      v.pack()
      v.pack()
      v.choose((toy + 1) % 3, 1)
      assert.ok(v.busy)
      tick(2.7)
      assert.deepEqual(v.presents.at(-1), { toy, paint: i })
    }
  assert.equal(v.presents.length, 8)
  v.choose(2, 3)
  tick(1)
  assert.equal(v.wrapped, false)
  go('tree')
  assert.equal(v.presents.length, 8)
  const first = v.presents[0]
  go('sky')
  v.drop()
  assert.equal(v.parcels.length, 0)
  tick(3)
  v.drop()
  v.drop()
  assert.equal(v.parcels.length, 1)
  assert.equal(v.parcels[0].toy, first.toy)
  assert.equal(v.parcels[0].color, first.paint)
  assert.equal(v.presents.length, 7)
  g.drawer('map')
  tick(1.9)
  assert.equal(v.deliveries, 0)
  g.drawer('')
  tick(1.7)
  assert.equal(v.deliveries, 1)
  for (let i = 1; i < 5; i++) {
    v.drop()
    tick(1.62)
  }
  assert.equal(v.deliveries, 5)
  assert.match(v.message, /5 presents/)
  tick(42.58 - v.elapsed)
  assert.equal(v.active, '')
  assert.ok(walkable(g.feet.eye.x, g.feet.eye.z))
})
test('The railway stays inside the globe, with express speed, steam and four camera positions', () => {
  const { v, g, tick, c, go } = world()
  go('train')
  tick(2)
  let a = v.train
  tick(1)
  assert.ok(Math.abs((v.train - a) * railRadius - 4.77) < 1e-4)
  v.fast = true
  a = v.train
  tick(1)
  assert.ok(Math.abs((v.train - a) * railRadius - 9.3) < 1e-4)
  v.soundHorn()
  assert.equal(v.toot, g.time)
  for (let i = 0; i < 4; i++) {
    assert.equal(v.view, i)
    tick(0.34)
    assert.equal(c.position.distanceTo(V(0, 8, 0)) > 28, v.outside)
    v.changeView()
  }
  for (let i = 0; i < 300; i++)
    for (const d of [-0.82, 0.82]) {
      assert.ok(trackPoint((tau * i) / 300, railRadius + d, 0.14).distanceTo(V(0, 8, 0)) < 28)
    }
})
test('Both flight heights clear the glass, tower, tree, trees, lamp posts and chalet centres', () => {
  const shell = V(0, 8, 0)
  for (let i = 0; i <= 420; i++)
    for (let y of [0, 1]) {
      const t = i / 10,
        { position: p, yaw, pitch } = airPose(t, y)
      const angles = new Euler(pitch, yaw, 0, 'YXZ')
      for (const f of [-1, 1, 4.75, 7.1, 8])
        for (const s of [-1, 1]) {
          const u = V(s, f === 8 ? 1.4 : 0.1, f)
            .applyEuler(angles)
            .add(p)
          assert.ok(u.distanceTo(shell) + 1.2 < 27.97)
          const check = (x, z, r, h, k) => {
            if (h > u.y && Math.hypot(x - u.x, z - u.z) < r) assert.fail(k + ' at ' + t)
          }
          for (const { x, z, kind } of places)
            check(x, z, kind === 'tower' ? 2.3 : 3, kind === 'tower' ? 17 : 7, kind)
          for (const [x, z] of lamps) check(x, z, 0.36, 3.2, 'lamp')
          for (const [x, z, h] of pines) check(x, z, 1.22 * (1 - u.y / h), h, 'pine')
          check(0, -3, 3, 15, 'tree')
        }
    }
})
test('Sleigh cameras stay inside the glass during the full flight except the exterior view', () => {
  for (let camera = 0; camera < 4; camera++) {
    const { g, v, c, go } = world()
    go('sky')
    v.view = camera
    v.high = true
    for (let i = 0; i < 417; i++) {
      g.step(0.1, c, 390 / 844)
      assert.equal(c.position.distanceTo(V(0, 8, 0)) > 28, camera === 2)
      if (camera === 1) assert.ok(c.position.distanceTo(airPose(v.elapsed, v.height).position) > 4)
    }
  }
})
