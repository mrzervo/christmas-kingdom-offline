import { couple, skaters, type Resident } from './neighbours.ts'
import { treeFlight, mailArc } from './celebration.ts'
import type { Game } from './game.ts'
import { poseAt, railRadius } from './excursions.ts'
import { flightAt } from './layout.ts'
import * as THREE from 'three'

const { sin, cos, PI, atan2 } = Math
const clamp = THREE.MathUtils.clamp
const tau = PI * 2
const up = new THREE.Vector3(0, 1, 0)
const ivory = 0xffefce,
  ink = 0x281929,
  gold = 0xffbd46,
  red = 0xd62b3c,
  leather = 0x492734

// Each joint poses a number of little pieces of felt, leather and metal.
// All the characters share one instanced draw per shape, including the flying team.
type Joint = THREE.Group & { pose: THREE.Matrix4; flying: boolean }
type Piece = { parent: Joint; local: THREE.Matrix4; color: THREE.Color; tiny: boolean }
type Point = [number, number, number]

function roundedBox() {
  const geo = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3)
  const p = geo.getAttribute('position'),
    n = geo.getAttribute('normal')
  const v = new THREE.Vector3(),
    q = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    q.copy(v).clampScalar(-0.36, 0.36)
    v.sub(q).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
    v.multiplyScalar(0.14).add(q)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  return geo
}

