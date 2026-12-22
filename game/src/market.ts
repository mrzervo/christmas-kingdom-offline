import { cabDeck, benchTop, railFrame } from './rideMounts.ts'
import * as T from 'three'
import { fromLens, jointHeights } from './hands.ts'
import { ribbonColors } from './eve.ts'
import { V, tau, smooth } from './layout.ts'
import { group, kit, mesh, softMap, type Surfaces } from './materials.ts'
import { railRadius, trackPoint, paints, giftPos } from './excursions.ts'
import type { Game } from './game.ts'

const { cos, sin, PI } = Math
const spruce = 0x075345,
  jade = 0x118371,
  cherry = 0xc71732,
  gold = 0xf4ae3d,
  ivory = 0xffe7b7,
  brass = 0xad6527,
  cocoa = 0x6b2f1e,
  walnut = 0x3c1a15,
  ink = 0x0c1c2c,
  wine = 0x7c0d23,
  white = 0xfdf9ed
const rot = (x = 0, y = 0, z = 0) => new T.Euler(x, y, z, 'YXZ')
const X = rot(PI / 2),
  Z = rot(0, 0, PI / 2)
type Rot = T.Euler
// A small shared palette and instancing keep the track, brasswork, toys
// and architectural details cheap even in an aerial view of the entire village.
export function additions(root: T.Group, m: Surfaces, g: Game) {
  const enamel = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.56,
    metalness: 0.097,
    emissive: 0x110904,
  })
  const light = new T.MeshBasicMaterial({ color: new T.Color(2.2, 1.56, 0.96) })
  const kits: ReturnType<typeof kit>[] = []
  function builder(parent: T.Group) {
    const k = kit(parent)
    kits.push(k)
    const make = (
      kind: 'box' | 'ball' | 'rod' | 'cone' | 'band',
      color: number,
      x: number,
      y: number,
      z: number,
      a: number,
      b = a,
      c = a,
      rotation?: Rot,
      hot = false,
    ) =>
      k.put(
        kind,
        hot ? light : color === gold ? m.brass : color === white ? m.snow : enamel,
        V(x, y, z),
        V(a, b, c),
        rotation,
        color === gold ? 0xffeda4 : color,
      )
    return {
      box: (
        c: number,
        x: number,
        y: number,
        z: number,
        a: number,
        b: number,
        d: number,
        r?: Rot,
        l = false,
      ) => make('box', c, x, y, z, a, b, d, r, l),
      bead: (c: number, x: number, y: number, z: number, a: number, b = a, d = a, l = false) =>
        make('ball', c, x, y, z, a, b, d, undefined, l),
      rod: (c: number, x: number, y: number, z: number, r: number, h: number, a?: Rot) =>
        make('rod', c, x, y, z, r, h, r, a),
      hoop: (c: number, x: number, y: number, z: number, r: number, a?: Rot) =>
        make('band', c, x, y, z, r, r, r, a),
      roof: (c: number, x: number, y: number, z: number, r: number, h: number, a?: Rot) =>
        make('cone', c, x, y, z, r, h, r, a),
    }
  }
  const sign = (
    parent: T.Group,
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    angle = 0,
  ) => {
    const cv = document.createElement('canvas')
    cv.width = 768
    cv.height = 172
    const c = cv.getContext('2d')!
    c.fillStyle = '#113b35'
    c.fillRect(0, 0, 768, 172)
    c.lineWidth = 6
    c.strokeStyle = '#ebbd65'
    c.strokeRect(5, 5, 758, 162)
    c.lineWidth = 2
    c.strokeRect(16, 16, 736, 140)
    c.textAlign = 'center'
    c.font = 'bold 80px Georgia,serif'
    c.textBaseline = 'middle'
    c.fillStyle = '#ffdf98'
    c.fillText(text, 384, 91, 678)
    const texture = new T.CanvasTexture(cv)
    texture.colorSpace = T.SRGBColorSpace
    const obj = mesh(
      parent,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }),
      V(x, y, z),
    )
    obj.rotation.y = angle
  }
  const decor = group(root)
  decor.name = 'Snowbell railway and stations'
  const line = builder(decor)
  const sleepers = 320
  for (let i = 0; i < sleepers; i++) {
    const a = (i * tau) / sleepers,
      v = trackPoint(a, railRadius, 0.038)
    line.box(walnut, v.x, 0.043, v.z, 0.205, 0.085, 1.54, rot(0, a))
    if (!(i % 2)) {
      for (const dr of [-0.53, 0.53]) {
        const s = trackPoint(a, railRadius + dr)
        line.box(ink, s.x, 0.128, s.z, 1.022, 0.143, 0.076, rot(0, a))
      }
      const s = trackPoint(a, 26.41)
      line.rod(spruce, s.x, 0.306, s.z, 0.049, 0.712)
      line.bead(i % 8 ? 0xffb13c : 0xfc4d31, s.x, 0.716, s.z, 0.066, 0.066, 0.066, true)
      line.box(gold, s.x, 0.465, s.z, 1.041, 0.049, 0.066, rot(0, a))
    }
  }
  // The lantern tunnel is open along the inside, so the square remains visible.
  for (let i = 0; i < 38; i++) {
    const a = (tau * i) / 38 + 0.097,
      high = i >= 11 && i <= 18
    const p = trackPoint(a, railRadius - 1.115)
    line.rod(spruce, p.x, 1.18, p.z, 0.064, 2.38)
    for (let j = 0; j < 9; j++)
      line.rod(white, p.x, 0.276 + j * 0.241, p.z, 0.069, 0.083, rot(0.21, a, 0.172))
    line.rod(gold, p.x, 2.32, p.z, 0.118, 0.124)
    line.bead(0xffbf6b, p.x, 2.533, p.z, 0.167, 0.22, 0.167, true)
    line.roof(wine, p.x, 2.788, p.z, 0.213, 0.173)
    if (high) {
      const end = trackPoint(a, railRadius + 1.12)
      for (const q of [p, end]) line.rod(spruce, q.x, 2.128, q.z, 0.051, 4.26)
      const mid = trackPoint(a)
      line.box(spruce, mid.x, 4.26, mid.z, 0.165, 0.198, 2.64, rot(0, a))
      line.box(white, mid.x, 4.39, mid.z, 0.206, 0.11, 2.64, rot(0, a))
      for (let j = -6; j <= 6; j++) {
        const point = trackPoint(a, railRadius + 0.173 * j)
        line.bead(
          j % 2 ? 0xffbd54 : 0xff6243,
          point.x,
          3.83 + 0.048 * Math.abs(j),
          point.z,
          0.055,
          0.079,
          0.056,
          true,
        )
      }
    }
  }
  for (const [x, z, a, name] of [
    [2.16, 23.14, -1.97, 'SNOWBELL RAIL'],
    [-1.77, -8.96, 0, 'SLEIGH PORT'],
  ] as [number, number, number, string][]) {
    const post = group(root, V(x, 0, z))
    post.rotation.y = a
    const b = builder(post)
    b.rod(cherry, 0, 1.09, 0, 0.084, 2.18)
    for (let i = 0; i < 10; i++) b.rod(white, 0, 0.15 + i * 0.21, 0, 0.092, 0.103, rot(0.04, 0, 0.33))
    for (const y of [0.11, 1.32, 1.99]) b.rod(gold, 0, y, 0, 0.128, 0.127)
    b.box(walnut, 0, 1.662, 0, 1.64, 0.462, 0.126)
    b.box(white, 0, 1.93, 0, 1.71, 0.099, 0.23)
    b.bead(0xffbf51, 0, 2.263, 0, 0.154, 0.154, 0.154, true)
    b.roof(spruce, 0, 2.441, 0, 0.21, 0.18)
    sign(post, name, 0, 1.66, 0.07, 1.57, 0.396)
  }
  function carriage(engine: boolean, open: boolean) {
    const body = group(root)
    body.name = engine ? 'Snowbell locomotive' : open ? 'Panorama car' : 'Coach'
    const d = builder(body)
    d.box(ink, 0, 0.39, 0, 1.31, 0.18, 2.94)
    d.box(cherry, 0, 0.637, 0, 1.48, 0.36, 2.87)
    d.box(gold, 0, 0.474, 0, 1.51, 0.056, 2.947)
    d.rod(ink, 0, 0.386, 0, 0.089, 3.56, X)
    for (const k of [-1, 1]) {
      for (const j of [-1, 0, 1]) {
        d.rod(ink, k * 0.66, 0.31, j * 0.936, 0.3, 0.211, Z)
        d.rod(cherry, k * 0.779, 0.31, j * 0.936, 0.237, 0.069, Z)
        d.hoop(gold, k * 0.819, 0.31, j * 0.936, 0.23, rot(0, PI / 2))
        d.rod(gold, k * 0.84, 0.31, j * 0.936, 0.074, 0.086, Z)
      }
      d.rod(gold, k * 0.725, 1.008, 0, 0.041, 2.78, X)
      for (let i = -6; i <= 6; i++)
        d.bead(i % 3 ? 0xffc853 : 0xff4239, k * 0.75, 0.734, i * 0.21, 0.039, 0.039, 0.039, true)
    }
    if (engine) {
      d.rod(spruce, 0, 1.148, 0.391, 0.536, 1.972, X)
      for (let j = 0; j < 6; j++) d.rod(gold, 0, 1.148, 1.36 - j * 0.356, 0.551, 0.043, X)
      d.rod(ink, 0, 1.148, 1.414, 0.488, 0.109, X)
      d.rod(gold, 0, 1.148, 1.483, 0.357, 0.079, X)
      d.bead(0xffce79, 0, 1.158, 1.539, 0.256, 0.256, 0.082, true)
      d.rod(ink, 0, 1.872, 1, 0.194, 0.716)
      d.rod(brass, 0, 2.196, 1, 0.243, 0.124)
      d.rod(gold, 0, 2.254, 1, 0.262, 0.057)
      d.rod(cherry, 0, 1.715, 0.126, 0.21, 0.227)
      d.bead(gold, 0, 1.834, 0.126, 0.198, 0.124, 0.198)
      // The driver's eyes are 2.46 m above the engine deck. The old roof
      // sat below them. Keep the lens in an open, glazed pilot house.
      d.box(cherry, 0, 1.247, -0.923, 1.376, 0.894, 1.045)
      d.box(walnut, 0, 1.708, 0.26, 1.38, 0.44, 0.42)
      d.box(spruce, 0, 1.74, 0.035, 1.381, 0.381, 0.074)
      d.box(brass, 0, cabDeck - 0.047, 0.244, 1.433, 0.094, 0.52)
      d.box(gold, 0, cabDeck - 0.009, -0.021, 1.442, 0.022, 0.039)
      const roof = group(body)
      roof.name = 'Cab canopy'
      const cab = builder(roof)
      cab.box(spruce, 0, 3.141, -0.48, 1.692, 0.137, 2.02)
      cab.box(walnut, 0, 3.069, -0.48, 1.56, 0.046, 1.85)
      cab.box(gold, 0, 3.039, -0.48, 1.648, 0.042, 2.02)
      cab.box(cherry, 0, 1.682, -1.417, 1.43, 0.47, 0.1)
      cab.box(wine, 0, 2.987, 0.447, 1.49, 0.106, 0.117)
      for (const side of [-1, 1]) {
        cab.box(cherry, side * 0.671, 1.516, -0.548, 0.107, 0.826, 1.714)
        cab.box(gold, side * 0.693, 1.937, -0.515, 0.119, 0.052, 1.938)
        for (const z of [-1.403, 0.419]) {
          cab.box(wine, side * 0.69, 2.48, z, 0.101, 1.157, 0.098)
          cab.rod(gold, side * 0.616, 2.486, z, 0.022, 1.143)
          for (const y of [1.997, 2.925]) cab.rod(brass, 0.617 * side, y, z, 0.048, 0.087)
          cab.box(cherry, 0.531 * side, 2.937, z, 0.43, 0.087, 0.078, rot(0, 0, -0.45 * side))
        }
        cab.rod(gold, 0.678 * side, 2.482, -0.68, 0.023, 1.112)
        cab.box(0xffaa4d, 0.317 * side, 2.459, -1.412, 0.53, 0.913, 0.044, undefined, true)
        cab.box(wine, 0.318 * side, 2.478, -1.438, 0.611, 0.043, 0.044)
        for (let j = 0; j < 6; j++)
          cab.bead(j % 2 ? ivory : cherry, side * 0.759, 2.981, 0.33 - j * 0.323, 0.038, 0.041, 0.038, true)
      }
      // A scalloped fir garland just under the lintel, and warm brass lamps.
      for (let j = -13; j <= 13; j++) {
        const x = j * 0.049,
          y = 3.042 - 0.109 * Math.cos(4.9 * x)
        cab.bead(j % 2 ? spruce : jade, x, y, 0.352, 0.061, 0.053, 0.051)
        if (j % 2 === 0) cab.bead(j % 4 ? 0xffbb67 : 0xf73840, x, y - 0.032, 0.305, 0.019, 0.021, 0.019, true)
      }
      for (const side of [-1, 1]) {
        const x = side * 0.549
        cab.rod(brass, x, 2.91, 0.305, 0.012, 0.24)
        cab.rod(walnut, x, 2.814, 0.305, 0.064, 0.046)
        cab.bead(0xffbb55, x, 2.738, 0.305, 0.054, 0.087, 0.054, true)
        cab.rod(gold, x, 2.664, 0.305, 0.063, 0.026)
      }
      // Raised dials sit below the glass with marked faces, hubs and needles.
      for (const [i, x] of [-0.37, -0.108, 0.155, 0.417].entries()) {
        d.rod(brass, x, 1.812, -0.034, 0.113, 0.064, X)
        d.rod(gold, x, 1.812, -0.071, 0.102, 0.015, X)
        d.rod(ivory, x, 1.812, -0.083, 0.089, 0.012, X)
        for (let j = -4; j <= 4; j++) {
          const a = j * 0.516
          d.box(
            j === -4 ? cherry : ink,
            x + Math.sin(a) * 0.071,
            1.812 + Math.cos(a) * 0.071,
            -0.091,
            0.005,
            0.016,
            0.004,
            rot(0, 0, -a),
          )
        }
        const a = [0.84, -0.48, 0.4, -0.98][i]
        d.box(
          cherry,
          x + Math.sin(a) * 0.034,
          1.812 + Math.cos(a) * 0.034,
          -0.094,
          0.009,
          0.072,
          0.006,
          rot(0, 0, -a),
        )
        d.bead(ink, x, 1.812, -0.098, 0.016)
      }
      // Curved brass boiler trim, cab visor, copper bell and a lit wreath.
      for (const side of [-1, 1]) {
        d.rod(gold, 0.49 * side, 1.42, 0.32, 0.034, 1.92, X)
        d.bead(gold, 0.49 * side, 1.42, 1.29, 0.058)
        d.rod(brass, 0.383 * side, 1.61, 0.56, 0.048, 0.33)
        d.rod(gold, 0.383 * side, 1.78, 0.56, 0.066, 0.047)
        for (let i = 0; i < 6; i++)
          d.bead(i % 2 ? ivory : cherry, side * 0.769, 1.87, -0.48 - i * 0.18, 0.039, 0.039, 0.039, true)
        d.box(gold, 0.573 * side, 0.68, 1.5, 0.155, 0.26, 0.067)
        d.bead(0xffbf44, 0.573 * side, 0.72, 1.56, 0.118, 0.118, 0.068, true)
      }
      for (let i = 0; i < 18; i++) {
        const a = (tau * i) / 18
        d.bead(i % 4 ? spruce : jade, 0.432 * sin(a), 1.143 + 0.433 * cos(a), 1.505, 0.096, 0.095, 0.066)
        if (i % 2 === 0) d.bead(i % 4 ? cherry : gold, 0.439 * sin(a), 1.143 + 0.44 * cos(a), 1.559, 0.047)
      }
      for (const j of [-1, 1]) d.bead(cherry, 0.106 * j, 1.58, 1.56, 0.143, 0.08, 0.057)
      d.rod(brass, 0, 1.028, -1.477, 0.294, 0.092, X)
      sign(body, 'NO. 25', 0, 1.095, -1.429, 0.853, 0.296, PI)
    } else {
      for (const k of [-1, 1]) {
        d.box(open ? cherry : jade, k * 0.682, 0.982, 0, 0.085, 0.526, 2.81)
        d.box(gold, k * 0.682, 1.232, 0, 0.095, 0.065, 2.81)
        if (!open)
          for (let j = -2; j < 3; j++) {
            d.box(0xffaf54, k * 0.663, 1.574, j * 0.546, 0.054, 0.593, 0.456, undefined, true)
            d.box(wine, k * 0.677, 1.56, j * 0.546 + 0.249, 0.083, 0.77, 0.068)
          }
      }
      if (!open) {
        d.box(wine, 0, 1.36, 0, 1.28, 1.168, 2.81)
        d.box(spruce, 0, 1.986, 0, 1.558, 0.179, 2.95)
        d.box(white, 0, 2.108, 0, 1.493, 0.105, 2.931)
        for (let j = -2; j <= 2; j++) d.box(gold, 0, 1.16, j * 0.565, 1.453, 0.047, 0.046)
      } else {
        for (const s of [-1, 1])
          for (let i = -9; i <= 9; i++) {
            const h = 1.152 - 0.119 * cos(i * 0.64)
            d.bead(spruce, s * 0.733, h, i * 0.14, 0.071, 0.084, 0.109)
            if (i % 2 === 0) d.bead(i % 4 ? cherry : gold, 0.783 * s, h, i * 0.14, 0.053, 0.053, 0.054, true)
          }
        d.box(walnut, 0, 0.773, 0, 1.34, 0.147, 2.774)
        d.rod(gold, 0, 1.36, 1.314, 0.047, 1.414, Z)
        for (const k of [-1, 1]) d.rod(cherry, 0.66 * k, 1.084, 1.314, 0.062, 0.521)
        d.box(wine, 0, benchTop - 0.2175, -0.73, 1.244, 0.435, 0.547)
      }
    }
    return body
  }
  const engine = carriage(true, false),
    seat = carriage(false, true),
    coach = carriage(false, false)
  // The side window travels with the open observation car. It retracts
  // outside the seat shot so the chase and portrait views stay unobstructed.
  const windowFrame = group(seat)
  windowFrame.name = 'Observation window'
  const pane = builder(windowFrame)
  pane.box(walnut, 0.667, 1.346, 0, 0.081, 0.188, 2.76)
  pane.box(brass, 0.612, 1.434, 0, 0.144, 0.046, 2.8)
  pane.box(spruce, 0.664, 2.552, 0, 0.118, 0.14, 2.797)
  pane.box(gold, 0.615, 2.473, 0, 0.068, 0.024, 2.815)
  for (const side of [-1, 1]) {
    for (const z of [0.432, 1.293]) {
      pane.box(wine, 0.669, 1.968, z * side, 0.091, 1.124, 0.065)
      pane.rod(brass, 0.611, 1.974, z * side, 0.019, 1.114)
    }
    pane.box(0x8a1429, 0.603, 1.974, side * 0.545, 0.064, 1.034, 0.151)
    pane.box(gold, 0.588, 1.858, side * 0.545, 0.109, 0.061, 0.176)
    pane.box(wine, 0.653, 2.428, side * 0.364, 0.07, 0.058, 0.196, rot(-side * 0.65, 0, 0))
  }
  for (let j = -9; j <= 9; j++) {
    const z = j * 0.047,
      y = 2.51 - 0.048 * Math.cos(z * 7)
    pane.bead(spruce, 0.613, y, z, 0.052, 0.043, 0.056)
    if (j % 2 === 0) pane.bead(j % 4 ? cherry : ivory, 0.57, y - 0.011, z, 0.023, 0.023, 0.023, true)
  }
  // Quartered driving cranks and brass coupling rods share the real axle
  // rotation. All three journals on a side turn together.
  const drive = [-1, 1].map((sign) => {
    const rod = group(engine)
    const b = builder(rod)
    b.box(gold, sign * 0.913, 0, 0, 0.065, 0.067, 1.881)
    b.box(wine, sign * 0.949, 0, 0, 0.013, 0.022, 1.866)
    const axles = [-0.936, 0, 0.936].map((z) => {
      b.rod(gold, sign * 0.922, 0, z, 0.067, 0.112, Z)
      b.rod(ink, sign * 0.98, 0, z, 0.032, 0.011, Z)
      const hub = group(engine, V(sign * 0.845, 0.31, z)),
        r = builder(hub)
      for (let j = 0; j < 4; j++) r.box(brass, 0, 0, 0, 0.025, 0.407, 0.022, rot((j * PI) / 4))
      r.box(gold, 0.036 * sign, 0.062, 0, 0.033, 0.147, 0.056)
      return hub
    })
    return { rod, axles }
  })
  const smoke = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: softMap(),
      depthWrite: false,
      color: 0xd4e6ff,
      transparent: true,
      opacity: 0.43,
    }),
    22,
  )
  smoke.frustumCulled = false
  root.add(smoke)
  const dummy = new T.Object3D()
  // The former toy chalet occupies this exact footprint. The bench is behind
  // the open doorway, with all features in world coordinates.
  const room = group(root, V(7, 0, 17))
  room.rotation.y = -PI / 2
  room.name = 'Santa’s toy factory'
  const d = builder(room)
  // Inward-swinging doors with a pierced sunburst, brass corners and rails.
  const leaves = [-1, 1].map((side) => {
    const hinge = group(room, V(side * 1.043, 0.073, 2.972)),
      panel = builder(hinge),
      x = -side * 0.518
    panel.box(spruce, x, 1.314, 0, 1.029, 2.624, 0.102)
    for (let j = 0; j < 6; j++)
      panel.box(j % 2 ? 0x083d37 : 0x164b3d, -side * (0.102 + j * 0.165), 1.29, 0.055, 0.158, 2.51, 0.026)
    for (const y of [0.17, 0.98, 2.46]) {
      panel.box(walnut, x, y, 0.083, 0.971, 0.091, 0.045)
      panel.box(gold, x, y + 0.043, 0.104, 0.972, 0.012, 0.024)
      for (const k of [-1, 1]) panel.bead(gold, x + k * 0.37, y, 0.119, 0.021)
    }
    for (const s of [-1, 1]) panel.box(gold, x + s * 0.459, 1.33, 0.079, 0.019, 2.57, 0.042)
    panel.bead(gold, -side * 0.852, 1.22, 0.156, 0.069)
    panel.hoop(gold, x, 1.82, 0.118, 0.327)
    for (let i = 0; i < 8; i++) {
      let a = (i * PI) / 4
      panel.box(gold, x + 0.119 * sin(a), 1.82 + 0.119 * cos(a), 0.129, 0.023, 0.249, 0.016, rot(0, 0, -a))
      panel.bead(0xffbe55, x + 0.326 * sin(a), 1.82 + 0.326 * cos(a), 0.159, 0.023, 0.023, 0.023, true)
    }
    panel.bead(0xffbd4e, x, 1.82, 0.135, 0.085, 0.085, 0.04, true)
    return hinge
  })

  d.box(cocoa, 0, 0.015, 0, 5.97, 0.085, 6)
  for (let i = -10; i <= 10; i++) d.box(i % 2 ? 0x904626 : 0x78361d, i * 0.284, 0.07, 0, 0.277, 0.036, 5.94)
  d.box(0x164e45, 0, 2.135, -2.679, 5.92, 4.32, 0.174)
  d.box(wine, 0, 4.146, 0, 5.935, 0.16, 5.98)
  // A triangular prism keeps the gable above the doorway and the toy bench.
  const gable = new T.Shape()
  gable.moveTo(-3, 0)
  gable.lineTo(3, 0)
  gable.lineTo(0, 2.75)
  gable.closePath()
  mesh(
    room,
    new T.ExtrudeGeometry(gable, { depth: 5.93, bevelEnabled: false }),
    new T.MeshStandardMaterial({ color: wine, roughness: 0.77 }),
    V(0, 4.02, -2.965),
  )
  for (const s of [-1, 1]) {
    d.box(spruce, 2.886 * s, 2.13, 0, 0.181, 4.36, 5.99)
    d.box(0xa4322a, s * 2.02, 2.085, 2.906, 1.866, 4.17, 0.143)
    d.box(walnut, s * 1.12, 1.55, 2.974, 0.198, 3.11, 0.235)
    d.box(walnut, s * 2.896, 2.015, 2.967, 0.17, 4.096, 0.215)
    d.box(spruce, s * 1.638, 5.315, 0, 4.67, 0.225, 6.552, rot(0, 0, -s * 0.733))
    d.box(white, s * 1.626, 5.478, 0, 4.765, 0.201, 6.672, rot(0, 0, -s * 0.733))
    for (let j = 0; j < 23; j++) {
      const x = s * (0.071 + j * 0.145),
        y = 6.694 - j * 0.13
      d.bead(0xffc354, x, y, 3.288, 0.061, 0.069, 0.056, true)
      d.bead(j % 3 === 0 ? jade : spruce, x, 2.79 + 0.28 * (j / 22) ** 2, 3.032, 0.132, 0.152, 0.144)
      if (j % 2) d.bead(0xffb841, x, 2.7 + 0.28 * (j / 22) ** 2, 3.166, 0.046, 0.054, 0.055, true)
    }
    for (let i = -2; i <= 2; i++) d.box(walnut, s * 2.71, 2.024, i * 1.235, 0.19, 4, 0.156)
    for (const w of [1.96]) {
      d.box(walnut, w * s, 1.615, 3.049, 1.223, 1.987, 0.124)
      for (const k of [-1, 1])
        for (let i = -1; i <= 1; i++)
          d.box(0xffa54a, w * s + k * 0.256, 1.675 + i * 0.553, 3.135, 0.448, 0.483, 0.052, undefined, true)
      d.box(white, w * s, 0.664, 3.171, 1.422, 0.13, 0.346)
    }
    for (let j = 0; j < 6; j++) {
      d.box(walnut, s * 2.164, j * 0.55 + 0.325, -2.449, 1.21, 0.094, 0.607)
      for (let k = 0; k < 3; k++) {
        const x = s * (1.791 + 0.32 * k),
          y = j * 0.55 + 0.561
        d.box([cherry, jade, gold][(j + k) % 3], x, y, -2.36, 0.271, 0.36, 0.33)
        d.box(ivory, x, y, -2.36, 0.041, 0.375, 0.343)
      }
    }
    d.box(cherry, s * 2.553, 0.468, -0.628, 0.696, 0.87, 3.33)
    d.box(gold, s * 2.553, 0.934, -0.628, 0.752, 0.087, 3.351)
    for (let i = 0; i < 9; i++) {
      d.box(walnut, s * 2.645, 1.918, -0.66 + 0.315 * i, 0.122, 1.578, 0.067)
    }
    d.rod(wine, s * 1.53, 1.114, -1.91, 0.106, 2.227)
    d.rod(gold, s * 1.53, 2.214, -1.91, 0.194, 0.081)
  }
  // Clerestory and the clock set into the front gable.
  d.box(walnut, 0, 3.45, 2.933, 5.89, 1.072, 0.148)
  sign(room, 'SANTA’S FACTORY', 0, 3.452, 3.095, 3.613, 0.684)
  d.rod(gold, 0, 4.885, 3.08, 0.729, 0.15, X)
  d.bead(0xffc96d, 0, 4.885, 3.17, 0.658, 0.658, 0.039, true)
  for (let i = 0; i < 12; i++)
    d.bead(wine, 0.553 * cos((i * tau) / 12), 4.885 + 0.553 * sin((i * tau) / 12), 3.237, 0.045)
  for (const a of [0.7, -1])
    d.box(walnut, 0.209 * sin(a), 4.885 + 0.209 * cos(a), 3.256, 0.055, 0.51, 0.046, rot(0, 0, -a))
  d.box(walnut, 1.842, 5.78, -0.58, 0.644, 1.881, 0.691)
  d.box(white, 1.842, 6.722, -0.58, 0.82, 0.146, 0.791)
  for (let j = -2; j <= 2; j++) {
    d.box(walnut, 0, 3.877, j * 1.21, 5.84, 0.249, 0.19)
    for (let i = -16; i <= 16; i++) {
      const x = i * 0.164,
        y = 3.516 - 0.523 * cos(x * 1.2)
      d.bead(i % 3 ? 0xffc766 : 0xef5745, x, y, j * 1.21, 0.042, 0.06, 0.042, true)
      d.bead(spruce, x, y + 0.096, j * 1.21, 0.11, 0.112, 0.111)
    }
  }
  d.box(wine, 0, 0.54, -0.055, 3.79, 0.967, 0.913)
  for (let i = -12; i <= 12; i++)
    d.box(i % 2 ? 0x812725 : 0xa43626, i * 0.149, 0.447, 0.408, 0.139, 0.775, 0.029)
  for (const y of [0.168, 0.855, 0.983]) d.box(gold, 0, y, 0.427, 3.813, 0.057, 0.074)
  d.box(0x964724, 0, 1.021, -0.06, 3.94, 0.109, 1.062)
  d.rod(spruce, 0, 1.097, 0.042, 0.568, 0.062)
  d.hoop(gold, 0, 1.133, 0.042, 0.547, X)
  sign(room, 'TOY   WORKS', 0, 0.542, 0.46, 1.737, 0.396)
  d.box(ink, 0, 0.936, -1.803, 4.426, 0.37, 0.654)
  d.box(gold, 0, 1.072, -1.454, 4.542, 0.069, 0.095)
  const gifts: T.Group[] = []
  function present(parent: T.Group, color: number) {
    const obj = group(parent)
    const k = builder(obj)
    k.box(color, 0, 0, 0, 0.422, 0.39, 0.422)
    k.box(color, 0, 0.162, 0, 0.451, 0.104, 0.451)
    k.box(0xffc34f, 0, 0, 0, 0.074, 0.436, 0.469)
    k.box(ivory, 0, 0, 0, 0.46, 0.432, 0.055)
    for (const s of [-1, 1]) k.hoop(0xffc34f, s * 0.057, 0.267, 0, 0.075, rot(0.05, 0, s * 0.656))
    return obj
  }
  for (let i = 0; i < 8; i++) gifts.push(present(room, paints[i % 4]))
  const gears: T.Group[] = []
  for (const [x, y, r] of [
    [0, 2.257, 0.68],
    [-1.02, 2.835, 0.382],
    [1.011, 1.838, 0.315],
    [0.921, 3.104, 0.445],
  ]) {
    const node = group(room, V(x, y, -2.347))
    gears.push(node)
    node.scale.setScalar(r)
    const k = builder(node)
    k.hoop(gold, 0, 0, 0, 1)
    k.rod(gold, 0, 0, 0, 0.19, 0.272, X)
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8
      k.box(gold, 1.07 * sin(a), 1.07 * cos(a), 0, 0.183, 0.226, 0.164, rot(0, 0, -a))
      if (j % 4 === 0) k.box(gold, 0, 0, 0, 0.094, 1.94, 0.117, rot(0, 0, -a / 2))
    }
  }
  const lamp = new T.PointLight(0xffbd72, 15, 5.22, 1.623)
  lamp.position.set(0, 2.535, 1.21)
  room.add(lamp)
  const treeGifts = Array.from({ length: 8 }, (_, i) => present(root, cherry))
  const parcels = Array.from({ length: 3 }, (_, i) => present(root, cherry))
  const wrapped = present(room, cherry)
  const models = Array.from({ length: 3 }, (_, i) => {
    const obj = group(room)
    const p = builder(group(obj)),
      top = builder(group(obj))
    obj.children[0].name = 'base' + i
    obj.children[1].name = 'top' + i
    if (i === 0) {
      p.bead(0xba6032, 0, 0.278, 0, 0.211, 0.228, 0.175)
      top.bead(0xc37641, 0, 0.562, 0, 0.248, 0.211, 0.206)
      for (const s of [-1, 1]) {
        top.bead(0xb75d2d, s * 0.183, 0.72, -0.034, 0.092)
        top.bead(0xffbd8b, s * 0.183, 0.721, 0.009, 0.059)
        top.bead(ink, s * 0.089, 0.594, 0.193, 0.026)
        p.bead(0xba6032, s * 0.215, 0.328, 0.023, 0.072, 0.143, 0.078)
        p.bead(0xa75029, s * 0.138, 0.112, 0.107, 0.125, 0.109, 0.131)
        p.bead(ivory, s * 0.138, 0.112, 0.217, 0.071, 0.065, 0.032)
      }
      top.bead(ivory, 0, 0.511, 0.186, 0.107, 0.076, 0.056)
      top.bead(ink, 0, 0.548, 0.246, 0.037, 0.027, 0.026)
      top.rod(cherry, 0, 0.376, 0, 0.207, 0.081)
      top.box(cherry, 0.09, 0.278, 0.163, 0.082, 0.195, 0.056, rot(0.1, 0, 0.251))
    } else if (i === 1) {
      p.box(cherry, 0, 0.182, 0, 0.805, 0.134, 0.328)
      top.rod(spruce, -0.106, 0.337, 0, 0.147, 0.51, Z)
      top.rod(gold, -0.335, 0.337, 0, 0.16, 0.056, Z)
      top.box(cherry, 0.221, 0.395, 0, 0.278, 0.43, 0.339)
      top.box(0xffb24c, 0.227, 0.476, 0, 0.162, 0.16, 0.354, undefined, true)
      top.box(ink, 0.222, 0.62, 0, 0.344, 0.046, 0.413)
      top.rod(ink, -0.208, 0.527, 0, 0.069, 0.209)
      top.rod(gold, -0.208, 0.624, 0, 0.087, 0.041)
      for (const s of [-1, 1])
        for (const x of [-0.258, 0, 0.258]) {
          p.rod(ink, x, 0.109, s * 0.158, 0.102, 0.098, X)
          p.rod(gold, x, 0.109, s * 0.22, 0.073, 0.026, X)
        }
    } else {
      p.rod(cherry, 0, 0.244, 0, 0.302, 0.388)
      for (const y of [0.072, 0.44]) p.rod(gold, 0, y, 0, 0.324, 0.062)
      top.rod(ivory, 0, 0.482, 0, 0.306, 0.022)
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6
        p.rod(ivory, 0.313 * sin(a), 0.259, 0.313 * cos(a), 0.017, 0.394, rot(0, a, j % 2 ? 0.385 : -0.385))
      }
      for (const s of [-1, 1]) top.rod(cocoa, s * 0.041, 0.587, 0, 0.02, 0.624, rot(0.06, 0, s * 1.184))
    }
    return obj
  })
  for (const b of kits) b.end()
  // Only painted pieces of the toys change. Gold edging, eyes and cloth
  // keep their original materials.
  const ref = new T.Color(cherry),
    tint = new T.Color()
  function paint(obj: T.Group, col: number, ribbon = 0) {
    if (obj.userData.col === col && ribbon === obj.userData.ribbon) return
    obj.userData.ribbon = ribbon
    obj.userData.col = col
    obj.traverse((o) => {
      if (!(o instanceof T.InstancedMesh) || !o.instanceColor) return
      if (!o.userData.indices) {
        const ids = [],
          silk = []
        for (let j = 0; j < o.count; j++) {
          o.getColorAt(j, tint)
          if (tint.getHex() === ribbonColors[0]) silk.push(j)
          if (Math.abs(tint.r - ref.r) + Math.abs(tint.g - ref.g) + Math.abs(tint.b - ref.b) < 0.005)
            ids.push(j)
        }
        o.userData.indices = ids
        o.userData.silk = silk
      }
      for (const id of o.userData.silk) o.setColorAt(id, tint.setHex(ribbonColors[ribbon]))
      for (const id of o.userData.indices) o.setColorAt(id, tint.setHex(col))
      o.instanceColor.needsUpdate = true
    })
  }
  function update(c: T.PerspectiveCamera) {
    const v = g.visit,
      t = g.time,
      angle = v.train
    windowFrame.visible = v.active === 'train' && v.view === 3
    for (const [i, obj] of [engine, seat, coach].entries()) {
      railFrame(g, false, i).mount(obj)
    }
    for (const [i, d] of drive.entries()) {
      const a = v.wheels + (i * PI) / 2
      d.rod.position.set(0, 0.31 + 0.129 * cos(a), 0.129 * sin(a))
      for (const hub of d.axles) hub.rotation.x = a
    }
    const strength = Math.exp(-Math.max(0, t - v.toot) * 1.28)
    for (let i = 0; i < 22; i++) {
      const u = (i / 22 + t * 0.712) % 1
      dummy.position.copy(
        trackPoint(
          angle + 0.037 - 0.109 * u,
          railRadius + 0.123 * sin(u * 6) + 0.83 * u,
          2.433 + u * (2.17 + strength * 1.9),
        ),
      )
      dummy.quaternion.copy(c.quaternion)
      dummy.scale.setScalar((0.8 + 1.14 * u) * (1 - u ** 4) * (1 + strength))
      dummy.updateMatrix()
      smoke.setMatrixAt(i, dummy.matrix)
    }
    smoke.instanceMatrix.needsUpdate = true
    const opening = g.kingdom.auto ? smooth((g.intro - 46.55) / 2.54) : 1
    leaves.forEach((o, i) => (o.rotation.y = (i ? -1 : 1) * opening * 1.565))
    // Hide details when they cannot be seen through the factory door.
    const close = c.position.distanceToSquared(room.position) < 100
    gears.forEach((k, j) => {
      k.visible = close
      k.rotation.z = t * (j % 2 ? 0.526 : -0.42)
    })
    gifts.forEach((obj, i) => {
      obj.visible = close
      obj.position.set(((t * 0.462 + i * 0.561) % 4.49) - 2.247, 1.343, -1.81)
    })
    const u = v.craftTime
    const order = g.round?.id === 'factory' && g.round.hands.active && !v.busy ? g.round : null
    models.forEach((obj, i) => {
      // Each toy is made of two real assemblies. Only the piece held by
      // the player leaves its rest on the shelf. The very same mesh snaps
      // onto the clockwise turntable, then spins away into the gift box.
      if (order || obj.userData.split) {
        obj.userData.split = !!order
        obj.position.set(0, 1.144, 0.045)
        obj.rotation.y = 0
        obj.scale.setScalar(1)
        obj.visible = true
        obj.children.forEach((part, half) => {
          part.position.set(0, 0, 0)
          part.rotation.set(0, 0, 0)
          part.visible = true
          part.scale.setScalar(1)
          if (!order) return
          const { phase, hands, ticket } = order
          const chosen = ticket[0] === i
          if (half < phase) {
            part.visible = chosen
            if (chosen && half === phase - 1 && hands.lastHit === i && !g.reduced) {
              const dt = t - hands.sparkAt
              part.position.y = 0.049 * Math.sin(dt * 19) * Math.exp(-dt * 7)
            }
          } else if (half === phase) {
            const held = hands.picked === i && !!hands.cursor
            const p = held ? hands.cursor! : hands.dock[i]
            if (!p) {
              part.visible = false
              return
            }
            const depth = held ? 0.79 : 1.03
            const unit = 2 * depth * Math.tan((c.fov * Math.PI) / 360) * hands.yUnit
            const size = (unit * (held ? 0.238 : 0.202)) / [0.62, 0.84, 0.737][i]
            part.scale.setScalar(size)
            part.position.copy(obj.worldToLocal(fromLens(c, p, depth)))
            part.position.y -= jointHeights[i][half] * size
            part.rotation.set(0.085, held ? 0.21 : -0.12 + 0.055 * Math.sin(t * 2 + i), held ? -0.13 : 0)
          } else part.visible = false
        })
        if (order) {
          const amount = order.phase === 3 ? 1 : order.phase === 2 ? order.hands.paint : 0
          const color = new T.Color(0xe3b07c).lerp(
            new T.Color(paints[order.ticket[1]]),
            Math.round(amount * 24) / 24,
          )
          paint(obj, color.getHex())
          return
        }
      }
      obj.visible = close && v.toy === i && (v.packed < 0 || u < 0.92 || u > 2.48)
      if (!obj.visible) return
      obj.position.set(0, 1.144, 0.045)
      obj.rotation.y = 0.32 * sin(t * 1.15) + (u < 0.92 ? u * 6 : 0)
      obj.scale.setScalar(u < 0.92 ? 1 - smooth((u - 0.45) / 0.47) : u < 2.91 ? smooth((u - 2.48) / 0.43) : 1)
      paint(obj, paints[v.paint])
    })
    wrapped.visible = close && u > 0.61 && u < 2.48
    if (wrapped.visible) {
      paint(wrapped, paints[v.paint], g.eve.ribbon)
      const a = smooth((u - 1.61) / 0.87)
      wrapped.scale.setScalar(1.45 * smooth((u - 0.61) / 0.32) * (1 - a))
      wrapped.position.set(a * 1.66, 1.49 + a * 1.94, 0.067 - 1.66 * a)
      wrapped.rotation.y = u * 3.34
    }
    treeGifts.forEach((obj, i) => {
      obj.visible = !!v.presents[i]
      if (obj.visible) {
        obj.position.copy(giftPos(i))
        obj.rotation.y = i * 2.346
        paint(obj, paints[v.presents[i].paint], v.presents[i].ribbon)
      }
    })
    parcels.forEach((obj, i) => {
      obj.visible = !!v.parcels[i]
      if (obj.visible) {
        paint(obj, paints[v.parcels[i].color], v.parcels[i].ribbon)
        obj.position.copy(v.parcel(i))
        obj.rotation.y = t * 3
        obj.scale.setScalar(1.82)
      }
    })
  }
  return { update, engine, seat, coach, room, models, wrapped, smoke }
}
