import { CatmullRomCurve3, Vector3, PerspectiveCamera } from 'three'
import { clamp, ground, smooth, flightAt, mix, V } from './layout.ts'

// An arc-length table maps musical cues to distances on one centripetal spline.
// Cubic Hermite tangents are harmonic means of adjacent velocities.
const points = [
  [0, -0.44, 24.66],
  [3, -0.44, 24.66],
  [5, -0.26, 22.75],
  [10, -0.52, 18.4],
  [14, -1.55, 14.35],
  [18, -1.68, 9.55],
  [21, -4.5, 6.6],
  [23, -3.05, 6.36],
  [25, 0.65, 7.15],
  [27, 4.5, 7.33],
  [29, 8.43, 8.97],
  [30.5, 9.88, 7.25],
  [35.9, 9.97, 0.06],
  [39, 10.46, -1.2],
  [42.2, 10.03, -4.29],
  [45, 10.5, -6.9],
  [48, 10.35, -9.61],
  [51, 7.19, -10.17],
  [54, 4, -8.4],
  [56, 3.84, -4],
  [58, 3.45, 0.5],
  [60, 3.04, 5],
  [62, 1.75, 5.92],
  [64, 0, 4.25],
  [65, 0, 4.25],
  [69, 0, 8.1],
  [77, 0, 8.1],
  [85, 0, 8.1],
]
const path = new CatmullRomCurve3(points.map(([, x, z]) => V(x, 0, z)))
path.arcLengthDivisions = 150 * (points.length - 1)
const distances = path.getLengths()
const keys = points.map(([t], i) => [t, distances[150 * i] / path.getLength()])
const slope = (i: number) =>
  i < 0 || i >= keys.length - 1 ? 0 : (keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0])
const speed = (i: number) => (slope(i) * slope(i - 1) > 0 ? 2 / (1 / slope(i) + 1 / slope(i - 1)) : 0)
export function ride(t: number) {
  t = clamp(t, 0, 85)
  const i = keys.findIndex((k) => k[0] > t) - 1
  if (i < 0) return V(0, 1.65, 8.1)
  const [time, a] = keys[i],
    [next, b] = keys[i + 1],
    d = next - time,
    u = (t - time) / d
  const p = path.getPointAt(
    clamp(mix(a, b, smooth(u)) + d * u * (1 - u) * ((1 - u) * speed(i) - u * speed(i + 1))),
  )
  p.y = 1.65 + ground(p.x, p.z)
  return p
}
const gaze = [
  [0, -0.4, 3.9, 10],
  [3, -0.4, 4.1, 10],
  [4, -0.65, 2.54, 19.9],
  [6, -0.8, 2.15, 16],
  [8, 0, 5, 1],
  [10, -2, 2, 13],
  [13, -3.8, 1.75, 12.8],
  [16, -3.6, 1.9, 9.55],
  [19, -5.7, 1.72, 5.8],
  [21, -5.8, 1.45, 5.8],
  [23, 0, 3, 1.7],
  [25, 5, 1.8, 4],
  [28, 9.4, 1.6, 5.7],
  [30.5, 8.6, 1.5, 6.7],
  [36, 8.6, 1.5, -0.52],
  [39, 10.9, 2.4, -5],
  [42.2, 11.55, 2.58, -4.8],
  [44, 15, 11, -14],
  [54, -20, 10, -13],
  [56, 0, 6, -3],
  [57.7, 4.1, 2.1, 4.8],
  [58.7, 6, 1.7, 5],
  [60, 5, 1.7, 3.5],
  [62, 0, 2.5, -1],
  [64, 0, 1.3, 1],
  [65, 0, 1.3, 1],
  [66, 0, 3, -3],
  [69, 0, 11, -3],
  [70.6, 0, 12, -5],
  [75, 0, 13, -6],
  [77, 0, 9, -3],
  [85, 0, 6, -3],
]
function rawLook(t: number) {
  let i = gaze.findIndex((k) => k[0] > t) - 1
  if (i < 0) i = gaze.length - 2
  const a = gaze[i],
    b = gaze[i + 1],
    u = smooth((t - a[0]) / (b[0] - a[0]))
  const v = V(mix(a[1], b[1], u), mix(a[2], b[2], u), mix(a[3], b[3], u))
  if (t >= 30.3 && t < 36.5)
    v.lerp(V(8.6, 1.5, 7 - (t - 30.5) * 1.31 - 0.38), smooth((t - 30.3) / 0.5) * smooth((36.5 - t) / 0.65))
  if (t >= 42.2 && t < 54.8)
    v.lerp(
      flightAt(clamp((t - 42.2) / 12)).add(V(-3, 0, 0)),
      smooth((t - 42.2) / 1.8) * smooth((54.8 - t) / 2.1),
    )
  return v
}
export const cueTimes = [
  0.07,
  2.89,
  4.84,
  7.1,
  7.8,
  8.48,
  20.9,
  ...Array.from({ length: 8 }, (_, i) => 30.65 + i * 0.749),
  42.2,
  65,
  77,
]
export function globePose(aspect: number) {
  // Fit the spherical silhouette into the space between the heading and controls.
  const size = Math.min(0.618, aspect * 0.935),
    dist = 56 * Math.sqrt(1 + 1 / (Math.tan((Math.PI * 26) / 180) * size) ** 2)
  const angle = 0.256
  const centre = V(0, 16, 0),
    eye = V(0, Math.sin(angle) * dist, Math.cos(angle) * dist).add(centre)
  return { size, eye, pitch: -angle }
}
export function cameraPose(
  c: PerspectiveCamera,
  eye: Vector3,
  yaw: number,
  pitch: number,
  entry: number,
  aspect: number,
) {
  const h = globePose(aspect)
  const blend = smooth(entry)
  c.position.copy(h.eye).lerp(eye, blend)
  // Clear the new outer rooftops before sinking to Santa’s eye level.
  const arc = smooth((entry - 0.48) / 0.29) * smooth((1 - entry) / 0.18)
  c.position.y += 8.2 * arc
  c.rotation.set(mix(h.pitch, pitch, blend) - arc * 0.29, yaw * blend, 0, 'YXZ')
  c.far = Math.max(700, h.eye.length() + 90)
  c.aspect = aspect
  c.fov = mix(52, aspect < 0.8 ? 84 : 71, blend)
  c.updateProjectionMatrix()
  c.updateMatrixWorld()
}
// Smooth directions on the unit sphere to avoid the whip as a target passes nearby.
export function lookAt(t: number) {
  const v = V(),
    center = ride(t)
  for (let j = -10; j <= 10; j++) {
    const q = clamp(t + j * 0.114, 0, 85)
    v.addScaledVector(rawLook(q).sub(ride(q)).normalize(), 0.5 + 0.5 * Math.cos((j * Math.PI) / 11))
  }
  return center.add(v.normalize().multiplyScalar(6))
}
