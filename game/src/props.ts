import * as T from 'three'
import { V, lamps, seed, lantern, tau, ground, chimes, bell, lever, mug } from './layout.ts'
import { type Kit, type Surfaces, group, mesh, label, solid, softMap } from './materials.ts'
import type { Bulb } from './shaders.ts'
export function props(root: T.Group, k: Kit, m: Surfaces, bulbs: Bulb[], name: string) {
  const { wood, brass, velvet, fir, green, snow, dark, ice, honey } = m
  const { put, beam, geometry: b } = k,
    rnd = seed(158)
  const box = (p: T.Vector3, s: T.Vector3, mat: T.Material = wood) => put('box', mat, p, s)
  const ring = (x: number, y: number, z: number, r: number, mat = brass) =>
    put('band', mat, V(x, y, z), V(r, r, r), new T.Euler(Math.PI / 2, 0, 0))
  const bulb = (p: T.Vector3, r = 0.12, col = 0xffbd5c) => bulbs.push({ p, r, col })
  const shadows = new T.MeshBasicMaterial({
    map: softMap(),
    color: 0x0b1835,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  })
  function shade(x: number, z: number, w: number, d: number) {
    const s = mesh(root, new T.PlaneGeometry(w, d), shadows, V(x, 0.014, z))
    s.rotation.x = -Math.PI / 2
  }
  shade(0, -3, 12, 10)
  shade(6, 4, 6, 6)
  shade(-4, 13, 4.75, 8.2)
  shade(0, 1.15, 1.8, 1.6)
  // A mortised larch arch, bows, garland, shaded turnings and ice.
  for (const side of [-1, 1]) {
    const x = side * 2.14
    box(V(x, 2.2, 22), V(0.44, 4.4, 0.46))
    shade(x, 22, 1.8, 1.8)
    for (const y of [0.25, 0.88, 3.7, 4.3]) box(V(x, y, 22), V(0.52, 0.117, 0.53), brass)
    beam(wood, V(x, 3, 22), V(side * 1.12, 4.04, 22), 0.168, 'box')
    beam(wood, V(side * 2.79, 4.22, 22), V(0, 5.21, 22), 0.291, 'box')
    beam(snow, V(side * 2.8, 4.4, 22), V(0, 5.39, 22), 0.17, 'box')
    for (let i = 0; i < 52; i++) {
      const h = i / 13,
        a = h * 6.25
      const p = V(x + 0.27 * Math.cos(a), h + 0.25, 22 + 0.27 * Math.sin(a))
      put('gem', i % 2 ? green : fir, p, V(0.17, 0.225, 0.2))
      for (let j = 0; j < 13; j++)
        beam(
          fir,
          p,
          p.clone().add(V(rnd() * 0.42 - 0.21, rnd() * 0.4, rnd() * 0.42 - 0.21)),
          0.015,
          'cone4',
        )
      if (i % 3 === 0) bulb(p.clone().add(V(0, 0, 0.19)), 0.061)
      if (i % 5 === 0)
        put('ball', i % 10 ? velvet : brass, p.clone().add(V(0, -0.085, 0.16)), V(0.094, 0.11, 0.094))
    }
  }
  box(V(0, 4.16, 22), V(5.05, 0.36, 0.46))
  for (let i = 0; i < 46; i++) {
    const x = i * 0.105 - 2.4,
      y = 3.96 - 0.14 * Math.cos(x * 4)
    put('ball', i % 2 ? green : fir, V(x, y, 22.23), V(0.22, 0.185, 0.21))
    bulb(V(x, y - 0.04, 22.44), 0.068, i % 3 ? 0xffb949 : 0xffedbb)
    if (i % 2) beam(snow, V(x, y - 0.07, 22.19), V(x, y - 0.14 - rnd() * 0.21, 22.17), 0.041, 'cone')
  }
  // Polished iron scroll and hanging lantern. Pivot is at the hook.
  const hook = new T.CatmullRomCurve3([
    V(-2, 2.79, 22),
    V(-1.75, 3.04, 22),
    V(-1.38, 3.08, 22),
    V(-1.15, 2.9, 22),
    V(-1.2, 2.77, 22),
    V(-1.26, 2.86, 22),
  ])
  mesh(root, new T.TubeGeometry(hook, 24, 0.029, 7), dark, V())
  const swing = group(root, V(-1.2, 2.8, 22)),
    lamp = group(swing, V(0, -0.81, 0))
  const glass = new T.MeshPhysicalMaterial({
    color: 0xffbf52,
    transmission: 0.35,
    roughness: 0.11,
    opacity: 0.54,
    transparent: true,
    emissive: 0xff990b,
    emissiveIntensity: 0.75,
    thickness: 0.06,
  })
  mesh(lamp, b.band, brass, V(0, 0.705, 0), V(0.13, 0.13, 0.13))
  mesh(lamp, b.rod, brass, V(0, 0.55, 0), V(0.038, 0.27, 0.038))
  mesh(lamp, new T.CylinderGeometry(0.045, 0.334, 0.22, 6), dark, V(0, 0.375, 0))
  mesh(lamp, new T.CylinderGeometry(0.245, 0.215, 0.57, 6), glass, V())
  for (let i = 0; i < 6; i++)
    mesh(
      lamp,
      b.rod,
      brass,
      V(Math.sin((tau * i) / 6) * 0.227, 0, Math.cos((tau * i) / 6) * 0.227),
      V(0.016, 0.59, 0.016),
    )
  for (const y of [-0.3, 0.29]) mesh(lamp, b.rod, brass, V(0, y, 0), V(0.298, 0.075, 0.298))
  mesh(lamp, b.rod, snow, V(0, -0.152, 0), V(0.116, 0.205, 0.116))
  for (let i = 0; i < 8; i++)
    mesh(
      lamp,
      b.ball,
      snow,
      V(Math.sin(i) * 0.11, -0.1, Math.cos(i) * 0.11),
      V(0.024, 0.02 + rnd() * 0.087, 0.023),
    )
  const flame = mesh(lamp, b.ball, honey, V(0, 0.055, 0), V(0.058, 0.143, 0.058))
  const lampLight = new T.PointLight(0xffaf51, 6.2, 5.65, 1.6)
  lamp.add(lampLight)
  const token = mesh(lamp, new T.PlaneGeometry(0.735, 0.15), label(name || 'Noël'), V(0, -0.407, 0.067))
  const bow = group(root, V(-1.27, 2.905, 22.084))
  bow.scale.setScalar(0.79)
  const sprigs = seed(8618)
  for (let i = 0; i < 7; i++) {
    const x = i * 0.102 - 1.68,
      p = V(x, 2.97 - 0.34 * (x + 1.29) ** 2, 22)
    const tip = p.clone().add(V((0.28 * (i - 3)) / 3, 0.14 - 0.035 * i, 0.076))
    beam(fir, p, tip, 0.037, 'cone')
    for (let j = 0; j < 42; j++) {
      const a = p.clone().lerp(tip, sprigs()),
        len = 0.075 + sprigs() * 0.083
      beam(
        j % 3 ? green : fir,
        a,
        a.clone().add(V((sprigs() - 0.5) * 0.163, len * (0.28 + sprigs()), (sprigs() - 0.5) * 0.142)),
        0.012,
        'cone4',
      )
    }
    put('ball', snow, tip.clone().add(V(0, 0.091, 0)), V(0.105, 0.032, 0.068))
  }
  for (const s of [-1, 1]) {
    mesh(bow, b.ball, velvet, V(0.192 * s, 0.031, 0), V(0.236, 0.144, 0.108)).rotation.z = s * 0.36
    mesh(bow, b.ball, velvet, V(0.13 * s, -0.245, -0.016), V(0.09, 0.293, 0.042)).rotation.z = s * 0.44
  }
  mesh(bow, b.ball, brass, V(0, 0, 0.095), V(0.082, 0.091, 0.053))
  const wires: [[number, number, number], [number, number, number]][] = []
  for (const z of [18, 14, 10])
    wires.push([
      [-4, 4.8, z],
      [4, 4.8, z - 0.8],
    ])
  wires.push(
    [
      [-6, 7.56, 6],
      [3.4, 7.44, 8.4],
    ],
    [
      [3.4, 4.4, 8.4],
      [13.45, 5, 10.3],
    ],
    [
      [-7, 6, -8],
      [4, 5, -10],
    ],
    [
      [13, 4.5, -11],
      [13.9, 3.9, -0.5],
    ],
  )
  for (const [a, c] of wires) {
    let last = V(...a)
    for (let i = 1; i <= 37; i++) {
      const p = V(...a).lerp(V(...c), i / 37)
      p.y -= 1.07 * Math.sin((i * Math.PI) / 37)
      beam(dark, last, p, 0.014)
      last = p
      bulb(
        p.clone().add(V(0, -0.064, 0)),
        0.083,
        i % 5 ? 0xffd47b : [0xe51939, 0x25abf3, 0x20d976][i % 3],
      )
      if (i % 4 === 0)
        put('ball', i % 8 ? brass : velvet, p.clone().add(V(0, -0.16, 0)), V(0.085, 0.108, 0.085))
    }
  }
  for (const [x, z] of lamps) {
    shade(x, z, 1.72, 1.72)
    put('rod', dark, V(x, 1.44, z), V(0.073, 2.9, 0.073))
    put('rod', brass, V(x, 0.25, z), V(0.17, 0.5, 0.17))
    for (let i = 0; i < 30; i++)
      put(
        'rod',
        i % 2 ? snow : velvet,
        V(x, 0.49 + i * 0.07, z),
        V(0.086, 0.078, 0.086),
        new T.Euler(0, 0, 0.35),
      )
    put('rod', honey, V(x, 2.93, z), V(0.161, 0.48, 0.161))
    put('cone', dark, V(x, 3.31, z), V(0.33, 0.32, 0.33))
    put('cone', snow, V(x, 3.39, z), V(0.305, 0.28, 0.305))
    bulb(V(x, 2.97, z + 0.19), 0.49)
    for (const y of [2.68, 3.19]) put('rod', brass, V(x, y, z), V(0.257, 0.081, 0.257))
  }
  // Ice pond, turned fountain tiers and their resonating ice keys.
  const frozen = solid(0x4d93bb, 0.21, 0.23)
  put('rod', frozen, V(14, 0.012, 4), V(3.57, 0.05, 3.57))
  ring(14, 0.035, 4, 3.61, snow)
  for (let j = 0; j < 3; j++) {
    const y = 0.24 + j * 0.63,
      r = 1.86 - j * 0.65
    put('rod', frozen, V(6, y, 4), V(r, 0.114, r))
    ring(6, y + 0.06, 4, r, snow)
    put('rod', brass, V(6, y + 0.29, 4), V(0.17, 0.55, 0.17))
    for (let i = 0; i < 20; i++) {
      const x = 6 + r * Math.cos(i * 0.314),
        z = 4 + r * Math.sin(i * 0.314)
      beam(ice, V(x, y, z), V(x, y - 0.17 - rnd() * 0.38, z), 0.061, 'cone')
      bulb(V(x, y + 0.18, z), 0.113, 0x72ddff)
    }
  }
  const jewel = mesh(root, new T.OctahedronGeometry(0.38), ice, V(6, 2.14, 4))
  const fountain = new T.PointLight(0x48daff, 6, 5.6)
  fountain.position.set(6, 1.6, 4)
  root.add(fountain)
  box(V(8.6, 2.74, 3.5), V(0.21, 0.2, 8.13), wood)
  box(V(8.6, 2.87, 3.5), V(0.26, 0.086, 8.2), snow)
  for (const z of [-0.48, 7.48]) box(V(8.6, 1.33, z), V(0.127, 2.68, 0.127))
  const keys = chimes.map((p, i) => {
    const pivot = group(root, V(p.x, 2.66, p.z)),
      h = 1.95 - i * 0.128
    mesh(pivot, b.rod, brass, V(0, -0.211, 0), V(0.019, 0.433, 0.019))
    const mat = ice.clone()
    mesh(pivot, new T.CylinderGeometry(0.141, 0.104, h, 8), mat, V(0, -0.405 - h * 0.5, 0))
    for (const y of [-0.43, -0.405 - h]) mesh(pivot, b.rod, brass, V(0, y, 0), V(0.15, 0.053, 0.15))
    const pulse = mesh(pivot, b.rod, honey, V(0, -0.49, 0), V(0.149, 0.064, 0.149))
    const pool = mesh(
      root,
      new T.PlaneGeometry(1.64, 1.7),
      new T.MeshBasicMaterial({
        map: shadows.map,
        transparent: true,
        depthWrite: false,
        color: 0x55cdff,
        blending: T.AdditiveBlending,
      }),
      V(p.x, 0.024, p.z),
    )
    pool.rotation.x = -Math.PI / 2
    return { pivot, mat, pulse, h, pool }
  })
  // Arched plank deck with carved handrails and a turned, inscribed bell.
  for (let i = 0; i < 34; i++) {
    const z = -1 - ((i + 0.5) * 8) / 34,
      y = ground(10.5, z),
      angle = Math.atan(((0.86 * Math.PI) / 8) * Math.cos(((-1 - z) * Math.PI) / 8))
    put(
      'box',
      wood,
      V(10.5, y - 0.046, z),
      V(3, 0.106, 0.235),
      new T.Euler(angle, 0, 0),
      i % 2 ? 0xffdeab : 0xffffff,
    )
    for (const x of [9.07, 11.93]) {
      if (i % 3 === 0) box(V(x, y + 0.45, z), V(0.129, 0.97, 0.129))
      put('box', wood, V(x, y + 0.93, z), V(0.2, 0.16, 0.255), new T.Euler(angle, 0, 0))
      put('box', snow, V(x, y + 1.045, z), V(0.214, 0.072, 0.251), new T.Euler(angle, 0, 0))
      if (i % 2) bulb(V(x, y + 0.75, z), 0.088)
    }
  }
  box(V(11.84, 2.38, -4.8), V(0.14, 2.22, 0.14))
  box(V(11.51, 3.45, -4.8), V(1.14, 0.126, 0.125))
  const gong = group(root, V(11.3, 3.34, -4.8))
  const profile = [
    [0.009, -0.12],
    [0.178, -0.135],
    [0.261, -0.23],
    [0.315, -0.618],
    [0.497, -0.808],
    [0.5, -0.87],
    [0.464, -0.897],
    [0.398, -0.818],
    [0.245, -0.577],
    [0.158, -0.19],
    [0.011, -0.168],
  ]
  mesh(
    gong,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      42,
    ),
    brass,
    V(),
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    mesh(gong, b.gem, dark, V(Math.cos(a) * 0.315, -0.576, Math.sin(a) * 0.315), V(0.02, 0.061, 0.02))
  }
  const clapper = group(gong)
  mesh(clapper, b.rod, dark, V(0, -0.55, 0), V(0.029, 0.9, 0.029))
  mesh(clapper, b.ball, brass, V(0, -1, 0), V(0.095, 0.095, 0.095))
  // Lever, cocoa and the gold-framed runners seen over a woven lap blanket.
  box(V(0, 0.427, lever.z), V(0.64, 0.855, 0.46), wood)
  box(V(0, 0.86, lever.z), V(0.72, 0.116, 0.54), brass)
  const handle = group(root, V(0, 0.88, lever.z))
  mesh(handle, b.rod, brass, V(0, 0.22, 0), V(0.049, 0.5, 0.049))
  for (let i = -4; i <= 4; i++)
    mesh(handle, b.rod, i % 2 ? velvet : snow, V(i * 0.054, 0.44, 0), V(0.09, 0.056, 0.09)).rotation.z =
      Math.PI / 2
  mesh(root, new T.PlaneGeometry(0.524, 0.13), label('✦  Noel  ✦'), V(0, 0.58, 1.388))
  const cup = group(root, mug)
  mesh(cup, new T.CylinderGeometry(0.142, 0.105, 0.286, 28), velvet, V())
  mesh(cup, new T.CylinderGeometry(0.126, 0.126, 0.02, 28), solid(0x582015), V(0, 0.141, 0))
  mesh(cup, b.band, brass, V(0.134, 0, 0), V(0.092, 0.094, 0.069))
  mesh(cup, b.band, snow, V(0, 0.156, 0), V(0.14, 0.14, 0.14)).rotation.x = 1.57
  for (let i = 0; i < 4; i++)
    mesh(
      cup,
      b.box,
      snow,
      V(0.067 * Math.cos(i * 1.57), 0.161, 0.067 * Math.sin(i * 1.57)),
      V(0.052, 0.032, 0.045),
    ).rotation.y = i
  const runners = group(root)
  for (const s of [-1, 1]) {
    const tube = new T.CatmullRomCurve3([
      V(s * 0.35, -0.32, -0.2),
      V(s * 0.35, -0.324, -0.458),
      V(s * 0.35, -0.285, -0.53),
      V(s * 0.35, -0.237, -0.55),
      V(s * 0.35, -0.225, -0.508),
    ])
    mesh(runners, new T.TubeGeometry(tube, 23, 0.014, 7), brass, V())
  }
  mesh(runners, b.ball, velvet, V(0, -0.32, -0.327), V(0.48, 0.102, 0.143))
  mesh(runners, b.ball, snow, V(0, -0.289, -0.313), V(0.46, 0.073, 0.14))
  return {
    swing,
    flame,
    bow,
    lampLight,
    glass,
    token,
    keys,
    gong,
    clapper,
    cup,
    handle,
    runners,
    fountain,
    jewel,
    shade,
  }
}
