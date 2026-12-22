import * as T from 'three'
import type { Game } from './game.ts'
import { V, clamp, tau } from './layout.ts'
import { label } from './materials.ts'
import { doors, stations } from './paths.ts'
import { gems, bob } from './treasures.ts'
import { sparks } from './kingdom.ts'
import { animated, furnish, type Part } from './lodge.ts'
const s = Math.sin,
  c = Math.cos
const starPath = [...Array(10)].map(
  (_, i) =>
    new T.Vector2(s((i * Math.PI) / 5) * (i % 2 ? 0.46 : 1), c((i * Math.PI) / 5) * (i % 2 ? 0.46 : 1)),
)
const starGeometry = () =>
  new T.ExtrudeGeometry(new T.Shape(starPath), {
    depth: 0.2,
    bevelEnabled: true,
    bevelSize: 0.066,
    bevelThickness: 0.1,
    bevelSegments: 1,
  })
export function routeMarkers(
  g: Game,
  show: (x: number, y: number, z: number, size: number, color: number, type: number, yaw?: number) => void,
) {
  const ex = g.explore
  if (g.mode !== 'walk' || g.kingdom.overview || g.visit.active || g.round || ex.room) return
  const eye = g.feet.eye
  for (const d of gems) {
    const i = d.egg!,
      { x, z } = d.p
    if (ex.stamps.has(i) || Math.hypot(eye.x - x, eye.z - z) > 13) continue
    const y = d.p.y + bob(g.time, i)
    show(x, y, z, 0.217, [0x41e6ff, 0x5bffc8, 0xff365b][i], 0)
    show(x, y + 0.229, z, 0.062, 0xffdb79, 0)
    show(x, y + 0.316, z, 0.078, 0xffea94, 1, g.time)
    show(x, y, z, 0.229, 0xffedab, 2)
    for (let j = 0; j < 8; j++) {
      const a = g.time * 1.7 + (j * tau) / 8
      show(x + 0.312 * c(a), y + 0.29 * s(a), z + 0.27 * s(2 * a), 0.019, 0xffdd76, 0)
    }
  }
  for (const d of doors()) {
    const { x, z } = d.p
    if (Math.hypot(eye.x - x, eye.z - z) > 13) continue
    show(x, 2.13 + 0.068 * s(g.time * 2), z, 0.12, 0xffd579, 1, d.yaw)
    show(x, 0.022, z, 0.59, 0xffda84, 2)
  }
  for (const d of stations()) {
    const { x, y, z } = d.p
    if (Math.hypot(eye.x - x, eye.z - z) > 14) continue
    show(x, y + 0.025, z, 0.64, g.passport.data.wins[d.game!] ? 0x65ffcb : 0xffc765, 2)
    show(x, y + 0.48 + 0.1 * s(g.time * 2.8), z, 0.086, 0x95fff3, 1, g.time)
  }
  if (ex.target) {
    for (let j = 0; j < ex.path.length; j += 2) {
      const p = ex.path[j]
      if (p.distanceToSquared(eye) < 320)
        show(p.x, p.y, p.z, 0.063 + 0.034 * s(j * 0.7 - g.time * 5), 0xffdc84, 0)
    }
    const a = ex.target.p
    show(a.x, a.y + 2.47 + 0.24 * s(g.time * 3), a.z, 0.25, 0xffcf47, 1, g.time)
  }
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.32,
      x = s(a) * 3.96,
      z = c(a) * 3.96 - 3,
      got = ex.earned.has(sparks[i])
    show(
      x,
      1.86 + 0.32 * Math.abs(i - 3) + 0.07 * s(i + g.time * 2),
      z,
      0.183,
      got ? 0xffdb77 : 0x615a62,
      1,
      a,
    )
    if (!got) continue
    const l = stations().find(
      (o) => o.key === ['factory', 'bridge', 'caves', 'dome', 'stable', 'wheel', 'cottage'][i],
    )!
    for (let j = 0; j < 25; j++) {
      const v = (tau * j) / 25
      show(
        l.p.x + 2.4 * c(v),
        2.15 + 1.44 * s(v) + 0.17 * s(3 * v + g.time),
        l.p.z + 0.68 * s(2 * v),
        0.053,
        [0xf87749, 0xffdfa3, 0x7ddfff, 0x9fffce, 0xffba63, 0xd3acff, 0xff9498][i],
        0,
      )
    }
  }
}
function dispose(group: T.Group) {
  group.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose()
      o.material.map?.dispose()
      o.material.dispose()
      if (o instanceof T.InstancedMesh) o.dispose()
    }
  })
  group.clear()
}
export function newScenery(root: T.Group, g: Game) {
  const cabin = new T.Group(),
    markers = new T.Group(),
    walls = new T.Group()
  const hidden = new Map<T.Object3D, boolean>()
  root.add(cabin, markers, walls)
  const mat = new T.MeshBasicMaterial({ toneMapped: false })
  const batches = [new T.SphereGeometry(1, 6, 4), starGeometry(), new T.RingGeometry(0.94, 1, 32)].map(
    (geo) => {
      const mesh = new T.InstancedMesh(geo, mat, 340)
      mesh.frustumCulled = false
      markers.add(mesh)
      return mesh
    },
  )
  const stamp = new T.Object3D(),
    color = new T.Color()
  // Freestanding carved thresholds mark the small shelter at each outdoor attraction.
  // Only visible in free play, so that the original tracking shots remain clear.
  const entryBatch = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.68 }),
    560,
  )
  markers.add(entryBatch)
  let pieces = 0
  for (const l of doors()) {
    if (l.house! < 15) continue
    const a = l.yaw
    const add = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      tone: number,
      roll = 0,
    ) => {
      stamp.position.copy(l.p).add(V(x, y, z).applyAxisAngle(V(0, 1, 0), a))
      stamp.rotation.set(0, a, roll, 'YXZ')
      stamp.scale.set(w, h, d)
      stamp.updateMatrix()
      entryBatch.setMatrixAt(pieces, stamp.matrix)
      entryBatch.setColorAt(pieces++, color.setHex(tone))
    }
    for (const side of [-1, 1]) {
      add(side * 0.76, 1.1, 0, 0.136, 2.23, 0.23, 0x763e25)
      add(side * 0.82, 1.56, 0.145, 0.152, 0.45, 0.16, 0xffbd4e)
      add(side * 0.82, 1.82, 0.145, 0.24, 0.096, 0.23, 0x20141a)
      add(side * 0.51, 2.58, 0, 1.28, 0.19, 1.09, 0x8f3529, -side * 0.41)
      add(side * 0.51, 2.69, 0, 1.28, 0.115, 1.13, 0xe6f8ff, -side * 0.41)
    }
    add(0, 2.31, 0, 1.96, 0.18, 0.42, 0x662b24)
    add(0, 0.074, 0, 1.91, 0.14, 0.68, 0x94482a)
    add(0, 0.155, 0.26, 1.56, 0.037, 0.77, 0xb23042)
    if (l.house! >= 29) {
      add(0, 1.165, -0.15, 1.46, 2.23, 0.11, 0x3f2121)
      for (let j = 0; j < 5; j++)
        add(0.268 * (j - 2), 1.112, -0.044, 0.257, 2.17, 0.077, j % 2 ? 0x155345 : 0x104137)
      add(0.39, 1.04, 0.05, 0.109, 0.167, 0.16, 0xf9c96c)
    }
  }
  entryBatch.count = pieces
  entryBatch.computeBoundingSphere()
  // Three additional walls, with light falling through leaded windows. Hidden on tour.
  const panelling = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 540)
  let count = 0
  for (const a of [0, Math.PI / 2, -Math.PI / 2]) {
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, col: number) => {
      stamp.position.set(x * c(a) + z * s(a), y, -x * s(a) + z * c(a))
      stamp.rotation.set(0, a, 0)
      stamp.scale.set(w, h, d)
      stamp.updateMatrix()
      panelling.setMatrixAt(count, stamp.matrix)
      panelling.setColorAt(count++, color.setHex(col))
    }
    box(0, 110, 552, 1110, 790, 12, 0x183633)
    for (let j = -4; j <= 4; j++) box(j * 130, 85, 535, 12, 590, 27, 0x53271f)
    for (let j = -1; j <= 1; j++) {
      const x = j * 332
      box(x, 99, 514, 203, 257, 13, 0x41211e)
      for (const side of [-1, 1])
        for (const t of [-1, 1])
          box(x + side * 46, 100 + t * 58, 505, 84, 110, 10, t === 1 ? 0x1c3553 : 0x426993)
      for (const side of [-1, 1]) box(x + side * 93, 99, 487, 27, 267, 34, 0x8c2233)
      for (let i = -12; i <= 12; i++) {
        const xx = x + i * 9,
          y = 244 - 38 * c(i * 0.135)
        box(xx, y, 473, 13, 20, 19, 0x0c3828)
        if (i % 2 === 0) box(xx, y - 9, 460, 6, 7, 9, 0xffc572)
      }
    }
    box(0, -45, 504, 1110, 18, 72, 0x7c422e)
  }
  panelling.count = count
  panelling.frustumCulled = false
  walls.add(panelling)
  let loaded = '',
    moving: { mesh: T.InstancedMesh; parts: Part[] }[] = []
  const fire = new T.PointLight(0xff862f, 8, 9, 1.56)
  function place(m: T.InstancedMesh, p: Part, i: number) {
    const { x, y, z, w, h, d } = animated(p, g)
    stamp.position.set(x, y, z)
    stamp.rotation.set(0, 0, 0)
    stamp.scale.set(w, h, d)
    stamp.updateMatrix()
    m.setMatrixAt(i, stamp.matrix)
  }
  function setup() {
    if (loaded) dispose(cabin)
    moving = []
    loaded = g.explore.room!.key
    const parts = furnish(g.explore.room!)
    for (let i = 0; i < 3; i++)
      for (const lit of [true, false])
        for (const anim of [true, false]) {
          const list = parts.filter((p) => p.shape === i && p.light === lit && !!p.anim === anim)
          if (!list.length) continue
          const geometry =
            i === 0
              ? new T.BoxGeometry()
              : i === 1
                ? new T.SphereGeometry(0.5, 12, 8)
                : new T.ConeGeometry(0.5, 1, 12)
          const m = new T.InstancedMesh(
            geometry,
            lit
              ? new T.MeshBasicMaterial({ toneMapped: false })
              : new T.MeshStandardMaterial({ roughness: 0.71 }),
            list.length,
          )
          m.frustumCulled = false
          list.forEach((p, j) => {
            place(m, p, j)
            m.setColorAt(j, color.setHex(p.color).multiplyScalar(lit ? 1.28 : 1))
          })
          cabin.add(m)
          if (anim) moving.push({ mesh: m, parts: list })
        }
    const plaque = new T.Mesh(new T.PlaneGeometry(3.28, 0.58), label(g.explore.room!.title))
    plaque.position.set(-0.48, 0.564, -1.162)
    cabin.add(plaque)
    const main = new T.PointLight(0xffe1ad, 24, 12, 1.65)
    main.position.set(0.42, 3.84, 1.31)
    fire.position.set(0.17, 1.33, -4.31)
    const rim = new T.DirectionalLight(0xffedce, 1.15)
    rim.position.set(2, 5, 3)
    cabin.add(new T.HemisphereLight(0xffede4, 0xc7aabd, 1.35), main, rim, fire)
  }
  return () => {
    cabin.visible = !!g.explore.room
    if (cabin.visible) {
      if (!hidden.size)
        root.children.forEach((o) => {
          if (o !== cabin) {
            hidden.set(o, o.visible)
            o.visible = false
          }
        })
      if (loaded !== g.explore.room!.key) setup()
      fire.intensity = g.explore.fire ? 9 + 1.8 * s(g.time * 8) : 0
      moving.forEach(({ mesh, parts }) => {
        parts.forEach((p, j) => place(mesh, p, j))
        mesh.instanceMatrix.needsUpdate = true
      })
      return true
    }
    if (hidden.size) {
      hidden.forEach((f, o) => (o.visible = f))
      hidden.clear()
    }
    walls.visible = g.mode === 'globe'
    markers.visible = g.mode === 'walk' && !g.visit.active && !g.round
    if (markers.visible) {
      batches.forEach((m) => (m.count = 0))
      routeMarkers(g, (x, y, z, r, tone, shape, yaw = 0) => {
        const mesh = batches[shape],
          i = mesh.count++
        stamp.position.set(x, y, z)
        stamp.scale.setScalar(r)
        stamp.rotation.set(shape === 2 ? -Math.PI / 2 : 0, yaw, 0)
        stamp.updateMatrix()
        mesh.setMatrixAt(i, stamp.matrix)
        mesh.setColorAt(i, color.setHex(tone).multiplyScalar(tone === 0x615a62 ? 0.6 : 1.66))
      })
      batches.forEach((m) => {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      })
    }
    return false
  }
}
