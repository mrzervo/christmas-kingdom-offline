import { lights } from './finale.ts'
import { poseAt } from './excursions.ts'
import * as T from 'three'
import { V, lamps, places, smooth, tau, clamp, seed } from './layout.ts'
import { railPoint, sparks, site } from './kingdom.ts'
import { glint } from './winterSound.ts'
import { beacons, tones, districtLight } from './eve.ts'
import type { Game } from './game.ts'

const { sin, cos, PI } = Math
// All glows are depth tested, including the light behind the harness. World positions
// use the actual view matrix so a turn in free play reveals a different part of the sky.
export function makeAir(root: T.Group, g: Game, map: T.Texture) {
  const luminous = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    fog: false,
  })
  const dust = new T.InstancedMesh(new T.PlaneGeometry(), luminous, 1600)
  root.add(dust)
  dust.name = 'Light through falling snow'
  dust.frustumCulled = false
  dust.renderOrder = 6
  dust.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const rnd = seed(791)
  const flecks = Array.from({ length: 172 }, () => [rnd() * tau, rnd(), rnd(), rnd()])
  const o = new T.Object3D(),
    color = new T.Color(),
    p = V(),
    a = V(),
    b = V()
  const screen = new T.Matrix4(),
    cone = new T.Frustum(),
    bound = new T.Sphere()
  const levels = Array.from({ length: 22 }, (_, i) => railPoint(1.96 + i * 0.027, i % 2 ? 1.18 : -1.18, 2.07))
  const chimes = Array.from({ length: 8 }, (_, i) => V(8.6, 1.3, 7 - i))
  const roofs = places.map(({ x, z }, i) => V(x, i === 4 ? 14.9 : 6.69, z))
  const fireflies = Array.from({ length: 56 }, (_, i) =>
    site('forest').point(2.31 * cos(i * 2.4), 1 + rnd() * 2.7, 0.45 + rnd() * 3.2),
  )
  const caves = Array.from({ length: 3 }, (_, i) => site('caves').point((i - 1) * 1.29, 1.5, 0.12))
  const stable = site('stable')
  const breath = Array.from({ length: 3 }, (_, i) =>
    stable.point((i - 1) * 1.76, 1.56, i === 1 ? 1.86 : 0.86),
  )
  const lampPositions = lamps.map(([x, z]) => V(x, 2.86, z))
  const view = new T.Vector3()
  function shine(x: number, y: number, z: number, w: number, h: number, col: number, v: number) {
    if (v < 0.001 || dust.count >= 1600) return
    bound.center.set(x, y, z)
    bound.radius = Math.max(w, h) * 0.65
    if (!cone.intersectsSphere(bound)) return
    o.position.set(x, y, z)
    o.scale.set(w, h, 1)
    o.updateMatrix()
    dust.setMatrixAt(dust.count, o.matrix)
    dust.setColorAt(dust.count++, color.setHex(col).multiplyScalar(v))
  }
  const light = (p: T.Vector3, r: number, c: number, v: number) => shine(p.x, p.y, p.z, r, r, c, v)
  function jewel(p: T.Vector3, r: number, c: number, v: number) {
    light(p, 5.6 * r, c, 0.45 * v)
    light(p, 1.36 * r, c, 1.84 * v)
    shine(p.x, p.y, p.z, 0.23 * r, 3.42 * r, 0xfff9c8, 1.44 * v)
    shine(p.x, p.y, p.z, 2.42 * r, 0.21 * r, 0xfffeea, v)
  }
  function skyDrawing() {
    const k = g.kingdom
    const stars = g.eve.keepsakeStars
    if (!stars.length || !k.ending) return
    const anchor = (v: T.Vector3, x: number, y: number) => v.set(8 * x, 26 + 7 * y, 26)
    for (let i = 0; i < stars.length; i++) {
      const { x, y } = stars[i]
      anchor(b, x, y)
      const v = 1 * (1 + 0.15 * cos(g.time * 3.1 + i))
      jewel(b, 0.51, 0xffdb66, v)
      if (i > 0)
        for (let j = 1; j < 15; j++) {
          p.copy(a).lerp(b, j / 15)
          light(p, 0.122, 0xffdb85, 0.96 * v)
        }
      a.copy(b)
    }
  }
  return (camera: T.PerspectiveCamera) => {
    dust.count = 0
    const k = g.kingdom,
      v = g.visit,
      scene = g.eve.scene,
      t = g.time,
      sec = v.elapsed,
      low = g.low || g.quality === 0,
      stop = k.selected ? k.id : null
    o.quaternion.copy(camera.quaternion)
    cone.setFromProjectionMatrix(screen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    camera.getWorldDirection(view)
    const outdoors =
      !['belt', 'bakery', 'cottage', 'post', 'caves'].includes(stop || '') && v.active !== 'factory'
    const cue = lights(g)
    const lanterns = 1 - cue.dusk * 0.72 + cue.bloom * 0.8
    for (let i = 0; i < lampPositions.length; i++) {
      const pt = lampPositions[i]
      light(pt, 3.43, 0xff961c, lanterns * (0.221 + 0.041 * sin(t * 3.16 + i)))
      light(pt, 0.86, 0xffcd7b, lanterns * (0.45 + 0.21 * g.treble))
    }
    roofs.forEach((r, i) => {
      const n = g.eve.windowGlow[i],
        age = t - g.eve.litAt[i]
      if (!n) return
      light(r, 9.21, 0xff9128, 0.26 * n)
      if (g.eve.litAt[i] > 0) {
        for (let j = 0; j < 11; j++) {
          const a = j * 0.571
          const f = clamp((age - j * 0.061) / 2.32),
            r1 = 1.36 * sin(PI * f)
          p.set(r.x + r1 * cos(a), 7 + f * 4.63, r.z + r1 * sin(a))
          light(p, 0.34, 0xffe380, (1 - f) * 1.57)
        }
        p.copy(r)
        p.y += 1.23 + 0.175 * sin(2 * t + i)
        jewel(p, 0.32, 0xffc054, 0.97)
      }
    })
    if (g.intro >= 19 && !v.outside) {
      const breeze = g.reduced ? 0.097 : 1
      if (outdoors)
        for (let i = 0; i < (low ? 40 : 106); i++) {
          const [theta, rad, height, sz] = flecks[i],
            wind = sin(t * 0.659 + theta) * breeze
          const r = 1.93 + rad * 6.2
          const x = camera.position.x + sin(theta) * r + 0.44 * wind,
            y = camera.position.y + ((height * 6.6 + t * 0.21 * breeze) % 6.6) - 2.7,
            z = camera.position.z + cos(theta) * r
          const intensity = 0.32 + 0.23 * sin(theta * 42 + t * 1.48)
          shine(x, y, z, 0.109 * sz, 0.113 * sz, i % 3 ? 0xffcb57 : 0xacdbff, intensity)
          if (i % 6 === 0) shine(x, y, z, 0.34 * sz, 0.34 * sz, 0xffbb56, intensity * 0.21)
        }
      if (stop === 'stable') {
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 7; j++) {
            const f = (t * 0.49 + 0.28 * i + 0.034 * j) % 1
            if (f > 0.55) continue
            p.copy(breath[i])
            p.y += f * 0.54 + 0.047 * sin(j)
            p.addScaledVector(view, -f * 0.86)
            p.x += 0.133 * f * sin(j)
            const r = 0.185 + 0.92 * f
            shine(p.x, p.y, p.z, r, r * 0.68, 0xc9eaff, 0.043 * sin(5.69 * f))
          }
      }
      if (stop === 'forest') {
        const lightness = k.lights ? 0.97 : 0.28
        fireflies.forEach((pt, i) => {
          p.copy(pt)
          p.x += 0.26 * sin(t + i)
          p.y += 0.44 * sin(t * 0.91 + i * 2.1)
          p.z += 0.31 * cos(i * 3.86 + t)
          light(p, 0.46, 0xffff7d, 0.31 * lightness)
          light(p, 0.065, 0xffe976, (1.46 + 0.86 * sin(t * 4 + i)) * lightness)
        })
      }
      caves.forEach((pt, i) => {
        const u = k.state.last === i && stop === 'caves' ? Math.exp(-2.1 * (t - k.state.hit)) : 0
        light(pt, 3.35, [0x2fbfff, 0xdf8aff, 0x45ffd4][i], 0.14 + 0.75 * u + 0.13 * g.treble)
      })
      if (stop === 'alpine')
        levels.forEach((pt, i) => light(pt, 1.75, i % 3 ? 0x62c9ff : 0xdc84ff, 0.19 + 0.09 * sin(i - t * 4)))
      chimes.forEach((pt, i) => light(pt, 1.91, tones[i % 7], 0.21 + 0.23 * g.treble))
      if (
        v.active === 'sky' ||
        v.active === 'train' ||
        stop === 'alpine' ||
        stop === 'cable' ||
        g.intro < 32
      ) {
        for (let i = 0; i < (low ? 27 : 66); i++) {
          const [theta, dist, high, size] = flecks[i]
          const r = 20 + dist * 23
          const a = theta + t * 0.009
          const y = (v.active === 'sky' ? 8.75 : 2.79) + 2.14 * high + 1.083 * sin(5 * a)
          shine(r * sin(a), y, r * cos(a), 8 + 11 * size, 1.97 + high * 2.45, 0x86c6fc, 0.082)
        }
      }
      if (v.active === 'sky') {
        const pose = poseAt(g)
        // Wisps of breath drift behind each muzzle.
        for (const side of [-1, 1])
          for (const rank of [0, 1])
            for (let i = 0; i < 4; i++) {
              const u = (t * 0.67 + 0.11 * i + 0.27 * rank + side * 0.135 + 2) % 1
              const z = 5.91 + rank * 2.43 - u * 1.22
              p.set(side * (0.85 + 0.19 * u), 1.45 + 0.18 * rank + 0.21 * u, z)
                .applyEuler(new T.Euler(pose.pitch, pose.yaw, 0, 'YXZ'))
                .add(pose.position)
              shine(p.x, p.y, p.z, 0.23 + 1.24 * u, 0.18 + 0.45 * u, 0xe6f5ff, 0.14 * sin(PI * u))
            }
      }
    }
    if (g.round?.aim) {
      const goal = g.round.destination
      light(goal, 1.46, 0xffa82c, 1.48)
      for (let i = 0; i < 10; i++) {
        const z = (0.92 * t + i * 0.1) % 1
        p.copy(goal).add(V(0.14 * sin(t * 3 + i), z * 1.32, 0.15 * cos(t * 3 + i)))
        light(p, 0.41, 0xffcc66, 1 - z)
      }
    }
    skyDrawing()
    // Use the existing instanced glow batch, including on phones without bloom.
    if (cue.dusk || cue.sky || cue.bloom) {
      const halo = cue.bloom + 0.36 * cue.sky
      shine(0, 14.25, -2.54, 11, 0.29, 0xffe7ac, halo * 0.9)
      shine(0, 14.25, -2.54, 0.19, 8, 0xffe7ac, halo * 0.68)
      shine(0, 14.25, -2.52, 6, 6, 0xffb14e, halo * 0.34)
      shine(0, 3.38, 0.87, 3.5, 3.5, 0xffad3c, cue.pulse * 0.66)
      if (!g.reduced) {
        for (let i = 0; i < (low ? 42 : 92); i++) {
          const [angle, size, delay] = flecks[i]
          const u = (cue.age - delay * 3.5) / 4.1
          if (u <= 0 || u >= 1) continue
          const r = (3.5 + size * 2.5) * (1 - u * 0.62)
          const a = angle + u * 2.9
          shine(r * cos(a), 0.36 + 14.45 * u, -3 + r * sin(a),
            0.12 + size * 0.19, 0.39 + size * 0.46, 0xffcf61, sin(PI * u) * 1.21)
        }
      }
    }
    if (scene >= 0) {
      for (let i = 0; i < 7; i++) {
        if (!k.hasLight(sparks[i]) && !k.ending) continue
        const f = districtLight(scene, i)
        if (!f) continue
        const from = beacons[i],
          col = tones[i]
        a.copy(from)
        a.y += 9.46
        light(a, 6.7, col, 0.54 * f)
        jewel(a, 1, col, f)
        // A free-play switch does not have the guided eleven-second approach.
        const travel = g.mode === 'walk' && g.explore.ending
          ? Math.max(0, cue.age * 2.5 - i * 0.17) : scene - 0.35 - i * 1.23
        if (travel < 0 || travel > 16) continue
        if (g.reduced) {
          p.set(1.46 * sin(i * tau / 7), 2.4 + 1.68 * i, -0.2 - 0.33 * i)
          light(p, 1.25, col, cue.dusk * 0.8)
          continue
        }
        for (let j = 0; j < (low ? 10 : 27); j++) {
          const age = travel - j * 0.015,
            q = smooth(age / 1.33)
          if (age < 0) continue
          const lift = smooth((scene - 10.91 - j * 0.019) / 4.03)
          const theta = (i * tau) / 7 + scene * 0.537 + lift * 10.3 - j * 0.014
          const ring = (1.36 + 3.1 * sin(PI * lift)) * (1 - lift),
            x = ring * cos(theta),
            y = 1.93 + sin(theta) * 0.44 + lift * 12.37,
            z = 1.52 + 0.12 * sin(theta) - lift * 4.48
          p.set(x, y, z).lerp(a, 1 - q)
          p.y += 3.46 * sin(q * PI)
          if (j === 0) {
            const note = glint(cue.age, i)
            jewel(p, 0.139 + lift * 0.122 + 0.14 * note, col, 1.19 + note)
          } else light(p, 0.083 + lift * 0.076, col, (1 - j / 27) * 0.99)
        }
      }
    }
    dust.instanceMatrix.needsUpdate = true
    if (dust.instanceColor) dust.instanceColor.needsUpdate = true
  }
}
