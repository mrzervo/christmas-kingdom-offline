import { Vector3, Box3, Ray } from 'three'
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const clamp = (x: number, l = 0, h = 1) => Math.max(l, Math.min(h, x))
export const smooth = (x: number) => {
  const a = clamp(x)
  return a * a * (3 - 2 * a)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const seed = (s: number) => () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
export const tau = 2 * Math.PI
export const windAt = (t: number) =>
  0.46 * Math.sin(0.73 * t) + 0.31 * Math.sin(0.27 * t + 1.5) + 0.19 * Math.sin(1.24 * t)
export const buildings: [number, number, number, string][] = [
  [-7, 14, 1, 'bakery'],
  [7, 17, -1, 'toys'],
  [10.8, 13.1, 2, 'Books'],
  [-9, 5, 1, 'cocoa'],
  [-8, -11, 0, 'tower'],
  [-10, -2, 1, 'Candles'],
  [-15, 12, 1, 'Chocolat'],
  [-17, 4, 1, 'Gifts'],
  [-18, -4, 1, 'The Inn'],
  [17, -5, -1, 'Antiques'],
  [13, -14.66, 0, 'Carols'],
  [5, -17, 0, 'The Inn'],
  [-2, -18, 0, 'Flowers'],
  [-14, -12, 0, 'Gifts'],
  [17.5, 10, -1, 'Bakery'],
]
export const places = buildings.map(([x, z, q, kind]) => ({ x, z, yaw: (q * Math.PI) / 2, kind }))
export const lamps = [
  [-2.8, 19],
  [3, 14.8],
  [-3.2, 10.3],
  [3.4, 8.4],
  [-4.9, 1],
  [12.1, -9.9],
  [3.7, -10.58],
  [-4.5, -6.8],
  [16, 8],
  [-12, 8],
]
export const pines: number[][] = [
  [-3.55, 21, 5.7],
  [3.8, 21.2, 5],
  [-4.8, 8.8, 4.2],
  [-5.4, -2, 6],
  [6.33, -5, 4.2],
  [16.2, -0.55, 5],
  [-12.8, 9, 6.6],
  [0.5, -12, 7],
  [8.3, -12.3, 5.4],
]
const rnd = seed(24)
for (let i = 0; i < 85; i++) {
  const a = (tau * (i + rnd() * 0.6)) / 85,
    r = 21.1 + rnd() * 1.54
  if (
    (Math.abs(Math.sin(a)) > 0.21 || Math.cos(a) < 0) &&
    i % 4 !== 0 &&
    i % 9 !== 2 &&
    (i % 11 < 6 || i > 79)
  )
    pines.push([r * Math.sin(a), r * Math.cos(a), 3.3 + rnd() * 5.8])
}
export const chimes = Array.from({ length: 8 }, (_, i) => V(8.6, 1.42, 7 - i))
export const lever = V(0, 1.03, 1.15),
  bell = V(11.55, 2.58, -4.8),
  mug = V(-5.8, 1.22, 5.8),
  star = V(0, 14.25, -3),
  lantern = V(-1.2, 1.99, 22)
export const onBridge = (x: number, z: number) => Math.abs(x - 10.5) < 1.47 && z <= -1 && z >= -9
export const ground = (x: number, z: number) =>
  onBridge(x, z) ? 0.86 * Math.sin((Math.PI * (-1 - z)) / 8) : 0
export type Solid = { box: Box3; kind: string }
export const solids: Solid[] = []
function add(x: number, z: number, w: number, d: number, h: number, kind = 'wall') {
  solids.push({ box: new Box3(V(x - w / 2, -0.1, z - d / 2), V(x + w / 2, h, z + d / 2)), kind })
}
places.forEach(({ x, z, kind }) =>
  add(
    x,
    z,
    kind === 'tower' ? 4.5 : 6,
    kind === 'tower' ? 4.5 : 6,
    kind === 'tower' ? 15 : 5.85,
    kind === 'toys' ? 'workshop' : 'wall',
  ),
)
lamps.forEach(([x, z]) => add(x, z, 0.24, 0.24, 3.4))
for (const s of [-1, 1]) {
  add(2.14 * s, 22, 0.46, 0.55, 4.5)
  add(10.5 + s * 1.43, -5, 0.12, 7.8, 1.87, 'rail')
}
for (const [x, z, h] of pines) add(x, z, h * 0.16, h * 0.16, h, 'pine')
add(2.16, 23.14, 0.35, 0.36, 2.31, 'station')
add(0, -3, 3.7, 3.7, 13.7, 'pine')
add(6, 4, 3.4, 3.4, 1.3, 'ice')
add(0, 1.1, 0.62, 0.52, 1.05, 'lever')
add(8.6, 3.5, 0.26, 7.62, 2.7, 'chime')
add(-3.08, 13, 0.42, 0.72, 0.8)
add(11.66, -4.8, 0.3, 0.32, 3.35, 'bell')
add(-5.8, 5.8, 0.35, 0.55, 1.1, 'mug')
export function walkable(x: number, z: number, r = 0.29) {
  if (x * x + z * z > 51.45 ** 2) return false
  // Only solid walls block passage. The open platforms, footpaths and
  // spaces between neighbouring buildings share the same navigation mesh.
  if (x * x + z * z > 34 ** 2) {
    const sector = tau / 14,
      a = Math.atan2(x, z),
      i = Math.round(a / sector),
      r0 = Math.sqrt(x * x + z * z)
    const front = (i + 14) % 14,
      zLocal = 40 - r0 * Math.cos(a - i * sector)
    const side = Math.abs(r0 * Math.sin(a - i * sector))
    const face = front === 1 ? 1 : [0, 2, 7, 10, 11].includes(front) ? -1.46 : front === 8 ? 2.15 : -10
    if (side < (front === 8 ? 2.55 : 4.47) + r && zLocal < face + r && zLocal > face - 4 - r) return false
    const gap = sector * 0.5 - Math.abs(a - i * sector),
      chaletZ = 40 - r0 * Math.cos(gap)
    if (r0 * Math.sin(gap) < 2.625 + r && chaletZ < -3 + r && chaletZ > -7 - r) return false
  }
  if (z < -1.48 && z > -8.52 && x > 9.3 && x < 11.7 && !onBridge(x, z)) return false
  for (const {
    box: { min, max },
  } of solids)
    if (x > min.x - r && x < max.x + r && z > min.z - r && z < max.z + r) return false
  return true
}
const ray = new Ray(),
  hit = V()
export function blocked(a: Vector3, b: Vector3, ignore = '') {
  const max = a.distanceTo(b) - 0.13
  ray.origin.copy(a)
  ray.direction.subVectors(b, a).normalize()
  for (const { box, kind } of solids)
    if (kind !== ignore && ray.intersectBox(box, hit) && hit.distanceTo(a) < max) return true
  return false
}
export function flightAt(p: number) {
  return V(
    19.5 - 38.7 * p,
    11 + 9 * Math.sin(Math.PI * p) - p + 0.24 * Math.sin(6 * Math.PI * p),
    -13 + 3 * p,
  )
}