export function makeCast(game?: Game) {
  const root = new THREE.Group()
  root.name = 'The villagers and the evening flight'
  const joints: Joint[] = []
  const actions: ((time: number, eye: THREE.Vector3, star: number) => void)[] = []
  function joint(parent?: Joint, x = 0, y = 0, z = 0, scale = 1) {
    const j = Object.assign(new THREE.Group(), {
      pose: new THREE.Matrix4(),
      flying: parent?.flying ?? false,
    })
    j.position.set(x, y, z)
    j.scale.setScalar(scale)
    const mount = parent || root
    mount.add(j)
    joints.push(j)
    return j
  }

  const glow = { value: 0 }
  const wool = new THREE.MeshStandardMaterial({ roughness: 0.84 })
  wool.onBeforeCompile = (shader) => {
    shader.uniforms.uVillageStar = glow
    shader.fragmentShader =
      'uniform float uVillageStar;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        outgoingLight += diffuseColor.rgb * (vec3(.12, .108, .125) + vec3(.55,.27,.055)*uVillageStar);
        #include <opaque_fragment>
      `,
      )
  }
  wool.customProgramCacheKey = () => 'village-wool'
  const brass = new THREE.MeshStandardMaterial({
    metalness: 0.32,
    roughness: 0.33,
    emissive: 0xff961e,
    emissiveIntensity: 0.42,
  })
  const shade = new THREE.MeshBasicMaterial({
    color: 0x2b2344,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  })
  shade.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      diffuseColor.a *= 1. - smoothstep(.04,.5,length(vUv-.5));
      #include <opaque_fragment>
    `,
    )
  }
  Object.assign(shade, { defines: { USE_UV: '' } })
  shade.customProgramCacheKey = () => 'cast-contact'
  const shapes: Record<string, [THREE.BufferGeometry, THREE.Material]> = {
    spectacles: [new THREE.TorusGeometry(1, 0.078, 6, 22), brass],
    ball: [new THREE.SphereGeometry(1, 12, 8), wool],
    detail: [new THREE.SphereGeometry(1, 8, 5), wool],
    coat: [
      new THREE.LatheGeometry(
        [
          [0, -0.5],
          [0.92, -0.5],
          [1, -0.445],
          [0.95, -0.3],
          [0.76, 0.34],
          [0.66, 0.45],
          [0.45, 0.5],
          [0, 0.5],
        ].map(([r, y]) => new THREE.Vector2(r, y)),
        16,
      ),
      wool,
    ],
    bar: [new THREE.CylinderGeometry(1, 1, 1, 8), wool],
    box: [roundedBox(), wool],
    light: [new THREE.SphereGeometry(1, 8, 5), brass],
    shadow: [new THREE.PlaneGeometry(), shade],
  }
  const groups = new Map<string, Piece[]>()
  const temp = new THREE.Object3D()
  function shape(
    type: string,
    j: Joint,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    temp.position.set(x, y, z)
    temp.rotation.set(rx, ry, rz)
    temp.scale.set(w, h, d)
    temp.updateMatrix()
    if (!groups.has(type)) groups.set(type, [])
    groups.get(type)!.push({
      parent: j,
      local: temp.matrix.clone(),
      color: new THREE.Color(c),
      tiny: Math.max(w, h, d) < 0.052,
    })
  }
  function ball(
    j: Joint,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    shape(Math.max(w, h, d) < 0.13 ? 'detail' : 'ball', j, c, x, y, z, w, h, d, rx, ry, rz)
  }
  function box(
    j: Joint,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    shape('box', j, c, x, y, z, w, h, d, rx, ry, rz)
  }
  function gild(j: Joint, x: number, y: number, z: number, w: number, h = w, d = w) {
    shape('light', j, gold, x, y, z, w, h, d)
  }
  const pa = new THREE.Vector3(),
    pb = new THREE.Vector3(),
    chord = new THREE.Quaternion(),
    ang = new THREE.Euler()
  function line(j: Joint, c: number, r: number, a: Point, b: Point) {
    pa.set(...a)
    pb.set(...b)
    const len = pa.distanceTo(pb)
    ang.setFromQuaternion(chord.setFromUnitVectors(up, pb.sub(pa).normalize()))
    shape(
      'bar',
      j,
      c,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      len,
      r,
      ang.x,
      ang.y,
      ang.z,
    )
  }
  function shadow(j: Joint, w: number, d: number, y = 0.013) {
    shape('shadow', j, 0xffffff, 0, y, 0, w, d, 1, -PI / 2)
  }
  function parcel(j: Joint, x: number, y: number, z: number, size: number, c: number, ribbon: number) {
    box(j, c, x, y, z, size, size * 0.74, size * 0.86)
    box(j, ribbon, x, y, z, size * 0.18, size * 0.757, size * 0.87)
    box(j, ribbon, x, y, z, size * 1.01, size * 0.758, size * 0.135)
    for (const s of [-1, 1])
      ball(
        j,
        ribbon,
        x + s * size * 0.12,
        y + size * 0.425,
        z,
        size * 0.15,
        size * 0.068,
        size * 0.05,
        0,
        0,
        s * 0.36,
      )
  }

  type Style = 'baker' | 'knit' | 'bonnet' | 'top' | 'santa' | 'skate'
  function person(
    style: Style,
    scale: number,
    coat: number,
    trim: number,
    skin: number,
    hair: number,
    phase: number,
    parent?: Joint,
  ) {
    const pose = joint(parent, 0, 0, 0, scale)
    const santa = style === 'santa',
      baker = style === 'baker',
      skating = style === 'skate'
    if (!santa) shadow(pose, 0.98, 0.79, skating ? 0.036 : 0.014)
    const body = joint(pose, 0, 0.5, 0)
    const head = joint(body, 0, 0.8, 0.015)
    const eyes = joint(head, 0, 0.012, 0.279)
    const specs = joint(head, 0, 0.002, 0.314)
    if (santa) {
      for (const s of [-1, 1]) {
        shape('spectacles', specs, gold, s * 0.113, 0, 0, 0.079, 0.066, 0.073, 0, s * 0.22)
        line(specs, gold, 0.006, [s * 0.19, 0, -0.018], [s * 0.296, 0.016, -0.31])
      }
      line(specs, gold, 0.007, [-0.035, 0, 0.003], [0.035, 0, 0.003])
    }
    const arms: Joint[] = [],
      legs: Joint[] = []
    shape('coat', body, coat, 0, 0.23, 0, 0.287, 0.654, 0.232)
    shape('coat', body, santa ? ivory : trim, 0, -0.048, 0, 0.29, 0.087, 0.237)
    if (santa) {
      shape('bar', body, leather, 0, 0.19, 0, 0.26, 0.092, 0.218)
      box(body, gold, 0, 0.19, 0.215, 0.115, 0.092, 0.02)
      box(body, leather, 0, 0.19, 0.229, 0.075, 0.052, 0.017)
      box(body, ivory, 0, 0.363, 0.191, 0.078, 0.22, 0.04, -0.16)
    } else {
      for (let i = 0; i < 3; i++) gild(body, 0, 0.075 + i * 0.131, 0.224 - 0.016 * i, 0.022)
      for (const s of [-1, 1])
        box(body, trim, 0.166 * s, 0.127, 0.166, 0.088, 0.024, 0.036, -0.15, 0.65 * s, 0.24 * s)
    }
    ball(body, trim, 0, 0.53, 0.01, 0.285, 0.107, 0.248)
    ball(body, trim, 0, 0.58, 0.022, 0.272, 0.071, 0.229)
    if (!santa) {
      box(body, trim, 0.122, 0.388, 0.207, 0.106, 0.296, 0.066, -0.15, 0, 0.24)
      for (let i = 0; i < 4; i++)
        box(body, trim, 0.124 + i * 0.024, 0.222 + i * 0.005, 0.226, 0.014, 0.055, 0.02, -0.1, 0, 0.2)
    }
    ball(head, hair, 0, 0.008, -0.053, 0.316, 0.303, 0.288)
    ball(head, skin, 0, -0.012, 0.014, 0.303, 0.287, 0.285)
    for (const s of [-1, 1]) {
      const arm = joint(body, s * 0.21, 0.448, 0)
      arms.push(arm)
      ball(arm, coat, 0, -0.162, 0, 0.1, 0.239, 0.106)
      shape('bar', arm, santa ? ivory : trim, 0, -0.327, 0, 0.093, 0.074, 0.094)
      ball(arm, santa ? red : trim, 0, -0.415, 0.009, 0.078, 0.095, 0.083)
      ball(arm, santa ? red : trim, -s * 0.047, -0.396, 0.065, 0.037, 0.055, 0.042)
      const leg = joint(body, s * 0.122, -0.01, 0)
      legs.push(leg)
      shape('bar', leg, ink, 0, -0.18, 0, 0.086, 0.35, 0.086)
      box(leg, leather, 0, -0.371, 0.048, 0.184, 0.167, 0.283)
      shape('bar', leg, leather, 0, -0.291, 0, 0.096, 0.116, 0.095)
      if (skating) box(leg, 0xa5cade, 0, -0.467, 0.034, 0.03, 0.043, 0.345)
      else box(leg, ink, 0, -0.451, 0.05, 0.186, 0.058, 0.283)
      ball(head, skin, 0.29 * s, -0.03, 0, 0.048, 0.066, 0.052)
      ball(head, hair, 0.244 * s, 0.083, 0.112, 0.064, 0.098, 0.076)
      ball(head, 0xf18471, 0.167 * s, -0.069, 0.244, 0.054, 0.035, 0.015, 0.24, 0.53 * s)
      ball(eyes, ink, 0.111 * s, 0, 0, 0.029, 0.043, 0.016, 0, 0.33 * s)
      ball(eyes, 0xfff9ec, 0.111 * s - 0.008, 0.018, 0.014, 0.009)
      ball(head, hair, 0.111 * s, 0.091, 0.258, 0.044, 0.012, 0.015, 0, 0.34 * s, -0.1 * s)
      if (style === 'bonnet' || skating) {
        for (let k = 0; k < 4; k++)
          ball(
            head,
            hair,
            s * (0.275 + 0.017 * sin(k * 3)),
            -0.093 - k * 0.067,
            -0.008,
            0.066 - 0.004 * k,
            0.074,
            0.072,
          )
        ball(head, trim, 0.27 * s, -0.337, 0, 0.057)
        ball(head, trim, 0.305 * s, -0.001, 0, 0.075, 0.116, 0.108)
      }
      if (santa) {
        ball(head, ivory, 0.15 * s, -0.166, 0.152, 0.125, 0.149, 0.116)
        ball(head, ivory, 0.066 * s, -0.077, 0.261, 0.102, 0.055, 0.058, 0, 0, 0.19 * s)
      }
    }
    ball(head, skin, 0, -0.04, 0.295, 0.046, 0.043, 0.04)
    for (let i = -2; i <= 2; i++)
      ball(head, leather, i * 0.018, -0.117 + i * i * 0.004, 0.279, 0.011, 0.009, 0.008)
    if (santa) {
      ball(head, ivory, 0, -0.225, 0.164, 0.183, 0.167, 0.128)
      ball(head, red, 0, 0.238, 0, 0.327, 0.253, 0.307)
      ball(head, red, 0.221, 0.333, 0, 0.21, 0.116, 0.154, 0, 0, -0.46)
      ball(head, ivory, 0.408, 0.194, 0.018, 0.086)
    } else if (baker) {
      shape('bar', head, ivory, 0, 0.227, 0, 0.308, 0.231, 0.291)
      for (let k = 0; k < 7; k++)
        ball(head, ivory, 0.193 * cos((k * tau) / 7), 0.363, 0.18 * sin((k * tau) / 7), 0.154, 0.143, 0.153)
      ball(head, ivory, 0, 0.414, 0, 0.166, 0.116, 0.166)
    } else if (style === 'top') {
      shape('bar', head, ink, 0, 0.146, 0, 0.377, 0.039, 0.349)
      shape('bar', head, ink, 0, 0.321, 0, 0.269, 0.329, 0.258)
      shape('bar', head, trim, 0, 0.218, 0, 0.273, 0.066, 0.263)
      gild(head, 0.174, 0.219, 0.207, 0.036)
    } else {
      ball(head, coat, 0, 0.219, 0, 0.324, 0.211, 0.305)
      ball(head, ivory, 0.02, 0.445, 0, 0.092)
      // Embroidered snow diamonds on the hat.
      for (let k = -3; k <= 3; k++)
        box(
          head,
          ivory,
          0.292 * sin(k * 0.41),
          0.257,
          0.3 * cos(k * 0.41),
          0.047,
          0.047,
          0.016,
          0,
          k * 0.41,
          PI / 4,
        )
    }
    if (style !== 'top') {
      shape('bar', head, santa || baker ? ivory : trim, 0, 0.149, 0.004, 0.332, 0.118, 0.317)
      for (let k = 0; k < 22; k++)
        ball(
          head,
          santa || baker ? ivory : trim,
          0.307 * sin((k * tau) / 22),
          0.15,
          0.295 * cos((k * tau) / 22),
          0.052,
          0.065,
          0.048,
        )
    }
    /** Motion is authored in local space so hands, toes and faces follow a turn. */
    function walk(t: number, stride: number, motion: number, star: number, eye: THREE.Vector3, wave = false) {
      const step = sin(stride)
      const blink = Math.max(0, 1 - Math.abs(((t + 0.62 * phase) % (3.9 + phase * 0.06)) - 0.88) / 0.105)
      eyes.scale.y = 1 - 0.94 * blink
      eyes.position.x = 0.0055 * sin(0.9 * t + phase)
      specs.position.y = -0.013 + 0.004 * sin(t * 2.47)
      body.position.y =
        0.5 + 0.006 * sin(2.1 * t + phase) + (skating ? 0.02 : 0.026 * (1 - cos(stride * 2)) * 0.5) * motion
      body.rotation.z = step * motion * (skating ? 0.14 : 0.033)
      body.rotation.y = step * motion * 0.055
      head.rotation.set(
        -0.045 + 0.045 * sin(t * 1.7 + phase) - star * 0.78,
        0.16 * sin(t * 0.89 + phase),
        0.04 * cos(t + phase),
      )
      if (star > 0 && !santa) {
        const direction = atan2(-pose.position.x, -3 - pose.position.z) - pose.rotation.y
        const yaw = atan2(sin(direction), cos(direction))
        const turn = clamp(yaw, -1.25, 1.25)
        body.rotation.y += turn * star
        head.rotation.y += clamp(yaw - turn, -1, 1) * star
      }
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1
        legs[i].rotation.set(
          s * step * motion * (skating ? 0.42 : 0.51),
          0,
          skating ? s * 0.24 * (1 + step * s) : s * 0.026,
        )
        arms[i].rotation.set(
          -s * step * 0.35 * motion - 0.07,
          0,
          s * (skating ? 1.02 + 0.29 * cos(stride) : 0.24),
        )
      }
      if (star > 0 && !santa) {
        const cheer = star * (0.5 + 0.5 * sin(t * 5.1 + phase))
        arms[1].rotation.z += star * 1.45 + 0.67 * cheer
        arms[0].rotation.z -= star * 1.32 + 0.78 * cheer
        body.position.y += cheer * 0.052
      }
      if (wave && !santa) {
        const dx = eye.x - pose.position.x,
          dz = eye.z - pose.position.z
        const yaw = atan2(dx, dz) - pose.rotation.y
        const attention =
          (1 - THREE.MathUtils.smoothstep(dx * dx + dz * dz, 2.25, 15)) *
          THREE.MathUtils.smoothstep(cos(yaw), -0.42, 0.37) *
          (1 - star)
        head.rotation.y += (clamp(atan2(sin(yaw), cos(yaw)), -1.12, 1.12) - head.rotation.y) * attention
        const hello = attention * THREE.MathUtils.smoothstep(sin(0.83 * t + phase), -0.18, 0.45)
        arms[1].rotation.z += hello * (1.86 + 0.2 * sin(t * 7))
        arms[1].rotation.x -= hello * 0.5
      }
    }
    return { pose, body, head, arms, legs, walk, specs, eyes }
  }

  const baker = person('baker', 0.97, 0xffe8cb, 0xad2641, 0xe6a471, 0x512c2a, 1)
  baker.pose.position.set(-3.65, 0, 13)
  baker.pose.rotation.y = PI / 2
  const bench = joint(undefined, -3.09, 0, 13)
  box(bench, 0x84412b, 0, 0.651, 0, 0.455, 0.055, 0.772)
  box(bench, red, 0.226, 0.607, 0, 0.024, 0.122, 0.745)
  for (const s of [-1, 1])
    for (const d of [-1, 1]) box(bench, 0x532533, s * 0.162, 0.311, d * 0.307, 0.063, 0.627, 0.068)
  const tray = joint(bench)
  box(tray, 0xa75a29, 0, 0, 0, 0.4, 0.048, 0.676)
  box(tray, gold, 0, 0.021, 0, 0.406, 0.016, 0.681)
  for (const s of [-1, 1])
    for (let i = -1; i <= 1; i++) {
      ball(tray, 0xe38832, s * 0.087, 0.083, i * 0.213, 0.079, 0.063, 0.096)
      for (let k = -1; k <= 1; k++)
        ball(tray, 0xffcd7b, s * 0.087, 0.142, i * 0.213 + k * 0.039, 0.037, 0.011, 0.011, 0, 0.24)
    }
  actions.push((t, eye, star) => {
    baker.walk(t, 0, 0, star, eye)
    const lift = THREE.MathUtils.smoothstep(cos(0.79 * t), -0.14, 0.84)
    tray.position.set(-0.075 * lift, 0.708 + 0.24 * lift, 0)
    baker.body.rotation.x = 0.143 * (1 - lift)
    baker.head.rotation.x += 0.22 * (1 - lift) * (1 - star)
    for (const arm of baker.arms) arm.rotation.set(-1.2 - 0.43 * lift, 0, 0)
  })

  const keeper = person('knit', 1.035, 0x227868, 0xecab49, 0x97563e, 0x352433, 2)
  keeper.pose.position.set(3.61, 0, 18)
  keeper.pose.rotation.y = PI / 2
  actions.push((t, eye, star) => {
    keeper.walk(t, 0, 0, star, eye, true)
    const fix = THREE.MathUtils.smoothstep(cos(((t - 6.7) * tau) / 12), 0.29, 0.86)
    keeper.body.rotation.y = -(1 - fix) * 0.74
    keeper.head.rotation.x -= 0.43 * fix
    for (let i = 0; i < 2; i++) {
      const a = keeper.arms[i].rotation
      a.x += (-2.53 + 0.17 * sin(t * 4.8 + i * PI) - a.x) * fix
      a.z += (0.12 * sin(t * 3) - a.z) * fix
    }
  })

  function contact(actor: ReturnType<typeof person>, who: Resident, t: number, eye: THREE.Vector3) {
    if (!game || game.mode !== 'walk' || game.visit.active) return
    const p = actor.pose.position
    if (game.people.place(who, p.x, p.y, p.z, actor.pose.scale.y * 1.77, t)) {
      actor.pose.rotation.y = atan2(eye.x - p.x, eye.z - p.z)
      actor.arms[1].rotation.set(0, 0, 2.35 + 0.31 * sin(9 * t))
      actor.head.rotation.x = 0.09 * cos(6 * t)
    }
  }
  const pair = [
    person('top', 1.02, 0x263b60, 0xbf294c, 0xb9714e, ink, 5),
    person('bonnet', 0.905, 0xdb4852, 0xffdda2, 0xf6ba91, 0x683e2a, 3),
  ]
  pair.forEach((p, i) =>
    actions.push((t, eye, star) => {
      const phase = t * 0.26 - 0.7
      const roam = THREE.MathUtils.smoothstep(sin(phase), -0.84, 0.78)
      const moving = Math.abs(cos(phase)) * THREE.MathUtils.smoothstep(Math.abs(cos(phase)), 0.57, 0.94)
      const turn = 0.5 + 0.5 * Math.tanh(5 * cos(phase))
      const angle = 1.44 + 0.485 * roam + (i ? -0.17 : 0.17)
      const radius = 2.49
      p.pose.position.set(6 + radius * cos(angle), 0, 4 + radius * sin(angle))
      p.pose.rotation.y = -angle + PI * ((1 - turn) * moving + (1 - i) * (1 - moving))
      p.walk(t, t * 4.11 + i, moving, star, eye, i === 1)
      p.head.rotation.y += (1 - moving) * 0.34 * (i ? -1 : 1) * sin(phase)
      contact(p, couple[i], t, eye)
    }),
  )

  for (let i = 0; i < 2; i++) {
    const skater = person(
      'skate',
      i ? 0.79 : 0.97,
      i ? 0xf29227 : 0x467db4,
      i ? 0xba2946 : 0xccefee,
      i ? 0xf0bd92 : 0x99573e,
      i ? 0x572731 : ink,
      i,
    )
    actions.push((t, eye, star) => {
      const a = t * (i ? -0.76 : 0.603) + 2 * i,
        r = i ? 1.65 : 2.79
      skater.pose.position.set(14 + r * cos(a), 0.025, 4 + r * 0.9 * sin(a))
      skater.pose.rotation.y = atan2(-sin(a), 0.9 * cos(a)) + PI * i
      skater.walk(t, 3.51 * t + i, 1, star, eye)
      skater.body.rotation.x = 0.091
      skater.body.rotation.z += i ? -0.13 : 0.13
      contact(skater, skaters[i], t, eye)
    })
  }

  const child = person('knit', 0.684, 0xca2840, 0xfcc054, 0xedb688, 0x53261e, 4)
  const sled = joint()
  shadow(sled, 0.86, 1.32)
  for (const s of [-1, 1]) {
    box(sled, red, s * 0.228, 0.067, 0, 0.046, 0.087, 0.957)
    box(sled, gold, s * 0.228, 0.116, 0.44, 0.046, 0.069, 0.227, -0.67)
    for (const q of [-1, 1]) box(sled, leather, s * 0.211, 0.128, q * 0.282, 0.051, 0.173, 0.062)
  }
  for (let i = -2; i <= 2; i++) box(sled, 0xc97432, i * 0.113, 0.212, 0, 0.097, 0.046, 0.78)
  parcel(sled, 0, 0.392, -0.06, 0.394, 0x237b72, gold)
  const tow = joint()
  shape('bar', tow, 0xa26532, 0, 0, 0, 0.017, 1, 0.017)
  const hitch = new THREE.Vector3(),
    grip = new THREE.Vector3()
  actions.push((t, eye, star) => {
    const a = t * 0.45
    child.pose.position.set(2.454 + 0.72 * cos(a), 0, 12 + 1.82 * sin(a))
    child.pose.rotation.y = atan2(-0.72 * sin(a), 2 * cos(a))
    contact(child, 'theo', t, eye)
    child.walk(t, t * 5.9, 0.79, star, eye, true)
    child.arms[0].rotation.x = 0.75
    sled.position.set(2.454 + 0.72 * cos(a - 0.78), 0, 12 + 1.82 * sin(a - 0.78))
    sled.rotation.y = atan2(-0.72 * sin(a - 0.54), 2 * cos(a - 0.54))
    hitch.set(0, 0.181, 0.423).applyQuaternion(sled.quaternion).add(sled.position)
    grip.set(-0.205, 0.445, -0.199).applyQuaternion(child.pose.quaternion).add(child.pose.position)
    tow.position.addVectors(hitch, grip).multiplyScalar(0.5)
    tow.scale.y = grip.distanceTo(hitch)
    tow.quaternion.setFromUnitVectors(up, grip.sub(hitch).normalize())
  })

  const walker = person('knit', 0.953, 0x088494, 0xe3693f, 0xbd7955, 0x3f2632, 2)
  parcel(walker.body, 0, 0.315, 0.373, 0.349, 0xa52e3c, gold)
  actions.push((t, eye, star) => {
    const a = 0.417 * t + 0.83
    // As the sleigh comes down the lane, the courier turns earlier to give way.
    const yieldLane = 1 - THREE.MathUtils.smoothstep(Math.abs(eye.z - 16.07), 1.75, 4.8)
    const width = 2.62 - 1.21 * yieldLane
    walker.pose.position.set(1.21 * yieldLane + width * sin(a), 0, 16.07 + 1.07 * cos(a))
    walker.pose.rotation.y = atan2(width * cos(a), -1.07 * sin(a))
    walker.walk(t, t * 5.2, 0.52 + 0.42 * Math.abs(cos(a)) * (1 - 0.75 * yieldLane), star, eye)
    walker.arms.forEach((arm) => arm.rotation.set(-1.29, 0, 0))
    contact(walker, 'robin', t, eye)
  })

  const dog = joint(),
    pup = joint(dog, 0, 0.28, 0),
    muzzle = joint(pup, 0, 0.181, 0.287),
    tail = joint(pup, 0, 0.037, -0.289)
  const fur = 0xce712d,
    paws: Joint[] = []
  shadow(dog, 0.69, 1.22)
  ball(pup, fur, 0, 0, 0, 0.193, 0.162, 0.354)
  ball(pup, ivory, 0, 0.003, 0.198, 0.163, 0.172, 0.177)
  ball(pup, red, 0, 0.143, 0.215, 0.171, 0.074, 0.192)
  gild(pup, 0, 0.112, 0.397, 0.039)
  ball(tail, ivory, 0, 0.185, -0.147, 0.061, 0.083, 0.061, 0.8)
  ball(tail, fur, 0, 0.093, -0.082, 0.073, 0.147, 0.07, -0.74)
  ball(muzzle, fur, 0, 0, 0, 0.201, 0.182, 0.181)
  ball(muzzle, ivory, 0, -0.07, 0.136, 0.119, 0.084, 0.114)
  ball(muzzle, ink, 0, -0.028, 0.233, 0.05, 0.036, 0.03)
  ball(muzzle, 0xfa7186, 0, -0.142, 0.18, 0.042, 0.061, 0.027)
  for (const s of [-1, 1]) {
    ball(muzzle, leather, s * 0.159, 0.122, 0, 0.056, 0.13, 0.06, 0, 0, -s * 0.38)
    ball(muzzle, ink, s * 0.091, 0.024, 0.158, 0.021, 0.029, 0.019)
    ball(muzzle, ivory, s * 0.091 - 0.006, 0.033, 0.173, 0.007)
    for (const d of [-1, 1]) {
      const foot = joint(pup, s * 0.111, -0.033, d * 0.205)
      paws.push(foot)
      ball(foot, fur, 0, -0.097, 0, 0.067, 0.145, 0.066)
      ball(foot, ivory, 0, -0.192, 0.018, 0.068, 0.059, 0.076)
    }
  }
  actions.push((t, _eye, star) => {
    const b = 0.32 * t,
      a = b - 0.96 * sin(b + 1)
    const run = 1 - 0.95 * THREE.MathUtils.smoothstep(cos(b + 1), 0.5, 0.988)
    dog.position.set(-1.85 + 1.15 * sin(2 * a), 0, 11.2 + 4.6 * sin(a))
    dog.position.x = Math.max(
      dog.position.x,
      -2.94 + 0.68 * (1 - THREE.MathUtils.smoothstep(Math.abs(dog.position.z - 13), 0.61, 1.67)),
    )
    dog.rotation.y = atan2(2.3 * cos(2 * a), 4.6 * cos(a))
    if (game) {
      const walk = game.people.stroll(game, dog.position, t)
      if (walk !== dog.position) {
        dog.position.copy(walk)
        dog.rotation.y = atan2(_eye.x - walk.x, _eye.z - walk.z)
      }
    }
    pup.position.y = 0.28 + 0.033 * Math.abs(sin(9 * t)) * run
    pup.rotation.x = (1 - run) * 0.58
    muzzle.rotation.x = (1 - run) * 0.46 - 0.78 * star
    muzzle.rotation.y = 0.28 * sin(t * 2)
    tail.rotation.z = sin(12 * t) * 0.72
    if (
      game?.mode === 'walk' &&
      !game.visit.active &&
      game.people.place('moss', dog.position.x, 0, dog.position.z, 0.68, t)
    ) {
      tail.rotation.z = sin(t * 23) * 1.16
      dog.rotation.y = atan2(_eye.x - dog.position.x, _eye.z - dog.position.z)
      pup.position.y += Math.max(0, sin(t * 9)) * 0.13
    }
    paws.forEach((paw, i) => (paw.rotation.x = sin(9 * t) * run * (i === 0 || i === 3 ? 0.72 : -0.72)))
  })

  // The same articulated cast mans the workshop and steers the sleigh.
  const hostIndex = joints.length
  const maker = person('santa', 1.19, red, ivory, 0xffb782, ivory, 6)
  maker.pose.position.set(7.94, 0.3, 16.394)
  maker.pose.rotation.y = -1.23
  // Move this actor between his counter, the street, and the observation car.
  // The lantern hangs below the mitten as the arm swings.
  const lightHandle = joint(maker.arms[0], 0, -0.42, 0.032)
  for (const side of [-1, 1]) {
    line(lightHandle, leather, 0.012, [0, -0.012, 0], [side * 0.093, -0.118, 0])
    for (const end of [-1, 1])
      box(lightHandle, leather, side * 0.084, -0.237, end * 0.084, 0.018, 0.221, 0.018)
  }
  box(lightHandle, red, 0, -0.109, 0, 0.217, 0.047, 0.217)
  box(lightHandle, ink, 0, -0.365, 0, 0.203, 0.042, 0.203)
  shape('light', lightHandle, 0xffeb82, 0, -0.235, 0, 0.104, 0.137, 0.104)
  const hostJoints = new Set(joints.slice(hostIndex))
  const helpers = [-1, 1].map((side, i) => {
    const elf = person(
      'knit',
      0.856,
      i ? 0x0c8461 : 0xb2132c,
      i ? red : 0x0b7c5d,
      i ? 0xe39b65 : 0xffc785,
      0x623628,
      2 + i,
    )
    elf.pose.position.set(7.57, 0.482, 17 + side * (i ? 0.841 : 1.478))
    elf.pose.rotation.y = -1.57 - side * 0.306
    return elf
  })
  actions.push((t, eye) => {
    const guide = game?.santa.host
    if (guide && game?.round?.id === 'duel') guide.p.copy(game.kingdom.pose.point(-3.83, 0.12, -0.19))
    if (guide && game?.round?.id === 'stable') guide.p.copy(game.kingdom.pose.point(-3.04, 0.12, -0.22))
    if (guide) {
      const { p, wave, motion, point, yaw, head } = guide
      maker.pose.position.copy(p)
      if (game?.player.visible && game.visit.active === 'train') {
        const a = game.visit.train - 3.14 / railRadius
        maker.pose.position.add(
          new THREE.Vector3(0.23 * cos(a) + 0.55 * sin(a), 0.074, -0.23 * sin(a) + 0.55 * cos(a)),
        )
      }
      maker.pose.rotation.y = yaw
      maker.walk(t, t * 6.49, motion, 0, eye)
      maker.head.rotation.y += head
      maker.head.rotation.x += 0.048 * sin(7.1 * t)
      maker.arms[1].rotation.z += wave * (1.84 + 0.395 * sin(5.36 * t)) + point * 1.36
      maker.arms[1].rotation.x -= point * 0.72
      maker.arms[0].rotation.x = -0.68 + 0.21 * motion * sin(t * 6.49)
      maker.arms[0].rotation.z = -0.5
      lightHandle.scale.setScalar(1)
      lightHandle.rotation.set(-maker.arms[0].rotation.x + 0.076 * sin(6.49 * t), 0, 0.5, 'ZYX')
    } else {
      maker.pose.position.set(7.94, 0.3, 16.394)
      maker.pose.rotation.y = -1.23
      maker.walk(t, 0, 0, 0, eye)
      maker.arms[1].rotation.z = 2.014 + 0.424 * sin(t * 4.54)
      maker.arms[0].rotation.x = -1.158
      lightHandle.scale.setScalar(0.001)
    }
    if (game && !game.reduced) {
      const time = game.kingdom.auto ? game.trip : t
      const adjust = Math.max(0, 1 - Math.abs((time % 21) - 5.42) / 0.62)
      const dust = Math.max(0, 1 - Math.abs((time % 19) - 7.41) / 0.52)
      const chuckle =
        game.santa.dialogue.current?.by === 'Santa' && game.mode === 'tour' ? Math.sin(t * 12.54) * 0.016 : 0
      maker.specs.position.y += 0.022 * adjust
      maker.head.rotation.z += 0.105 * adjust - 0.11 * dust
      maker.head.rotation.x += 0.12 * dust + 0.07 * adjust
      maker.body.position.y += chuckle
      const hand = maker.arms[1].rotation
      hand.z += (0.08 - hand.z) * (adjust + dust)
      hand.x += (-2.295 + 0.39 * dust - hand.x) * (adjust + dust)
      hand.y = 0.24 * adjust - 0.33 * dust
    }
    const reply = game?.santa.dialogue.current
    const pipSpeaking =
      game?.mode === 'tour' && reply?.by === 'Pip' && !game.reduced
        ? clamp((game.trip - reply.start) / 0.32, 0, 1) * clamp((reply.end - game.trip) / 0.38, 0, 1)
        : 0
    helpers.forEach((elf, i) => {
      elf.walk(t, 0, 0, 0, eye, true)
      elf.body.position.y += 0.031 * sin(4 * t + i)
      elf.arms[0].rotation.x = -1.09 + 0.38 * sin(t * 4 + i)
      if (i === 1 && pipSpeaking) {
        elf.head.rotation.z += 0.16 * pipSpeaking
        elf.body.position.y += 0.039 * pipSpeaking * (1 + sin(t * 7.6))
        elf.arms[1].rotation.z += (1.94 + 0.22 * sin(t * 7.6) - elf.arms[1].rotation.z) * pipSpeaking
      }
    })
  })
  // The sleigh's local +Z axis always points along its path. A separate
  // carriage joint banks without bending the traces connecting the team.
  const sleigh = joint()
  sleigh.flying = true
  const car = joint(sleigh)
  box(car, red, 0, 0.39, 0, 1.43, 0.39, 2.56)
  box(car, gold, 0, 0.265, 0, 1.46, 0.083, 2.58)
  box(car, 0xa40a28, 0, 0.74, -1.049, 1.493, 1.19, 0.34, -0.26)
  box(car, red, 0, 0.743, 1.12, 1.45, 0.57, 0.274, 0.374)
  box(car, gold, 0, 1.302, -1.2, 1.51, 0.068, 0.35, -0.26)
  box(car, gold, 0, 1.014, 1.22, 1.49, 0.075, 0.284, 0.374)
  for (const s of [-1, 1]) {
    const x = 0.694 * s
    box(car, 0xce1730, x, 0.6, 0, 0.124, 0.44, 2.43)
    ball(car, red, x, 0.809, -0.834, 0.085, 0.463, 0.419)
    for (const end of [-1, 1]) line(car, gold, 0.059, [x, -0.108, end * 0.765], [x, 0.31, end * 0.599])
    line(car, gold, 0.049, [x, -0.108, -1.645], [x, -0.108, 1.32])
    for (let i = 0; i < 12; i++) {
      const curl = (k: number): Point => [x, 0.239 - 0.347 * cos(k * 0.366), 1.32 + 0.347 * sin(k * 0.366)]
      line(car, gold, 0.047, curl(i), curl(i + 1))
      const rail = (k: number): Point => [
        x,
        0.816 + 0.028 * (k - 6) ** 2 * (k < 6 ? 0.49 : 0.2),
        k * 0.2 - 1.2,
      ]
      line(car, gold, 0.043, rail(i), rail(i + 1))
    }
    for (let i = 0; i < 6; i++) gild(car, x * 1.095, 0.583, -0.862 + 0.336 * i, 0.047)
    gild(car, x, 1.345, -1.203, 0.073)
  }
  ball(car, 0x831a38, 0, 1.167, -0.594, 0.706, 0.873, 0.618)
  ball(car, gold, 0, 1.913, -0.594, 0.264, 0.119, 0.239)
  parcel(car, 0.377, 1.82, -0.868, 0.511, 0x21745a, gold)
  parcel(car, -0.133, 1.94, -0.668, 0.404, 0xe6a831, red)
  // A padded bow seat, attached to the same banking sleigh as Ash.
  const perch = joint(car)
  box(perch, red, -0.34, 0.945, 1.97, 0.47, 0.18, 0.67)
  box(perch, gold, -0.34, 1.036, 1.97, 0.49, 0.048, 0.72)
  for (const s of [-1, 1]) {
    const x = -0.34 + s * 0.19
    line(perch, gold, 0.049, [x, 0.509, 1.217], [x, 0.929, 2.21])
    line(perch, red, 0.062, [x, 0.954, 1.169], [x, 0.945, 1.917])
  }
  const santa = person('santa', 1.19, red, ivory, 0xffb782, ivory, 4, car)
  santa.pose.position.set(0, 0.35, 0.273)
  santa.legs.forEach((leg) => (leg.rotation.x = -0.92))
  santa.head.rotation.y = 0.378
  santa.arms[0].rotation.x = -1.66

  const leaderParts = new Set<Joint>()
  const chestnut = new THREE.Color(0xbb6334)
  const deerCoats = [0xbb6334, 0x813925, 0xe7ae70].map((c) => new THREE.Color(c))
  const team: { deer: Joint; head: Joint; legs: Joint[]; ropes: Joint[]; side: number; lead: number }[] = []
  for (let rank = 0; rank < 2; rank++)
    for (const s of [-1, 1]) {
      const color = rank === 1 ? 0xbb6334 : 0x98472b
      const deer = joint(sleigh, s * 0.848, 0.71, 3.12 + 2.43 * rank)
      const head = joint(deer, 0, 0.649, 0.638)
      if (rank === 1 && s === -1) {
        leaderParts.add(deer)
        leaderParts.add(head)
      }
      const legs: Joint[] = []
      ball(deer, color, 0, 0, 0, 0.286, 0.36, 0.715)
      ball(deer, ivory, 0, 0.056, -0.679, 0.11, 0.097, 0.175, 0.48)
      ball(deer, color, 0, 0.339, 0.448, 0.214, 0.491, 0.252, 0.534)
      ball(deer, ivory, 0, 0.267, 0.582, 0.172, 0.41, 0.162, 0.535)
      ball(deer, red, 0, 0.245, 0.395, 0.257, 0.141, 0.321, 0.455)
      ball(deer, leather, 0, 0, -0.167, 0.304, 0.367, 0.121)
      ball(head, color, 0, 0, 0, 0.234, 0.236, 0.292)
      ball(head, ivory, 0, -0.065, 0.241, 0.167, 0.141, 0.218)
      ball(head, ink, 0, -0.012, 0.419, 0.091, 0.079, 0.081)
      for (const d of [-1, 1]) {
        gild(deer, 0.238 * d, 0.251, 0.42, 0.069)
        ball(head, color, d * 0.227, 0.123, -0.084, 0.098, 0.192, 0.062, 0, 0, -0.99 * d)
        ball(head, ink, d * 0.175, 0.024, 0.165, 0.039, 0.046, 0.045)
        ball(head, ivory, d * 0.182, 0.041, 0.196, 0.014)
        const antler = 0xf6bb65
        line(head, antler, 0.046, [0.126 * d, 0.145, -0.01], [0.257 * d, 0.441, -0.144])
        line(head, antler, 0.038, [0.257 * d, 0.441, -0.144], [0.357 * d, 0.617, -0.428])
        line(head, antler, 0.029, [0.257 * d, 0.441, -0.144], [0.326 * d, 0.637, 0.043])
        line(head, antler, 0.028, [0.298 * d, 0.512, -0.261], [0.471 * d, 0.756, -0.179])
        for (const f of [-1, 1]) {
          const leg = joint(deer, d * 0.157, -0.101, 0.41 * f)
          legs.push(leg)
          if (rank === 1 && s === -1) leaderParts.add(leg)
          ball(leg, color, 0, -0.173, 0, 0.115, 0.299, 0.137)
          line(leg, color, 0.056, [0, -0.319, 0], [0, -0.724, -0.117])
          ball(leg, ink, 0, -0.739, -0.102, 0.069, 0.089, 0.099)
        }
      }
      const ropes = [joint(sleigh), joint(sleigh)]
      for (const rope of ropes) shape('bar', rope, gold, 0, 0, 0, 0.022, 1, 0.022)
      team.push({ deer, head, legs, ropes, side: s, lead: rank })
    }

  const endA = new THREE.Vector3(),
    endB = new THREE.Vector3(),
    dip = new THREE.Vector3(),
    axis = new THREE.Vector3()
  function trace(part: Joint, a: THREE.Vector3, b: THREE.Vector3) {
    part.position.addVectors(a, b).multiplyScalar(0.5)
    part.scale.y = axis.subVectors(b, a).length()
    part.quaternion.setFromUnitVectors(up, axis.normalize())
  }
  function fly(p: number) {
    const phase = tau * p * 18
    const tilt = (9 * PI * cos(PI * p) - 1 + 1.44 * PI * cos(6 * PI * p)) / 63
    sleigh.position.copy(flightAt(p))
    sleigh.rotation.set(-Math.atan(tilt), atan2(-63, 5), 0, 'YXZ')
    // Ease in at the far edges, outside the principal viewing cone.
    sleigh.scale.setScalar(0.001 + 1.079 * THREE.MathUtils.smoothstep(Math.min(p, 1 - p), 0, 0.075))
    car.rotation.z = 0.16 * sin(tau * p * 1.43)
    car.rotation.x = 0.04 * sin(phase * 0.5)
    santa.arms[1].rotation.z = 2.31 + 0.36 * sin(phase * 0.5)
    santa.eyes.scale.y = 1 - 0.92 * Math.max(0, 1 - Math.abs(((p * 12) % 4.6) - 1.92) / 0.12)
    santa.head.rotation.x = 0.15 + 0.074 * sin(0.5 * phase)
    for (let i = 0; i < team.length; i++) {
      const { deer, head, legs, ropes, side, lead } = team[i]
      const chosen = game?.kingdom.deer ?? 0
      const captain = lead && side === -1
      const trot = phase + i * 1.3 + (captain ? 0.25 * chosen : 0)
      deer.position.z = 3.12 + lead * 2.43 + (captain ? 0.37 : 0) + (game?.visit.active === 'sky' ? 1.57 : 0)
      deer.position.y = 0.78 + 0.124 * sin(trot) + 0.176 * lead
      deer.rotation.x = 0.094 * cos(trot)
      head.rotation.x = 0.156 + 0.121 * sin(trot + 0.66)
      for (let k = 0; k < 4; k++)
        legs[k].rotation.x = (k % 2 === 0 ? 1 : -1) * (0.411 + 0.817 * sin(trot + (k < 2 ? 0 : 0.82)))
      if (lead) endA.copy(team[i - 2].deer.position).add(axis.set(-side * 0.19, 0.254, 0.34))
      else endA.set(side * 0.574, 1.154, 0.884).applyQuaternion(car.quaternion)
      endB.copy(deer.position).add(axis.set(-side * 0.19, 0.254, 0.34))
      dip.addVectors(endA, endB).multiplyScalar(0.5)
      dip.y -= 0.116 + 0.066 * sin(trot)
      trace(ropes[0], endA, dip)
      trace(ropes[1], dip, endB)
    }
  }

  const batches = Array.from(groups, ([type, pieces]) => {
    const [geometry, material] = shapes[type]
    const mesh = new THREE.InstancedMesh(geometry, material, pieces.length)
    mesh.name = 'Cast · ' + type
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.frustumCulled = false
    root.add(mesh)
    return { mesh, pieces }
  })
  const matrix = new THREE.Matrix4()
  function update(
    t: number,
    eye: THREE.Vector3,
    light: number,
    flight: number,
    onlyTeam = false,
    onlyHost = false,
    cam?: THREE.PerspectiveCamera,
  ) {
    const arc = cam && game && game.delivering && !game.visit.active && game.mode !== 'globe'
      ? mailArc(game.skyTime) : null
    const finale = cam && game ? treeFlight(game, cam.aspect) : null
    const lit = clamp(light, 0, 1),
      local = game && (game.visit.active === 'sky' || (flight < 0 && game.mode !== 'tour')),
      sky = !!finale || !!arc || !!local || (flight >= 0 && flight <= 1)
    glow.value = lit
    for (const act of actions) act(t, eye, lit)
    if (finale) {
      fly(0.6 * finale.u)
      sleigh.position.copy(finale.position)
      sleigh.rotation.set(-0.04, -PI / 2 + 0.14, 0.025, 'YXZ')
      sleigh.quaternion.premultiply(finale.facing)
      sleigh.scale.setScalar(finale.scale)
    } else if (arc) {
      fly(0.6 * arc.u)
      sleigh.position.set(arc.x, arc.y, arc.z)
      sleigh.rotation.set(arc.pitch, arc.yaw, 0.82 * Math.sign(arc.yaw) + 0.055 * sin(t * 3), 'YXZ')
      sleigh.scale.setScalar(arc.scale)
    } else if (local && game) {
      const pose = poseAt(game),
        moving = game.visit.active === 'sky'
      fly(moving ? t * 0.091 : t * 0.006)
      sleigh.position.copy(pose.position)
      sleigh.scale.setScalar(1)
      sleigh.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
      car.rotation.z = moving ? pose.bank : 0
      car.rotation.x = moving ? 0.028 * sin(t * 3.6) : 0
      if (!moving)
        for (const { deer, legs } of team) {
          deer.position.y = 0.803 + 0.012 * sin(t * 1.57)
          legs.forEach((leg) => (leg.rotation.x = 0.08))
        }
    } else if (sky) fly(flight)
    perch.scale.setScalar(game?.social.guest?.key === 'ash' ? 1 : 0.0001)
    sleigh.visible = sky
    for (const j of joints) {
      if (!sky && j.flying) continue
      j.updateMatrix()
      if (j.parent === root) j.pose.copy(j.matrix)
      else j.pose.multiplyMatrices((j.parent as Joint).pose, j.matrix)
    }
    for (const { mesh, pieces } of batches) {
      let count = 0
      for (const g of pieces) {
        if (
          (g.parent.flying && !sky) ||
          (onlyTeam && !g.parent.flying) ||
          (onlyHost && !hostJoints.has(g.parent))
        )
          continue
        const e = g.parent.pose.elements
        if (g.tiny && (e[12] - eye.x) ** 2 + (e[14] - eye.z) ** 2 > 22 ** 2) continue
        mesh.setMatrixAt(count, matrix.multiplyMatrices(g.parent.pose, g.local))
        mesh.setColorAt(
          count,
          leaderParts.has(g.parent) && g.color.equals(chestnut)
            ? deerCoats[game?.kingdom.deer ?? 0]
            : g.color,
        )
        count++
      }
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
  update(0, new THREE.Vector3(0, 1.65, 24), 0, -1)
  return { root, update, dog, sleigh, maker, lightHandle }
}
