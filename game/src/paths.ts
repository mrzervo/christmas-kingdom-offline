import { V, ground, walkable, places, tau, clamp } from './layout.ts'
import { games, ids, type Task } from './activities.ts'
import { isPlace, site, venues, districts } from './kingdom.ts'
import { patrol } from './social.ts'
import { travellers, staff } from './neighbours.ts'
import type { Vector3 } from 'three'

export type Landmark = {
  key: string
  title: string
  p: Vector3
  yaw: number
  game?: Task
  house?: number
  person?: number
  egg?: number
}
export const routes: Task[][] = [
  ['factory', 'post', 'belt'],
  ['train', 'sled', 'sky'],
  ['caves', 'chimes', 'cable'],
  ['dome', 'alpine', 'bridge'],
  ['forest', 'stable', 'duel'],
  ['midway', 'wheel', 'carousel', 'skate'],
  ['cottage', 'cocoa', 'bakery', 'lake'],
]
export const rewards = [
  'Workshop lanterns',
  'Bridge lights',
  'Singing crystals',
  'Aurora arch',
  'Stable lanterns',
  'Fairground lights',
  'Glowing cottages',
]
export const townNames = [
  'Clove Bakery',
  'Santa’s factory',
  'The Storybook Shop',
  'Hearthside Cocoa',
  'The Bell Tower',
  'The Candlemaker',
  'Chocolat',
  'Starling Gifts',
  'The Pine Inn',
  'Yesterday’s Antiques',
  'Carol Hall',
  'The Holly Inn',
  'Winter Flowers',
  'The Ribbon Shop',
  'The Bread Oven',
]
const townGames: Task[] = [
  'bakery',
  'factory',
  'cottage',
  'cocoa',
  'chimes',
  'dome',
  'cocoa',
  'belt',
  'cottage',
  'cottage',
  'chimes',
  'cottage',
  'forest',
  'post',
  'bakery',
]
const lodges = [
  'Juniper',
  'Ember',
  'Nutmeg',
  'Fir',
  'Robin',
  'Bluebell',
  'Willow',
  'Frost',
  'Moonbeam',
  'Cardinal',
  'Hazel',
  'Snowdrop',
  'Mistletoe',
  'Junebug',
]
const names: Partial<Record<Task, string>> = {
  cable: 'Gondola lodge',
  forest: 'Forester’s cabin',
  alpine: 'Alpine waiting room',
  belt: 'Wrapping hall',
  midway: 'Arcade pavilion',
  caves: 'Crystal grotto',
  lake: 'Boathouse',
  carousel: 'Saddlery',
  wheel: 'Wheelhouse',
}
function houseList() {
  const out: Landmark[] = []
  function add(title: string, p: Vector3, yaw: number, game: Task) {
    const house = out.length
    out.push({ key: 'door' + house, title, p, yaw, game, house })
  }
  places.forEach(({ x, z, yaw, kind }, i) => {
    const d = kind === 'tower' ? 2.5 : 3.2
    const dx = ['tower', 'toys', 'cocoa'].includes(kind) ? 0 : -1
    add(
      townNames[i],
      V(x + d * Math.sin(yaw) + dx * Math.cos(yaw), 0, z + d * Math.cos(yaw) - dx * Math.sin(yaw)),
      yaw,
      townGames[i],
    )
  })
  lodges.forEach((l, i) => {
    const a = ((i + 0.5) * tau) / 14
    add(l + ' Cottage', V(42.8 * Math.sin(a), 0, 42.8 * Math.cos(a)), a + Math.PI, townGames[(i + 4) % 15])
  })
  districts
    .filter((d) => d !== 'sled')
    .forEach((d) => {
      const s = site(d),
        front =
          d === 'belt'
            ? 1.26
            : ['post', 'bakery', 'cable', 'stable', 'cottage'].includes(d)
              ? -1.18
              : d === 'dome'
                ? 2.5
                : 0
      add(names[d] || venues[d][1], s.point(front === 0 ? -3.8 : 0, 0, front), s.angle, d)
    })
  add('Snowbell ticket hall', V(3, 0, 24.6), Math.PI, 'train')
  return out
}
let houses: Landmark[] | undefined
export function doors() {
  return (houses ??= houseList())
}
let stops: Landmark[] | undefined
export function stations(): Landmark[] {
  const around: Partial<Record<Task, number[]>> = {
    factory: [2.36, 17, -Math.PI / 2],
    train: [1.6, 22.4, -2.5],
    sky: [-0.68, -7.4, 2.7],
    bridge: [10.53, -4.2, -1],
    chimes: [9.46, 3.41, 1.57],
    cocoa: [-4.4, 5.8, 1.57],
    tree: [0, 2.48, 0],
  }
  return (stops ??= ids.map((id) => {
    const entry = around[id],
      where = games[id].where
    const local = isPlace(where) ? site(where) : null
    const x = ({ cable: -1.7, sled: 1.7, duel: -2.2, skate: 2.2 } as Partial<Record<Task, number>>)[id] || 0
    const p = entry ? V(entry[0], 0, entry[1]) : local!.point(x, 0, 5.9)
    p.y = ground(p.x, p.z)
    return { key: id, title: games[id].title, p, yaw: entry ? entry[2] : local!.angle, game: id }
  }))
}
export function residentsAt(t: number): Landmark[] {
  return travellers.map((key, person) => ({
    key: 'pal' + person,
    person,
    title: staff[key].name,
    p: patrol(person, t).foot,
    yaw: 0,
  }))
}
// A reusable grid for the circular village. A navigation point in front of a
// door is snapped to an open tile, with a clearance for the player's feet.
const N = 301,
  o = 150,
  size = 0.35
