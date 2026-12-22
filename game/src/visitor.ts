import * as T from 'three'
import type { Game } from './game.ts'
import { palette, hex, type Traveler } from './traveler.ts'
import { V, tau } from './layout.ts'
const cream = 0xffefd1,
  night = 0x231527,
  gold = 0xffb943,
  shoe = 0x552832,
  denim = 0x253054
const { sin, cos } = Math
type Joint = {
  node: T.Group
  parts: { node: T.Object3D; tint: number }[]
  act: (g: Game, preview?: boolean) => void
}
// Each joint owns its own local pivots. Both renderers sample the same articulated doll.
export function doll(p: Traveler): Joint {
  const o = p.outfit,
    coat = palette.Coat[o.Coat],
    hair = palette.Hair[o.Hair],
    skin = palette.Skin[o.Skin],
    wool = palette.Scarf[o.Scarf],
    pack = palette.Pack[o.Pack]
  const trim = o.Coat === 5 ? 0x46ffbd : o.Coat === 4 ? gold : cream
  const braided = o.Character === 1,
    swept = o.Character === 2
  const node = new T.Group()
  const parts: Joint['parts'] = []
  function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const n = new T.Object3D()
    n.position.set(x, y, z)
    parent.add(n)
    return n
  }
  function bead(
    parent: T.Object3D,
    tint: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h = r,
    d = r,
    tilt = 0,
  ) {
    const node = joint(parent, x, y, z)
    node.scale.set(r, h, d)
    node.rotation.z = tilt
    parts.push({ node, tint })
    return node
  }
  const body = joint(node, 0, 0.55),
    head = joint(body, 0, 0.795, 0.03),
    eyes = joint(head),
    arms: T.Object3D[] = [],
    legs: T.Object3D[] = []
  bead(body, coat, 0, 0.245, 0, swept ? 0.302 : 0.279, 0.356, 0.227)
  bead(body, coat, 0, 0.105, 0, 0.288, 0.144, 0.235)
  bead(body, trim, 0, 0.056, 0, braided ? 0.332 : 0.291, 0.079, 0.235)
  bead(body, coat, 0, 0.15, 0, braided ? 0.331 : 0.294, 0.108, 0.239)
  bead(body, trim, 0, 0.237, 0.224, 0.014, 0.211, 0.015)
  for (let i = 0; i < 3; i++) bead(body, gold, 0, 0.154 + i * 0.098, 0.236, 0.022, 0.022, 0.016)
  if (pack) {
    bead(body, shoe, 0, 0.29, -0.222, 0.234, 0.25, 0.138)
    bead(body, pack, 0, 0.268, -0.249, 0.223, 0.229, 0.154)
    bead(body, pack, 0, 0.37, -0.27, 0.233, 0.119, 0.153)
    bead(body, gold, 0, 0.302, -0.408, 0.045, 0.04, 0.017)
    if (o.Pack === 4) {
      bead(body, gold, 0, 0.27, -0.394, 0.033, 0.217, 0.025)
      for (const s of [-1, 1]) bead(body, gold, s * 0.068, 0.512, -0.28, 0.095, 0.045, 0.068, s * 0.52)
    }
  }
  bead(head, hair, 0, 0.026, -0.033, 0.318, 0.319, 0.298)
  bead(head, skin, 0, -0.032, 0.044, 0.303, 0.285, 0.279)
  bead(head, skin, 0, -0.089, 0.321, 0.042, 0.033, 0.029)
  for (const side of [-1, 1]) {
    const leg = joint(body, side * 0.123, 0.055)
    legs.push(leg)
    bead(leg, denim, 0, -0.227, 0.004, 0.119, 0.275, 0.123)
    bead(leg, shoe, 0, -0.466, 0.042, 0.132, 0.133, 0.17)
    bead(leg, night, 0, -0.557, 0.046, 0.136, 0.053, 0.177)
    bead(leg, cream, 0, -0.39, 0.009, 0.138, 0.059, 0.152)
    const arm = joint(body, side * 0.26, 0.416)
    arms.push(arm)
    bead(arm, coat, 0, -0.124, 0, 0.103, 0.218, 0.108)
    bead(arm, trim, 0, -0.277, 0, 0.104, 0.05, 0.107)
    bead(arm, wool, 0, -0.362, 0.01, 0.098, 0.112, 0.099)
    bead(arm, wool, -side * 0.074, -0.335, 0.057, 0.05, 0.053, 0.044)
    if (pack) bead(body, shoe, side * 0.178, 0.384, 0.122, 0.036, 0.172, 0.045, side * -0.13)
    bead(head, skin, side * 0.289, -0.057, 0.015, 0.061, 0.083, 0.071)
    bead(eyes, cream, side * 0.117, -0.045, 0.296, 0.052, 0.064, 0.026)
    bead(eyes, night, side * 0.116, -0.044, 0.316, 0.04, 0.055, 0.019)
    bead(eyes, 0xffffff, side * 0.116 - 0.015, -0.024, 0.334, 0.014)
    bead(
      head,
      hair,
      side * 0.125,
      0.035,
      0.304,
      0.054,
      swept ? 0.021 : 0.013,
      0.012,
      side * (swept ? 0.07 : -0.14),
    )
    bead(head, 0xee7566, side * 0.188, -0.112, 0.253, 0.048, 0.023, 0.026)
    bead(head, hair, side * 0.258, 0.058, 0.149, 0.048, 0.142, 0.085, side * -0.24)
  }
  for (let i = -4; i <= 4; i++)
    bead(head, night, i * 0.017, -0.175 + i * i * 0.00184, 0.278, 0.014, 0.01, 0.015)
  if (braided) {
    for (const s of [-1, 1]) {
      bead(head, hair, s * 0.127, 0.14, 0.233, 0.153, 0.064, 0.095, s * -0.42)
      bead(head, hair, s * 0.259, -0.06, 0.017, 0.107, 0.196, 0.164)
      for (let i = 0; i < 5; i++)
        bead(
          head,
          hair,
          s * (0.292 + 0.016 * cos(i * 3.14)),
          -0.18 - i * 0.067,
          0.077 + i * 0.02,
          0.077 - i * 0.004,
          0.074,
          0.086,
          s * (i % 2 ? 0.58 : -0.58),
        )
      bead(head, wool, s * 0.287, -0.449, 0.165, 0.072, 0.031, 0.082)
      bead(head, hair, s * 0.292, -0.512, 0.168, 0.061, 0.069, 0.072)
      bead(head, gold, s * 0.264, -0.147, 0.157, 0.026)
    }
  } else if (swept) {
    for (let i = -2; i <= 2; i++)
      bead(head, hair, i * 0.083, 0.133 - 0.014 * i, 0.248 - 0.014 * i * i, 0.11, 0.052, 0.071, 0.39)
    for (const s of [-1, 1]) {
      bead(head, hair, s * 0.26, 0.047, 0.12, 0.048, 0.135, 0.12)
      bead(body, trim, s * 0.224, 0.356, 0.134, 0.036, 0.087, 0.035, -s * 0.61)
    }
  } else {
    for (let i = -2; i <= 2; i++)
      bead(
        head,
        hair,
        i * 0.095,
        0.147,
        0.245 - 0.021 * i * i,
        0.091,
        0.085 + 0.012 * cos(i * 2),
        0.081,
        -0.36,
      )
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        bead(head, hair, s * (0.26 + i * 0.019), -0.093 + i * 0.06, -0.044, 0.092, 0.1, 0.11)
  }
  if (o.Hat === 2) {
    for (let i = 0; i <= 15; i++)
      bead(head, wool, 0.321 * cos((i * Math.PI) / 15), 0.336 * sin((i * Math.PI) / 15), 0, 0.047)
    for (const side of [-1, 1]) bead(head, wool, 0.328 * side, -0.038, 0.026, 0.079, 0.134, 0.12)
  } else {
    bead(head, coat, 0, 0.242, -0.015, 0.322, 0.226, 0.31)
    for (let i = 0; i < 30; i++)
      bead(
        head,
        o.Hat === 1 ? wool : trim,
        0.294 * sin((i * tau) / 30),
        0.169,
        0.284 * cos((i * tau) / 30),
        0.059,
        0.074,
        0.057,
      )
    if (o.Hat === 0) bead(head, wool, 0.008, 0.488, -0.041, 0.11)
    if (o.Hat === 3) {
      bead(head, coat, 0.109, 0.378, -0.036, 0.16, 0.263, 0.168, -0.88)
      bead(head, gold, 0.318, 0.471, -0.018, 0.081)
    }
  }
  const tail = joint(body, -0.215, 0.509, -0.202)
  bead(tail, wool, -0.022, -0.123, -0.101, 0.074, 0.212, 0.043, -0.19)
  bead(tail, trim, -0.051, -0.24, -0.108, 0.073, 0.026, 0.043, -0.19)
  bead(body, wool, 0, 0.509, 0, 0.317, 0.104, 0.294, -0.056)
  bead(body, wool, 0.038, 0.484, 0.237, 0.107, 0.066, 0.052)
  if (o.Scarf === 7) {
    for (let i = 0; i < 8; i++)
      bead(body, i % 2 ? cream : gold, 0.05 * i - 0.192, 0.48 + 0.029 * sin(i), 0.282, 0.031)
    bead(tail, gold, 0, -0.18, 0, 0.1, 0.06, 0.074)
  }
  if (o.Scarf === 6) {
    for (let i = -4; i <= 4; i++)
      bead(body, i % 2 ? 0x9456ed : 0xfbf8b2, i * 0.056, 0.483, 0.298 - 0.883 * (i * 0.056) ** 2, 0.022)
    bead(tail, 0x9456ed, -0.04, -0.178, -0.106, 0.081, 0.039, 0.048, -0.19)
  }
  const mug = joint(arms[1], 0, -0.414, 0.026)
  bead(mug, 0x9f1031, 0, -0.04, 0, 0.117, 0.135, 0.108)
  bead(mug, cream, 0, -0.132, 0, 0.12, 0.038, 0.109)
  bead(mug, shoe, 0, -0.161, 0, 0.09, 0.016, 0.08)
  const heart = joint(body, 0, 0.287, 0.425)
  for (const side of [-1, 1]) bead(heart, 0xff1548, side * 0.063, 0, 0, 0.081, 0.142, 0.053, side * -0.57)
  const act = (g: Game, preview = false) => {
    const a = p.act(g),
      seated = !preview && p.seated
    node.position.copy(preview ? V() : p.position)
    node.rotation.set(seated ? p.seatPitch : 0, preview ? -0.21 : p.heading, 0, 'YXZ')
    body.position.y = 0.55 + (preview ? 0 : a.bob)
    body.rotation.x = preview ? 0 : a.duck * 0.55
    body.rotation.z = preview ? 0 : 0.038 * a.run
    head.rotation.z = preview ? 0.043 : 0.029 * sin(g.time * 2.13) + (a.wave ? 0.09 : 0)
    head.rotation.y = preview ? 0 : 0.068 * sin(g.time * 1.55)
    head.rotation.x = preview ? 0 : a.cup ? -0.13 : 0.025 * cos(g.time * 2.5)
    tail.rotation.x = preview ? 0 : p.moving * 0.76 + 0.13 * sin(g.time * 4)
    eyes.scale.y = !preview && a.blink ? 0.076 : 1
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      arms[i].rotation.set(
        preview ? -0.12 : i ? a.right : a.heart ? -1.04 : -a.run * 0.48,
        0,
        preview ? 0.2 * s : i ? a.lift : a.heart ? 0.42 : -0.16,
      )
      legs[i].rotation.x = preview ? 0 : seated ? -1.24 : s * a.run * 0.59
    }
    heart.scale.setScalar(!preview && a.heart ? 1 : 0.0001)
    mug.scale.setScalar(!preview && a.cup ? 1 : 0.0001)
    mug.rotation.x = 1.43 + Math.PI
    node.updateMatrixWorld(true)
  }
  return { node, parts, act }
}
export function visitor(root: T.Group, g: Game) {
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 16, 11),
    new T.MeshStandardMaterial({ roughness: 0.72, emissive: 0x120a11 }),
    192,
  )
  mesh.name = 'Winter visitor · stitched parka'
  mesh.castShadow = true
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.39, 22),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.28, color: 0x141831, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  root.add(mesh, shadow)
  let rig: Joint,
    style = ''
  return () => {
    const p = g.player
    mesh.visible = p.visible
    shadow.visible = p.visible && !p.seated
    if (!p.visible) return
    shadow.position.copy(p.position).y += 0.018
    const current = Object.values(p.outfit).join()
    if (style !== current) {
      style = current
      rig = doll(p)
      mesh.count = rig.parts.length
      rig.parts.forEach(({ tint }, i) => mesh.setColorAt(i, new T.Color(tint)))
      mesh.instanceColor!.needsUpdate = true
    }
    rig.act(g)
    rig.parts.forEach(({ node }, i) => mesh.setMatrixAt(i, node.matrixWorld))
    mesh.instanceMatrix.needsUpdate = true
  }
}
const cache = new WeakMap<Traveler, { key: string; rig: Joint }>()
export function portrait(
  c: CanvasRenderingContext2D,
  g: Game,
  w: number,
  h: number,
  cam?: T.PerspectiveCamera,
) {
  const p = g.player,
    key = Object.values(p.outfit).join()
  if (cache.get(p)?.key !== key) cache.set(p, { key, rig: doll(p) })
  const { rig } = cache.get(p)!
  rig.act(g, !cam)
  const m = new T.Matrix4(),
    focal = cam ? h / (2 * Math.tan((cam.fov * Math.PI) / 360)) : h * 0.465
  const shapes = []
  for (const part of rig.parts) {
    if (cam) m.multiplyMatrices(cam.matrixWorldInverse, part.node.matrixWorld)
    else m.copy(part.node.matrixWorld)
    const e = m.elements,
      k = cam ? focal / -e[14] : focal
    if (k <= 0) continue
    const x = w * 0.5 + e[12] * k,
      y = (cam ? 0.5 : 0.94) * h - e[13] * k
    const a = e[0] ** 2 + e[4] ** 2 + e[8] ** 2,
      b = e[1] ** 2 + e[5] ** 2 + e[9] ** 2,
      d = -(e[0] * e[1] + e[4] * e[5] + e[8] * e[9])
    const l = Math.hypot(a - b, 2 * d)
    const rx = k * Math.sqrt(Math.max(0, (a + b + l) * 0.5)),
      ry = k * Math.sqrt(Math.max(0, (a + b - l) * 0.5))
    if (rx < 0.21) continue
    shapes.push({
      x,
      y,
      rx,
      ry,
      z: e[14] + 0.62 * Math.hypot(e[2], e[6], e[10]),
      tilt: Math.atan2(2 * d, a - b) / 2,
      tint: part.tint,
    })
  }
  for (const { x, y, rx, ry, tilt, tint } of shapes.sort((a, b) => a.z - b.z)) {
    c.save()
    c.translate(x, y)
    c.rotate(tilt)
    if (rx > 3) {
      const grad = c.createRadialGradient(-rx * 0.21, -ry * 0.2, 0.1, 0, 0, rx)
      const color = new T.Color(tint)
      grad.addColorStop(0, hex(color.clone().multiplyScalar(1.32).getHex()))
      grad.addColorStop(0.6, hex(tint))
      grad.addColorStop(1, hex(color.multiplyScalar(0.46).getHex()))
      c.fillStyle = grad
    } else c.fillStyle = hex(tint)
    c.beginPath()
    c.ellipse(0, 0, rx, ry, 0, 0, tau)
    c.fill()
    c.restore()
  }
}
