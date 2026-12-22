import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V, clamp } from './layout.ts'
import type { Game } from './game.ts'
import type { Round, Point } from './challenges.ts'

const ice = 0xe1f8ff,
  cherry = 0xd82037,
  honey = 0xffb63d,
  night = 0x20172a,
  blue = 0x77cce7,
  pine = 0x0ca792
const { sin, cos, PI } = Math
// Static parts of each little prop share a vertex-colour mesh. Only the moving
// joints and the line from rod to float need new transforms during a round.
export function props() {
  const shared = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.61, emissive: 0x0b1020 })
  const orb = new T.SphereGeometry(1, 16, 11),
    pole = new T.CylinderGeometry(1, 1, 1, 14)
  function model(parent: T.Object3D, paint: (b: Brush) => void) {
    const parts: T.BufferGeometry[] = []
    function add(
      geometry: T.BufferGeometry,
      color: number,
      x: number,
      y: number,
      z: number,
      sx: number,
      sy = sx,
      sz = sx,
      tilt = 0,
    ) {
      const part = geometry.clone().scale(sx, sy, sz).rotateZ(tilt).translate(x, y, z)
      const tint = new T.Color(color),
        n = part.attributes.position.count
      const colors = new Float32Array(3 * n)
      for (let i = 0; i < n; i++) tint.toArray(colors, 3 * i)
      part.setAttribute('color', new T.BufferAttribute(colors, 3))
      parts.push(part)
    }
    const b: Brush = {
      ball: (...a) => add(orb, ...a),
      stick: (c, x, y, z, r, h) => add(pole, c, x, y, z, r, h, r),
      loop: (c, r, t) => add(new T.TorusGeometry(r, t, 9, 54), c, 0, 0, 0, 1),
    }
    paint(b)
    const mesh = new T.Mesh(mergeGeometries(parts), shared)
    parent.add(mesh)
    return mesh
  }
  return model
}
interface Brush {
  ball: (
    color: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy?: number,
    sz?: number,
    tilt?: number,
  ) => void
  stick: (color: number, x: number, y: number, z: number, r: number, h: number) => void
  loop: (color: number, r: number, t: number) => void
}
type Kit = ReturnType<typeof props>
function lineBetween(shaft: T.Mesh, start: T.Vector3, end: T.Vector3) {
  shaft.position.lerpVectors(start, end, 0.5)
  shaft.scale.y = start.distanceTo(end)
  shaft.quaternion.setFromUnitVectors(V(0, 1, 0), end.clone().sub(start).normalize())
}

