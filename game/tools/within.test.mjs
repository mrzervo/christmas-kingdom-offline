import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Group } from 'three'
import { Game } from '../src/game.ts'
import { flurry } from '../src/glass.ts'
import { lock } from '../src/traveler.ts'
import { doll } from '../src/visitor.ts'
import { V, solids, blocked } from '../src/layout.ts'
import { staff, residents, errand } from '../src/neighbours.ts'
import { fireLetters, sleighArc, burstScript, treeFlight, mailArc } from '../src/celebration.ts'
import { begin, closeGame } from '../src/challenges.ts'
function trip(mode = 'walk') {
  const g = new Game(''),
    c = new PerspectiveCamera()
  const run = (time, a = 0.46) => {
    for (let i = 0; i < Math.round(time * 40); i++) g.step(0.025, c, a)
  }
  if (mode !== 'globe') g.start(mode, true)
  if (mode === 'walk') g.trip = 15
  run(0.05)
  return { g, c, run }
}
test('globe shake and pinch change the model, the flurry is spherical and settles', () => {
  const { g, c, run } = trip('globe'),
    base = c.position.clone()
  g.glass.drag(g, 64, 20, 100, 300)
  g.glass.drag(g, -48, 8, 136, 300)
  g.glass.drag(g, 48, 8, 173, 300)
  assert.equal(g.kingdom.stormAt, g.time)
  g.glass.magnify(1.41)
  run(0.8)
  assert.ok(c.position.distanceTo(base) > 10 && c.fov < 50)
  let count = 0
  const check = (x, y, z) => {
    assert.ok(Math.hypot(x, y - 16, z) < 55 && y >= 0)
    count++
  }
  flurry(g, 1200, check)
  assert.ok(count > 700)
  run(11)
  count = 0
  flurry(g, 1200, check)
  assert.ok(count > 300)
  run(3.3)
  count = 0
  flurry(g, 1200, check)
  assert.equal(count, 0)
  g.glass.reset()
  run(0.1)
  assert.ok(base.distanceTo(c.position) < 0.01)
})
test('a stirred globe and manual lenses leave all guided camera samples alone', () => {
  const a = trip('globe'),
    b = trip('globe')
  a.g.glass.magnify(2)
  a.g.glass.yaw = 3
  a.g.kingdom.shake()
  for (const f of [a, b]) f.g.start('kingdom', true)
  const step = () => {
    for (const f of [a, b]) f.g.step(0.05, f.c, 0.47)
    assert.deepEqual(a.c.matrixWorld.elements, b.c.matrixWorld.elements)
    assert.deepEqual(a.c.projectionMatrix.elements, b.c.projectionMatrix.elements)
  }
  for (let i = 0; i < 8; i++) step()
  a.g.player.switch(a.g, 3)
  assert.equal(a.g.player.view, 0)
  for (let i = 0; i < 350; i++) step()
  assert.equal(a.g.social.opponent, null)
})
test('manual views orbit the same visitor, zoom, avoid solid props and restore the POV for games', () => {
  const { g, c, run } = trip()
  const p = g.player
  g.feet.eye.set(0.21, 1.65, 8.1)
  g.feet.yaw = 0
  p.switch(g, 1)
  run(0.3)
  assert.ok(p.visible && c.position.z > g.feet.eye.z)
  const d = p.cameraDistance
  p.magnify(2)
  run(0.45)
  assert.ok(p.cameraDistance < d * 0.6)
  p.switch(g, 2)
  p.drag(1, 0)
  run(0.3)
  assert.ok(Math.abs(c.position.x) > 0.5)
  p.switch(g, 3)
  run(0.5)
  assert.ok(c.position.z < g.feet.eye.z)
  const face = V(0, 1.31, 0.01)
    .applyAxisAngle(V(0, 1, 0), p.heading)
    .add(p.position)
    .project(c)
  assert.ok(Math.abs(face.y) < 0.36)
  g.feet.eye.set(0, 1.65, -0.28)
  run(0.05)
  assert.ok(!blocked(g.feet.eye, c.position))
  assert.equal(
    solids.some((o) => o.box.containsPoint(c.position)),
    false,
  )
  begin(g, 'tree')
  run(0.42)
  assert.equal(p.visible, false)
  closeGame(g)
  p.switch(g, 0)
  run(0.1)
  assert.equal(p.visible, false)
})
test('a photo samples the freshly drawn canvas once without UI and freezes until dismissed', () => {
  const { g, c, run } = trip()
  let n = 0
  g.player.capture = true
  const canvas = {
    toDataURL: (type) => {
      n++
      assert.equal(type, 'image/png')
      return 'mock'.repeat(200)
    },
  }
  g.player.saveFrame(g, canvas)
  g.player.saveFrame(g, canvas)
  const t = g.time
  run(0.5)
  assert.equal(g.time, t)
  assert.equal(n, 1)
  g.player.photo = ''
  g.step(0.1, c, 0.46)
  assert.ok(g.time > t)
})
test('changing clothes and earning unlocks animates a jointed model within its instance budget', () => {
  const { g, run } = trip()
  assert.match(lock(g, 'Coat', 4), /railway/)
  g.player.wear(g, 'Coat', 4)
  assert.equal(g.player.outfit.Coat, 0)
  g.passport.record('train', 88)
  g.passport.record('factory', 92)
  g.passport.record('sky', 100)
  for (const [k, i] of [
    ['Coat', 4],
    ['Coat', 5],
    ['Hat', 3],
    ['Pack', 4],
  ]) {
    assert.equal(lock(g, k, i), '')
    g.player.wear(g, k, i)
    assert.equal(g.player.outfit[k], i)
  }
  for (const id of ['polly', 'ada', 'quill', 'moss', 'rory']) g.passport.data.met[id] = 1
  assert.equal(lock(g, 'Coat', 6), '')
  const rig = doll(g.player)
  assert.ok(rig.parts.length > 85 && rig.parts.length < 160)
  rig.act(g)
  const pos = rig.parts.map((a) => a.node.matrixWorld.clone())
  g.player.pose = 1
  run(0.3)
  rig.act(g)
  assert.ok(rig.parts.filter((o, i) => !pos[i].equals(o.node.matrixWorld)).length > 20)
})
test('the eighteen new neighbours can be reached in their stations and remember visits', () => {
  assert.equal(Object.keys(staff).length, 18)
  assert.equal(residents.ada.name, 'Maisie')
  for (const [key, n] of Object.entries(staff)) {
    const { g, c, run } = trip()
    g.visit.go(n.job)
    run(1.07)
    assert.equal(g.social.guest?.key, key)
    assert.equal(g.people.nearby, key, key + ' is visible from the entry lens')
    const pos = g.people.actors.get(key).p.clone().project(c)
    assert.equal(g.fx.pick(c, pos.x, pos.y, true), 'Talk to ' + n.name)
    assert.equal(g.chat?.local, key)
    assert.ok(errand(g, key).story)
    g.chat = null
    g.people.meet(g, key)
    assert.equal(g.passport.data.met[key], 2)
  }
})
test('a spontaneous snowball can be dodged and returned, three hits make a friend', () => {
  const { g, c } = trip()
  g.feet.eye.set(0, 1.65, 14.3)
  g.feet.yaw = Math.PI
  const walk = (s) => {
    for (let i = 0; i < s * 60; i++) {
      g.people.place('pipkin', -1.98, 0, 16.58, 1.22, g.time)
      g.step(1 / 60, c, 0.47)
    }
  }
  // Set up the same encounter the scheduler would select.
  walk(5.3)
  g.social.act(g, 'pipkin')
  assert.equal(g.social.opponent, 'pipkin')
  walk(1.76)
  g.social.duck(g)
  walk(0.7)
  assert.ok(g.social.splat < 0 && g.social.waiting)
  for (let i = 0; i < 3; i++) {
    assert.ok(g.social.waiting)
    g.social.returnBall(g)
    walk(0.91)
    assert.equal(g.social.volley, i + 1)
    if (i !== 2) walk(3.3)
  }
  assert.ok(g.passport.data.met.pipkin >= 3)
  assert.equal(lock(g, 'Scarf', 5), '')
  assert.ok(g.social.splat > 0)
  walk(3)
  assert.equal(g.social.opponent, null)
})
test('a single sleigh pass and gold script stay anchored in the plaza when looking away', () => {
  const { g, c } = trip()
  g.feet.eye.set(0, 1.65, 8.1)
  g.fx.finale = g.time - 8
  g.step(0.025, c, 0.46)
  const root = new Group(),
    update = fireLetters(root, g)
  update(c)
  const cloud = root.children[0],
    p = cloud.geometry.getAttribute('position'),
    bytes = p.array.slice()
  const pos = new Vector3().fromBufferAttribute(p, 32)
  const first = pos.clone().project(c)
  c.rotateY(Math.PI)
  c.updateMatrixWorld()
  update(c)
  assert.ok(first.z < 1 && pos.project(c).z > 1)
  assert.deepEqual(bytes, p.array)
  assert.ok(cloud.position.length() === 0 && cloud.quaternion.w === 1)
  const plane = treeFlight(g, c.aspect)
  assert.ok(plane && plane.position.clone().project(c).z > 1)
  assert.equal(sleighArc(10, c.aspect), null)
  assert.equal(sleighArc(12.1, c.aspect), null)
})

