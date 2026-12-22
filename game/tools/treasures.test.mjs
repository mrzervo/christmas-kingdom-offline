import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Ray } from 'three'
import { Game } from '../src/game.ts'
import { doors, findTrail } from '../src/paths.ts'
import { gems, curios, tableGames, TableGame, puzzle, bob } from '../src/treasures.ts'
import { begin, teach, acceptLesson } from '../src/challenges.ts'
import { tr, localProps, activate } from '../src/i18n.ts'
import { ids, games } from '../src/activities.ts'
import { lessons } from '../src/wishes.ts'
import { walkable, V, seed } from '../src/layout.ts'
import { doll } from '../src/visitor.ts'
import { lock } from '../src/traveler.ts'
import { VillageAudio } from '../src/audio.ts'
import { arrival, script } from '../src/dialogue.ts'
import { journey } from '../src/kingdom.ts'

function setup() {
  const g = new Game('?song=starsTrack'),
    e = g.explore,
    c = new PerspectiveCamera()
  g.start('walk', true)
  g.trip = 8
  const tick = (n = 1) => {
    for (let i = 0; i < n; i++) g.step(1 / 30, c, 390 / 844)
  }
  tick()
  return { g, c, e, tick }
}
function solve(t) {
  if (t.switches) {
    const before = [...t.cells]
    let hit = false
    for (let m = 1; m < 512; m++) {
      t.cells = [...before]
      for (let i = 0; i < 9; i++) if (m & (1 << i)) t.flip(i)
      if (t.cells.every(Boolean)) {
        t.cells = [...before]
        for (let i = 0; i < 9; i++) if (m & (1 << i)) t.tap(i)
        hit = true
        break
      }
    }
    assert.ok(hit)
  } else if (t.memory) {
    for (let n = 0; n < 6; n++) {
      t.tap(t.cells.indexOf(n))
      t.tap(t.cells.lastIndexOf(n))
    }
  } else if (t.kind === 'sort') {
    for (let i = 0; i < 9; i++) t.tap(t.cells.indexOf(i))
  } else {
    for (let i = 0; i < 30 && !t.won; i++) t.tap(t.goal[t.played])
  }
  assert.ok(t.won)
  assert.equal(t.tap(0), 'ignore')
}
test('All 44 houses stay in place across play, instructions, retry, host dialogue and close', () => {
  const { g, e, tick } = setup()
  const seen = new Set()
  for (const l of doors()) {
    e.guide(l, true)
    tick()
    g.feet.yaw = 0.6
    g.feet.pitch = 0.08
    const from = g.feet.eye.clone()
    const check = () => {
      tick(2)
      assert.equal(e.room, l)
      assert.equal(g.visit.pending, null)
      assert.equal(g.queued, null)
      assert.equal(g.visit.active, '')
      assert.equal(g.round, null)
      assert.ok(from.distanceTo(g.feet.eye) < 0.001)
      assert.equal(g.feet.yaw, 0.6)
      assert.equal(g.feet.pitch, 0.08)
    }
    e.interact('desk')
    assert.ok(e.table)
    seen.add(e.table.kind)
    check()
    e.closeTable()
    check()
    e.interact('talk')
    assert.equal(g.chat.id, l.game)
    begin(g, l.game)
    check()
    e.closeTable()
    teach(g, l.game)
    assert.ok(e.table)
    check()
    e.closeTable()
    g.lesson = l.game
    acceptLesson(g)
    check()
    solve(e.table)
    e.finishTable()
    e.closeTable()
    check()
    assert.ok(e.tables.has(l.key))
    assert.equal(g.passport.count, 0)
    e.playTable()
    assert.ok(!e.table.won)
    e.closeTable()
    check()
    e.leave()
  }
  assert.equal(seen.size, Object.keys(tableGames).length)
  assert.equal(e.tables.size, 44)
})
test('All tabletop variants can be solved across random deals, with no instant win', () => {
  for (const l of doors())
    for (let i = 0; i < 6; i++) {
      const t = new TableGame(l.game, seed(281 * i + 71 * l.house))
      assert.equal(t.kind, puzzle(l.game))
      assert.equal(t.tap(-1), 'ignore')
      assert.ok(!t.won)
      if (t.switches) assert.ok(!t.cells.every(Boolean))
      solve(t)
    }
})
test('Memory pairs lock until the reveal finishes and run out after twelve misses', () => {
  const t = new TableGame('factory')
  for (let i = 0; i < 12; i++) {
    t.tap(0)
    assert.equal(t.tap(0), 'ignore')
    assert.equal(t.tap(t.cells.findIndex((v) => v !== t.cells[0])), 'mismatch')
    assert.equal(t.tap(2), 'ignore')
    t.settle()
  }
  assert.ok(t.lost)
  assert.equal(t.tap(0), 'ignore')
})
test('Treasure paths, physical taps, three lofts, room secrets and perfect pitch unlock the scarf', () => {
  const { g, e, tick } = setup()
  assert.ok(lock(g, 'Scarf', 6))
  for (const d of gems) {
    assert.ok(walkable(d.p.x, d.p.z))
    assert.ok(findTrail(V(0, 1.65, 23), d).length)
    g.feet.eye.copy(d.p).add(V(0.85, 1.65, 0))
    tick()
    assert.equal(e.near, d)
    const ray = new Ray(
      g.feet.eye,
      d.p
        .clone()
        .add(V(0, bob(g.time, d.egg), 0))
        .sub(g.feet.eye)
        .normalize(),
    )
    assert.match(e.doorRay(ray, true), /Collect/)
    assert.ok(e.stamps.has(d.egg))
    assert.ok(!e.doorRay(ray, false).startsWith('Collect'))
  }
  for (const i of [0, 1, 4]) {
    e.guide(doors()[i], true)
    e.interact('loft')
    e.interact('desk')
    solve(e.table)
    e.finishTable()
    e.closeTable()
  }
  e.interact('gift')
  e.interact('chair')
  e.interact('drawer')
  e.interact('books')
  e.interact('passage')
  assert.equal(e.stamps.size, curios.length)
  assert.equal(lock(g, 'Scarf', 6), '')
  e.showAlbum()
  assert.equal(g.controlling, false)
  e.closeTable()
  assert.equal(g.controlling, true)
})
test('A wrong bell can be retried but does not grant Perfect pitch', () => {
  const { e } = setup()
  e.guide(doors()[4], true)
  e.playTable()
  const t = e.table
  assert.equal(t.tap((t.goal[0] + 1) % 4), 'wrong')
  solve(t)
  e.finishTable()
  assert.ok(!e.stamps.has(7))
})
test('Each character has a distinct rig, independent clothes and room in the instance buffer', () => {
  const { g } = setup(),
    keys = new Set()
  for (const style of [0, 1, 2]) {
    g.player.wear(g, 'Character', style)
    for (const hat of [0, 1, 2, 3]) {
      Object.assign(g.player.outfit, { Hat: hat, Scarf: 6, Pack: 4 })
      const rig = doll(g.player)
      rig.act(g, true)
      assert.ok(rig.parts.length <= 192)
      if (hat === 0) keys.add(JSON.stringify(rig.parts.map((p) => p.node.matrixWorld.elements)))
    }
  }
  assert.equal(keys.size, 3)
})
test('Each selected language covers every stop, 24 how-to guides, 9 indoor games and 8 clues', () => {
  const { g } = setup()
  const words = [...arrival, ...script, ...journey.flatMap((x) => x.lines)].flatMap((x) =>
    typeof x.words === 'function' ? x.words(g) : x.words,
  )
  for (const lang of ['zh', 'ja', 'ko']) {
    for (const phrase of [
      ...words,
      ...ids.flatMap((id) => [games[id].title, games[id].tip, ...lessons[id].steps, lessons[id].why]),
      ...Object.values(tableGames).flat(),
      ...curios.flat(),
    ]) {
      assert.notEqual(tr(phrase, lang), phrase, lang + ' ' + phrase)
    }
  }
})
test('Switching both recordings and back to the orchestra keeps one analyser input and handles stale play()', async () => {
  const a = new VillageAudio(),
    param = () => ({
      cancelScheduledValues() {},
      setTargetAtTime(v) {
        this.value = v
      },
    })
  let count = 0,
    late
  globalThis.Audio = class {
    constructor(src) {
      this.src = src
      count++
    }
    pause() {}
    load() {}
    play() {
      return this.src === 'late' ? new Promise((_, fail) => (late = fail)) : Promise.resolve()
    }
  }
  a.ctx = {
    currentTime: 0,
    createGain: () => ({ gain: param(), connect() {} }),
    createMediaElementSource: () => ({ connect() {} }),
  }
  a.ensemble = { gain: param() }
  assert.ok(await a.selectRecording('town', true, true))
  const p = a.selectRecording('late', true)
  assert.ok(await a.selectRecording('michael', true, true))
  late()
  await p
  assert.equal(a.recording.src, 'michael')
  assert.equal(a.playingRecord, true)
  assert.equal(count, 1)
  assert.ok(await a.selectRecording('', false))
  assert.equal(a.ensemble.gain.value, 1)
  assert.equal(a.playingRecord, false)
  delete globalThis.Audio
})
test('Ferris wheel look-back clears the hub and the normal seat keeps the original eye', () => {
  const { g, c, tick } = setup()
  g.visit.go('wheel')
  tick(195)
  const k = g.kingdom
  for (const reverse of [false, true]) {
    k.state.reverse = reverse
    tick()
    const z = reverse ? -1.82 : 1.82
    const p = k.pose.point(6.5 * Math.sin(k.wheel), 9.21 - 6.5 * Math.cos(k.wheel), z)
    assert.ok(c.position.distanceTo(p) < 0.01)
    const axis = k.pose.point(0, 0, z).sub(k.pose.point()).normalize()
    assert.ok(c.getWorldDirection(V()).dot(axis) > 0.68)
  }
})

test('Santa’s welcome preserves the guest name, including punctuation, between localised phrases', () => {
  const { g } = setup()
  g.wish.to = 'Anna · 雪 🎄'
  const phrases = arrival[0].words(g)
  for (const lang of ['en', 'zh', 'ja', 'ko']) {
    const greeting = phrases.map((chunk) => tr(chunk, lang)).join(' ')
    assert.ok(greeting.includes(g.wish.to))
    assert.equal(greeting.includes('There you are'), lang === 'en')
    assert.equal(greeting.includes('I’ve been waiting'), lang === 'en')
    assert.equal(tr('Stop 1 of 24', lang).includes('Stop'), lang === 'en')
  }
})
