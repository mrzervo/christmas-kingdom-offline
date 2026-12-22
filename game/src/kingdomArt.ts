import { railFrame, railShot, cableFrame, secondSled, onAlpine } from './rideMounts.ts'
import * as T from 'three'
import { patrol } from './social.ts'
import { travellers } from './neighbours.ts'
import { living } from './living.ts'
import { V, seed, smooth, clamp, tau } from './layout.ts'
import { site, venues, districts, railPoint, hill, gateReach, gateLane, type Place } from './kingdom.ts'
import { group, kit, mesh, softMap, label, type Surfaces } from './materials.ts'
import type { Bulb } from './shaders.ts'
import type { Game } from './game.ts'
import type { additions } from './market.ts'
import { paints } from './excursions.ts'
const { PI, sin, cos } = Math
const wine = 0x821e34
const white = 0xfff6da,
  ice = 0xbadfff,
  fir = 0x115843,
  berry = 0xd61a3e,
  ink = 0x101426,
  rose = 0xfb8675,
  gold = 0xffb33c,
  oak = 0x9f4829,
  navy = 0x15395a,
  mint = 0x1ac8ac,
  blue = 0x2875cb,
  brass = 0xd28a28
const colors = [berry, mint, gold, blue, 0xcf427e, 0x29ad60]
const gems = [0xffc14a, 0xffdec0, 0x42ffcc, 0xee283c, 0xffb53e, 0xaa92ff]
const flip = [-1, 1]
const R = (a = 0, b = 0, c = 0) => new T.Euler(a, b, c, 'YXZ')
// The fixed scenery is compiled into material batches. Animated joints feed
// a separate group of shared instanced buffers, regardless of the cast size.
export function makeKingdom(
  root: T.Group,
  g: Game,
  m: Surfaces,
  bulbs: Bulb[],
  market: ReturnType<typeof additions>,
) {
  const k = g.kingdom,
    rnd = seed(2011),
    geo = kit(root)
  geo.geometry.rod = new T.CylinderGeometry(1, 1, 1, 7, 1, false)
  geo.geometry.ball = new T.SphereGeometry(1, 8, 5)
  const matte = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.69, emissive: 0x120a12 })
  const shine = new T.MeshBasicMaterial({ color: new T.Color(2.55, 1.88, 1.34) })
  const rugs = new T.MeshBasicMaterial({
    map: softMap(),
    transparent: true,
    depthWrite: false,
    color: 0x25203c,
    opacity: 0.88,
  })
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1, 1), rugs, 650)
  shadows.count = 0
  shadows.frustumCulled = false
  root.add(shadows)
  const shade = (p: T.Vector3, r: number) => {
    p.y += 0.026
    shadows.setMatrixAt(
      shadows.count++,
      new T.Matrix4()
        .makeRotationX(-PI / 2)
        .scale(V(r, r * 0.74, 1))
        .setPosition(p),
    )
  }
  const stage = new T.Group(),
    motion = new T.Group()
  const tick: ((t: number) => void)[] = []
  const moving = new Map<
    string,
    { geo: T.BufferGeometry; mat: T.Material; list: { ob: T.Object3D; color: number }[] }
  >()
  const frame = (o: T.Object3D, x = 0, y = 0, z = 0, turn = 0, scale = 1) => {
    const c = group(o, V(x, y, z))
    c.rotation.y = turn
    c.scale.setScalar(scale)
    return c
  }
  const prop = (
    o: T.Object3D,
    kind: keyof typeof geo.geometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rot = R(),
    mat: T.Material = matte,
  ) => {
    const temp = new T.Object3D()
    temp.position.set(x, y, z)
    temp.rotation.copy(rot)
    temp.scale.set(w, h, d)
    if (o.userData.fixed) {
      o.updateWorldMatrix(true, false)
      temp.updateMatrix()
      temp.matrix.premultiply(o.matrixWorld)
      temp.matrix.decompose(temp.position, temp.quaternion, temp.scale)
      geo.put(kind, mat, temp.position, temp.scale, temp.quaternion, c)
    } else {
      o.add(temp)
      const key = kind + mat.uuid
      if (!moving.has(key)) moving.set(key, { geo: geo.geometry[kind], mat, list: [] })
      moving.get(key)!.list.push({ ob: temp, color: c })
    }
    return temp
  }
  const box = (
    o: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = R(),
    mat = matte as T.Material,
  ) => prop(o, 'box', c, x, y, z, w, h, d, r, mat)
  const ball = (
    o: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    r = R(),
    mat = matte as T.Material,
  ) => prop(o, 'ball', c, x, y, z, w, h, d, r, mat)
  const rod = (
    o: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    r = R(),
    mat = matte as T.Material,
  ) => prop(o, 'rod', c, x, y, z, w, h, w, r, mat)
  const cone = (
    o: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    r = R(),
    mat = matte as T.Material,
  ) => prop(o, 'cone', c, x, y, z, w, h, w, r, mat)
  const ring = (
    o: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    r = R(),
    mat = matte as T.Material,
  ) => prop(o, 'band', c, x, y, z, w, w, w, r, mat)
  const light = (o: T.Object3D, c: number, x: number, y: number, z: number, r = 0.085) => {
    if (o.userData.fixed) bulbs.push({ p: o.localToWorld(V(x, y, z)), col: c, r: r * 1.56 })
    else ball(o, c, x, y, z, r, r, r, R(), shine)
  }
  const beam = (
    o: T.Object3D,
    c: number,
    a: T.Vector3,
    b: T.Vector3,
    r = 0.066,
    mat = matte as T.Material,
  ) => {
    const d = b.clone().sub(a),
      p = a.clone().lerp(b, 0.5)
    rod(
      o,
      c,
      p.x,
      p.y,
      p.z,
      r,
      d.length(),
      new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())),
      mat,
    )
  }
  const fixed = (p = V(), yaw = 0) => {
    const f = frame(stage, p.x, p.y, p.z, yaw)
    f.userData.fixed = true
    return f
  }
  const layer = (id: Place, dynamic = false) => {
    const a = site(id),
      p = a.point()
    return dynamic ? frame(motion, p.x, p.y, p.z, a.angle) : fixed(p, a.angle)
  }
  const world = fixed()
  const sign = (o: T.Object3D, name: string, x: number, y: number, z: number, w = 3.45) => {
    const p = o.localToWorld(V(x, y, z)),
      plane = mesh(root, new T.PlaneGeometry(w, w * 0.192), label(name), p)
    plane.rotation.y = o.rotation.y
    box(o, brass, x, y, z - 0.057, w + 0.13, w * 0.192 + 0.11, 0.086)
  }
  const garland = (o: T.Object3D, x: number, y: number, z: number, w: number, dip = 0.5) => {
    let prev = V(x - w / 2, y, z)
    const steps = Math.ceil(w * 3.9)
    for (let i = 1; i <= steps; i++) {
      const a = i / steps,
        p = V(x + (a - 0.5) * w, y - sin(a * PI) * dip, z)
      beam(o, fir, prev, p, 0.07)
      light(o, gems[i % 6], p.x, p.y - 0.062, z + 0.06, 0.083)
      prev = p
    }
    for (const a of flip) {
      const b = x + (a * w) / 2
      ball(o, berry, b, y, z + 0.1, 0.12)
      for (const s of flip)
        ball(o, berry, b + 0.15 * s, y + 0.03, z + 0.12, 0.16, 0.12, 0.08, R(0, 0, s * 0.3))
    }
  }
  function tree(o: T.Object3D, x: number, z: number, h: number, y = 0, festive = true) {
    shade(o.localToWorld(V(x, y, z)), h * 1.41)
    rod(o, oak, x, y + h * 0.16, z, 0.079 * h, h * 0.31)
    for (let i = 0; i < 5; i++) {
      const w = h * (0.258 - 0.036 * i),
        b = y + h * (0.38 + i * 0.127)
      cone(o, i % 2 ? fir : 0x103f40, x, b, z, w, h * 0.405)
      cone(o, ice, x, b + h * 0.047, z, w * 0.9, h * 0.367, R(), m.snow)
      if (festive)
        for (let j = 0; j < 7; j++) {
          const a = (j * tau) / 7 + i * 2.2
          light(
            o,
            gems[(i + j) % 6],
            x + w * 0.97 * cos(a),
            b - h * 0.174 + 0.09 * sin(j),
            z + w * 0.97 * sin(a),
            h * 0.017,
          )
        }
    }
  }
  function house(o: T.Object3D, c: number, x: number, z: number, w: number, h: number, open = false) {
    shade(o.localToWorld(V(x, 0, z)), w * 1.89)
    box(o, c, x, h * 0.5, z - 2, w, h, 4, R(), m.wood)
    for (const s of flip) {
      box(o, oak, x + s * 0.481 * w, h * 0.5, z, 0.19, h, 0.23)
      box(o, ink, x + s * w * 0.262, h + 0.115 * w, z - 1.85, w * 0.626, 0.25, 5.25, R(0, 0, -s * 0.49))
      box(
        o,
        ice,
        x + s * w * 0.262,
        h + 0.115 * w + 0.18,
        z - 1.85,
        w * 0.633,
        0.26,
        5.32,
        R(0, 0, -s * 0.49),
        m.snow,
      )
      for (let j = 0; j < 18; j++)
        light(o, gems[j % 6], x + s * j * 0.032 * w, h + 0.268 * w - j * 0.017 * w, z + 0.819, 0.079)
      for (let i = 0; i < h / 3.3; i++) {
        const y = h - 1.47 - i * 3.18
        if (y < 0.9) continue
        box(o, ink, x + s * w * 0.316, y, z + 0.074, w * 0.191, 1.84, 0.16)
        for (const d of flip)
          for (const f of flip)
            box(
              o,
              0xff9e31,
              x + s * w * 0.316 + d * w * 0.041,
              y + f * 0.4,
              z + 0.17,
              w * 0.068,
              0.7,
              0.046,
              R(),
              shine,
            )
        box(o, ice, x + s * w * 0.316, y - 0.938, z + 0.21, w * 0.217, 0.136, 0.4, R(), m.snow)
      }
    }
    for (let j = 0; j < 8; j++) box(o, c, x, h + j * w * 0.031, z - 0.4, w * 0.98 * (1 - j / 8), w * 0.04, 1)
    rod(o, gold, x, h + 0.131 * w, z + 0.172, 0.352, 0.138, R(PI / 2), shine)
    garland(o, x, h - 0.06, z + 0.52, w - 0.18, 0.47)
    if (!open) {
      box(o, oak, x, 1.17, z + 0.014, 1.43, 2.34, 0.14)
      ring(o, fir, x, 1.75, z + 0.12, 0.368)
      ball(o, brass, x + 0.5, 1.07, z + 0.12, 0.075)
    }
  }
  function present(o: T.Object3D, c: number, x: number, y: number, z: number, w: number) {
    box(o, c, x, y, z, w, 0.87 * w, w)
    box(o, gold, x, y, z, w * 1.015, w * 0.887, w * 0.16)
    box(o, gold, x, y, z, w * 0.16, w * 0.886, w * 1.01)
    for (const s of flip)
      ball(o, gold, x + w * 0.12 * s, y + w * 0.505, z, 0.145 * w, 0.08 * w, 0.062 * w, R(0, 0, s * 0.48))
  }
  function face(o: T.Object3D, y: number, z: number, gap: number) {
    const eyes = frame(o, 0, y, z),
      shift = tick.length % 5
    tick.push((t) => {
      eyes.scale.y = 1 - 0.947 * Math.max(0, 1 - Math.abs(((t + shift * 0.407) % 4.71) - 0.6) / 0.145)
    })
    for (const s of flip) {
      ball(eyes, ink, gap * s, 0, 0, 0.069, 0.097, 0.057)
      ball(eyes, white, gap * s - 0.014, 0.034, 0.049, 0.022)
      ball(o, rose, gap * 1.45 * s, y - 0.109, z - 0.041, 0.078, 0.035, 0.043)
    }
  }
  function guest(parent: T.Object3D, x: number, z: number, coat: number, kind = 'elf', size = 1) {
    const o = frame(parent, x, 0, z, 0, size),
      snow = kind === 'snow',
      peng = kind === 'peng',
      mrs = kind === 'mrs'
    const fur = snow ? white : peng ? navy : coat,
      skin = peng || snow ? white : 0xffbd85
    ball(o, fur, 0, 0.55, 0, 0.408, 0.496, 0.348)
    if (peng) ball(o, white, 0, 0.55, 0.127, 0.31, 0.43, 0.27)
    for (const s of flip) {
      if (kind !== 'rider') ball(o, peng ? gold : ink, 0.183 * s, 0.104, 0.082, 0.158, 0.097, 0.226)
      ball(o, fur, 0.36 * s, 0.597, 0.062, 0.122, 0.269, 0.128, R(-0.32, 0, 0.41 * s))
      ball(o, snow ? oak : coat, 0.43 * s, 0.434, 0.18, 0.109)
    }
    for (let j = 0; j < 3; j++) ball(o, snow ? ink : gold, 0, 0.42 + j * 0.153, 0.346, 0.039)
    ball(o, peng ? navy : skin, 0, 1.183, 0, 0.413, 0.387, 0.385)
    if (peng) for (const s of flip) ball(o, white, 0.13 * s, 1.19, 0.27, 0.216, 0.229, 0.13)
    rod(o, snow || peng ? berry : fir, 0, 0.89, 0, 0.353, 0.143)
    box(o, snow || peng ? berry : fir, 0.207, 0.747, 0.334, 0.148, 0.335, 0.078, R(0, 0, 0.15))
    face(o, 1.19, peng ? 0.394 : 0.355, 0.146)
    ball(o, snow || peng ? 0xf5801b : 0xff9464, 0, 1.097, 0.413, 0.086, 0.065, snow ? 0.232 : 0.096)
    if (mrs) {
      ball(o, white, 0, 1.44, -0.05, 0.467, 0.223, 0.431)
      ball(o, white, 0, 1.679, -0.133, 0.244)
      for (const s of flip) ring(o, brass, 0.152 * s, 1.167, 0.409, 0.131)
    } else if (snow) {
      rod(o, ink, 0, 1.486, 0, 0.494, 0.07)
      rod(o, ink, 0, 1.683, 0, 0.314, 0.369)
      rod(o, berry, 0, 1.591, 0, 0.32, 0.09)
    } else {
      cone(o, coat, -0.065, 1.68, 0, 0.405, 0.65, R(0, 0, 0.26))
      rod(o, white, 0, 1.407, 0, 0.426, 0.119)
      ball(o, white, -0.142, 1.982, 0, 0.105)
    }
    return o
  }
  function animal(parent: T.Object3D, color: number, pony = false, fox = false) {
    const o = frame(parent)
    ball(o, color, 0, 0.806, 0, 0.382, 0.459, 0.787)
    ball(o, color, 0, 1.205, 0.42, 0.346, 0.58, 0.345, R(0.32))
    ball(o, white, 0, 1.19, 0.556, 0.241, 0.505, 0.276, R(0.32))
    for (const s of flip)
      for (const d of flip) {
        rod(o, color, s * 0.209, 0.408, d * 0.411, 0.102, 0.69)
        ball(o, ink, s * 0.209, 0.13, d * 0.411, 0.124, 0.118, 0.16)
      }
    ball(o, white, 0, 0.91, -0.72, 0.143, 0.134, 0.267, R(0.4))
    const head = frame(o, 0, 1.652, 0.63)
    ball(head, color, 0, 0, 0, 0.482, 0.47, 0.426)
    face(head, 0.029, 0.397, 0.194)
    ball(head, white, 0, -0.117, 0.39, 0.286, 0.188, 0.218)
    ball(head, fox ? ink : berry, 0, -0.06, 0.564, 0.114, 0.094, 0.09)
    for (const s of flip) {
      const ear = ball(head, color, 0.419 * s, 0.311, 0, 0.121, 0.255, 0.095, R(0.13, 0, -s * 0.96))
      const inside = ball(head, rose, 0.472 * s, 0.344, 0.048, 0.073, 0.162, 0.06, R(0.17, 0, -s * 0.96))
      tick.push((t) => {
        const u = t * ((color % 3) + 2.14) + s
        ear.rotation.z = inside.rotation.z = -s * (0.96 + 0.2 * Math.pow(Math.max(0, sin(u)), 6))
      })
      if (!pony && !fox) {
        beam(head, oak, V(0.224 * s, 0.26, 0), V(0.455 * s, 0.946, 0.021), 0.055)
        for (let j = 0; j < 2; j++)
          beam(
            head,
            oak,
            V((0.309 + j * 0.072) * s, 0.52 + j * 0.21, 0),
            V((0.598 + j * 0.02) * s, 0.68 + j * 0.21, 0),
            0.046,
          )
      }
    }
    rod(o, berry, 0, 1.305, 0.501, 0.392, 0.116, R(0.3))
    light(o, gold, 0, 1.215, 0.909, 0.092)
    if (pony) box(o, berry, 0, 1.246, -0.132, 0.685, 0.153, 0.65)
    return { o, head }
  }
  // Footpaths, illuminated spruce groves and the procession under the viaduct.
  for (let i = 0; i < 14; i++) {
    const a = (tau * (i + 0.5)) / 14,
      b = fixed(V(40 * sin(a), 0, 40 * cos(a)), a + PI)
    house(b, [0x6c3940, navy, 0x166564][i % 3], 0, -3, 5.25, 3.4 + (i % 2) * 2.95)
    for (let j = 0; j < 6; j++) tree(b, (rnd() - 0.5) * 5, 2.7 + rnd() * 4, 2.95 + rnd() * 4, 0, j < 2)
  }
  // Give the staff different coats. Keep their feet still while they turn.
  const guides = [blue, berry, fir, 0x9852be].map((color) => guest(motion, 0, 0, color, 'elf', 0.76))
  const riders = [blue, berry, fir, 0x9852be].map((color) => {
    const head = guest(motion, 0, 0, color, 'rider', 0.76)
    for (const side of flip) {
      ball(head, navy, 0.181 * side, 0.143, 0.34, 0.152, 0.148, 0.337)
      ball(head, ink, 0.181 * side, 0.104, 0.627, 0.156, 0.169, 0.174)
    }
    return head
  })
  const footprint = mesh(root, new T.PlaneGeometry(1, 1), rugs, V())
  footprint.rotation.x = -PI / 2
  footprint.frustumCulled = false
  tick.push((t) => {
    const actor = g.social.guest
    const chosen = actor ? travellers.indexOf(actor.key) % guides.length : -1
    const sitting = actor && ['rue', 'alba', 'kip'].includes(actor.key)
    guides.forEach((m, i) => {
      m.scale.setScalar(0)
      riders[i].scale.setScalar(0)
    })
    footprint.visible =
      !!actor &&
      !['sky', 'train', 'alpine', 'sled', 'carousel'].includes(
        g.visit.active === 'outing' ? k.id : g.visit.active,
      )
    if (!actor) return
    const guestElf = (sitting ? riders : guides)[chosen]
    footprint.position.copy(actor.foot).y += 0.005
    footprint.scale.set(actor.height * 0.63, actor.height * 0.42, 1)
    guestElf.position.copy(actor.foot)
    guestElf.scale.setScalar(actor.height / 2.09)
    if (actor.key === 'rue' || actor.key === 'alba') {
      const wheel = actor.key === 'rue'
      guestElf.position.add(
        V(wheel ? -0.186 : 0.061, wheel ? 0.062 : 0, wheel ? -0.148 : -0.079).applyAxisAngle(
          V(0, 1, 0),
          k.pose.angle,
        ),
      )
      footprint.position.copy(guestElf.position).y += 0.009
    }
    guestElf.rotation.set(0, actor.yaw + 0.04 * sin(t * 2), 0)
    if (actor.key === 'kip') guestElf.rotation.set(0.596, k.pose.angle, 0, 'YXZ')
  })
  for (let i = 0; i < travellers.length; i++) {
    const walker = guest(motion, 0, 0, colors[i % 6], i % 3 ? 'elf' : 'snow', 0.76)
    if (i % 2 === 0) present(walker, colors[(i + 2) % 6], 0, 0.62, 0.51, 0.47)
    tick.push((t) => {
      if (i >= 14 && g.mode !== 'walk') {
        walker.scale.setScalar(0)
        return
      }
      const { foot, key, yaw } = patrol(i, t)
      const present = g.people.reaction === key && t < g.people.until
      walker.position.copy(foot)
      walker.scale.setScalar(g.social.guest?.key === key ? 0 : 0.76)
      walker.rotation.set(
        0,
        present ? Math.atan2(g.feet.eye.x - foot.x, g.feet.eye.z - foot.z) : yaw,
        (present ? 0.22 : 0.091) * sin(t * 5 + i) + k.storm * 0.29,
      )
    })
  }
  for (let i = 0; i < 96; i++) {
    const a = (tau * i) / 96
    tree(world, 50.44 * sin(a), 50.44 * cos(a), 2.92 + rnd() * 6.58, 0, i % 4 === 0)
  }
  for (const id of districts) {
    if (id === 'sled') continue
    const b = layer(id)
    shade(b.localToWorld(V(0, 0, 0)), 7.9)
    for (const s of flip) {
      for (let i = 0; i < 5; i++) {
        const z = 6.3 + i * 1.55
        rod(b, i % 2 ? berry : fir, s * 2.85, 0.525, z, 0.062, 1.04)
        light(b, gold, s * 2.85, 1.06, z, 0.153)
      }
      tree(b, s * 5.5, 2.86, 5.1)
    }
    sign(b, venues[id][1], -2.82, 1.75, 6.38, 2.62)
  }
  // Ski lodges and footbridges are seen from both the carriage and the sky.
  // Cluster the small details in existing material batches.
  for (let n = 0; n < 14; n++) {
    const a = ((n + 0.5) * tau) / 14,
      b = fixed(V(28.6 * sin(a), 0, 28.6 * cos(a)), a + PI)
    if (n === 4 || n === 5) continue
    for (const s of flip) {
      const x = s * 1.58
      rod(b, navy, x, 1.24, 0, 0.056, 2.49)
      for (let j = 0; j < 10; j++) rod(b, j % 2 ? berry : white, x, 0.145 + 0.19 * j, 0, 0.079, 0.192)
      rod(b, brass, x, 2, 0, 0.206, 0.085)
      rod(b, gold, x, 2.28, 0, 0.174, 0.474, R(), shine)
      cone(b, navy, x, 2.61, 0, 0.31, 0.27)
      light(b, gold, x, 2.29, 0, 0.254)
    }
    garland(b, 0, 2.52, 0, 3.15, 0.41)
  }
  // Alpine line, suspended on curved beams with a crystal tunnel.
  for (let i = 0; i < 196; i++) {
    const a = (tau * i) / 196,
      b = (tau * (i + 1)) / 196
    for (const s of flip) {
      beam(world, navy, railPoint(a, s * 0.53), railPoint(b, s * 0.53), 0.102)
      beam(world, brass, railPoint(a, s * 0.92, -0.19), railPoint(b, s * 0.92, -0.19), 0.138)
      if (i % 2 === 0)
        light(
          world,
          gems[i % 6],
          ...(railPoint(a, s * 1.05, -0.15).toArray() as [number, number, number]),
          0.135,
        )
    }
    const p = railPoint(a, 0, -0.12)
    box(world, oak, p.x, p.y, p.z, 0.32, 0.175, 1.92, R(0, a + PI / 2))
    if (i % 5 === 0) {
      rod(world, navy, p.x, p.y * 0.5, p.z, 0.297, p.y)
      rod(world, brass, p.x, p.y - 0.28, p.z, 0.48, 0.23)
    }
    if (i > 61 && i < 80) {
      const q = railPoint(a, 0, 1)
      ring(world, i % 3 ? blue : mint, q.x, q.y, q.z, 2.47, R(0, a + PI / 2), shine)
      for (let j = 0; j < 9; j++) {
        const theta = (PI * j) / 8,
          b = railPoint(a, cos(theta) * 2.97, 1 + sin(theta) * 2.94)
        prop(world, 'gem', i % 4 ? 0x608acd : 0xadbdea, b.x, b.y, b.z, 1.03, 0.97, 0.99, R(a, theta))
      }
    }
  }
  // Pearl ribs set a readable rhythm inside the blue ice.
  for (let i = 0; i < 13; i++) {
    const a = ((62 + i * 1.37) * tau) / 196
    for (const s of flip) {
      const b = railPoint(a, 1.23 * s, 0.2),
        f = railPoint(a, 2.01 * s, 2.03)
      beam(world, i % 2 ? blue : mint, b, f, 0.036, shine)
      const tip = railPoint(a, 1.4 * s, 2.61 + 0.23 * sin(3 * i))
      prop(
        world,
        'gem',
        i % 2 ? 0x93f1ff : 0x989fff,
        tip.x,
        tip.y,
        tip.z,
        0.15,
        0.52,
        0.18,
        R(0.04, a, s * 0.42),
        m.ice,
      )
      light(world, i % 2 ? 0x7cffff : 0xdcacff, tip.x, tip.y - 0.34, tip.z, 0.134)
    }
  }
  const train = [market.engine, market.seat, market.coach].map((a) => a.clone())
  root.add(...train)
  const alpineCanopy = train[0].getObjectByName('Cab canopy')!
  const sideWindow = train[1].getObjectByName('Observation window')!
  tick.push(() => {
    train.forEach((car, i) => railFrame(g, true, i).mount(car))
    const cut = railShot(g)
    alpineCanopy.visible = !onAlpine(g) || cut < 0.046 || cut > 0.36
    sideWindow.visible = onAlpine(g) && g.visit.view === 3
  })
  {
    const b = layer('alpine')
    house(b, 0x204249, 0, 1, 8, 5)
    sign(b, 'Snowbell • Alpine', 0, 3.43, 1.44)
  }

  // Carnival
  {
    const b = layer('wheel'),
      p = layer('wheel', true),
      wheel = frame(p, 0, 8.35)
    // A crescent of illuminated firs on the far bank fills the reverse view
    // inside the glass, keeping the village-facing side completely open.
    for (let j = -4; j <= 4; j++) {
      const x = j * 2.77,
        z = -10.13 + 0.019 * x * x
      const h = [5.85, 7.31, 10.65, 8.11, 13.84, 7.52, 9.56, 8.72, 6.32][j + 4]
      ball(b, ice, x, 0.1, z, 2.6, 0.84, 2.05, R(), m.snow)
      tree(b, x, z, h, 0.14, j % 2 === 0)
      if (j % 2 === 0) {
        rod(b, brass, x, h * 1.06, z, 0.055, 0.84)
        const center = h * 1.108 + 0.34
        rod(b, brass, x, center - 0.394, z, 0.049, 0.88)
        const point = (n: number) => {
          const rad = (n % 2 ? 0.488 : 1) * (j === 0 ? 0.897 : 0.593)
          return V(x + rad * sin((n * PI) / 5), center + rad * cos((n * PI) / 5), z)
        }
        for (let n = 0; n < 10; n++) beam(b, gold, point(n), point(n + 1), 0.067, shine)
        light(b, gold, x, center, z, 0.19)
      }
      present(b, colors[(j + 4) % 6], x, 0.466, z + 2.9, 1.06)
      present(b, colors[(j + 7) % 6], x + 0.86, 0.269, z + 2.97, 0.63)
    }
    for (const s of flip) for (const f of flip) beam(b, berry, V(s * 3.73, 0, f * 2.03), V(0, 8.35, 0), 0.21)
    for (const r of [1.06, 5.99, 6.56])
      ring(wheel, r === 5.99 ? berry : gold, 0, 0, 0, r, R(), r === 6.56 ? matte : shine)
    ball(wheel, gold, 0, 0, 0, 0.68)
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24
      beam(
        wheel,
        i % 2 ? gold : berry,
        V(0.71 * sin(a), 0.71 * cos(a), 0.16),
        V((i % 2 ? 1.46 : 2.48) * sin(a), (i % 2 ? 1.46 : 2.48) * cos(a), 0.26),
        0.075,
        shine,
      )
      light(wheel, white, 2.54 * sin(a), 2.54 * cos(a), 0.27, 0.083)
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12,
        x = sin(a) * 6.5,
        y = -cos(a) * 6.5
      beam(wheel, white, V(), V(x, y, 0), 0.063)
      for (let j = 0; j < 6; j++) {
        const f = a + (j * tau) / 72
        light(wheel, gems[i % 6], 6.5 * sin(f), -6.5 * cos(f), 0.29, 0.146)
      }
      const pod = frame(wheel, x, y, 1.29)
      const cabin = (p: T.Object3D, main: boolean) => {
        const paint = colors[i % 6]
        const length = main ? 2.42 : 1.66,
          mid = main ? 0.75 : 0
        box(p, paint, 0, -0.325, mid, 2.06, 0.71, length)
        box(p, brass, 0, -0.045, mid, 2.1, 0.073, length + 0.037)
        box(p, oak, 0, 0.012, mid, 2.03, 0.055, length)
        const front = mid + length / 2
        for (const s of flip) {
          box(p, paint, s * 0.959, 0.163, mid, 0.13, 0.333, length)
          box(p, brass, s * 0.959, 0.351, mid, 0.168, 0.052, length)
          for (const q of flip) {
            const z = mid + q * (length / 2 - 0.062)
            rod(p, brass, s * 0.956, 0.94, z, 0.032, 1.81)
            ball(p, gold, s * 0.956, 0.408, z, 0.068)
          }
          for (let j = -4; j <= 4; j++)
            light(p, j % 2 ? gold : white, 0.221 * j, -0.18, mid + s * (length / 2 + 0.026), 0.042)
        }
        // Low brass sill and curved velvet seats, fixed to a solid floor even in first person.
        box(p, brass, 0, 0.045, front - 0.016, 1.91, 0.079, 0.046)
        for (const side of flip) {
          const z = main && side === -1 ? 1.753 : mid - 0.062
          box(p, wine, 0.735 * side, 0.092, z, 0.396, 0.108, 0.58)
          box(p, berry, 0.735 * side, 0.155, z, 0.414, 0.064, 0.58)
          box(p, wine, 0.919 * side, 0.335, z, 0.093, 0.444, 0.612)
          box(p, brass, 0.919 * side, 0.57, z, 0.104, 0.035, 0.62)
        }
        if (main) {
          box(p, berry, -0.463, 0.078, 1.825, 0.273, 0.087, 0.307)
          for (let j = 0; j < 6; j++) box(p, brass, 0, 0.039, mid - 0.98 + j * 0.365, 1.83, 0.004, 0.008)
          box(p, wine, 0, 0.178, 0.23, 1.41, 0.28, 0.51)
          box(p, berry, 0, 0.344, 0.23, 1.46, 0.08, 0.535)
        }
        box(p, paint, 0, 1.788, mid, 2.19, 0.148, length + 0.12)
        box(p, brass, 0, 1.702, mid, 2.195, 0.035, length + 0.116)
        box(p, white, 0, 1.902, mid, 2.163, 0.103, length + 0.111, R(), m.snow)
        for (let j = -4; j <= 4; j++) light(p, j % 2 ? gold : white, 0.224 * j, 1.664, front, 0.036)
        rod(p, brass, 0, 1.258, -0.96, 0.08, 2.29, R(PI / 2))
      }
      cabin(pod, i === 0)
      if (i === 0) {
        // The reverse view has a second real car on the opposite face of the hub.
        const rear = frame(pod, 0, 0, -2.58, PI)
        cabin(rear, true)
      }
      tick.push(() => (pod.rotation.z = -k.wheel))
    }
    tick.push(() => (wheel.rotation.z = k.wheel))
  }
  {
    const b = layer('carousel'),
      o = layer('carousel', true)
    rod(b, berry, 0, 0.16, 0, 4.15, 0.31)
    rod(b, gold, 0, 0.33, 0, 4.23, 0.075)
    rod(b, berry, 0, 2.3, 0, 0.82, 4.59)
    for (let j = 0; j < 26; j++) {
      const a = (tau * j) / 26
      light(b, gold, 4.23 * sin(a), 0.27, 4.23 * cos(a), 0.087)
      ball(b, gems[j % 6], 0.83 * sin(a), 2.85, 0.83 * cos(a), 0.11, 0.49, 0.11, R(), shine)
    }
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6
      ring(b, gold, 1.14 * sin(a), 1.77, 1.14 * cos(a), 0.51, R(0, a))
      light(b, white, 1.19 * sin(a), 1.77, 1.19 * cos(a), 0.216)
    }
    cone(b, berry, 0, 5.219, 0, 5.22, 3.31)
    cone(b, white, 0, 6.134, 0, 2.89, 1.88)
    light(b, gold, 0, 7.12, 0, 0.372)
    for (let i = 0; i < 60; i++) {
      const a = (i * tau) / 60
      light(b, gems[i % 6], 4.51 * sin(a), 3.57, 4.51 * cos(a), 0.114)
      if (i % 3 === 0) {
        beam(b, gold, V(0, 6.96, 0), V(5 * sin(a), 3.61, 5 * cos(a)), 0.09)
        ball(b, i % 2 ? white : berry, 4.43 * sin(a), 3.68, 4.43 * cos(a), 0.784, 0.43, 0.789)
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        x = sin(a) * 2.93,
        z = cos(a) * 2.93
      rod(o, brass, x - 0.36 * sin(a), 2.43, z - 0.36 * cos(a), 0.048, 4.27)
      const horse = animal(o, [white, brass, rose, ice, white, oak][i], true)
      horse.o.position.set(x, 0.51, z)
      box(horse.o, wine, 0, 1.205, -0.225, 0.61, 0.124, 0.49)
      horse.o.rotation.y = a + PI / 2
      horse.o.scale.setScalar(0.86)
      tick.push(
        (t) =>
          (horse.o.position.y =
            0.62 + 0.19 * sin((k.id === 'carousel' && k.selected ? k.state.phase : t) * 3 + i)),
      )
    }
    tick.push(() => {
      o.rotation.y = k.pony
      const playing = g.round?.id === 'carousel' && !g.round.done
      o.scale.set(playing ? 0.774 : 1, 1, playing ? 0.774 : 1)
    })
  }
  {
    const b = layer('midway'),
      o = layer('midway', true)
    house(b, fir, 0, -1.46, 8, 4.66, true)
    sign(b, 'Catch a bauble', 0, 3.47, -0.27, 4)
    box(b, berry, 0, 0.473, 0.113, 6.53, 0.936, 1.4)
    garland(b, 0, 0.95, 0.846, 6.3, 0.48)
    box(b, oak, 0, 0.978, 0.113, 6.75, 0.137, 1.62)
    for (let i = 0; i < 3; i++) {
      const pod = frame(o, (i - 1) * 1.46, 1.9, 0.08)
      ball(pod, [berry, mint, blue][i], 0, 0, 0, 0.515)
      rod(pod, gold, 0, 0.51, 0, 0.18, 0.14)
      ring(pod, gold, 0, 0.64, 0, 0.117)
      ring(pod, white, 0, 0, 0, 0.506, R(PI / 2))
      const hoop = frame(pod)
      ring(hoop, gold, 0, 0, 0.19, 0.61, R(), shine)
      ball(hoop, gold, 0, 0, 0, 0.532, 0.532, 0.532, R(), shine)
      tick.push((t) => {
        // Instanced props are culled by world scale, not Object3D.visible.
        pod.scale.setScalar(g.round?.id === 'midway' && !g.round.done ? 0 : 1)
        hoop.scale.setScalar(k.target === i ? 1 : 0.001)
        pod.position.y = 1.89 + 0.16 * sin(t * 4 + i)
        pod.rotation.z = sin(t * 3 + i) * 0.21
      })
    }
  }
  // Ski run and cable lift
  {
    const b = layer('cable'),
      o = layer('cable', true)
    const timber = frame(o)
    beam(timber, 0x7d3826, V(-0.7, hill(-0.84) + 0.18, -0.84), V(3.33, hill(-0.84) + 0.18, -0.84), 0.18)
    tick.push(() => {
      timber.scale.setScalar(g.round?.id === 'sled' ? 1 : 0)
    })
    box(b, ice, 0, hill(-1) - 0.32, -1, 9.5, 0.54, 21, R(Math.atan(0.68)), m.snow)
    for (const s of flip) {
      for (let i = 0; i < 8; i++) {
        const z = 6 - i * 2.25,
          y = hill(z)
        tree(b, s * 4.73, z, 2.37 + rnd() * 2.48, y - 0.4)
        rod(b, berry, 1.18 + s * 2.31, y + 0.39, z, 0.046, 0.82)
        light(b, gold, 1.18 + s * 2.31, y + 0.81, z, 0.093)
      }
      // Carry the downhill cable along the outside of the cabin. The cable used
      // to pass right through the front window as the distance to the valley grew.
      const wire = -4.36 + s * 0.109
      beam(b, ink, V(wire, hill(7) + 6.94, 7), V(wire, hill(-10) + 6.94, -10), 0.031)
    }
    for (let j = 0; j < 4; j++) {
      const z = -9 + (2 + j * 2) * 1.6,
        centre = 1.25 + gateLane(j + 1) * 1.4
      for (const s of flip) {
        const flag = frame(o, centre + s * 1.22, hill(z), z)
        tick.push(() => {
          const racing = g.round?.id === 'sled'
          const touring = k.selected && k.id === 'sled' && !racing
          flag.position.x = touring ? 1.25 + s * 2.11 : centre + s * (racing ? gateReach * 1.4 : 1.22)
          const zEye = -9 + k.sled * 16
          const fade = racing
            ? smooth(
                clamp((Math.hypot(flag.position.x - 1.25 - k.state.drift * 1.4, z - zEye) - 0.28) / 0.64),
              )
            : 1
          flag.scale.set(fade, (touring ? 0.54 : 1) * fade, fade)
        })
        rod(flag, berry, 0, 1, 0, 0.046, 2.1)
        box(flag, gold, 0.192 * s, 1.81, 0, 0.432, 0.33, 0.064, R(), shine)
      }
    }
    // Side platforms leave a clear sight line to the plaza at both terminals.
    for (const z of [-9, 6]) {
      const y = hill(z),
        level = y + 2.05
      rod(b, navy, -4.62, (y + 6.92) / 2, z, 0.136, y + 6.92)
      box(b, brass, -4.34, y + 6.89, z, 0.97, 0.137, 0.26)
      box(b, oak, -0.59, level - 0.14, z, 1.72, 0.273, 2.36)
      for (const s of flip) {
        const h = level - hill(z + s * 0.96)
        rod(b, oak, -0.67, level - h * 0.5, z + s * 0.96, 0.082, h + 0.32)
        rod(b, brass, 0.07, level + 0.395, z + s * 1.094, 0.04, 0.82)
        light(b, gold, 0.07, level + 0.85, z + s * 1.094, 0.089)
      }
      for (let j = 0; j < 8; j++)
        box(b, oak, 0.27 + j * 0.118, level - 0.154 - j * 0.184, z, 0.148, 0.16, 1.25)
    }
    // A nested child of the fixed lift platform has no dynamic parent to
    // advance its world matrix. Bake the entire lodge in site coordinates.
    const lodge = frame(b, -0.52, hill(-9) + 2.05, -11.39)
    lodge.userData.fixed = true
    for (const s of flip) {
      tree(b, -0.52 + 3.76 * s, -11.2, 5.28, hill(-9) + 1.02)
      box(b, 0x643522, -0.52 + 1.7 * s, hill(-9) + 0.51, -10.05, 0.27, 2.9, 0.28)
    }
    box(lodge, oak, 0, -0.16, 0.86, 5.42, 0.28, 1.88)
    box(lodge, white, 0, -0.012, 1.318, 5.38, 0.055, 0.68, R(), m.snow)
    box(lodge, oak, 1.48, 2.85, -0.1, 0.54, 1.73, 0.62)
    box(lodge, white, 1.48, 3.731, -0.1, 0.685, 0.156, 0.745, R(), m.snow)
    box(lodge, 0x713422, 0, -1.215, 0, 5.05, 6.43, 1.93)
    for (let i = -2; i <= 2; i++) ball(lodge, ice, i * 1.867, -2.93, -0.227, 1.84, 1.346, 1.646, R(), m.snow)
    garland(lodge, 0, 1.952, 1.234, 4.71, 0.178)
    for (let j = 0; j < 9; j++) box(lodge, oak, 0, j * 0.239, 0.957, 5.1, 0.216, 0.149)
    for (const side of flip) {
      box(lodge, navy, side * 1.273, 2.356, 0, 2.93, 0.191, 2.94, R(0, 0, -side * 0.348))
      box(lodge, white, side * 1.273, 2.475, 0, 2.96, 0.197, 2.99, R(0, 0, -side * 0.348), m.snow)
      box(lodge, wine, side * 1.6, 1.097, 1.058, 1.161, 1.291, 0.111)
      for (const s of flip)
        for (const l of flip)
          box(lodge, gold, side * 1.6 + 0.244 * l, 1.09 + s * 0.269, 1.12, 0.428, 0.492, 0.052, R(), shine)
      for (let j = 0; j < 11; j++)
        light(lodge, j % 2 ? gold : berry, j * 0.25 * side, 2.696 - j * 0.09, 1.493, 0.056)
    }
    box(lodge, 0x15523f, 0, 0.908, 1.083, 1.158, 1.84, 0.146)
    ring(lodge, fir, 0, 1.212, 1.184, 0.26)
    ball(lodge, brass, 0.39, 0.77, 1.2, 0.072)
    for (const s of flip) {
      for (let i = 0; i < 29; i++) {
        const z = -9.77 + 0.59 * i,
          x = 1.25 + s * 2.39
        ball(b, white, x, hill(z) + 0.07, z, 0.374, 0.169, 0.47, R(0.61), m.snow)
      }
    }
    const car = frame(o, -2.78),
      vehicle = frame(o),
      sled = frame(vehicle),
      skis = frame(vehicle),
      board = frame(vehicle)
    for (const s of flip) {
      box(skis, berry, s * 0.238, 0.143, 0.12, 0.164, 0.086, 2.55)
      box(skis, gold, s * 0.238, 0.22, 1.42, 0.164, 0.091, 0.31, R(-0.53))
      box(skis, ink, s * 0.238, 0.23, 0.062, 0.184, 0.172, 0.4)
      box(board, ink, s * 0.219, 0.113, 0.24, 0.218, 0.14, 0.41, R(0, s * 0.21))
    }
    ball(board, 0x0a938c, 0, 0.08, 0.15, 0.425, 0.095, 1.39)
    box(board, gold, 0, 0.167, 0.27, 0.054, 0.019, 1.73)
    // One cabin and one passenger bench in every lens. The polished edge is
    // below the skyline and the front window slopes down to the low sill.
    const glass = new T.MeshBasicMaterial({
      color: 0xa9eaff,
      transparent: true,
      opacity: 0.047,
      depthWrite: false,
    })
    const mid = 0.624,
      span = 3.16
    box(car, wine, 0, -1.435, mid, 2.34, 0.29, span)
    box(car, oak, 0, -1.26, mid, 2.27, 0.08, span)
    for (let j = -4; j <= 4; j++) box(car, brass, 0.222 * j, -1.218, mid, 0.012, 0.009, span)
    for (const s of flip) {
      const z = mid + s * span * 0.5
      box(car, berry, 0, -1.179, z, 2.311, 0.21, 0.094)
      box(car, brass, 0, -1.067, z, 2.342, 0.05, 0.112)
      box(car, ice, 0, 0.259, z, 2.258, 2.586, 0.019, R(), glass)
      box(car, berry, 1.118 * s, -0.91, mid, 0.104, 0.829, span)
      box(car, brass, 1.118 * s, -0.481, mid, 0.127, 0.052, span)
      box(car, ice, 1.11 * s, 0.508, mid, 0.02, 1.932, span, R(), glass)
      for (const l of flip) {
        rod(car, brass, 1.107 * s, 0.113, mid + l * 1.532, 0.039, 2.955)
        ball(car, brass, 1.107 * s, -0.446, mid + l * 1.532, 0.069)
      }
      for (let j = -5; j <= 5; j++) {
        light(car, j % 2 ? gold : white, j * 0.207, 1.491, z, 0.036)
        light(car, j % 2 ? berry : white, s * 1.13, 1.491, mid + j * 0.292, 0.04)
      }
      box(car, wine, s * 0.862, -0.948, 0.56, 0.424, 0.57, 2.97)
      box(car, berry, s * 0.862, -0.619, 0.56, 0.443, 0.108, 2.972)
      box(car, brass, s * 0.64, -0.692, 0.56, 0.033, 0.04, 2.977)
      box(car, wine, s * 1.042, -0.373, 0.54, 0.123, 0.42, 2.925)
      for (let j = -4; j <= 4; j++) ball(car, brass, s * 0.97, -0.377, 0.55 + j * 0.316, 0.023)
    }
    box(car, berry, 0.741, -0.684, 2.076, 0.744, 0.238, 0.357)
    box(car, brass, 0.741, -0.806, 2.076, 0.758, 0.039, 0.365)
    box(car, berry, 0, -0.74, -0.239, 1.344, 0.51, 0.471)
    box(car, brass, 0, -0.489, -0.24, 1.366, 0.043, 0.475)
    box(car, ice, 0, 1.814, mid, 2.431, 0.103, span + 0.155, R(), m.snow)
    box(car, berry, 0, 1.662, mid, 2.394, 0.216, span + 0.129)
    box(car, brass, 0, 1.547, mid, 2.407, 0.037, span + 0.136)
    beam(car, navy, V(0, 1.825, 0), V(0, 3.226, 0), 0.091)
    beam(car, navy, V(0, 3.226, 0), V(-1.582, 3.59, 0), 0.092)
    beam(car, brass, V(-0.86, 1.8, 0), V(-1.58, 3.59, 0), 0.052)
    for (const d of flip) rod(car, brass, -1.58, 3.581 - d * 0.149, 0.215 * d, 0.151, 0.345, R(0, 0, PI / 2))
    const second = frame(o)
    box(second, berry, 0, 0.14, 0, 0.83, 0.137, 1.42)
    for (const side of flip) {
      box(second, oak, side * 0.337, -0.013, 0, 0.084, 0.173, 1.64)
      box(second, gold, side * 0.337, -0.107, 0, 0.1, 0.037, 1.77)
      box(second, brass, side * 0.337, 0.027, 0.893, 0.097, 0.058, 0.39, R(-0.79))
    }
    // Curled runners, stitched wool, hand grips and a pair of leather boots.
    const hands = frame(sled),
      grips: T.Object3D[] = []
    for (const side of flip) {
      const x = side * 0.353
      box(sled, oak, x, 0.033, 0, 0.073, 0.183, 1.94)
      box(sled, brass, x, -0.058, 0.006, 0.077, 0.042, 1.956)
      for (let j = 0; j < 7; j++) {
        const point = (n: number) => V(x, 0.282 - 0.337 * cos(n * 0.327), 0.964 + 0.337 * sin(n * 0.327))
        beam(sled, brass, point(j), point(j + 1), 0.036)
      }
      for (const z of [-0.62, 0.18, 0.815]) box(sled, wine, x, 0.17, z, 0.065, 0.232, 0.092)
      beam(sled, berry, V(x, 0.245, -0.82), V(x, 0.245, 0.964), 0.053)
      beam(sled, brass, V(x, 0.25, 0.96), V(x, 0.358, 1.23), 0.042)
      const glove = frame(hands, 0.245 * side, 0.724, 0.745)
      grips.push(glove)
      ball(glove, 0xa51a36, 0, 0, 0, 0.086, 0.092, 0.124)
      ball(glove, berry, -side * 0.068, 0.009, 0.037, 0.039, 0.057, 0.059)
      rod(glove, white, 0, -0.012, -0.105, 0.095, 0.075, R(PI / 2))
      beam(glove, fir, V(0, -0.023, -0.12), V(side * 0.055, -0.129, -0.965), 0.086)
      beam(glove, oak, V(0, 0, 0.05), V(0.096 * side, -0.18, 0.619), 0.018)
      ball(hands, 0x412135, side * 0.126, 0.44, 0.747, 0.098, 0.096, 0.17, R(-0.43))
      rod(hands, oak, side * 0.126, 0.422, 0.615, 0.09, 0.236, R(PI / 2))
      rod(hands, white, side * 0.126, 0.42, 0.536, 0.096, 0.072, R(PI / 2))
      beam(hands, navy, V(side * 0.126, 0.422, 0.535), V(side * 0.135, 0.465, 0.036), 0.101)
    }
    box(sled, oak, 0, 0.242, -0.036, 0.722, 0.075, 1.796)
    box(sled, wine, 0, 0.312, -0.289, 0.656, 0.109, 1.015)
    box(sled, fir, 0, 0.383, -0.232, 0.674, 0.041, 0.894)
    for (let j = -3; j <= 3; j++) {
      box(sled, berry, j * 0.09, 0.409, -0.232, 0.024, 0.014, 0.894)
      box(sled, gold, 0, 0.415, -0.232 + j * 0.125, 0.673, 0.007, 0.012)
    }
    beam(sled, brass, V(-0.352, 0.36, 1.221), V(0.352, 0.36, 1.221), 0.026)
    tick.push((t) => {
      const first = k.id === 'sled' && k.selected && !g.player.visible && !g.visit.outside
      hands.scale.setScalar(first && g.rideHands ? 1 : 0)
      grips.forEach((ob, i) => {
        const f = (2 * i - 1) * k.state.drift
        ob.rotation.x = -f * 0.157
        ob.position.z = 0.607 - 0.077 * f
        ob.position.y = 0.518 + 0.042 * f + (g.reduced ? 0 : 0.011 * sin(t * 19))
      })
    })
    tick.push((t) => {
      car.position.copy(cableFrame(g).base)
      second.position.copy(secondSled(g))
      second.rotation.x = Math.atan(0.68) * smooth((7 - second.position.z) / 1.23)
      second.scale.setScalar(g.social.guest?.key === 'kip' ? 1 : 0)
      const s = k.id === 'sled' && k.selected ? -9 + k.sled * 16 : 5
      sled.scale.setScalar(k.gear === 0 ? 1 : 0.0001)
      skis.scale.setScalar(k.gear === 1 ? 1 : 0.0001)
      board.scale.setScalar(k.gear === 2 ? 1 : 0.0001)
      vehicle.position.set(
        1.25 + k.state.drift * 1.4,
        hill(s) + 0.18 + 1.6 * sin(clamp((t - k.state.lift) / 1.08) * PI),
        s,
      )
      vehicle.rotation.set(Math.atan(0.68) * smooth((7.64 - s) / 1.21), 0, 0.13 * k.state.drift)
    })
  }
  // Workshop upper gallery and the toy-size conveyor.
  {
    const b = layer('belt'),
      o = layer('belt', true)
    const painted = paints.map((c) => {
      const ob = frame(o)
      present(ob, c, 0, 0, 0, 0.618)
      return ob
    })
    tick.push((t) =>
      painted.forEach((obj, i) => {
        obj.scale.setScalar(g.visit.paint === i ? 1 : 0.0001)
        obj.position.set(
          -0.397,
          1.273,
          5.14 - ((k.selected && k.id === 'belt' ? k.state.phase * 1.36 : t) % 14.82),
        )
      }),
    )
    for (const s of flip) {
      box(b, 0x7a2d23, 4.8 * s, 4.55, 0, 0.52, 9.1, 14.3)
      box(b, oak, 3.6 * s, 4.71, 0, 2.98, 0.38, 14.81)
      for (let i = 0; i < 6; i++) {
        const z = -6 + i * 2.4
        box(b, brass, s * 2.13, 5.15, z, 0.118, 1.26, 0.1)
        box(b, 0xff9336, s * 4.48, 6.7, z, 0.092, 2.7, 1.23, R(), shine)
        present(b, colors[i % 6], s * 2.79, 5.34, z, 1.03)
        box(b, navy, 2.71 * s, 0.456, z, 2.92, 0.91, 2.04)
        present(b, colors[(i + 3) % 6], s * 2.64, 1.671, z, 1.65)
        if (i % 2 === 0) {
          const elf = guest(o, s * 1.59, z, colors[i % 6], 'elf', 1.25)
          elf.rotation.y = -s * 1.18
          tick.push((t) => (elf.rotation.z = 0.16 * sin(3 * t + i)))
        }
      }
      box(b, brass, s * 2.11, 5.79, 0, 0.14, 0.12, 14.7)
    }
    box(b, navy, 0, 9.19, 0, 10, 0.19, 15)
    for (let i = -3; i <= 3; i++) {
      garland(b, 0, 4.1, i * 2.25, 8.9, 0.87)
      box(b, berry, 0, 4.23, i * 2.25, 9.52, 0.26, 0.37)
    }
    for (let i = 0; i < 26; i++) box(b, ink, 0, 0.85, (i - 13) * 0.586, 2, 0.23, 0.544)
    for (const s of flip) box(b, brass, 1.047 * s, 0.96, 0, 0.1, 0.167, 15.21)
    sign(b, 'Toyworks', 0, 6.5, 7.17, 4.5)
    for (let i = 0; i < 6; i++) {
      const gift = frame(o)
      present(gift, colors[i], 0, 0, 0, 0.78)
      tick.push((t) => {
        const active = k.id === 'belt' && k.selected
        gift.position.set(0.59, 1.34, 6.58 - (((active ? k.state.phase * 1.36 : t) + i * 2.47) % 14.82))
      })
    }
  }
  {
    const b = layer('caves'),
      o = layer('caves', true)
    for (let i = 0; i < 64; i++) {
      const a = i * 2.39,
        x = sin(a) * 6.11,
        z = -Math.abs(cos(a)) * 5
      prop(b, 'gem', i % 2 ? 0x427eb3 : 0x305179, x, rnd() * 6, z, 1.58, 1.95, 1.53, R(i, a))
      if (i < 30) {
        const h = 1 + rnd() * 3
        cone(b, ice, x * 0.81, 5.98, z + 1.45, 0.39, h, R(PI), m.ice)
        light(b, 0x7beeff, x * 0.81, 6 - h / 2, z + 1.45, 0.107)
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 1.29,
        c = [0x47d9ff, 0xc095ff, 0x44ffcf][i]
      const crystal = frame(o, x, 0.12, 0)
      prop(crystal, 'gem', c, 0, 1.47, 0, 0.604, 1.61 + i * 0.28, 0.59, R(), m.ice)
      for (let j = 0; j < 4; j++) light(crystal, c, 0, 0.93 + j * 0.48, 0.36, 0.07)
      tick.push((t) => {
        crystal.scale.y =
          1 +
          0.063 * sin(t * 2 + i) +
          (k.id === 'caves' && k.state.last === i ? 0.41 * Math.exp(-(t - k.state.hit) * 3) : 0)
      })
    }
    for (let i = 0; i < 27; i++) {
      const a = (tau * i) / 27,
        r = 3.42 + 0.59 * sin(i)
      const x = r * cos(a),
        z = -1.3 + sin(a) * 2.36
      prop(
        b,
        'gem',
        i % 2 ? 0x826dd6 : 0x48cdeb,
        x,
        0.47,
        z,
        0.23,
        0.51 + 0.26 * sin(i),
        0.229,
        R(i * 0.1, 0, -0.28 * x),
        m.ice,
      )
      light(b, i % 2 ? 0xb195ff : 0x78faff, x, 0.61, z, 0.093)
    }
    for (let i = 0; i < 3; i++) {
      const ripple = frame(o, (i - 1) * 1.29, 0.15, 0.03)
      ring(ripple, [0x47d9ff, 0xc095ff, 0x44ffcf][i], 0, 0, 0, 0.49, R(PI / 2), shine)
      tick.push((t) => {
        const hit = k.id === 'caves' && k.state.last === i ? clamp((t - k.state.hit) / 1.28) : 1
        ripple.position.y = 0.12 + hit * 3
        ripple.scale.setScalar((1 - hit) * 1.46 + 0.001)
      })
    }
    const diamond = frame(o)
    prop(diamond, 'gem', gold, 0, 0, 0, 0.344, 0.588, 0.344, R(), shine)
    tick.push((t) => {
      diamond.position.y = 4.54 + 0.17 * sin(t * 2)
      diamond.rotation.y = t
      diamond.scale.setScalar(k.crystal ? 1 : 0.0001)
    })
  }
  {
    const b = layer('dome'),
      orrery = layer('dome', true)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      rod(b, brass, 4.72 * sin(a), 3.76, 4.72 * cos(a), 0.069, 1.05)
      ball(b, gold, 4.72 * sin(a), 4.29, 4.72 * cos(a), 0.128)
      light(b, white, 4.72 * sin(a), 4.39, 4.72 * cos(a), 0.134)
    }
    ring(b, brass, 0, 4, 0, 4.73, R(PI / 2))
    rod(b, oak, 0, 3.188, 0, 4.72, 0.124)
    for (const s of flip) {
      const orbit = frame(orrery, s * 2.29, 4.66, -1.33)
      rod(b, navy, s * 2.29, 3.67, -1.33, 0.3, 1.18)
      for (let j = 0; j < 3; j++) ring(orbit, brass, 0, 0, 0, 0.825, R(0.77 * j, 0.38 * j, 0))
      ball(orbit, gold, 0, 0, 0, 0.253, 0.25, 0.25, R(), shine)
      ball(orbit, mint, 0.805, 0, 0, 0.138)
      tick.push((t) => (orbit.rotation.y = s * t * 0.57))
    }
    rod(b, navy, 0, 1.42, 0, 4.96, 2.8)
    for (const y of [1, 2.84, 3.18]) rod(b, brass, 0, y, 0, 5.01, 0.14)
    for (let i = 0; i < 52; i++) {
      const a = (tau * i) / 52
      light(b, gold, 5.12 * sin(a), 3.25, 5.12 * cos(a), 0.133)
    }
    for (const s of flip) beam(b, brass, V(s * 1.34, 3.2, 0), V(0, 4.48, 0), 0.105)
    for (let i = 0; i < 5; i++) {
      rod(b, i % 2 ? brass : navy, 0, 4.56 + i * 0.45, -i * 0.56, 0.298 + i * 0.048, 0.87, R(-0.894))
    }
    ring(b, gold, 0, 6.34, -2.27, 0.537, R(0.652), shine)
  }
  {
    const b = layer('forest'),
      o = layer('forest', true)
    for (let i = 0; i < 27; i++) {
      const a = (tau * i) / 27
      tree(b, 4.14 * sin(a), -Math.abs(6 * cos(a)), 4 + 5 * rnd(), 0, i % 3 === 1)
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16,
        x = 3.85 * cos(a),
        z = 3.7 * sin(a)
      ball(b, ice, x, 0.22, z, 0.72, 0.275, 0.69, R(), m.snow)
      if (i % 2) {
        rod(b, brass, x, 0.87, z, 0.049, 1.39)
        rod(b, gold, x, 1.32, z, 0.147, 0.34, R(), shine)
        cone(b, berry, x, 1.58, z, 0.266, 0.246)
        light(b, gold, x, 1.34, z, 0.199)
      }
    }
    const fox = animal(o, 0xec6029, false, true)
    fox.o.scale.setScalar(0.594)
    tick.push((t) => {
      const f = k.friend
        ? k.auto && k.selected && k.id === 'forest'
          ? smooth((k.state.elapsed - 2) / 1.58)
          : 1
        : 0
      fox.o.position.set(
        0.39 + sin(f * PI) * 0.31,
        (0.07 + 0.24 * sin(PI * f)) * Math.abs(sin(t * 4)),
        -1 + f * 2.49,
      )
      fox.o.rotation.y = -0.26 * sin(t * 1.4)
      fox.head.rotation.z = sin(t * 1.9) * 0.15
    })
    for (let i = 0; i < 58; i++) {
      const f = frame(o)
      light(f, i % 2 ? gold : mint, 0, 0, 0, 0.055)
      tick.push((t) => {
        f.position.set(sin(i * 8.42 + t * 0.44) * 3, 2 + 0.031 * i + sin(t + i), cos(t * 0.42 + i) * 3)
        f.scale.setScalar((k.lights & 1 ? 1 : 0.24) * (0.79 + 0.51 * sin(t * 3 + i)))
      })
    }
    for (let i = 0; i < 7; i++) {
      const l = frame(o)
      rod(l, gold, 0, 0, 0, 0.153, 0.42, R(), shine)
      rod(l, berry, 0, -0.23, 0, 0.165, 0.064)
      tick.push((t) =>
        l.position.set(-3 + i, (k.lights & 2 ? 3.45 : 1.23) + 0.32 * sin(t + i), -0.35 - 2 * sin(i * 5)),
      )
    }
  }

  {
    const b = layer('lake'),
      o = layer('lake', true)
    rod(b, 0x9ee9ff, 0, 0.05, 0, 6.7, 0.119, R(), m.ice)
    for (let i = 0; i < 52; i++) {
      const a = (tau * i) / 52
      ball(b, ice, 6.8 * sin(a), 0.092, 6.8 * cos(a), 0.62, 0.232, 0.56, R(), m.snow)
      light(b, gems[i % 6], 6.66 * sin(a), 0.34, 6.66 * cos(a), 0.12)
    }
    const buttons = guest(o, -0.9, 0, berry, 'snow', 1.24),
      penguin = guest(o, 0.81, 0, blue, 'peng', 0.78)
    const snowball = ball(o, white, 0, 1, 0, 0.179),
      bob = ball(o, berry, 0, 0.15, 2, 0.111)
    const fish = frame(o, 0, 0, 2)
    ball(fish, 0x9bffff, 0, 0, 0, 0.31, 0.128, 0.096)
    cone(fish, blue, -0.296, 0, 0, 0.135, 0.22, R(0, 0, -PI / 2))
    ball(fish, ink, 0.168, 0.028, 0.082, 0.031)
    tick.push(() => {
      const u = k.id === 'lake' && k.state.fish ? clamp((g.time - k.state.hit) / 1.36) : 1
      fish.position.set(0.13 - 0.82 * u, 0.16 + sin(PI * u) * 1.32, 2 + 0.44 * u)
      fish.rotation.z = PI * u
      fish.scale.setScalar(u === 1 ? 0.0001 : 1)
    })
    const ripple = ring(o, white, 0, 0.136, 2, 0.34, R(PI / 2), shine)
    tick.push((t) => {
      const a = k.selected && k.id === 'lake' && k.state.skate ? k.state.phase * 0.8 : 0
      buttons.rotation.y = a
      buttons.position.set(-cos(a), 0.105, sin(a))
      penguin.position.set(1.56 * cos(t), 0.127 + 0.136 * Math.abs(sin(t * 4)), 1.51 * sin(t))
      penguin.rotation.set(0.073, a, 0.15 * sin(t * 3))
      const f = k.state.last === 1 && k.id === 'lake' ? clamp((t - k.state.hit) / 0.74) : (t * 0.52) % 1
      snowball.position.set(-0.86 + f * 1.5, 1 + sin(f * PI) * 1.21, 3.2 * (1 - f))
      const playing = g.round?.id === 'duel' || g.round?.id === 'lake'
      if (playing) {
        buttons.position.set(-1.68, 0.105, -2.8)
        penguin.position.set(1.67 + 0.28 * sin(t * 3), 0.134 + 0.14 * Math.abs(sin(t * 4)), -2.8)
      }
      snowball.scale.setScalar(playing ? 0 : 0.179)
      const lag = playing ? 10 : t - k.state.cast
      bob.position.y = lag < 4 ? 0.21 + 0.04 * sin(t * 6) : -1
      ripple.scale.setScalar(lag >= 1.6 && lag < 4 ? 0.6 + ((t * 2) % 1) : 0.001)
    })
  }
  for (const id of ['bakery', 'post', 'cottage', 'stable'] as const) {
    const b = layer(id),
      o = layer(id, true)
    house(
      b,
      { bakery: 0xb3632e, post: berry, cottage: 0x874727, stable: 0x693d25 }[id],
      0,
      -1.53,
      8.97,
      4.75,
      true,
    )
    for (const s of flip) {
      rod(b, oak, s * 3.75, 1.96, 1.79, 0.142, 3.94)
      for (let j = 0; j < 11; j++)
        rod(b, j % 2 ? berry : white, s * 3.75, 0.16 + j * 0.35, 1.79, 0.152, 0.345)
    }
    box(b, oak, 0, 4.02, 0.08, 8.39, 0.21, 3.75)
    box(b, ice, 0, 4.23, 0.08, 8.58, 0.27, 3.94, R(), m.snow)
    garland(b, 0, 3.96, 1.94, 7.47, 0.56)
    sign(b, venues[id][1], 0, 3.165, -1.18, 3.92)
    for (const s of flip) {
      for (let i = 0; i < 7; i++) {
        const x = s * (1.14 + i * 0.31)
        cone(b, ice, x, 3.77, 1.92, 0.076, 0.21 + 0.36 * Math.abs(sin(i * 8)), R(PI), m.ice)
      }
      ring(b, fir, s * 2.78, 2.42, -1.16, 0.59)
      for (let i = 0; i < 18; i++) {
        const a = (tau * i) / 18,
          x = s * 2.78 + 0.54 * cos(a),
          y = 2.42 + 0.54 * sin(a)
        ball(b, i % 2 ? fir : 0x067e57, x, y, -1.11, 0.132)
        if (i % 3 === 0) light(b, i % 2 ? berry : gold, x, y, -0.99, 0.066)
      }
      for (let i = 0; i < 3; i++) present(b, colors[(i + 2) % 6], s * (2.43 + i * 0.49), 0.25, 0.82, 0.49)
    }
    if (id === 'stable') {
      for (let i = 0; i < 3; i++) {
        const animalModel = animal(o, [0xbb682d, 0x813925, 0xe7ae70][i])
        tick.push((t) => {
          const j = ((i + 4 - k.deer) % 3) - 1,
            { o, head } = animalModel
          const hands = g.round?.id === 'stable' && g.round.hands.active ? g.round.hands : null
          const pet = hands?.animal(i)
          if (pet) {
            o.position.set(pet.x, pet.y, pet.z)
            o.rotation.y = pet.yaw
          } else {
            o.position.set(j * 2.06, 0.034 * sin(t * 3 + i), j ? -0.58 : 0.55)
            o.rotation.y = -j * 0.38
          }
          const nod = k.selected && k.id === 'stable' && i === k.deer ? Math.exp(-(t - k.state.hit) * 1.7) : 0
          head.rotation.set(
            [0.101, 0.062, 0.159][i] * sin(t * [2, 1.29, 2.85][i] + i) + 0.45 * nod,
            0.12 * sin(t + i) + (i === 1 ? 0.166 * cos(t * 1.37) : 0),
            0.075 * cos(t * 2 + i) + nod * sin(t * 13) * 0.36,
          )
          if (hands?.lens) {
            if (!j) {
              head.rotation.y += hands.follow - 0.45 * hands.turn
              if (hands.grooming && hands.gripping) head.rotation.z += 0.15 * sin(t * 7)
              if (hands.cursor && hands.round.count === 0) head.rotation.x += 0.18
            }
            head.updateWorldMatrix(true, false)
            hands.poseHead(
              i,
              head.localToWorld(V(0, -0.124, 0.552)),
              o.localToWorld(V(0, 1.217, 0.913)),
              hands.lens,
            )
          }
        })
      }
      for (const s of flip) box(b, oak, s * 2.77, 0.84, 1.29, 3.21, 0.18, 0.22)
      for (const s of flip) {
        for (let i = 0; i < 6; i++) {
          const x = s * (2.03 + 0.25 * i)
          box(b, i % 2 ? 0xe8a642 : 0xba641a, x, 0.38, 0.93, 0.23, 0.57 + 0.17 * sin(i), 0.94)
          box(b, brass, x, 0.28, 1.427, 0.23, 0.062, 0.03)
        }
      }
      const carrot = frame(o, 0, 1.54, 2.62)
      cone(carrot, 0xff7800, 0, 0, 0, 0.103, 0.473, R(-1.02))
      ball(carrot, fir, 0, -0.15, 0.286, 0.088, 0.104, 0.118)
      tick.push((t) =>
        carrot.scale.setScalar(
          g.round?.id !== 'stable' && k.selected && k.id === 'stable' && k.state.last === 0
            ? 1 - smooth((t - k.state.hit) / 1.22)
            : 0.001,
        ),
      )
    } else if (id === 'cottage') {
      const granny = guest(o, 1.12, 0.12, berry, 'mrs', 1.11)
      box(b, 0x572620, 0, 0.86, -0.92, 2.18, 1.72, 0.85)
      box(b, ink, 0, 0.698, -0.44, 1.67, 1.29, 0.166)
      box(b, oak, 0, 1.82, -0.934, 2.48, 0.182, 1.06)
      for (let i = 0; i < 9; i++) {
        const fire = cone(o, i % 2 ? 0xff580c : gold, 0.132 * (i - 4), 0.52, -0.242, 0.172, 1.01, R(), shine)
        tick.push(
          (t) =>
            (fire.scale.y = 0.69 + 0.23 * sin(t * 7 + i) + 0.36 * Math.exp(-Math.abs(t - k.fire) * 0.53)),
        )
      }
      box(b, oak, 0, 0.362, 1.32, 1.97, 0.72, 0.75)
      const drawer = frame(o, 0, 0.43, 1.66)
      box(drawer, oak, 0, 0, 0, 1.62, 0.27, 0.641)
      ball(drawer, brass, 0, 0, 0.37, 0.073)
      const surprise = frame(o, 0, 0.762, 1.44)
      rod(surprise, berry, 0, 0.062, 0, 0.48, 0.12)
      rod(surprise, brass, 0, 0.131, 0, 0.47, 0.032)
      rod(surprise, white, 0, 0.16, 0, 0.45, 0.031)
      for (let i = 0; i < 3; i++) cone(surprise, fir, 0, 0.28 + 0.118 * i, 0, 0.216 - 0.047 * i, 0.28)
      light(surprise, gold, 0, 0.72, 0, 0.058)
      for (let i = 0; i < 3; i++) {
        const a = i * 0.63
        box(
          surprise,
          i === 0 ? berry : mint,
          0.344 * sin(a),
          0.242,
          0.344 * cos(a),
          0.179,
          0.129,
          0.108,
          R(0, a),
        )
        box(surprise, gold, 0.344 * sin(a), 0.299, 0.344 * cos(a), 0.168, 0.031, 0.114, R(0, a), shine)
      }
      for (const s of flip) {
        box(b, berry, s * 0.764, 1.5, -0.32, 0.25, 0.472, 0.11)
        ball(b, berry, s * 0.73, 1.27, -0.319, 0.213, 0.126, 0.064)
        box(b, white, s * 0.764, 1.694, -0.315, 0.29, 0.127, 0.144)
      }
      tick.push((t) => {
        granny.rotation.z = 0.058 * sin(t * 2.43)
        const shown = k.drawer
          ? k.id === 'cottage' && k.state.last === 1
            ? smooth((t - k.state.hit) / 0.83)
            : 1
          : 0
        drawer.position.z = 1.66 + 0.56 * shown
        surprise.scale.setScalar(0.001 + shown)
        surprise.rotation.y = t
      })
    } else {
      box(b, white, 0, 0.496, 0.35, 3.29, 0.968, 1.45, R(), m.wood)
      garland(b, 0, 0.94, 1.112, 3, 0.22)
      box(b, brass, 0, 1.014, 0.35, 3.45, 0.121, 1.5)
      const elf = guest(o, 1.09, -0.57, id === 'post' ? mint : berry, id === 'post' ? 'elf' : 'snow', 1.29)
      tick.push((t) => (elf.rotation.z = 0.097 * sin(2 * t)))
      if (id === 'post') {
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 4; j++)
            box(b, i % 2 ? oak : navy, (i - 2) * 0.498, 1.23 + j * 0.31, -1.36, 0.462, 0.283, 0.191)
        const card = frame(o, 0, 1.56, 0.53)
        box(card, white, 0, 0, 0, 1.28, 0.83, 0.094)
        for (const s of flip) beam(card, brass, V(0, -0.037, 0.055), V(s * 0.625, 0.39, 0.055), 0.012)
        rod(card, berry, 0, -0.05, 0.082, 0.142, 0.06, R(PI / 2))
        const stamps = colors.slice(0, 4).map((c) => box(card, c, 0.465, 0.235, 0.065, 0.167, 0.203, 0.022))
        tick.push((t) => {
          stamps.forEach((st, i) =>
            st.scale.set(0.167, 0.203, 0.035).multiplyScalar(i === k.stamp ? 1 : 0.0001),
          )
          const u = k.id === 'post' && k.sent ? smooth((t - k.state.hit) / 1.84) : 0
          card.position.set(0, 1.59 + sin(t * 2.3) * 0.046 + u * 3.96, 0.51 - u * 2)
          card.rotation.y = 6.28 * u + 0.19 * sin(t)
        })
      } else {
        const cookie = frame(o, -0.05, 1.1, 0.55)
        box(cookie, 0xde7429, 0, 0.316, 0, 1.12, 0.61, 0.816)
        box(cookie, 0x862111, 0, 0.21, 0.431, 0.279, 0.426, 0.062)
        for (const s of flip) {
          box(cookie, oak, s * 0.314, 0.839, 0, 0.819, 0.168, 0.989, R(0, 0, -s * 0.568))
          box(cookie, gold, s * 0.336, 0.359, 0.434, 0.181, 0.201, 0.058, R(), shine)
        }
        ;[white, rose, mint, gold].map((c, j) => {
          const a = frame(cookie)
          for (let i = -5; i <= 5; i++) ball(a, c, i * 0.127, 1.106 - Math.abs(i) * 0.077, 0.52, 0.089)
          tick.push(() => a.scale.setScalar(k.icing === j ? 1 : 0.001))
          return a
        })
        for (const s of flip)
          for (let j = 0; j < 6; j++) {
            ball(cookie, white, 0.537 * s, j * 0.095 + 0.069, 0.421, 0.054)
            if (j % 2 === 0) ball(cookie, colors[j], s * 0.32, 0.32 + j * 0.064, 0.446, 0.047)
          }
        ball(cookie, gold, 0.074, 0.21, 0.484, 0.036)
        ring(cookie, fir, 0, 0.631, 0.44, 0.13)
        for (let i = 0; i < 12; i++) {
          const gum = frame(cookie, (i - 5.5) * 0.149, 0.05, 0.56)
          ball(gum, colors[i % 6], 0, 0, 0, 0.091)
          tick.push(() => gum.scale.setScalar(k.sweets * 3 > i ? 1 : 0.001))
        }
        tick.push(() => cookie.scale.setScalar(0.81 + 0.119 * k.build))
      }
    }
  }
  // The post-office seal carries through to the parcel beneath the spruce.
  const mail = frame(motion, 1.49, 1.14, 1.54)
  box(mail, white, 0, 0, 0, 0.92, 0.59, 0.064)
  for (const s of flip) beam(mail, brass, V(0, 0, 0.043), V(s * 0.45, 0.279, 0.043), 0.008)
  rod(mail, berry, 0, -0.02, 0.053, 0.102, 0.03, R(PI / 2))
  const carriedStamps = colors.slice(0, 4).map((c) => box(mail, c, 0.337, 0.165, 0.048, 0.132, 0.165, 0.018))
  tick.push(() =>
    carriedStamps.forEach((mark, i) =>
      mark.scale.set(0.132, 0.165, 0.018).multiplyScalar(i === k.stamp ? 1 : 0.0001),
    ),
  )

  tick.push((t) => {
    mail.scale.setScalar(k.sent ? 1 : 0.0001)
    mail.position.y = 1.11 + sin(t * 2) * 0.061
  })
  const comet = frame(motion, -1.05, 2.74, 0.52)
  ball(comet, gold, 0, 0, 0, 0.243, 0.243, 0.224, R(), shine)
  for (let j = 0; j < 5; j++) box(comet, white, 0, 0, 0.17, 0.54, 0.064, 0.068, R(0, 0, (j * PI) / 5), shine)
  tick.push((t) => {
    comet.scale.setScalar(g.passport.data.comet ? 1 : 0)
    comet.rotation.z = t * 0.185
  })
  // Earned tree decorations
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const ornament = frame(motion, 3.6 * cos(a), 2, -3 + 3.6 * sin(a))
    ball(ornament, colors[i % 6], 0, 0, 0, 0.19)
    rod(ornament, brass, 0, 0.19, 0, 0.06, 0.08)
    tick.push((t) => {
      ornament.scale.setScalar(i < k.baubles ? 1 : 0.001)
      ornament.position.y = 1.46 + 0.19 * sin(t + i)
    })
  }
  living(g, {
    motion,
    world,
    frame,
    layer,
    box,
    ball,
    rod,
    ring,
    cone,
    tick,
    shine,
    guest,
    animal,
    present,
    shade,
  })
  geo.end()
  const batches = Array.from(moving.values()).map(({ geo, mat, list }) => {
    const instance = new T.InstancedMesh(geo, mat, list.length)
    instance.frustumCulled = false
    instance.instanceMatrix.setUsage(T.DynamicDrawUsage)
    list.forEach(({ color }, i) => instance.setColorAt(i, new T.Color(color)))
    root.add(instance)
    return { instance, list, colors: list.map(({ color }) => new T.Color(color)) }
  })
  const warm = new T.PointLight(0xffc288, 12, 8.7, 1.82)
  root.add(warm)
  const projection = new T.Matrix4(),
    frustum = new T.Frustum(),
    probe = new T.Sphere()
  return (camera: T.PerspectiveCamera) => {
    const t = g.time
    for (const cb of tick) cb(t)
    motion.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const { instance, list, colors } of batches) {
      // Compact the visible puppets before upload. Cull tiny accessories on low quality.
      let n = 0
      for (let i = 0; i < list.length; i++) {
        const matrix = list[i].ob.matrixWorld
        const size = matrix.getMaxScaleOnAxis()
        if (size < 0.003) continue
        probe.center.setFromMatrixPosition(matrix)
        probe.radius = size * 1.22
        if (!frustum.intersectsSphere(probe)) continue
        if (g.quality === 0 && size * size * 270000 < probe.center.distanceToSquared(camera.position))
          continue
        instance.setMatrixAt(n, matrix)
        instance.setColorAt(n++, colors[i])
      }
      instance.count = n
      if (instance.instanceColor) instance.instanceColor.needsUpdate = true
      instance.instanceMatrix.needsUpdate = true
    }
    warm.visible = k.selected && !g.visit.outside
    warm.position.copy(g.feet.eye)
    warm.position.y += 1.27
    warm.intensity = 19 + g.bass * 6
    warm.color.setHex(k.id === 'caves' ? 0x84edff : 0xffd59f)
    shine.color.setRGB(2.32 + g.treble, 1.84 + g.treble * 0.67, 1.56)
  }
}