test('the original pass moves right to left once, then clears the stage for the delivery', () => {
  for (const aspect of [0.45, 0.67, 1, 1.78, 2.16]) {
    let previous = Infinity, crosses = 0
    for (let i = 0; i < 1200; i++) {
      const t = i / 100, arc = sleighArc(t, aspect)
      assert.equal(!!arc, t >= 4.13 && t < 8.7)
      if (!arc) continue
      assert.ok(arc.x < previous && arc.y >= 0.31 && arc.y < 0.46)
      if (previous > 0.5 && arc.x <= 0.5) crosses++
      previous = arc.x
    }
    assert.equal(crosses, 1)
    assert.ok(previous < 0)
  }
  const { g } = trip()
  g.fx.finale = g.time - 6
  g.greet(true)
  g.delivery.time = 2.83
  assert.equal(treeFlight(g, 0.46), null)
  assert.ok(Math.abs(mailArc(g.skyTime).x + 0.02378855) < 0.01)
  g.delivery.time = 5
  assert.equal(mailArc(g.skyTime), null)
})

test('handwritten greeting arrives in order and fades after the single crossing', () => {
  for (const a of [0.45, 0.67, 1, 1.78, 2.16]) {
    const count = (t, reduced = false) => {
      const totals = [0,0,0,0,0]
      burstScript(t, a, reduced, (x,y,z,size,power,tint) => {
        if (power <= 0.01) return
        totals[tint]++
        if (t === 8 && !tint) assert.ok(x > 0 && x < 1 && y > 0 && y < 0.5)
      })
      return totals
    }
    assert.equal(count(4.7)[0], 0)
    assert.ok(count(5.35)[0] > 0 && count(5.35)[0] < count(6.25)[0])
    assert.ok(count(8)[0] > 500 && count(8).slice(2).every(n => n > 0))
    assert.ok(count(10.65)[0] > 500)
    assert.equal(count(12)[0], 0)
    assert.ok(count(8, true)[0] > 500 && count(8, true).slice(2).every(n => n === 0))
  }
})

