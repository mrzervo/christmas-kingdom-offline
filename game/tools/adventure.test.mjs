import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Game } from '../src/game.ts'
import { begin, closeGame, recipes, noteTimes, speak, takeControls } from '../src/challenges.ts'
import { ids, games, hosts, stories } from '../src/activities.ts'
function play(id, ratio = 390 / 844) {
  const g = new Game(''),
    cam = new PerspectiveCamera()
  g.start('walk', true)
  g.trip = 7
  const tick = (n = 1 / 30) => {
    for (let i = 0; i < Math.round(n * 30); i++) g.step(1 / 30, cam, ratio)
  }
  begin(g, id)
  tick(0.65)
  const r = g.round
  assert.equal(r?.id, id, 'travel to ' + id)
  const until = (ok) => {
    let tries = 0
    while (!r.done && !ok() && tries++ < 3600) tick()
    if (!r.done) assert.ok(ok(), 'missing event at ' + r.t)
  }
  return { g, r, tick, until }
}
function swipe(r) {
  r.down([0.2, 0.5])
  for (let j = 0; j < 12; j++) r.move([j % 2 ? 0.32 : 0.75, 0.5])
  r.up([0.5, 0.5])
}
function solve({ g, r, tick, until }) {
  const id = r.id
  for (let i = 0; i < r.config.goal && !r.done; i++)
    switch (id) {
      case 'factory': {
        const [toy, paint, thread] = r.ticket
        for (let j = 0; j < 2; j++) {
          r.down([0.5, 0.8], toy)
          r.up([0.5, 0.43])
        }
        r.change(paint)
        r.change(thread)
        tick(2.65)
        break
      }
      case 'belt':
      case 'post':
      case 'tree':
        r.down([0.5, 0.25], -2)
        r.up([0.5, 0.81], id === 'tree' ? r.count : r.taskValue)
        tick(0.55)
        break
      case 'train':
        r.throttle = 1
        until(() => r.distance < 30)
        r.change(0)
        until(() => r.distance <= r.stopDist + 1.3)
        r.change(1)
        until(() => !r.speed)
        r.brake = 0
        break
      case 'alpine':
      case 'bridge':
        until(() => r.sweetSpot)
        r.change(0)
        break
      case 'caves':
      case 'forest':
        until(() => !r.listening)
        r.sequence.slice().forEach((n) => r.change(n))
        break
      case 'stable':
        r.change(12)
        r.change(0)
        swipe(r)
        until(() => r.baking > 0.7)
        r.change(2)
        break
      case 'bakery':
        swipe(r)
        r.change(r.plan[r.count])
        until(() => r.baking >= 0.57 && r.baking < 0.83)
        r.change(0)
        r.path.forEach((p) => {
          r.down(p)
          r.up(p)
        })
        r.change(0)
        break
      case 'dome':
      case 'skate':
        for (const p of r.path) {
          r.down(p)
          r.up(p)
        }
        break
      case 'lake': {
        r.down([0.5, 0.88])
        r.up([0.5, 0.23])
        until(() => r.phase === 2)
        r.down([0.4, 0.4])
        until(() => {
          if (r.line > 0.77) r.up([0.5, 0.5])
          if (r.phase === 3 && r.line < 0.28 && !r.held) r.down([0.5, 0.5])
          return r.phase !== 3
        })
        break
      }
      case 'duel':
      case 'carousel': {
        const t = (r.t + 0.46) * (1 + r.count * 0.08)
        r.down([0.5, 0.85])
        r.up(id === 'duel' ? r.focus : [0.5 + 0.322 * Math.sin(t * 1.24), 0.33 + 0.096 * Math.cos(t * 1.74)])
        tick(0.5)
        break
      }
      case 'cocoa':
        r.down([0.5, 0.7])
        tick(r.pull / (0.365 + 0.064 * r.count))
        r.up([0.5, 0.7])
        recipes[i].forEach((n) => r.change(n))
        break
      case 'cottage':
        if (!i) tick(2.6)
        r.change(r.deck.indexOf(i))
        r.change(r.deck.lastIndexOf(i))
        break
      case 'chimes':
        until(() => r.t >= noteTimes[r.idx])
        r.change(r.pitch)
        break
      case 'midway': {
        const b = r.fair
        b.start()
        while (b.stage === i && !r.done) {
          tick(0.2)
          if (b.showing) continue
          if (i === 2) b.pick = b.target
          b.hit(i === 1 ? b.pattern[b.next] : b.target)
        }
        if (i === 2) b.bank()
        break
      }
      case 'wheel':
      case 'cable':
        r.change(r.taskValue)
        tick(0.34)
        break
      case 'sled': {
        const s = g.kingdom.state
        until(() => {
          const target = Math.sin(1.44 * 2 * (1 + Math.floor((s.phase % 10) / 2)))
          const p = [0.5 + (s.turn - target) / 3.5, 0.5]
          r.down([0.5, 0.5])
          r.move(p)
          r.up(p)
          return s.phase >= 19.42
        })
        break
      }
      case 'sky': {
        if (!i) tick(7)
        r.change(0)
        tick(0.78)
        assert.ok(r.aim && r.flag.every((f) => f > 0.1 && f < 0.9), 'visible target ' + r.flag)
        r.down([0.5, 0.72])
        r.up([r.flag[0] - r.drift[0], r.flag[1] - r.drift[1]])
        tick(1.6)
        break
      }
      default:
        assert.fail(id)
    }
  assert.equal(r.done, 'won', id + ' ' + r.count + ' ' + r.phase + ' ' + r.msg + ' at ' + r.t.toFixed(1))
  assert.ok(r.count >= games[id].goal)
  assert.equal(g.passport.data.wins[id], 1)
  assert.ok(g.passport.data.best[id] >= 10)
}
for (const id of ids) test('Can finish ' + games[id].title + ' from the village gate', () => solve(play(id)))
test('A missed parcel stays in the bag and leaves the chimney dark', () => {
  const { g, r, tick } = play('sky', 844 / 390)
  g.visit.presents.push({ toy: 1, paint: 0, ribbon: 1 })
  tick(7)
  r.change(0)
  tick(0.85)
  r.down([0.5, 0.7])
  r.up([0.02, 0.94])
  tick(2)
  assert.equal(r.count, 0)
  assert.equal(r.errors, 1)
  assert.equal(g.visit.presents.length, 1)
  assert.equal(g.passport.data.houses.length, 0)
  assert.equal(g.visit.deliveries, 0)
})
test('A conversation pauses a round, a miss costs a life and an unsuccessful round can restart', () => {
  const { g, r, tick } = play('belt')
  r.down([0.5, 0.28], -2)
  const time = r.remaining
  speak(g, 'belt', true)
  tick(9)
  assert.equal(r.remaining, time)
  assert.equal(r.hand, null)
  assert.deepEqual(g.passport.data.talked, ['Pip'])
  g.chat = null
  for (let j = 0; j < 3; j++) r.change((r.taskValue + 1) % 3)
  assert.equal(r.done, 'lost')
  assert.equal(g.passport.count, 0)
  begin(g, 'belt')
  assert.equal(g.round.errors, 0)
  closeGame(g)
  assert.equal(g.round, null)
})
test('Stamps and chosen reindeer stay on this browser without a network', () => {
  const store = new Map()
  globalThis.localStorage = { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) }
  try {
    const a = play('stable')
    solve(a)
    const other = new Game('')
    other.start('walk', true)
    assert.equal(other.kingdom.deer, 2)
    assert.equal(other.passport.count, 1)
    assert.equal(other.passport.data.best.stable, a.g.passport.data.best.stable)
  } finally {
    delete globalThis.localStorage
  }
})
test('Automatic journey needs no game input. Take the reins and return to the saved tour', () => {
  const g = new Game(''),
    cam = new PerspectiveCamera()
  g.start('kingdom', true)
  const step = () => g.step(1 / 30, cam, 390 / 844)
  for (let i = 0; i < 12000 && g.visit.active !== 'sky'; i++) step()
  assert.equal(g.visit.active, 'sky')
  assert.equal(g.round, null)
  const at = g.trip
  takeControls(g)
  assert.equal(g.round.id, 'sky')
  for (let i = 0; i < 90; i++) step()
  assert.equal(g.santa.saved.time, at)
  closeGame(g)
  g.santa.resume()
  for (let i = 0; i < 2400 && !g.reading; i++) step()
  assert.ok(g.reading && g.fx.lit)
  assert.equal(g.passport.count, 0)
})

