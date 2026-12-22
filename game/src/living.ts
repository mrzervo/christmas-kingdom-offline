import * as T from 'three'
import { walkers, choir, kids, type Resident } from './neighbours.ts'
import { railRadius } from './excursions.ts'
import { V, smooth, clamp, tau, seed } from './layout.ts'
import { type Place, hill, sparks, railPoint } from './kingdom.ts'
import { hatArc, tones, beacons, districtLight } from './eve.ts'
import type { Game } from './game.ts'

const { sin, cos, PI } = Math
const red = 0xdb1837,
  white = 0xfff1d4,
  green = 0x078453,
  navy = 0x11213d,
  blue = 0x256abd,
  black = 0x281528,
  brown = 0x74311c,
  gold = 0xffbd45,
  peach = 0xffbd85,
  rose = 0xf27591,
  teal = 0x08b4a9
const wool = [red, green, blue, teal, rose, gold, navy]
const sides = [-1, 1]
const R = (x = 0, y = 0, z = 0) => new T.Euler(x, y, z, 'YXZ')
type Obj = T.Object3D
type Part = (
  o: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  d: number,
  turn?: T.Euler,
  mat?: T.Material,
) => Obj
type Round = (
  o: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  turn?: T.Euler,
  mat?: T.Material,
) => Obj
interface PuppetStage {
  motion: Obj
  world: Obj
  shine: T.Material
  frame: (o: Obj, x?: number, y?: number, z?: number, turn?: number, scale?: number) => Obj
  layer: (id: Place, moving?: boolean) => Obj
  tick: ((time: number) => void)[]
  box: Part
  ball: Part
  cone: Round
  rod: Round
  ring: (
    o: Obj,
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    turn?: T.Euler,
    mat?: T.Material,
  ) => Obj
  guest: (o: Obj, x: number, z: number, c: number, kind?: string, size?: number) => Obj
  animal: (o: Obj, c: number, pony?: boolean, fox?: boolean) => { o: Obj; head: Obj }
  present: (o: Obj, c: number, x: number, y: number, z: number, w: number) => void
  shade: (p: T.Vector3, r: number) => void
}
// The moving parts use the same six primitive buffers as the kingdom districts.
export function living(g: Game, d: PuppetStage) {
  const { motion, frame, box, ball, rod, cone, ring, layer, tick, shine, guest, animal, present, shade } = d
  const k = g.kingdom
  const random = seed(91244)
  const dot = (o: Obj, c: number, x: number, y: number, z: number, r: number) => ball(o, c, x, y, z, r, r, r)
  const bulb = (o: Obj, c: number, x: number, y: number, z: number, r: number) =>
    ball(o, c, x, y, z, r, r, r, R(), shine)
  function cap(o: Obj, col = green) {
    const h = frame(o)
    cone(h, col, -0.06, 0.23, 0, 0.33, 0.58, R(0, 0, 0.29))
    rod(h, col, 0, 0.014, 0, 0.321, 0.129)
    rod(h, white, 0, -0.007, 0, 0.334, 0.077)
    dot(h, white, -0.163, 0.512, 0, 0.089)
    for (let i = -2; i < 3; i++)
      box(h, gold, i * 0.097, 0.119, 0.251 - 0.023 * i * i, 0.04, 0.04, 0.04, R(0, 0, PI / 4))
    return h
  }
  // Local joints let each actor change stride, blink, turn and wave on independent clocks.
  function friend(o: Obj, index: number, jacket: number, scarf: number, size = 1) {
    const root = frame(o, 0, 0, 0, 0, size),
      body = frame(root, 0, 0.53),
      head = frame(body, 0, 0.62, 0.02)
    const skin = [peach, 0xc37a49, 0x945039, 0xffd0a5][index % 4]
    const hair = [brown, 0x451b10, 0x252039, 0xe29f4f][index % 4]
    ball(body, jacket, 0, 0.06, 0, 0.267, 0.384, 0.237)
    rod(body, scarf, 0, -0.14, 0, 0.257, 0.089)
    rod(body, scarf, 0, 0.348, 0, 0.252, 0.121)
    ball(head, hair, 0, 0.018, -0.06, 0.321, 0.302, 0.271)
    ball(head, skin, 0, 0, 0, 0.309, 0.28, 0.279)
    dot(head, 0xff9267, 0, -0.04, 0.281, 0.041)
    ball(head, black, 0, -0.114, 0.256, 0.038, 0.022, 0.009)
    for (let j = 0; j < 3; j++) dot(body, gold, 0, -0.063 + j * 0.123, 0.236, 0.025)
    const lids = frame(head, 0, 0.013, 0.261)
    const arms: Obj[] = [],
      boots: Obj[] = []
    for (const s of sides) {
      const arm = frame(body, 0.21 * s, 0.224),
        boot = frame(body, 0.11 * s, -0.162)
      ball(arm, jacket, 0, -0.135, 0, 0.083, 0.208, 0.092)
      rod(arm, white, 0, -0.276, 0, 0.087, 0.068)
      dot(arm, scarf, 0, -0.344, 0.01, 0.084)
      rod(boot, navy, 0, -0.168, 0, 0.074, 0.286)
      ball(boot, black, 0, -0.304, 0.042, 0.092, 0.082, 0.139)
      ball(head, skin, 0.303 * s, 0, 0, 0.076, 0.067, 0.048, R(0, 0, s * 0.4))
      ball(head, rose, 0.173 * s, -0.072, 0.221, 0.055, 0.027, 0.03)
      ball(head, hair, 0.269 * s, 0.076, 0.089, 0.053, 0.091, 0.068)
      ball(lids, black, 0.106 * s, 0, 0, 0.033, 0.045, 0.021)
      dot(lids, white, 0.106 * s - 0.009, 0.014, 0.017, 0.009)
      arms.push(arm)
      boots.push(boot)
    }
    const hat = cap(head, jacket)
    hat.position.y = 0.164
    const act = (time: number, walk: number, wave = 0) => {
      const u = time * 7.4 + index
      body.position.y = 0.533 + 0.018 * sin(time * 2.7 + index) + 0.044 * Math.abs(sin(u)) * walk
      body.rotation.z = sin(u) * 0.046 * walk
      head.rotation.set(
        0.068 * sin(time * 2.47 + index),
        0.269 * cos(time * 1.65 + index),
        0.058 * cos(time * 1.28),
      )
      arms[0].rotation.set(0.33 * sin(u) * walk - 0.14, 0, -0.31)
      arms[1].rotation.set(-0.37 * sin(u) * walk - 0.16, 0, 0.28 + wave * (1.87 + 0.36 * sin(u)))
      boots[0].rotation.x = -0.57 * walk * sin(u)
      boots[1].rotation.x = 0.57 * walk * sin(u)
      lids.scale.y = 1 - 0.95 * Math.max(0, 1 - Math.abs(((time + index * 0.72) % 3.92) - 0.5) * 8)
    }
    return { root, body, head, arms, boots, hat, act }
  }
  function local(a: ReturnType<typeof friend>, id: Resident, t: number) {
    if (g.mode !== 'walk' || g.visit.active) return
    const p = a.root.position
    if (g.people.place(id, p.x, p.y, p.z, 1.66 * a.root.scale.y, t)) {
      a.root.rotation.y = Math.atan2(g.feet.eye.x - p.x, g.feet.eye.z - p.z)
      a.act(t, 0, 1)
    }
    const lift = g.social.windup(g, id)
    if (lift > 0) {
      a.root.rotation.y = Math.atan2(g.feet.eye.x - p.x, g.feet.eye.z - p.z)
      a.arms[1].rotation.set(-0.78 - 1.95 * lift, 0, 0.22)
      a.body.rotation.x = -0.32 * lift
    }
  }
  const postman = friend(motion, 4, red, gold)
  postman.root.position.set(-1.04, 0, 19.94)
  box(postman.body, white, -0.15, 0.03, 0.29, 0.44, 0.28, 0.04, R(0.1, 0, -0.17))
  dot(postman.body, red, -0.15, 0.03, 0.32, 0.052)
  for (const s of sides) {
    ring(postman.head, brown, 0.105 * s, 0.01, 0.291, 0.083, R())
    ball(postman.head, white, 0.058 * s, -0.074, 0.287, 0.081, 0.028, 0.035, R(0, 0, -s * 0.27))
  }
  box(postman.head, gold, 0, 0.014, 0.295, 0.046, 0.012, 0.011)
  tick.push((t) => {
    const here = g.mode === 'walk' && !g.visit.active
    postman.root.scale.setScalar(here ? 1 : 0)
    if (!here) return
    postman.root.rotation.y = 0.29
    postman.act(t, 0, 0.43 + 0.35 * sin(2 * t))
    local(postman, 'rory', t)
  })
  // Carol books, the bakery queue, a pair of children throwing snowballs.
  for (let j = 0; j < 4; j++) {
    const a = friend(motion, j, wool[j], j % 2 ? gold : white, 0.83 + (j % 2) * 0.2)
    a.root.position.set(1.16 + j * 0.716, 0, 9.34 + cos(j) * 0.32)
    a.root.rotation.y = -0.15 - j * 0.19
    shade(a.root.position, 0.52)
    for (const side of sides) {
      box(a.body, 0x7c1126, 0.11 * side, 0.26, 0.34, 0.229, 0.249, 0.029, R(-0.44, side * 0.45))
      box(a.body, white, 0.107 * side, 0.279, 0.333, 0.203, 0.236, 0.021, R(-0.44, side * 0.45))
    }
    tick.push((t) => {
      a.act(t, 0)
      a.body.rotation.z = 0.097 * sin(t * 2.68 + j * 0.2)
      a.head.rotation.x = 0.07 + 0.17 * sin(t * 2.68 + j * 0.216) - g.energy * 0.15
      for (const arm of a.arms) arm.rotation.x = -1.55
      local(a, choir[j], t)
    })
  }
  const youngsters = sides.map((s, i) => {
    const a = friend(motion, i + 3, i ? red : blue, i ? teal : gold, 0.72)
    a.root.position.set(s * 1.98, 0, 17.1 + s * 0.52)
    a.root.rotation.y = -s * 1.78
    shade(a.root.position, 0.44)
    return a
  })
  const snow = dot(motion, 0xf4fcff, 0, 0, 0, 0.104)
  tick.push((t) => {
    let s = (t % 4.4) / 2.2,
      side = s < 1 ? -1 : 1,
      f = smooth(((s % 1) - 0.28) / 0.54)
    snow.position.set(side * (1 - 2 * f) * 1.73, 0.79 + 1.55 * sin(f * PI), 17.18 + side * (1 - 2 * f) * 0.57)
    youngsters.forEach((a, i) => {
      a.act(t, 0)
      a.root.rotation.y = i ? -1.78 : 1.78
      const thrower = s < 1 === (i === 0)
      a.arms[1].rotation.x = thrower ? -1.3 - 1.5 * (1 - f) : -0.81
      a.body.rotation.x = thrower ? -0.26 + 0.68 * f : 0.24 * sin(f * PI)
      a.head.rotation.x = -0.51 * sin(PI * f)
      local(a, kids[i], t)
    })
  })
  for (let i = 0; i < 5; i++) {
    const a = friend(motion, i, wool[(i + 2) % 7], wool[i], i % 2 ? 1.02 : 0.73)
    if (i === 3) present(a.body, red, 0, 0.07, 0.281, 0.31)
    tick.push((t) => {
      const p = t * (0.24 + i * 0.027) + i * 2.1
      a.root.position.set(-1.04 + 1.58 * cos(p) + 0.43 * i, 0, 7.4 + 2.13 * i + 2.6 * sin(p))
      // Leave a lane at the spruce for the pullback to its star.
      const gather = smooth((g.eve.scene - 1.42) / 3.58)
      a.root.position.lerp(V((i % 2 ? 1 : -1) * (2.4 + i * 0.18), 0, 3.1 + 0.43 * i), gather)
      a.root.rotation.y =
        (1 - gather) * Math.atan2(-1.58 * sin(p), 2.6 * cos(p)) + gather * (i % 2 ? 3.52 : 2.73)
      a.act(t, 1 - gather, gather || (i === 1 ? smooth(sin(p * 4)) : 0))
      if (i === 3) for (const arm of a.arms) arm.rotation.x = -1.379
      local(a, walkers[i], t)
    })
  }
  // A lantern carriage follows the outside promenade. The runners leave parallel traces.
  const coach = frame(motion)
  const pony = animal(coach, 0xa45532, true)
  pony.o.position.z = 1.38
  pony.o.scale.setScalar(0.83)
  box(coach, 0x851025, 0, 0.39, -0.72, 1.43, 0.53, 1.83)
  box(coach, green, 0, 0.69, -1.47, 1.42, 0.81, 0.24)
  for (const s of sides) {
    box(coach, gold, 0.51 * s, 0.116, -0.75, 0.095, 0.14, 2.24)
    box(coach, brown, 0.63 * s, 0.44, 0.49, 0.052, 0.092, 2.35)
    box(coach, gold, 0.65 * s, 0.903, -1.49, 0.051, 0.46, 0.051)
    bulb(coach, 0xffbd55, 0.65 * s, 1.22, -1.49, 0.112)
  }
  const driver = friend(coach, 2, navy, gold, 0.72)
  driver.root.position.set(0, 0.33, -0.56)
  tick.push((t) => {
    const p = t * 0.083 + 0.37
    coach.position.set(27.74 * sin(p), 0, 27.74 * cos(p))
    coach.rotation.y = p + PI / 2
    driver.act(t, 0, 0.5 + 0.5 * sin(2 * t))
    pony.head.rotation.x = 0.13 * sin(t * 6.1)
    pony.o.position.y = 0.058 * Math.abs(sin(t * 6.1))
  })
  // Snowbell platform. Pip runs back from the luggage trolley just in time.
  const station = frame(motion, 0, 0, 24)
  const pip = friend(station, 3, green, red, 0.79)
  const porter = friend(station, 1, navy, red, 1)
  porter.root.position.set(-1.11, 0, 0.1)
  porter.root.rotation.y = 2.42
  const pennant = frame(porter.arms[1], 0, -0.38)
  rod(pennant, gold, 0, -0.237, 0, 0.015, 0.72)
  box(pennant, green, 0.137, -0.436, 0, 0.304, 0.251, 0.025)
  const signal = frame(station, 2.03, 2.52, 0.29)
  box(station, navy, 2.03, 1.32, 0.29, 0.12, 2.63, 0.12)
  box(signal, red, 0.32, 0, 0, 0.89, 0.162, 0.13)
  box(signal, white, 0.618, 0, 0, 0.134, 0.165, 0.137)
  bulb(signal, gold, 0, 0, -0.092, 0.099)
  for (let i = 0; i < 4; i++) {
    const x = 2.01 + (i % 2) * 0.68,
      z = -0.34
    box(station, [brown, red, green, navy][i], x, 0.203 + Math.floor(i / 2) * 0.41, z, 0.617, 0.37, 0.418)
    for (const s of sides)
      box(station, gold, x + 0.186 * s, 0.203 + Math.floor(i / 2) * 0.41, z, 0.033, 0.375, 0.427)
    ring(station, brown, x, 0.818, z, 0.094)
  }
  tick.push((t) => {
    const f = k.auto ? smooth((g.trip - 25) / 5.76) : 0.5 + 0.5 * sin(t * 0.57)
    pip.root.position.set(3.7 - 3.95 * f, 0, -0.31 + 0.39 * f)
    pip.root.rotation.y = -1.66 - 1.31 * smooth((f - 0.68) / 0.32)
    pip.act(t * 1.47, 1 - f * 0.74, smooth(f * 2))
    porter.act(t, 0, 0.7 + 0.27 * sin(4 * t))
    signal.rotation.z = -0.97 + f * 0.97
    if (g.mode === 'walk' && !g.visit.active) {
      if (g.people.place('otis', -1.11, 0, 24.1, 1.72, t)) porter.act(t, 0, 1)
      if (g.people.place('lou', pip.root.position.x, 0, 24 + pip.root.position.z, 1.33, t)) pip.act(t, 0, 1)
    }
  })
  // At each brake marker the family waves, then walks up to the train.
  // The platform only exists during the optional driving challenge.
  const platform = frame(motion)
  const travellers = [friend(platform, 1, red, gold, 1.12), friend(platform, 2, blue, white, 0.87)]
  box(platform, brown, 0, 0.22, 1.84, 8, 0.4, 1.43)
  box(platform, white, 0, 0.44, 1.84, 8, 0.08, 1.45)
  for (const side of sides) {
    box(platform, navy, side * 3.53, 1.92, 2.32, 0.09, 3.1, 0.09)
    box(platform, gold, side * 3.53, 3.39, 2.32, 0.46, 0.13, 0.46)
    bulb(platform, 0xffeb87, side * 3.53, 3.16, 2.32, 0.22)
  }
  for (let i = 0; i < 12; i++) bulb(platform, 0x36ffad, -3.8 + 0.69 * i, 0.46, 1.11, 0.054)
  tick.push((t) => {
    const r = g.round
    const active = r?.id === 'train'
    platform.scale.setScalar(active ? 1 : 0)
    if (!r || !active) return
    const time = r.t - r.boarded,
      boarding = time < 2.34
    const angle = boarding ? r.platform : g.visit.train + r.distance / railRadius
    const p = boarding ? smooth(time / 1.87) : 0
    platform.rotation.y = angle
    platform.position.set(railRadius * sin(angle), 0, railRadius * cos(angle))
    travellers.forEach((actor, i) => {
      actor.root.position.set(
        0.46 + i * 1.18 - p * (0.89 + i * 0.34),
        0.5 + 0.21 * p,
        1.76 + 0.23 * i - p * 1.59,
      )
      actor.root.scale.setScalar((i ? 0.87 : 1.12) * (1 - smooth((p - 0.69) / 0.31)))
      actor.root.rotation.y = -2.09 - p * 0.77
      actor.act(t, boarding ? 1 : 0, boarding ? 0 : r.horn ? 1 : 0.44)
    })
  })
  // Winter birds provide depth during the long uninterrupted descent.
  const flock = frame(motion)
  for (let i = 0; i < 12; i++) {
    const bird = frame(flock, (i - 5.5) * 0.831, 0.28 * sin(i * 21), -0.74 * Math.abs(i - 5))
    ball(bird, navy, 0, 0, 0, 0.203, 0.073, 0.079)
    dot(bird, red, 0.121, -0.031, 0, 0.072)
    cone(bird, gold, 0.261, 0, 0, 0.036, 0.12, R(0, 0, -PI * 0.5))
    for (const s of sides) {
      const wing = frame(bird, 0, 0, 0)
      ball(wing, i % 3 ? navy : white, 0, 0, 0.22 * s, 0.099, 0.038, 0.276)
      tick.push((t) => (wing.rotation.x = 0.85 * sin(t * 10.71 + i * 17.1)))
    }
  }
  tick.push((t) => {
    const u = g.intro > 18 && g.intro < 32 ? g.intro - 24.3 : ((t + 6) % 25) - 12.5
    flock.position.set(clamp(2.63 * u, -28, 28), 11.1 - 0.36 * clamp(u, -3, 4), 17.8)
  })

  // Flying wooden biplane with working propeller, striped wings and a pilot.
  function aeroplane(parent: Obj) {
    const plane = frame(parent, 0, 0, 0)
    ball(plane, red, 0, 0, 0, 0.18, 0.196, 0.612)
    ball(plane, gold, 0, 0.036, 0.48, 0.184, 0.167, 0.126)
    dot(plane, brown, 0, 0.172, 0, 0.118)
    dot(plane, peach, 0, 0.215, 0.021, 0.083)
    for (const s of sides) {
      for (const h of [-0.12, 0.26]) {
        box(plane, red, 0.51 * s, h, 0, 0.949, 0.053, 0.373)
        box(plane, white, 0.825 * s, h, 0, 0.092, 0.056, 0.379)
      }
      rod(plane, brassColor, 0.74 * s, 0.07, 0, 0.022, 0.38)
      rod(plane, navy, 0.16 * s, -0.26, 0.13, 0.101, 0.067, R(0, 0, 1.57))
    }
    box(plane, red, 0, 0.165, -0.486, 0.06, 0.268, 0.214)
    box(plane, white, 0, 0.031, -0.49, 0.69, 0.031, 0.168)
    const screw = frame(plane, 0, 0, 0.646)
    dot(screw, gold, 0, 0, 0, 0.075)
    ball(screw, navy, 0, 0, 0, 0.049, 0.381, 0.032)
    tick.push((t) => (screw.rotation.z = g.reduced ? 1 : t * 14))
    return plane
  }
  const brassColor = 0xb77a24
  const toy = aeroplane(motion)
  tick.push((t) => {
    const a = t * 1.14
    toy.position.set(7.96 + 0.73 * sin(a), 2.579 + 0.179 * cos(2 * a), 17 + 1.276 * cos(a))
    toy.rotation.set(0.145 * sin(a), Math.atan2(0.73 * cos(a), -1.276 * sin(a)), 0.27 * cos(a), 'YXZ')
    toy.scale.setScalar(0.454)
  })
  // Toy-height packing line, stamping presses, parcels and a stowaway penguin.
  const belt = layer('belt', true)
  const passenger = guest(belt, 0.26, 0, red, 'peng', 0.38)
  const plane = aeroplane(belt)
  tick.push((t) => {
    const u = k.selected && k.id === 'belt' ? k.state.phase % 10 : t % 10
    passenger.position.set(0.42 + 0.051 * cos(u * 4), 1.76 + 0.018 * sin(u * 4), 4.11 - 1.36 * u)
    passenger.rotation.z = 0.13 * sin(t * 4)
    plane.position.set(0.67 * sin(u * 2.33), 2.57 + 0.32 * sin(1.8 * u), 0.35 - (u % 5) * 1.61)
    plane.rotation.set(-0.16 * cos(u * 2.3), 0.48 * cos(u * 2.33), -0.56 * sin(u * 2.33))
    plane.scale.setScalar(0.68)
  })
  for (const [i, z] of [-6.3, -2.1, 2.1].entries()) {
    const s = i % 2 ? -1 : 1,
      press = frame(belt, s * 1.13, 3, z)
    rod(press, navy, 0, 0, 0, 0.128, 1.36)
    rod(press, red, 0, -0.518, 0, 0.153, 0.201)
    box(press, gold, 0, -0.696, 0, 0.574, 0.19, 0.568)
    box(press, red, 0, -0.755, 0, 0.44, 0.147, 0.462)
    const wheel = frame(belt, 1.52 * s, 3.42, z)
    ring(wheel, brassColor, 0, 0, 0, 0.59)
    for (let j = 0; j < 6; j++) box(wheel, gold, 0, 0, 0, 0.067, 1.36, 0.056, R(0, 0, (j * PI) / 6))
    bulb(wheel, red, 0, 0, 0, 0.13)
    tick.push((t) => {
      const phase = 2.89 * (k.selected && k.id === 'belt' ? k.state.phase : t) + i * 1.65
      press.position.y = 3 + 0.379 * sin(phase)
      wheel.rotation.z = phase * 0.47 * s
    })
  }
  for (let i = 0; i < 5; i++) {
    const guard = frame(belt, -0.96, 0.975, 0, PI / 3)
    box(guard, red, 0, 0.41, 0, 0.253, 0.347, 0.172)
    dot(guard, peach, 0, 0.673, 0, 0.136)
    rod(guard, black, 0, 0.846, 0, 0.147, 0.231)
    rod(guard, gold, 0, 0.751, 0, 0.15, 0.032)
    for (const s of sides) {
      dot(guard, black, 0.052 * s, 0.67, 0.117, 0.019)
      const boot = frame(guard, s * 0.067, 0.241)
      box(boot, navy, 0, -0.12, 0, 0.088, 0.232, 0.095)
      box(boot, black, 0, -0.219, 0.032, 0.1, 0.074, 0.133)
      tick.push((t) => (boot.rotation.x = s * 0.6 * cos(t * 7.1 + i)))
    }
    tick.push((t) => (guard.position.z = -7 + ((t * 0.78 + i * 0.49) % 14)))
  }
  // Alpine crossings. A family of deer bounds beside the train.
  for (let i = 0; i < 5; i++) {
    const deer = animal(motion, [0x995632, 0xbc7548, 0xffc588][i % 3])
    deer.o.scale.setScalar(i % 2 ? 0.63 : 0.87)
    tick.push((t) => {
      const p = k.selected && k.id === 'alpine' ? k.rail : t * 0.16
      const a = 0.71 + 0.52 * p + 0.099 * i
      deer.o.position.copy(railPoint(a, -3.28 + 0.64 * sin(i * 11)))
      deer.o.position.y = 0.031 + 0.32 * Math.max(0, sin(t * 4.1 + i))
      deer.o.rotation.set(0.156 * cos(t * 4.1 + i), a + PI / 2, 0, 'YXZ')
      deer.head.rotation.y = -0.49 + 0.21 * sin(t * 1.85 + i)
    })
  }
  for (let i = 0; i < 3; i++) {
    const skier = friend(layer('sled', true), i, wool[(i + 2) % 7], gold, 0.83)
    for (const s of sides) box(skier.root, red, 0.134 * s, 0.021, 0, 0.124, 0.04, 1.55, R(0, 0.116 * s))
    tick.push((t) => {
      const a = (t * 0.14 + i * 0.33) % 1,
        z = 16 * a - 9
      skier.root.position.set(3.58 + 0.69 * cos(a * 18) + 0.2 * i, hill(z) + 0.05, z)
      skier.root.rotation.set(0.597, 0.39 * sin(a * 18), 0.24 * sin(a * 18))
      skier.act(t, 0)
      skier.body.rotation.x = 0.33
      for (const arm of skier.arms) arm.rotation.x = 0.48
    })
  }
  const slope = layer('sled', true)
  const racer = friend(slope, 3, green, red, 0.69)
  box(racer.root, red, 0, 0.023, 0, 0.66, 0.083, 1.12)
  const windcap = cap(slope)
  tick.push((t) => {
    const phase = k.selected && k.id === 'sled' ? k.state.phase % 10 : t % 10
    const f = hatArc(phase),
      z = -9 + phase * 1.6,
      x = 1.25 + 0.92 * sin((phase + 1) * 1.44)
    racer.root.position.set(x, hill(z + 2.65) + 0.105, z + 2.65)
    const showPip =
      g.social.guest?.key !== 'kip' && phase < 9.68 && !(k.selected && k.id === 'sled' && g.mode === 'walk')
    racer.root.scale.setScalar(showPip ? 0.69 : 0)
    racer.root.rotation.set(0.43, 0.42 * sin(phase * 1.88) + PI, 0.11 * cos(phase * 1.98))
    racer.act(t, 0, 0.6)
    racer.hat.scale.setScalar(f > 0 ? 0.0001 : 1)
    windcap.position.set(
      x * (1 - f) + 1.12 * f + sin(f * tau) * 0.44,
      hill(z + 2.35) + 1.07 + 2.64 * sin(f * PI),
      z + 2.7 - f * 3.44,
    )
    windcap.rotation.set(f * 6.9, f * 9.4, cos(t * 6))
    windcap.scale.setScalar(!showPip || f === 0 || f === 1 ? 0.0001 : 0.74)
  })
  // Bells swing on the edge of the carnival and jewel lights pass from cabin to cabin.
  for (let i = 0; i < 10; i++) {
    const stall = layer(i % 2 ? 'carousel' : 'wheel', true)
    const guestA = friend(stall, i, wool[i % 7], wool[(i + 3) % 7], 0.68 + 0.26 * random())
    tick.push((t) => {
      const a = t * 0.21 + 1.865 * i
      guestA.root.position.set(5.97 * cos(a), 0, 5.1 + 1.3 * sin(a))
      guestA.root.rotation.y = Math.atan2(-5.97 * sin(a), 1.3 * cos(a))
      guestA.act(t, 0.93, smooth(sin(a * 4)))
    })
  }
  const lake = layer('lake', true)
  // Pair of skaters mirror each other. The blades cut two fine blue trails.
  for (const s of sides) {
    const actor = friend(lake, s + 2, s === 1 ? teal : rose, white, 0.74)
    for (const foot of actor.boots) box(foot, 0xbefaff, 0, -0.382, 0.056, 0.025, 0.097, 0.281)
    const trace = Array.from({ length: 16 }, () => ball(lake, 0x97dcf4, 0, 0.105, 0, 0.021, 0.009, 0.172))
    tick.push((t) => {
      const a = 0.978 * t + 0.54 * s
      const far = g.round?.id === 'duel' || g.round?.id === 'lake'
      actor.root.position.set(2.66 * cos(a), 0.145, far ? -3.65 + 1.13 * sin(a) : 2.42 * sin(a))
      actor.root.rotation.y = -a
      actor.act(t, 0.38)
      actor.body.rotation.z = 0.29
      actor.arms[0].rotation.z = -1.24
      actor.arms[1].rotation.z = 1.28
      trace.forEach((piece, j) => {
        const p = a - 0.098 * j
        piece.position.set(2.66 * cos(p), 0.111, far ? -3.65 + 1.13 * sin(p) : 2.42 * sin(p))
        piece.rotation.y = -p
        piece.scale.x = 0.022 - 0.0011 * j
      })
    })
  }
  // The fox explores the forest floor before returning with Pip's hat.
  for (let i = 0; i < 3; i++) {
    const bunny = frame(layer('forest', true), 0, 0.15, 1, 0, 0.68)
    ball(bunny, white, 0, 0.17, 0, 0.173, 0.19, 0.231)
    dot(bunny, white, 0, 0.369, 0.14, 0.154)
    for (const s of sides) {
      ball(bunny, white, 0.083 * s, 0.55, 0.114, 0.045, 0.169, 0.045, R(-0.23, 0, -s * 0.21))
      dot(bunny, black, 0.073 * s, 0.387, 0.269, 0.021)
    }
    dot(bunny, rose, 0, 0.331, 0.29, 0.026)
    tick.push((t) => {
      const a = t * 0.73 + 1.86 * i
      bunny.position.set(1.41 * sin(a) + 0.87, 0.074 + 0.17 * Math.max(0, cos(a * 6)), 1.48 + cos(a))
      bunny.rotation.y = a + 1.57
    })
  }
  const lost = cap(layer('forest', true))
  tick.push((t) => {
    lost.position.set(0.48, 0.217, 1.86)
    lost.rotation.z = 0.17
    lost.scale.setScalar(g.eve.hatLost && !g.eve.hatHome ? 0.69 : 0.0001)
  })
  // A gingerbread baker and mail sprites at work behind the counter.
  for (let i = 0; i < 8; i++) {
    const letter = frame(layer('post', true))
    box(letter, 0xffedcd, 0, 0, 0, 0.362, 0.226, 0.021)
    dot(letter, red, 0, -0.021, 0.017, 0.047)
    tick.push((t) => {
      const a = (i + 1) * 2.4 + t * 0.68
      letter.position.set(1.66 * sin(a), 3.47 + 0.25 * cos(2 * a), 0.43 * cos(a))
      letter.rotation.set(0, 0.24 * sin(a), 0.27 * cos(a))
    })
  }
  const mug = frame(motion, -5.787, 1.418, 5.79)
  for (let i = 0; i < 12; i++) {
    const a = i * 2.36,
      r = 0.11 * Math.sqrt(i / 12)
    rod(mug, white, r * cos(a), 0.027 * (i % 3), r * sin(a), 0.031, 0.049, R(0.19 * i, 0, 0.18 * i))
  }
  tick.push((t) => (mug.rotation.y = 0.32 * sin(t * 0.92)))

  const party = frame(motion)
  const recovered = friend(party, 3, green, red, 0.81)
  const fox = animal(party, 0xeb5b29, false, true)
  const returned = cap(party)
  const mrs = guest(party, 1.79, 0.57, red, 'mrs', 0.93)
  const pebble = guest(party, -1.93, 1.32, red, 'peng', 0.64)
  const buttons = guest(party, -2.38, 0.09, green, 'snow', 0.82)
  const holly = friend(party, 1, blue, gold, 0.94)
  holly.root.position.set(2.49, 0, 0.42)
  const lead = Array.from({ length: 3 }, (_, i) => animal(party, [0xbb682d, 0x813925, 0xe7ae70][i]))
  const cake = frame(party, -0.82, 0.12, 1.05)
  box(cake, 0xa65117, 0, 0.28, 0, 0.752, 0.544, 0.67)
  for (const s of sides) {
    box(cake, brown, s * 0.219, 0.659, 0, 0.612, 0.118, 0.81, R(0, 0, -s * 0.672))
    for (let j = 0; j < 6; j++) dot(cake, white, s * (0.068 * j + 0.043), 0.851 - 0.053 * j, 0.41, 0.061)
    box(cake, 0xffd168, s * 0.224, 0.282, 0.351, 0.16, 0.182, 0.03, R(), shine)
  }
  const frosting = wool.slice(0, 4).map((c) => dot(cake, c, 0, 0.864, 0.43, 0.097))
  const sweets = Array.from({ length: 12 }, (_, i) =>
    dot(cake, wool[i % 7], (i - 5.5) * 0.074, 0.065, 0.41, 0.042),
  )
  tick.push((t) => {
    const age = g.eve.scene
    party.scale.setScalar(age < 0 ? 0.0001 : smooth(age / 1.79))
    if (age < 0) return
    const f = smooth((age - 4.9) / 3.39),
      pick = smooth((age - 8.1) / 0.85)
    recovered.root.position.set(1.19 + 0.94 * (1 - f), 0.083 * Math.max(0, sin(t * 5 - 0.71)), 1.64)
    recovered.act(t, 1 - f, f)
    recovered.hat.scale.setScalar(!g.eve.hatLost || pick > 0.92 ? 1 : 0.0001)
    fox.o.position.set(0.51 + 1.24 * (1 - f), 0.082 * Math.abs(sin(t * 6.4)), 2.12 - 0.1 * f)
    fox.o.scale.setScalar(k.friend || g.eve.keepsakeFriends ? 0.34 : 0.0001)
    fox.o.rotation.y = -0.54 + 0.28 * sin(3 * t)
    fox.head.rotation.x = 0.18 * cos(5 * t) - 0.59 * pick
    returned.scale.setScalar(g.eve.hatLost && pick <= 0.92 ? 0.67 : 0.0001)
    returned.position.set(
      fox.o.position.x * (1 - pick) + pick * 1.195,
      0.646 + 0.45 * pick + 0.52 * sin(pick * PI),
      2.277 - 0.58 * pick,
    )
    returned.rotation.z = 0.28 * sin(t * 4.5) * (1 - pick)
    mrs.rotation.z = 0.084 * sin(3 * t)
    buttons.rotation.z = -0.05 * sin(3 * t)
    pebble.position.y = Math.max(0, sin(t * 5.69)) * 0.21
    holly.act(t, 0, 1)
    cake.scale.setScalar(k.build || k.sweets || k.icing ? 0.72 + k.build * 0.079 : 0.0001)
    frosting.forEach((p, i) => p.scale.setScalar(i === k.icing ? 0.093 : 0.0001))
    sweets.forEach((p, i) => p.scale.setScalar(i < k.sweets * 3 ? 0.043 : 0.0001))
    lead.forEach(({ o, head }, i) => {
      o.scale.setScalar(i === k.deer ? 0.85 : 0.0001)
      o.position.set(3.28, 0, 0.44)
      o.rotation.y = -0.84
      head.rotation.x = 0.23 * sin(t * 2.5)
    })
  })
  // The lights in seven neighbourhoods reply to the bell in order.
  for (let i = 0; i < 7; i++) {
    const p = beacons[i],
      tower = frame(motion, p.x, p.y, p.z)
    for (let n = 0; n < 13; n++)
      bulb(tower, tones[i], 0.83 * sin(n * 2.39), n * 0.77, 0.83 * cos(n * 2.39), 0.105 + n * 0.011)
    tick.push((t) => {
      const w = k.fragments.has(sparks[i]) || k.ending ? districtLight(g.eve.scene, i) : 0
      tower.scale.setScalar(0.001 + w)
      tower.rotation.y = 0.73 * t
    })
  }
  // Friends at the near side of the glass wave before the tap and after the letter.
  const hello = frame(motion, 0, 0, 34)
  const miniature = friend(hello, 0, red, white, 1.98)
  for (const s of sides) ball(miniature.head, white, s * 0.089, -0.118, 0.27, 0.116, 0.072, 0.061)
  ball(miniature.head, white, 0, -0.21, 0.181, 0.232, 0.169, 0.128)
  const buddy = friend(hello, 3, green, red, 1.52)
  buddy.root.position.x = 2.66
  tick.push((t) => {
    const on = g.intro < 16
    hello.scale.setScalar(on ? 1.36 : 0.0001)
    miniature.act(t, 0, 0.83)
    buddy.act(t, 0, 0.96)
    buddy.root.scale.setScalar(k.ending ? 1.56 : 0.0001)
  })
}
