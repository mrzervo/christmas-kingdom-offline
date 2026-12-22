import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera } from 'three'
import { Game } from '../src/game.ts'
import { letter } from '../src/url.ts'
import { districtLight, hatArc } from '../src/eve.ts'
import { places, V } from '../src/layout.ts'
function visit() {
  const g = new Game('?to=Alex&msg=Love+you&from=J'),
    c = new PerspectiveCamera(70, 390 / 844, 0.035, 230)
  g.start('kingdom', true)
  const tick = (duration) => {
    for (let i = 0; i < Math.round(duration * 30); i++) g.step(1 / 30, c, 390 / 844)
  }
  return { g, c, k: g.kingdom, v: g.visit, tick }
}
test('All seven lights answer, the fox brings the hat, and the constellation comes home', () => {
  const { g, k, v, tick } = visit()
  tick(147)
  assert.equal(g.eve.hatLost, false)
  tick(3.4)
  assert.equal(g.eve.hatLost, true)
  assert.ok(hatArc(4.26) > 0 && hatArc(4.26) < 1)
  tick(35)
  assert.ok(k.friend && k.stars.length === 7)
  tick(181)
  assert.equal(v.deliveries, 5)
  assert.ok(g.eve.litAt.some((t) => t > 0))
  tick(7)
  assert.ok(g.eve.unlocked > 0 && g.eve.unlocked < 127)
  const prev = g.eve.unlocked
  g.paused = true
  tick(3)
  assert.equal(g.eve.unlocked, prev)
  g.paused = false
  tick(5)
  assert.equal(g.eve.unlocked, 127)
  assert.ok(g.eve.hatHome)
  assert.ok(g.eve.windows.every((a) => a > 0.9))
  tick(14)
  assert.ok(g.reading && g.fx.lit)
  const sky = k.stars.slice()
  g.closeLetter()
  tick(0.25)
  assert.deepEqual(g.eve.keepsakeStars, sky)
  assert.ok(k.ending && k.keepsake && g.eve.keepsakeFriends)
  g.start('kingdom', true)
  assert.ok(!g.eve.hatLost && !g.eve.hatHome && !g.eve.unlocked)
  assert.equal(g.eve.keepsakeStars.length, 0)
  assert.ok(g.eve.litAt.every((t) => t < 0))
})
test('Manual play keeps the chosen ribbon, stars, icing, stamp and lead deer on rejoining', () => {
  const { g, k, v, tick } = visit()
  tick(54)
  g.takeOver()
  g.eve.ribbon = 3
  v.choose(2, 1)
  v.pack()
  tick(2.66)
  assert.equal(g.santa.parcel?.ribbon, 3)
  g.santa.resume()
  tick(112.2)
  assert.equal(k.id, 'dome')
  g.takeOver()
  k.action(2)
  k.action(0, 0.12, 0.13)
  k.action(0, -0.5, 0.22)
  k.action(1)
  const stars = structuredClone(k.stars)
  g.santa.resume()
  tick(64)
  assert.equal(k.id, 'bakery')
  assert.deepEqual(k.stars, stars)
  assert.equal(k.aurora, 1)
  g.takeOver()
  k.action(0)
  k.action(0)
  k.action(2)
  g.santa.resume()
  tick(34)
  assert.equal(k.icing, 2)
  assert.equal(k.build, 1)
  assert.equal(k.id, 'post')
  g.takeOver()
  k.action(0)
  k.action(0)
  k.action(2)
  const stamp = k.stamp
  g.santa.resume()
  tick(52)
  assert.ok(k.sent && k.stamp === stamp)
  assert.equal(k.id, 'stable')
  g.takeOver()
  k.action(2)
  g.santa.resume()
  tick(13)
  assert.equal(k.deer, 1)
  assert.equal(v.active, 'sky')
  assert.deepEqual(k.stars, stars)
  tick(67)
  assert.ok(g.reading)
  g.closeLetter()
  assert.equal(k.keepsake.ribbon, 3)
  assert.equal(g.eve.finalSeal, stamp)
  assert.deepEqual(g.eve.keepsakeStars, stars)
})
test('Golden window light follows the actual parcel destination and persists after the flash', () => {
  const { g, tick } = visit()
  tick(87)
  const house = places[10]
  g.eve.deliver(V(house.x, 6.7, house.z + 0.5), g.time)
  tick(0.38)
  const high = g.eve.windows[10]
  assert.ok(high > 1)
  assert.equal(g.eve.windows[9], 0)
  tick(15)
  assert.ok(g.eve.windows[10] > 0.66 && g.eve.windows[10] < high)
  for (let i = 0; i < 7; i++) {
    assert.equal(districtLight(1.23 * i, i), 0)
    assert.equal(districtLight(1.23 * i + 1.6, i), 1)
  }
})
test('The original note remains intact inside the personalised automatic greeting', () => {
  const { g } = visit()
  assert.equal(letter(g.wish, true), 'Merry Christmas, Alex!\n\nLove you\n\nJ')
  assert.equal(letter(g.wish), 'Dear Alex,\n\nLove you\n\nJ')
})
test('New musical cues follow the scene clock, including pause and mute', () => {
  const { g, tick } = visit(),
    notes = []
  g.audio.cue = (name, where) => {
    if (['clockTick', 'winder', 'platform', 'underIce', 'snuffle', 'district'].includes(name))
      notes.push([name, where])
  }
  g.active = true
  g.muted = false
  tick(1.6)
  assert.equal(notes.length, 2)
  g.paused = true
  tick(5)
  g.paused = false
  assert.equal(notes.length, 2)
  g.muted = true
  tick(8)
  assert.equal(notes.length, 2)
  g.muted = false
  tick(382)
  assert.equal(notes.filter(([name]) => name === 'district').length, 7)
  for (const type of ['platform', 'winder', 'underIce', 'snuffle'])
    assert.ok(
      notes.some(([name, p]) => name === type && p?.isVector3),
      type,
    )
})
