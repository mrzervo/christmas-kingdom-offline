import * as T from 'three'
import { seed, V } from './layout.ts'
import { trackPoint, railRadius } from './excursions.ts'
import { railPoint } from './kingdom.ts'
import type { Game } from './game.ts'
import { softMap } from './materials.ts'

// Spark trails are attached to the vehicles. The opening edition owns every camera cue.
export function makeStardust(root: T.Group, g: Game) {
  const seedling = seed(55305)
  const motes = Array.from({ length: 186 }, () => [seedling(), seedling(), seedling(), seedling()])
  const shimmer = new T.MeshBasicMaterial({
    map: softMap(),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexColors: false,
    toneMapped: false,
  })
  const stars = new T.InstancedMesh(new T.PlaneGeometry(1, 1), shimmer, 304)
  stars.frustumCulled = false
  stars.renderOrder = 28
  stars.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(stars)
  const streak = new T.Object3D(),
    hue = new T.Color()
  const pin = (eye: T.Vector3, w: number, h: number, angle: number, col: number, level: number) => {
    if (w <= 0 || level < 0.003 || stars.count >= 304) return
    streak.position.copy(eye)
    streak.scale.set(w, h, 1)
    streak.quaternion.copy(q)
    streak.rotateZ(angle)
    streak.updateMatrix()
    stars.setMatrixAt(stars.count, streak.matrix)
    stars.setColorAt(stars.count++, hue.setHex(col).multiplyScalar(level))
  }
  const q = new T.Quaternion()
  return (c: T.PerspectiveCamera) => {
    const k = g.kingdom,
      v = g.visit,
      t = g.time
    stars.count = 0
    stars.visible = false
    if (g.reduced || g.mode === 'globe' || v.outside || !k.full) return
    q.copy(c.quaternion)
    const alpine = k.selected && k.id === 'alpine'
    if (alpine || v.active === 'train') {
      const u = k.rail
      for (let i = 0; i < 48; i++) {
        const [r, a, b, h] = motes[i],
          f = (t * 0.86 + r) % 1
        const point = alpine
          ? railPoint(u + 0.027 - 0.091 * f, 0.07 + b * f, 2.43 + f * 2.36)
          : trackPoint(v.train + 0.039 - 0.099 * f, railRadius + 0.09 + b * f, 2.5 + f * 2.1)
        if (alpine) pin(point, 0.72 + f * 1.3, 0.7 + f, a * t, 0xc0dfef, (1 - f) * 0.0045)
        pin(
          point.add(V(a * f * 0.83, b * f, h * f * 0.46)),
          0.014 + 0.042 * h,
          0.014 + 0.042 * h,
          0,
          0xffca65,
          0.61 * (1 - f),
        )
      }
    }
    if (stars.count) {
      stars.visible = true
      stars.instanceMatrix.needsUpdate = true
      stars.instanceColor!.needsUpdate = true
    }
  }
}