function fishing(parent: T.Group, make: Kit, g: Game) {
  const { point, angle } = g.kingdom.pose
  parent.position.copy(point())
  parent.rotation.y = angle
  const pond = new T.Group()
  parent.add(pond)
  pond.position.set(0, 0.154, 1.86)
  const water = make(pond, (b) => {
    b.stick(0x367f98, 0, -0.011, 0, 0.883, 0.034)
    b.stick(0x094260, 0, 0.005, 0, 0.72, 0.014)
    for (let i = 0; i < 30; i++) {
      const a = (i * 2 * PI) / 30
      b.ball(
        i % 3 ? ice : 0xb8eaff,
        0.88 * sin(a),
        0.005,
        0.88 * cos(a),
        0.145,
        0.052 + 0.021 * cos(7 * a),
        0.131,
      )
    }
  })
  water.name = 'Bore through the ice'
  const ripples = [0, 1, 2].map(() => make(pond, (b) => b.loop(0x79f7ff, 0.5, 0.016)))
  const fish = make(pond, (b) => {
    b.ball(0x28cdd3, 0, 0, 0, 0.249, 0.062, 0.082)
    b.ball(0x67defc, -0.23, 0, 0, 0.06, 0.04, 0.112)
    for (const f of [-1, 1]) {
      b.ball(0x61e9d0, -0.02, 0, 0.095 * f, 0.081, 0.021, 0.047)
      b.ball(night, 0.146, 0.042, 0.037 * f, 0.02)
    }
    for (let i = 0; i < 4; i++) b.ball(0x166f9b, 0.077 - i * 0.062, 0.047, 0, 0.011, 0.017, 0.07)
  })
  const float = make(pond, (b) => {
    b.stick(honey, 0, 0.124, 0, 0.016, 0.21)
    b.ball(ice, 0, 0, 0, 0.081, 0.112, 0.081)
    b.ball(cherry, 0, 0.046, 0, 0.084, 0.084, 0.084)
    b.ball(cherry, 0, 0.225, 0, 0.028, 0.043, 0.028)
  })
  const rod = make(pond, (b) => {
    b.stick(0xb86123, 0, 0, 0, 0.016, 1)
    for (let i = 0; i < 5; i++) b.stick(i % 2 ? night : honey, 0, 0.44 - i * 0.195, 0, 0.019, 0.035)
    b.stick(0x50312c, 0, -0.36, 0, 0.034, 0.275)
    b.stick(honey, 0, -0.22, 0, 0.036, 0.021)
    b.ball(0xda5336, -0.048, -0.286, 0, 0.055, 0.03, 0.048)
    b.ball(honey, -0.062, -0.279, 0.027, 0.043, 0.028, 0.038)
    b.ball(night, -0.066, -0.274, 0.052, 0.022, 0.022, 0.022)
  })
  const cord = make(pond, (b) => b.stick(ice, 0, 0, 0, 0.0036, 1))
  const start = V(0.25, 1.043, 2.79),
    hook = V(),
    tip = V()
  return (r: Round) => {
    const t = r.t,
      reeling = r.phase === 3,
      biting = r.phase === 2,
      waiting = r.phase === 1
    const cast = waiting ? clamp(r.roundTime / 0.48) : r.phase ? 1 : 0
    const pull = reeling ? r.reel : 0,
      bob = sin(5 * t)
    const x = (1 - cast) * 0.09 + cast * 0.052 * sin((biting ? 17 : 3) * t)
    float.position.set(
      x,
      0.019 +
        (0.46 + 0.015 * bob) * (1 - cast) +
        0.41 * sin(cast * PI) +
        (biting ? -0.115 + 0.041 * sin(15 * t) : 0.019 * bob),
      1.15 * (1 - cast) + pull * 0.57,
    )
    float.rotation.z = sin(t * 4) * (biting ? 0.51 : 0.09)
    tip.set(
      0.074 + 0.12 * cast,
      1.045 + 0.33 * (1 - cast) + 0.051 * bob + (reeling ? 0.21 * r.line : 0),
      0.76 + 0.63 * (1 - cast) + 0.14 * pull,
    )
    hook.copy(float.position)
    hook.y += 0.208
    lineBetween(rod, start, tip)
    lineBetween(cord, tip, hook)
    ripples.forEach((m, i) => {
      const pct = (t * (biting ? 1.55 : 0.66) + i / 3) % 1
      m.position.set(x, 0.017 + 0.003 * i, 0.25 * pull)
      m.rotation.x = -PI / 2
      m.scale.setScalar(0.17 + pct * (1.39 - 0.39 * pull))
      m.visible = cast === 1 && pct < 0.96
    })
    const a = t * 1.32
    fish.position.set(
      biting || reeling ? 0.044 * sin(18 * t) : 0.376 * sin(a),
      0.022,
      biting || reeling ? 0.56 * pull - 0.06 : 0.34 * cos(a),
    )
    fish.rotation.y = biting || reeling ? -1.4 + 0.26 * bob : a
    fish.scale.setScalar(0.97 + 0.12 * r.count)
  }
}