test('All 24 challenges have a host, a story, a lesson and a distinct stamp', () => {
  assert.equal(ids.length, 24)
  assert.equal(new Set(ids.map((key) => games[key].stamp)).size, 24)
  assert.equal(new Set(ids.map((key) => games[key].host)).size, 10)
  for (const id of ids) {
    const a = games[id]
    assert.ok(hosts[a.host] && stories[a.host][1] && a.lesson && a.welcome)
  }
})
test('A tap in any train seat hands over the identical train and gives the driver a braking target', () => {
  const g = new Game(''),
    c = new PerspectiveCamera()
  g.start('kingdom', true)
  const step = () => g.step(1 / 30, c, 390 / 844)
  for (let j = 0; j < 3900 && g.visit.active !== 'train'; j++) step()
  for (let j = 0; j < 190; j++) step()
  const angle = g.visit.train,
    view = g.visit.view
  takeControls(g)
  assert.equal(g.round?.id, 'train')
  assert.equal(g.visit.train, angle)
  assert.equal(g.visit.view, view)
  assert.ok(g.round.distance >= 23)
  closeGame(g)
  g.santa.resume()
  step()
  assert.equal(g.mode, 'tour')
  assert.equal(g.visit.active, 'train')
})
test('A tap anywhere cannot auto-deliver and each view can reach a roof', () => {
  for (const [index, ratio] of [390 / 844, 844 / 390, 320 / 568, 412 / 915].entries()) {
    const { g, r, tick } = play('sky', ratio)
    tick(7 + index * 6)
    g.visit.view = index
    r.change(0)
    tick(0.74)
    assert.ok(!g.visit.outside)
    assert.ok(
      r.flag.every((f) => f > 0.12 && f < 0.88),
      'view ' + index + ' ' + r.flag,
    )
    r.down(r.flag)
    r.up(r.flag)
    assert.equal(r.count, 0)
    assert.ok(r.aim)
  }
})
test('A player can leave a round, revisit it and keep the best score', () => {
  const a = play('post')
  solve(a)
  const d = a.g.passport.data
  const best = d.best.post
  closeGame(a.g)
  begin(a.g, 'post')
  assert.equal(a.g.round.count, 0)
  a.g.passport.record('post', 1)
  assert.equal(d.best.post, best)
  assert.equal(a.g.passport.count, 1)
})