let free: Uint8Array
const world = (j: number) => V(((j % N) - o) * size, 0, (Math.floor(j / N) - o) * size)
export function openSpot(p: Vector3) {
  if (!free) {
    free = new Uint8Array(N * N)
    for (let i = 0; i < free.length; i++) {
      const q = world(i)
      free[i] = Number(walkable(q.x, q.z, 0.308))
    }
  }
  const center = Math.round(clamp(p.z / size + o, 1, N - 2)) * N + Math.round(clamp(p.x / size + o, 1, N - 2))
  for (let d = 0; d <= 18; d++) {
    let best = -1,
      min = Infinity
    for (let x = -d; x <= d; x++)
      for (let z = -d; z <= d; z++) {
        const i = center + x + z * N
        if (free[i]) {
          const q = world(i),
            len = Math.hypot(q.x - p.x, q.z - p.z)
          if (len < min) {
            best = i
            min = len
          }
        }
      }
    if (best >= 0) return best
  }
  return o * N + o
}
export function doorstep(stop: Landmark, dist = 1.08) {
  const p = stop.p.clone()
  if (stop.house !== undefined) p.add(V(Math.sin(stop.yaw) * dist, 0, Math.cos(stop.yaw) * dist))
  return world(openSpot(p))
}
export function findTrail(from: Vector3, target: Landmark) {
  const start = openSpot(from),
    end = openSpot(doorstep(target))
  const parent = new Int32Array(free.length),
    queue = new Int32Array(free.length)
  let tail = 1
  queue[0] = start
  parent[start] = -1
  for (let h = 0; h < tail && !parent[end]; h++) {
    const i = queue[h]
    for (const k of [1, -1, N, -N, N - 1, N + 1, 1 - N, -1 - N]) {
      if (parent[i + k] || !free[i + k]) continue
      if (Math.abs(k) > N - 2 && Math.abs(k) !== N) {
        const side = k - Math.sign(k) * N
        if (!free[i + side] || !free[i + Math.sign(k) * N]) continue
      }
      parent[i + k] = i
      queue[tail++] = i + k
    }
  }
  const path: Vector3[] = []
  if (parent[end])
    for (let i = end; i !== -1; i = parent[i]) {
      const p = world(i)
      p.y = ground(p.x, p.z) + 0.058
      path.push(p)
    }
  return path.reverse()
}
