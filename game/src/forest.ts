import * as T from 'three'
import { V, seed, pines, tau, star } from './layout.ts'
import { group, mesh, solid, type Kit, type Surfaces } from './materials.ts'
import type { Bulb, Uniforms } from './shaders.ts'
export function forest(root: T.Group, k: Kit, m: Surfaces, bulbs: Bulb[], u: Uniforms) {
  const { put, beam } = k,
    rnd = seed(95312)
  const { fir, snow, green, brass, wood } = m
  const gem = solid(0xffffff, 0.21, 0.36)
  gem.emissive.setHex(0x1e0a04)
  const colours = [0xeb1731, 0xffac28, 0xffec9e, 0x127eb5, 0xc60725, 0xd86519],
    lights = [0xffce6f, 0xffedb5, 0xffae48, 0xe83826, 0x5bf9ff, 0xffc061]
  const twigs = seed(897)
  for (const [x, z, h] of pines) {
    const near = Math.hypot(x, z) < 22 || z > 12
    put('rod', wood, V(x, h * 0.4, z), V(0.14, h * 0.8, 0.14))
    for (let i = 0; i < (near ? 9 : 5); i++) {
      const t = i / (near ? 9 : 5),
        r = h * 0.237 * (1 - t * 0.84),
        y = h * (0.27 + 0.66 * t)
      put(
        'cone',
        i % 2 ? fir : green,
        V(x, y, z),
        V(r, h * 0.4 * (1 - t * 0.48), r),
        new T.Euler(0, rnd(), 0),
        0x94b4b4,
      )
      put('cone', snow, V(x, y + 0.055 * h, z), V(r * 0.72, h * 0.32 * (1 - t * 0.48), r * 0.72))
      if (near)
        for (let j = 0; j < 10; j++) {
          const a = j * 0.6283 + t,
            pos = V(x + Math.cos(a) * r * 0.77, y - 0.1 * h, z + Math.sin(a) * r * 0.77)
          const sway = twigs() * 0.18 + 0.93
          const edge = V(
            x + Math.cos(a) * r * sway,
            y - h * (0.184 - 0.07 * t + 0.036 * twigs()),
            z + Math.sin(a) * r * sway,
          )
          const anchor = V(x + (edge.x - x) * 0.48, y + 0.074 * h, z + (edge.z - z) * 0.48)
          beam(i % 2 ? green : fir, anchor, edge, r * 0.267, 'cone4')
          if (j % 3 !== 1)
            beam(
              snow,
              anchor.clone().add(V(0, 0.047 * h, 0)),
              edge
                .clone()
                .lerp(anchor, 0.13)
                .add(V(0, 0.024 * h, 0)),
              r * 0.235,
              'cone4',
            )
          pos.copy(edge)
          if (rnd() < 0.52) bulbs.push({ p: pos, col: lights[j % 3], r: 0.082 })
        }
    }
  }
  // Independently oriented branch whorls with snow cushions and fine instanced sprays.
  put('rod', wood, V(0, 4, -3), V(0.41, 8, 0.41))
  const needle = solid(0x32815b)
  needle.onBeforeCompile = (shader) => {
    shader.uniforms.wind = u.wind
    shader.uniforms.clock = u.clock
    shader.vertexShader =
      'uniform float wind,clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.x += (position.y+.5)*(.18*wind+.042*sin(clock*2.+instanceMatrix[3].x));',
      )
  }
  for (let l = 0; l < 23; l++) {
    const f = l / 23,
      y = 1.45 + f * 12.3,
      r = 4.1 * (1 - f * 0.968) * (0.88 + 0.14 * rnd()),
      n = Math.ceil(32 - 19 * f)
    put('cone', fir, V(0, y + 0.72, -3), V(r * 0.93, 2.56 * (1 - 0.51 * f), r * 0.93), new T.Euler(0, y, 0))
    for (let j = 0; j < n; j++) {
      const a = tau * (j / n + f * 0.39),
        d = r * (0.9 + 0.145 * rnd())
      const branch = (v: number, h = 0, a1 = a) => V(Math.cos(a1) * v, y + h, -3 + Math.sin(a1) * v)
      const tip = branch(d, -0.03 - rnd() * 0.37)
      beam(l % 2 ? green : fir, branch(d * 0.35, 0.36), tip, 0.49 * (1 - 0.61 * f), 'cone')
      for (let b = -1; b < 2; b++) {
        const end = branch(d * (b === 0 ? 1.055 : 0.96), -0.1 + rnd() * 0.28, a + b * 0.123)
        beam(b ? fir : green, branch(d * 0.63, 0.22), end, 0.26 * (1 - 0.71 * f), 'cone4')
        if (rnd() < 0.38)
          put(
            'ball',
            snow,
            end.clone().add(V(0, 0.063, 0)),
            V(0.26, 0.084, 0.16).multiplyScalar(1 - f * 0.7),
            new T.Euler(0, -a, 0.08),
          )
        if (f < 0.84)
          for (let s = 0; s < 4; s++)
            beam(
              needle,
              end,
              end
                .clone()
                .add(
                  V(
                    0.22 * Math.cos(a + s * 0.48 - 0.73),
                    rnd() * 0.22 - 0.025,
                    0.22 * Math.sin(a + s * 0.48 - 0.73),
                  ),
                ),
              0.035,
              'cone4',
            )
      }
      if (rnd() < 0.52) {
        const s = 0.073 + 0.096 * rnd(),
          p = branch(d * 1.028, -0.22)
        put('ball', gem, p, V(s, s * 1.15, s), undefined, colours[Math.floor(rnd() * colours.length)])
        put('rod', brass, p.clone().add(V(0, s * 1.13, 0)), V(0.042, 0.068, 0.042))
      }
      for (let b = 0; b < 4; b++)
        bulbs.push({
          p: branch(d * (0.91 + rnd() * 0.17), rnd() * 0.52 - 0.32, a + (rnd() - 0.5) * 0.24),
          r: 0.048 + 0.084 * rnd(),
          tree: true,
          col: lights[Math.floor(rnd() * 6)],
        })
    }
  }
  let prev = V()
  for (let i = 0; i < 540; i++) {
    const f = i / 540,
      a = f * 8 * tau,
      y = 1.5 + f * 11.75 - 0.16 * Math.sin(5 * a),
      r = 4.27 * (1 - 0.966 * f)
    const p = V(Math.cos(a) * r, y, -3 + Math.sin(a) * r)
    if (i > 0) beam(brass, prev, p, 0.029)
    bulbs.push({ p, col: 0xffac40, r: 0.117, tree: true })
    prev = p
  }
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = i * 0.2 * Math.PI,
      r = i % 2 ? 0.397 : 0.89
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r)
  }
  shape.closePath()
  const starGeo = new T.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelSize: 0.035,
    bevelThickness: 0.08,
    bevelSegments: 2,
  })
  const face = solid(0xe19435, 0.22, 0.73)
  face.emissive.setHex(0x512607)
  const topper = group(root, star)
  mesh(topper, starGeo, face, V(0, 0, -0.08))
  const outline = new T.LineSegments(
    new T.EdgesGeometry(starGeo, 45),
    new T.LineBasicMaterial({ color: 0xffd886 }),
  )
  outline.position.z = -0.08
  topper.add(outline)
  // Ridgelines follow the curve of the glass, with valleys looking back to the gate.
  for (let layer = 0; layer < 2; layer++) {
    const pos: number[] = [],
      col: number[] = [],
      rad = layer ? 53.21 : 53.48
    const q = (i: number, b: number) => {
      const a = (tau * i) / 180,
        peak = 0.5 + 0.5 * Math.sin(7 * a + layer * 4.1)
      const y =
        (layer ? 4 : 6.3) +
        peak * 3.2 +
        0.98 * Math.sin(27 * a) +
        1.44 * Math.sin(12 * a) +
        0.59 * Math.sin(65 * a)
      const gate = Math.min(1, Math.max(0, 1 - Math.cos(a) - 0.95) * 6)
      const r = rad - b * 0.32
      return V(Math.sin(a) * r, (y * b - 0.1) * gate - 0.07, Math.cos(a) * r)
    }
    for (let i = 0; i < 180; i++)
      for (const [a, b] of [
        [0, 0.84],
        [0.84, 1],
      ]) {
        const tint = b === 1 ? (layer ? 0x82b4dc : 0x86acc9) : layer ? 0x183f61 : 0x34587f
        for (const v of [q(i, a), q(i, b), q(i + 1, a), q(i + 1, a), q(i, b), q(i + 1, b)]) {
          pos.push(...v.toArray())
          col.push(...new T.Color(tint).multiplyScalar(0.66 + rnd() * 0.34).toArray())
        }
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    mesh(root, geo, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }), V())
  }
  return { topper, face }
}