function toss(parent: T.Group, make: Kit, duel: boolean, g: Game) {
  const spots: Point[] = [
    [0.2, 0.37],
    [0.48, 0.22],
    [0.8, 0.44],
  ]
  const forts = duel
    ? spots.map(() =>
        make(parent, (b) => {
          b.ball(0x98c8e6, 0, -0.253, 0, 0.178, 0.299, 0.126)
          for (let j = 0; j < 6; j++)
            for (let i = 0; i < 3; i++) {
              const w = 0.098 + j * 0.008
              b.ball(
                (i + j) % 3 ? ice : 0xbfddf9,
                (i - 1) * w * 0.84 + 0.006 * cos(j * 10),
                -0.043 - j * 0.074,
                0.042 + 0.02 * cos(i * 3 + j),
                w * 0.72,
                0.061,
                0.089,
              )
            }
          for (let j = -1; j <= 1; j++)
            b.ball(ice, j * 0.091, 0.021, j * 0.013, 0.076, j ? 0.062 : 0.046, 0.088)
          for (let j = -6; j <= 6; j++) {
            const x = j * 0.021,
              y = -0.086 + 0.041 * ((j * j) / 36)
            b.ball(pine, x, y, 0.147, 0.022, 0.012, 0.017)
            if (j % 2 === 0) b.ball(j % 4 ? honey : cherry, x, y - 0.013, 0.159, 0.012)
          }
        }),
      )
    : []
  const pip = duel
    ? make(parent, (b) => {
        b.ball(pine, 0, -0.108, 0, 0.076, 0.099, 0.068)
        b.ball(cherry, 0, -0.061, 0.026, 0.077, 0.028, 0.054)
        b.ball(0xffb984, 0, 0, 0, 0.081, 0.072, 0.068)
        b.ball(pine, 0, 0.067, 0, 0.082, 0.096, 0.07)
        b.ball(pine, 0.045, 0.117, 0, 0.043, 0.076, 0.046, -0.76)
        b.ball(honey, 0.091, 0.15, 0, 0.023)
        b.ball(ice, 0, 0.047, 0.006, 0.093, 0.022, 0.074)
        b.ball(0xfb7b4f, 0, -0.014, 0.069, 0.014)
        for (const s of [-1, 1]) {
          b.ball(0xffb186, s * 0.083, 0.005, -0.003, 0.037, 0.015, 0.018, s * 0.55)
          b.ball(night, s * 0.03, 0.004, 0.065, 0.0085, 0.014, 0.0085)
          b.ball(ice, s * 0.03, 0.011, 0.073, 0.003)
          b.ball(0xfb675b, s * 0.052, -0.018, 0.05, 0.014, 0.009, 0.009)
          b.ball(cherry, s * 0.089, -0.066, 0.045, 0.028, 0.035, 0.026, -s * 0.25)
        }
        b.ball(night, 0, -0.037, 0.06, 0.015, 0.007, 0.006)
      })
    : null
  const warning = duel
    ? make(parent, (b) => {
        b.loop(cherry, 0.147, 0.008)
      })
    : null
  const incoming = duel ? make(parent, (b) => b.ball(ice, 0, 0, 0, 0.04)) : null
  const cover = duel
    ? make(parent, (b) => {
        for (let i = -5; i <= 5; i++) b.ball(ice, 0.152 * i, 0.024 * cos(4 * i), 0, 0.143, 0.165, 0.17)
      })
    : null
  const target = duel
    ? null
    : make(parent, (b) => {
        b.stick(honey, 0, -1.82, 0, 0.026, 3.46)
        for (let j = 0; j < 6; j++) {
          b.stick(j % 2 ? 0xf90b39 : 0xfdeabc, 0, -0.165 - 0.109 * j, 0, 0.032, 0.107)
        }
        b.ball(0x65402e, 0, -0.116, 0, 0.176, 0.046, 0.147)
        b.ball(honey, 0, -0.1, 0, 0.179, 0.023, 0.153)
        for (let i = 0; i < 8; i++) b.stick(i % 2 ? cherry : ice, 0, -0.067 + 0.026 * i, 0, 0.028, 0.027)
        b.ball(honey, 0, 0.136, 0, 0.042)
        for (let i = 0; i < 10; i++)
          b.ball(ice, 0.152 * sin(0.2 * PI * i), -0.075, 0.124 * cos(0.2 * PI * i), 0.014)
      })
  const scored = duel ? [] : Array.from({ length: 5 }, () => make(parent, (b) => b.loop(honey, 0.075, 0.011)))
  const ball = make(parent, (b) => {
    if (duel) {
      b.ball(ice, 0, 0, 0, 0.07)
      for (let i = 0; i < 25; i++) {
        const a = i * 2.38,
          h = i / 13 - 0.93,
          m = 0.055 * Math.sqrt(1 - h * h)
        b.ball(i % 4 ? ice : 0xbddffb, m * cos(a), h * 0.055, m * sin(a), 0.018)
      }
    } else {
      b.loop(honey, 0.106, 0.018)
      for (let i = 0; i < 12; i++)
        b.ball(cherry, 0.106 * cos((PI * i) / 6), 0.106 * sin((PI * i) / 6), 0, 0.019)
    }
  })
  let previous: Round | null = null,
    lastCount = 0
  const impact = V()
  return (r: Round, c: T.PerspectiveCamera) => {
    // Project through the live camera, keeping 3D targets on the same rays as
    // the fingertip, including on wide screens and within phone safe areas.
    parent.position.copy(c.position)
    parent.quaternion.copy(c.quaternion)
    const h = 2 * Math.tan((c.fov * PI) / 360),
      rect = r.rect,
      unit = h * Math.min(c.aspect * rect.width, rect.height)
    const at = (o: T.Object3D, x: number, y: number, d: number) => {
      o.position.set(
        (rect.left + x * rect.width - 0.5) * h * c.aspect * d,
        (0.5 - rect.top - y * rect.height) * h * d,
        -d,
      )
      o.scale.setScalar(unit * d)
    }
    const [x, y] = r.focus,
      depth = (a: number) => (duel ? 6.86 - a * 6.8 : 1.15)
    const rt = r.roundTime
    if (pip && incoming && cover && warning) {
      forts.forEach((o, i) => at(o, spots[i][0], spots[i][1] + 0.132, depth(spots[i][1]) * 0.95))
      const duck = clamp((rt - 2.32) / 0.22)
      at(pip, x, y + 0.186 * duck - 0.012 * sin(7 * r.t), depth(y))
      pip.rotation.z = 0.083 * sin(7 * r.t)
      pip.rotation.y = (0.5 - x) * 0.45
      pip.visible = duck < 1
      at(warning, x, y - 0.018, depth(y) * 0.88)
      warning.visible = rt > 1.88 && !duck
      const u = clamp((rt - 2.17) / 0.65)
      incoming.visible = u > 0
      at(incoming, x + (0.5 - x) * u, y + (0.72 - y) * u - 0.15 * sin(u * PI), depth(y) * (1 - u) + 0.27 * u)
      incoming.scale.multiplyScalar(1 + u * 2.2)
      at(cover, 0.5, 0.783, 0.39)
      cover.visible = r.cover
    } else if (target) {
      at(target, x, y, depth(y))
      target.rotation.y = 0.57 * r.t
      scored.forEach((obj, i) => {
        obj.visible = i < r.count
        obj.rotation.x = PI / 2
        obj.position.copy(target.position)
        obj.scale.copy(target.scale)
        obj.position.y += (-0.063 + 0.023 * i) * target.scale.y
      })
    }
    if (previous === r && lastCount < r.count) {
      g.fx.burst(impact.clone().applyQuaternion(c.quaternion).add(c.position), 26, 1.04, duel ? 0 : 1, 2.1)
    }
    previous = r
    lastCount = r.count
    const p = r.shot,
      u = p ? clamp((r.t - r.shotAt) / 0.45) : 0
    const height = p ? 0.862 + (p[1] - 0.862) * u - 0.225 * sin(PI * u) : 0.862
    at(ball, p ? 0.5 + (p[0] - 0.5) * u : 0.5, height, p ? 0.4 * (1 - u) + u * depth(p[1]) : 0.4)
    if (p) impact.copy(ball.position)
    ball.scale.multiplyScalar(1 - 0.47 * u)
    ball.visible = !r.cover
    ball.rotation.set(duel ? u * 5 : 0.82 + u * 0.58, 0, r.t + u * 5)
  }
}

export function playfield(root: T.Group, g: Game) {
  const make = props()
  const games = new Map<string, { group: T.Group; update: (r: Round, c: T.PerspectiveCamera) => void }>()
  return (c: T.PerspectiveCamera) => {
    const r = g.round
    games.forEach(({ group }, id) => {
      group.visible = !!r && !r.done && r.id === id
    })
    if (!r || r.done || !['lake', 'duel', 'carousel'].includes(r.id)) return
    if (!games.has(r.id)) {
      const group = new T.Group()
      group.name = 'Christmas games • ' + r.id
      root.add(group)
      const update = r.id === 'lake' ? fishing(group, make, g) : toss(group, make, r.id === 'duel', g)
      games.set(r.id, { group, update })
    }
    games.get(r.id)!.update(r, c)
  }
}
