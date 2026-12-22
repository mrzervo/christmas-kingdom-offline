import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { PerspectiveCamera } from 'three'
import { Game } from '../src/game.ts'

// The original clock is sampled first at 60 Hz and then under variable
// load. Round for platform-level floating point differences only.
function capture(width, height, reduced) {
  const game = new Game('?to=Winter&msg=Hello&song=silent'),
    c = new PerspectiveCamera()
  game.reduced = reduced
  game.start('kingdom', true)
  let n = 0
  const views = [],
    hash = createHash('sha256')
  const values = new Int32Array(34)
  const buffer = Buffer.alloc(34 * 4)
  while (!game.reading && game.time < 398) {
    const dt = width === 390 ? 1 / 60 : [0.016, 0.032, 0.017, 0.023, 0.049, 0.042][n % 6]
    game.step(dt, c, width / height)
    n++
    for (let i = 0; i < 16; i++) {
      values[i] = Math.round(c.matrixWorld.elements[i] * 1e5)
      values[i + 16] = Math.round(c.projectionMatrix.elements[i] * 1e5)
    }
    values[32] = Math.round(game.santa.veil * 1e5)
    values[33] = Math.round(game.visit.veil * 1e5)
    for (let i = 0; i < 34; i++) buffer.writeInt32LE(values[i], 4 * i)
    hash.update(buffer)
    const ride = game.visit.active
    if (ride === 'train' || ride === 'sky') {
      const shot = ride + game.visit.view
      if (views.at(-1) !== shot) views.push(shot)
    }
  }
  assert.ok(game.reading && game.fx.lit)
  assert.equal(game.kingdom.fragments.size, 7)
  assert.deepEqual(
    views,
    reduced
      ? ['train0', 'sky0']
      : [
          'train0',
          'train1',
          'train0',
          'train3',
          'train2',
          'train1',
          'sky0',
          'sky1',
          'sky0',
          'sky3',
          'sky2',
          'sky1',
          'sky0',
          'sky1',
        ],
  )
  return [n, hash.digest('hex')]
}

const reference = [
  [390, 844, false, [23462, '2f25f8c8aa0a064801c4548d29dcef4ab8bad6ad26629a17b9c7e5c83da57a49']],
  [844, 390, false, [13112, '1fe92f58174ea670e0f5091d4be2247030f1c9e73393e1b958df6146148c68e5']],
  [360, 800, true, [13112, '3f6fb497a3df012ce800513c122757047fbc76de650a52128a285b3d5f8d97a0']],
]
for (const [width, height, reduced, expected] of reference) {
  test(
    'Opening camera, lens, cuts and light fades · ' +
      width +
      ' × ' +
      height +
      (reduced ? ' reduced motion' : ''),
    () => {
      assert.deepEqual(capture(width, height, reduced), expected)
    },
  )
}
