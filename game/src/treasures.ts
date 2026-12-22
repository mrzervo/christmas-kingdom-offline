import type { Task } from './activities.ts'
import type { Landmark } from './paths.ts'
import { V, ground } from './layout.ts'

export const curios = [
  ['Peppermint bell', 'Look beside the lamppost near the railway entrance.'],
  ['Foxfire', 'Follow the snowy path towards the enchanted forest. Search just before the trees.'],
  ['Ruby of the midway', 'Look for a red glimmer on the approach to the Ferris wheel.'],
  ['Midnight guest', 'Unwrap a parcel, then sit beside a burning fireplace in the same house.'],
  ['Keeper of keys', 'Open a drawer, read the journal and slide the upstairs bookcase.'],
  ['Little orchestra', 'Collect music boxes in three different lofts.'],
  ['House favourite', 'Win a tabletop game in three different homes.'],
  ['Perfect pitch', 'Echo all three melodies without a wrong note in the bell tower or the caverns.'],
] as const
export const gems: Landmark[] = [
  [-1.75, 18.6],
  [-24, -19],
  [29, 7],
].map(([x, z], egg) => ({
  egg,
  key: 'bauble' + egg,
  title: curios[egg][0],
  p: V(x, ground(x, z), z),
  yaw: 0,
}))
export const bob = (time: number, i: number) => 1.08 + 0.12 * Math.sin(time * 2.5 + i)
export const tableGames = {
  recipe: [
    'Gingerbread kitchen',
    'Read each order from left to right. Tap the ingredients in that order to fill three holiday trays.',
  ],
  cocoa: ['Cocoa bar', 'Make three drinks. Tap each topping from left to right to match the order.'],
  echo: [
    'Crystal echo',
    'Listen and watch the bells. Repeat the pattern three times as it grows. Replay a pattern whenever you like.',
  ],
  pairs: ['Lost parcels', 'Turn over two parcels at a time. Match all six pairs in twelve tries.'],
  cards: ['Storybook pairs', 'Find all six pairs in twelve tries. Remember where each picture hides.'],
  lights: [
    'Lantern keeper',
    'Light every lantern. Each tap flips that lantern and its neighbours above, below and beside it.',
  ],
  rail: [
    'Signal box',
    'Turn every signal green. Tapping a switch also flips its neighbours above, below and beside it.',
  ],
  feed: [
    'Supper for three',
    'Tap the matching snack for each visitor. Feed the rabbit a carrot, the bird a cherry and the mouse an apple.',
  ],
  sort: [
    'Christmas post',
    'Send the letters from the lowest number to the highest. The stamps move after each delivery.',
  ],
} as const
export type Puzzle = keyof typeof tableGames
export function puzzle(id: Task): Puzzle {
  switch (id) {
    case 'bakery':
      return 'recipe'
    case 'cocoa':
      return 'cocoa'
    case 'chimes':
    case 'caves':
      return 'echo'
    case 'factory':
    case 'belt':
      return 'pairs'
    case 'cottage':
    case 'lake':
    case 'carousel':
      return 'cards'
    case 'train':
    case 'alpine':
    case 'cable':
      return 'rail'
    case 'stable':
    case 'forest':
      return 'feed'
    case 'post':
      return 'sort'
    default:
      return 'lights'
  }
}
function shuffle(a: number[], rand: () => number) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export class TableGame {
  kind: Puzzle
  rand: () => number
  cells: number[] = []
  goal: number[] = []
  matched = new Set<number>()
  first = -1
  second = -1
  played = 0
  round = 1
  tries = 0
  misses = 0
  playing = false
  flash = -1
  won = false
  lost = false
  get memory() {
    return this.kind === 'cards' || this.kind === 'pairs'
  }
  get switches() {
    return this.kind === 'lights' || this.kind === 'rail'
  }
  constructor(id: Task, rand = Math.random) {
    this.kind = puzzle(id)
    this.rand = rand
    if (this.memory) this.cells = shuffle([...range(6), ...range(6)], rand)
    else if (this.switches) {
      this.cells = Array(9).fill(1)
      // Scramble from a solved grid using the very same legal moves.
      for (const i of shuffle(range(9), rand).slice(0, 4)) this.flip(i)
    } else if (this.kind === 'sort') this.cells = shuffle(range(9), rand)
    else {
      this.cells = range(this.kind === 'feed' ? 3 : 4)
      this.order()
    }
  }
  order() {
    this.played = 0
    const count = this.kind === 'feed' ? 9 : 2 + this.round
    this.goal = []
    while (this.goal.length < count) {
      const i = Math.floor(this.rand() * this.cells.length)
      this.goal.push(i === this.goal.at(-1) ? (i + 1) % this.cells.length : i)
    }
  }
  flip(i: number) {
    this.cells = this.cells.map((c, j) =>
      Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) <= 1 ? 1 - c : c,
    )
  }
  settle() {
    this.first = this.second = -1
    if (this.tries >= 12 && !this.won) this.lost = true
  }
  tap(i: number) {
    if (
      this.won ||
      this.lost ||
      this.playing ||
      this.second >= 0 ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= this.cells.length ||
      this.matched.has(i)
    )
      return 'ignore'
    if (this.switches) {
      this.flip(i)
      this.tries++
      this.won = this.cells.every(Boolean)
    } else if (this.memory) {
      if (this.first === i) return 'ignore'
      if (this.first < 0) {
        this.first = i
        return 'open'
      }
      this.tries++
      if (this.cells[this.first] !== this.cells[i]) {
        this.second = i
        return 'mismatch'
      }
      this.matched.add(this.first)
      this.matched.add(i)
      this.won = this.matched.size === 12
      this.settle()
    } else if (this.kind === 'sort') {
      if (this.cells[i] !== this.played) {
        this.misses++
        return 'wrong'
      }
      this.played++
      this.cells = shuffle(this.cells, this.rand)
      this.won = this.played === 9
    } else {
      if (this.goal[this.played] !== i) {
        this.misses++
        if (this.kind === 'echo') this.played = 0
        return 'wrong'
      }
      if (++this.played === this.goal.length) {
        if (this.kind === 'feed' || this.round === 3) this.won = true
        else {
          this.round++
          this.order()
          return 'next'
        }
      }
    }
    return this.won ? 'won' : 'ok'
  }
}
