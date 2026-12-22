import * as T from 'three'
import { smooth } from './layout.ts'
import { baubleColors, hooks, fromLens } from './hands.ts'
import { ribbonColors } from './eve.ts'
import { paints } from './excursions.ts'
import { props } from './playfield.ts'
import type { Game } from './game.ts'
import type { Round, Point } from './challenges.ts'

const brass = 0xf9b539,
  cream = 0xffedbc,
  mahogany = 0x732416,
  ink = 0x31101b,
  fern = 0x059755
const { sin, cos, PI } = Math
// Widths are relative to the short edge of the device. All tools are solid
// meshes in front of the lens. A second view of the same kit is baked for Canvas.
type Show = (name: string, at: Point, scale: number, tilt?: number, depth?: number) => void
export function heldTools(r: Round, show: Show) {
  const h = r.hands,
    t = r.g.time,
    p = h.cursor,
    loose = h.dock[0]
  if (!loose || !h.active || h.occupied) return
  if (r.id === 'factory') {
    show('shelf', [0.5, loose[1] + h.yUnit * 0.102], 0.975, 0, 1.32)
    if (r.phase < 2) return
    h.dock.forEach((pt, i) => {
      const picked = p && h.picked === i
      if (!picked || r.phase === 2) show((r.phase === 2 ? 'pot' : 'silk') + i, pt, 0.154, 0, 1.04)
      if (picked)
        show(
          (r.phase === 2 ? 'paint' : 'silk') + i,
          p,
          r.phase === 2 ? 0.244 : 0.181,
          r.phase === 2 ? -0.65 : -0.22,
          0.74,
        )
    })
  } else if (r.id === 'stable') {
    if (r.count === 1) {
      const munch = smooth((r.t - r.startTime) / 0.47)
      if (munch < 1 && !r.g.reduced) {
        const [x, y] = h.noses[r.g.kingdom.deer]
        show(
          'carrot',
          [x - 0.065 * h.xUnit * (1 - munch), y + 0.074 * h.yUnit * (1 - munch)],
          0.23 * (1 - munch),
          -0.62,
        )
      }
      if (p) show('brush', p, 0.173, 0.34 + 0.2 * sin(t * 9))
      return
    }
    if (r.count >= 3) show('clasp', h.buckle, 0.107, 0.09 * sin(t * 13))
    else
      show(
        r.count === 0 ? 'carrot' : 'clasp',
        p || loose,
        r.count === 0 ? 0.275 : 0.179,
        r.count === 0 ? -0.77 : 0.055 * sin(t * 3),
      )
  } else if (r.id === 'tree' && !r.done)
    show('bauble' + r.count, p || loose, 0.193, p ? 0 : 0.075 * sin(t * 2.78))
}
export function makeTools() {
  const make = props(),
    kit = new Map<string, T.Object3D>()
  const root = new T.Group()
  root.name = 'Objects in hand'
  const add = (name: string, brush: Parameters<typeof make>[1]) => {
    const model = make(root, brush)
    model.name = name
    kit.set(name, model)
    return model
  }
  add('carrot', (b) => {
    for (let i = 0; i < 14; i++) {
      const f = i / 14,
        r = 0.137 * (1 - 0.96 * f)
      b.ball(i % 3 === 1 ? 0xff5707 : 0xff7811, 0.044 * f * f, -0.214 + 0.72 * f, 0, r, 0.082 - 0.046 * f, r)
    }
    for (const side of [-1, 0, 1]) {
      b.ball(side === 0 ? fern : 0x67bf23, side * 0.072, -0.345, 0, 0.045, 0.177, 0.033, 0.52 * side)
      b.ball(0x74db33, side * 0.079, -0.354, 0.033, 0.009, 0.123, 0.017, 0.54 * side)
    }
  })
  add('brush', (b) => {
    for (let i = -3; i <= 3; i++) b.ball(cream, 0.11 * i, -0.118, 0, 0.062, 0.19, 0.157)
    b.ball(mahogany, 0, 0.056, 0, 0.48, 0.149, 0.23)
    b.ball(brass, 0, 0.097, 0, 0.477, 0.084, 0.236)
    b.ball(0x123c33, 0, 0.208, 0, 0.35, 0.184, 0.14)
    for (let i = -1; i <= 1; i++) b.ball(brass, 0.12 * i, 0.242, 0.14, 0.023)
  })
  add('clasp', (b) => {
    b.loop(brass, 0.128, 0.039)
    b.ball(0xd31730, 0, 0.125, 0, 0.071, 0.072, 0.092)
    for (const s of [-1, 1]) {
      b.ball(0xc3112a, 0.171 * s, 0.159, 0, 0.192, 0.115, 0.084, 0.36 * s)
      b.ball(0x0c7957, 0.163 * s, 0.049, 0.014, 0.085, 0.155, 0.069, s * 0.92)
    }
    b.ball(brass, 0, -0.122, 0, 0.285, 0.277, 0.281)
    b.stick(0xffd158, 0, -0.124, 0, 0.294, 0.049)
    b.ball(ink, 0, -0.273, 0.234, 0.044, 0.044, 0.028)
    b.ball(ink, 0, -0.331, 0.168, 0.016, 0.07, 0.053)
    b.ball(cream, -0.12, -0.022, 0.235, 0.046, 0.071, 0.023, -0.53)
  })
  paints.forEach((color, i) => {
    add('pot' + i, (b) => {
      b.stick(brass, 0, -0.338, 0, 0.373, 0.091)
      b.stick(color, 0, -0.039, 0, 0.35, 0.553)
      b.stick(brass, 0, 0.228, 0, 0.403, 0.102)
      b.stick(color, 0, 0.289, 0, 0.35, 0.026)
      b.ball(color, -0.157, 0.157, 0.352, 0.073, 0.192, 0.082)
      b.ball(color, 0.103, 0.189, 0.368, 0.054, 0.146, 0.063)
      b.ball(cream, -0.178, 0.156, 0.425, 0.017, 0.073, 0.008)
    }).geometry.rotateX(0.34)
    add('silk' + i, (b) => {
      b.stick(0xb5592c, 0, 0, 0, 0.14, 0.939)
      for (const s of [-1, 1]) b.stick(brass, 0, s * 0.298, 0, 0.414, 0.091)
      b.stick(ribbonColors[i], 0, 0, 0, 0.37, 0.523)
      for (const s of [-1, 1]) b.stick(cream, 0, s * 0.207, 0, 0.375, 0.028)
      b.ball(ribbonColors[i], 0.319, -0.119, 0.223, 0.109, 0.334, 0.038, 0.311)
      b.ball(cream, -0.122, 0.018, 0.348, 0.029, 0.149, 0.028)
    })
      .geometry.rotateX(0.244)
      .rotateZ(0.144)
    add('paint' + i, (b) => {
      b.stick(0xa6411b, 0, -0.171, 0, 0.062, 0.669)
      b.ball(mahogany, 0, -0.474, 0, 0.062)
      b.stick(brass, 0, 0.141, 0, 0.096, 0.171)
      b.ball(cream, 0, 0.292, 0, 0.116, 0.146, 0.082)
      b.ball(color, 0, 0.386, 0.022, 0.111, 0.096, 0.091)
    }).geometry.translate(0, -0.389, 0)
  })
  baubleColors.forEach((color, i) => {
    const piece = add('bauble' + i, (b) => {
      b.ball(color, 0, 0, 0, 0.389)
      b.stick(brass, 0, 0.395, 0, 0.12, 0.105)
      for (const s of [-1, 1]) {
        b.stick(brass, 0, s * 0.243, 0, 0.309, 0.032)
        b.stick(cream, 0, s * 0.209, 0, 0.332, 0.013)
      }
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6
        b.ball(brass, 0.066 * cos(a), 0.479 + 0.08 * sin(a), 0, 0.021)
      }
      b.ball(cream, -0.191, 0.168, 0.304, 0.041, 0.071, 0.013, -0.73)
    })
    const mat = piece.material.clone()
    mat.roughness = 0.28
    mat.metalness = 0.24
    piece.material = mat
  })
  const shelf = new T.Group()
  const rail = (y: number, d: number, w: number, h: number, t: number, col: number) => {
    const bar = new T.Mesh(
      new T.BoxGeometry(w, h, t),
      new T.MeshStandardMaterial({ color: col, roughness: 0.61, metalness: col === brass ? 0.32 : 0 }),
    )
    bar.position.set(0, y, d)
    shelf.add(bar)
  }
  rail(0, 0, 1, 0.102, 0.112, mahogany)
  rail(0.05, 0, 1.012, 0.014, 0.115, brass)
  rail(-0.046, 0, 1.008, 0.009, 0.115, brass)
  rail(0, 0.055, 0.986, 0.069, 0.013, 0x07443c)
  shelf.rotation.x = 0.22
  shelf.name = 'shelf'
  kit.set('shelf', shelf)
  root.add(shelf)
  return { root, kit }
}
export function handwork(root: T.Group, g: Game) {
  let palette: ReturnType<typeof makeTools> | undefined
  let placed: T.Object3D[] = []
  const keep = new T.Group()
  keep.name = 'Heirlooms on the grand spruce'
  root.add(keep)
  return (c: T.PerspectiveCamera) => {
    const r = g.round,
      h = r?.hands
    const atTree = r?.id === 'tree',
      saved = g.passport.data.wins.tree
    const decorating =
      atTree ||
      (!!saved &&
        g.mode === 'walk' &&
        !g.visit.active &&
        g.entry > 0.99 &&
        c.position.distanceToSquared(hooks[0]) < 150)
    const holding = !!h?.active && r?.id !== 'chimes'
    keep.visible = decorating
    if (palette) palette.root.visible = holding
    if (!holding && !decorating) return
    if (!palette) {
      palette = makeTools()
      root.add(palette.root)
      placed = hooks.map((p, i) => {
        const bauble = palette!.kit.get('bauble' + i)!.clone()
        bauble.position.copy(p)
        keep.add(bauble)
        return bauble
      })
    }
    const tray = palette
    tray.root.visible = holding
    if (decorating) {
      placed.forEach((obj, i) => {
        obj.visible = !atTree || i < r!.count
        const age = atTree && i === r!.count - 1 ? g.time - h!.sparkAt : 20
        obj.rotation.z = g.reduced ? 0 : 0.41 * sin(age * 10) * Math.exp(-age * 2.8)
        obj.position.x = hooks[i].x + 0.19 * sin(obj.rotation.z)
        obj.scale.setScalar(0.58 * (1 + 0.26 * Math.exp(-age * 6)))
      })
    }
    if (!holding || !r || !h) return
    tray.kit.forEach((mesh) => (mesh.visible = false))
    heldTools(r, (name, at, width, tilt = 0, depth = 0.84) => {
      const obj = tray.kit.get(name)!
      obj.visible = true
      obj.position.copy(fromLens(c, at, depth))
      obj.scale.setScalar(width * 2 * depth * Math.tan((c.fov * PI) / 360) * h.yUnit)
      obj.quaternion.copy(c.quaternion)
      if (name === 'shelf') obj.rotateX(0.23)
      if (tilt) obj.rotateZ(tilt)
    })
  }
}