test('full tour projects the original sleigh and two rows of gold above the tree', () => {
  for (const aspect of [390/844, 844/390]) {
    const { g, c } = trip('kingdom')
    for (let i=0; i<32 && g.trip<155; i++) g.santa.skip()
    const advance = end => {
      for (let i=0; i<2000 && g.trip<end-1e-6; i++) g.step(Math.min(1/40,end-g.trip), c, aspect)
      assert.ok(Math.abs(g.trip-end) < 0.001)
    }
    advance(164.99)
    assert.deepEqual(g.santa.dialogue.chunks, ['Three…', 'two…', 'one!'])
    advance(169.92)
    assert.ok(!g.fx.lit)
    advance(170.12)
    assert.ok(g.fx.lit)
    advance(172.72)
    const flight = treeFlight(g, aspect), arc = sleighArc(g.skyTime, aspect)
    const actual = flight.position.clone().project(c)
    assert.ok(Math.abs((actual.x + 1) / 2 - arc.x) < 0.002)
    assert.ok(Math.abs((1 - actual.y) / 2 - arc.y) < 0.002)
    assert.deepEqual(g.santa.dialogue.chunks, ['Do you know what made this Christmas special?', 'It was having you here.'])
    advance(174.25)
    const root = new Group(), draw = fireLetters(root, g)
    draw(c)
    const buffer = root.children[0].geometry, positions = buffer.getAttribute('position')
    const colours = buffer.getAttribute('light')
    let top=0, lower=0
    for (let i=0; i<buffer.drawRange.count; i++) {
      if (Math.abs(colours.getY(i) / colours.getX(i) - 0.69) > 0.001) continue
      const p = new Vector3().fromBufferAttribute(positions,i).project(c)
      assert.ok(Math.abs(p.x)<1 && p.y>0 && p.y<1)
      if (p.y > (aspect>1 ? 0.64 : 0.538)) top++
      else lower++
    }
    assert.ok(top > 200 && lower > 300)
    g.wish.to = 'Sample'
    advance(176.55)
    draw(c)
    assert.ok(buffer.drawRange.count>1000 && treeFlight(g,aspect) === null)
    advance(178)
    draw(c)
    assert.ok(g.delivering && !root.children[0].visible)
  }
})
