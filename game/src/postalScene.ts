import * as T from 'three'
import { V, seed, clamp } from './layout.ts'
import type { Game } from './game.ts'
import { site } from './kingdom.ts'
import { envelope } from './postArt.ts'
import { featured, printPhoto, type Photo } from './memories.ts'
import { letterPose, releaseAt } from './delivery.ts'
import { ease } from './opening.ts'

function plate(w = 1200, h = 780) {
  const sheet = document.createElement('canvas')
  sheet.width = w
  sheet.height = h
  const tex = new T.CanvasTexture(sheet)
  tex.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshBasicMaterial({
    map: tex,
    side: T.DoubleSide,
    alphaTest: 0.32,
    toneMapped: false,
    fog: false,
  })
  return { mat, tex, c: sheet.getContext('2d')! }
}
function photoFrame(parent: T.Group, x: number, y: number, z: number, w: number, h: number, circle = false) {
  const mount = new T.Group()
  parent.add(mount)
  mount.position.set(x, y, z)
  mount.visible = false
  const back = new T.Mesh(
    circle ? new T.CylinderGeometry(0.525, 0.525, 0.12, 48) : new T.BoxGeometry(1.115, 1.14, 0.105),
    new T.MeshStandardMaterial({ color: 0xf2b04b, metalness: 0.28, roughness: 0.39 }),
  )
  if (circle) back.rotation.x = Math.PI / 2
  const pic = plate(512, circle ? 512 : 384),
    frame = new T.Mesh(circle ? new T.CircleGeometry(0.47, 56) : new T.PlaneGeometry(0.964, 0.962), pic.mat)
  frame.position.z = 0.065
  mount.add(back, frame)
  if (circle) {
    const bail = new T.Mesh(new T.TorusGeometry(0.087, 0.028, 8, 19), back.material)
    bail.position.y = 0.582
    mount.add(bail)
    const tie = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.625, 6), back.material)
    tie.position.y = 0.959
    mount.add(tie)
  } else {
    const mat = new T.Mesh(
      new T.BoxGeometry(1.029, 1.036, 0.012),
      new T.MeshBasicMaterial({ color: 0xffefca }),
    )
    mat.position.z = 0.054
    mount.add(mat)
  }
  mount.scale.set(w, h, w)
  let last: Photo | undefined
  return {
    mount,
    show(p?: Photo) {
      if (last === p) return
      last = p
      mount.visible = false
      if (!p || typeof Image === 'undefined') return
      const im = new Image()
      im.onload = () => {
        if (last !== p) return
        printPhoto(pic.c, im, p, 0, 0, 512, circle ? 512 : 384)
        pic.tex.needsUpdate = true
        mount.visible = true
      }
      im.src = p.src
    },
  }
}
export function postalScene(root: T.Group, g: Game) {
  const cottage = new T.Group(),
    place = site('cottage')
  cottage.position.copy(place.point())
  cottage.rotation.y = place.angle
  root.add(cottage)
  const mantle = photoFrame(cottage, -0.12, 2.22, -0.537, 0.824, 0.616),
    desk = photoFrame(cottage, 0.66, 0.96, 1.461, 0.472, 0.349)
  const left = photoFrame(cottage, -1.56, 1.89, -0.98, 0.65, 0.49),
    right = photoFrame(cottage, 1.5, 2.09, -0.97, 0.68, 0.51)
  const tree = photoFrame(root, 0.792, 3.564, 0.896, 0.936, 0.936, true)
  desk.mount.rotation.y = -0.28
  desk.mount.rotation.x = -0.114
  const rig = new T.Group(),
    pac = new T.Group(),
    fold = new T.Group()
  rig.name = 'The last delivery'
  root.add(rig)
  rig.add(pac)
  pac.add(fold)
  const back = plate(),
    flap = plate(),
    seal = plate(600, 390),
    lining = plate(600, 390)
  const leaf = new T.Mesh(new T.PlaneGeometry(1, 0.65), back.mat)
  const lip = new T.Mesh(new T.PlaneGeometry(1, 0.395), flap.mat)
  const stamp = new T.Mesh(new T.PlaneGeometry(0.292, 0.19), seal.mat)
  fold.position.set(0, 0.324, 0.003)
  lip.position.y = -0.1975
  stamp.position.set(0, -0.047, 0.016)
  stamp.scale.setScalar(1)
  pac.add(leaf, stamp)
  fold.add(lip)
  const lipSkirt = new T.Mesh(
    new T.BoxGeometry(0.992, 0.639, 0.012),
    new T.MeshBasicMaterial({ color: 0x6a1630 }),
  )
  lipSkirt.position.z = -0.008
  pac.add(lipSkirt)
  const ribbon = new T.Mesh(
    new T.BoxGeometry(0.033, 0.653, 0.018),
    new T.MeshStandardMaterial({ color: 0xefbd4e, metalness: 0.32, roughness: 0.58 }),
  )
  ribbon.position.x = -0.39
  pac.add(ribbon)
  const sphere = new T.SphereGeometry(1, 17, 13)
  const wool = new T.MeshStandardMaterial({ color: 0x9c112b, emissive: 0x420611, roughness: 0.87 })
  const rib = new T.MeshStandardMaterial({ color: 0x640c20, emissive: 0x33030a })
  const white = new T.MeshStandardMaterial({ color: 0xffedc6, emissive: 0x533822, roughness: 0.94 })
  const fur = new T.MeshStandardMaterial({ color: 0x13302a, emissive: 0x04100a })
  const mitts = [-1, 1].map((s) => {
    const grp = new T.Group()
    rig.add(grp)
    function add(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) {
      const n = new T.Mesh(sphere, mat)
      n.position.set(x * s, y, z)
      n.scale.set(w, h, d)
      n.rotation.z = r * s
      grp.add(n)
      return n
    }
    add(fur, 0.077, -0.532, -0.06, 0.136, 0.478, 0.101, 0.176)
    add(wool, -0.007, -0.05, -0.059, 0.113, 0.191, 0.094, 0.15)
    add(rib, 0, -0.109, -0.051, 0.116, 0.061, 0.091, 0.15)
    add(white, 0.017, -0.186, -0.073, 0.144, 0.069, 0.118, 0.156)
    for (let j = -2; j <= 2; j++)
      add(white, 0.014 + j * 0.045, -0.186 + j * 0.009, 0.008, 0.044, 0.058, 0.043)
    const thumb = add(wool, -0.06, 0.001, 0.051, 0.05, 0.115, 0.041, 0.482)
    const bead = add(white, -0.065, 0.021, 0.09, 0.0065, 0.0065, 0.004)
    return { s, grp, thumb, bead }
  })
  const rnd = seed(45)
  const trail = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: new T.Color(4, 2.17, 0.53), fog: false }),
    125,
  )
  const dust = Array.from({ length: trail.count }, () => [rnd(), rnd(), rnd()])
  const dot = new T.Object3D()
  trail.frustumCulled = false
  rig.add(trail)
  let version = ''
  return (cam: T.PerspectiveCamera) => {
    const p = featured(g.wish)
    mantle.show(featured(g.wish, true))
    desk.show(p)
    left.show(g.wish.photos?.[1])
    right.show(g.wish.photos?.[2])
    tree.show(g.kingdom.fragments.has('Love') || g.fx.lit || g.passport.data.wins.cottage ? p : undefined)
    tree.mount.rotation.set(0.03, 0.16 * Math.sin(g.time * 1.35), 0.046 * Math.cos(g.time))
    const t = g.delivery.time
    rig.visible = g.delivering && t >= releaseAt && t < 20.79
    if (!rig.visible) return
    const tag = [g.wish.to, g.wish.paper, g.wish.lang].join('§')
    if (tag !== version) {
      version = tag
      envelope(back.c, g.wish, 'back')
      envelope(flap.c, g.wish, 'flap')
      lining.c.setTransform(0.5, 0, 0, 0.5, 0, 0)
      envelope(lining.c, g.wish, 'lining')
      lining.tex.needsUpdate = true
      seal.c.setTransform(0.5, 0, 0, 0.5, 0, 0)
      envelope(seal.c, g.wish, 'wax')
      back.tex.needsUpdate = flap.tex.needsUpdate = seal.tex.needsUpdate = true
    }
    const f = letterPose(t, cam.aspect)
    // Move from the sleigh's release point into the hand space of this lens.
    const dist = 1 + 9 * (1 - ease(t, releaseAt, 5.42))
    const h = 2 * dist * Math.tan((cam.fov * Math.PI) / 360)
    rig.position
      .set(h * f.x, -h * f.y, -dist)
      .applyQuaternion(cam.quaternion)
      .add(cam.position)
    rig.quaternion.copy(cam.quaternion)
    rig.rotateZ(f.roll)
    rig.rotateX(f.pitch)
    rig.scale.setScalar(f.scale * h)
    pac.rotation.y = f.turn
    lip.material = f.open > 0.5 ? lining.mat : flap.mat
    lip.rotation.y = 0
    fold.rotation.x = -f.open * Math.PI * 0.914
    stamp.scale.setScalar(Math.max(0.00001, f.seal))
    stamp.position.z = 0.016 + 0.151 * (1 - f.seal)
    ribbon.position.x = -0.39 - 0.14 * (1 - f.seal)
    ribbon.scale.x = f.seal
    for (const { grp, s, thumb, bead } of mitts) {
      grp.visible = f.hands > 0
      const pull = s === 1 ? ease(t, 16.5, 17.34) * (1 - ease(t, 17.48, 18.41)) : 0
      grp.position.set(
        s * (0.487 + 0.172 * (1 - f.hands) - 0.409 * pull),
        -0.156 - 1.26 * (1 - f.hands) + 0.105 * pull,
        0.097 * pull,
      )
      grp.rotation.z = s * (0.17 + 0.058 * Math.sin(t * 1.32) - 0.37 * pull)
      thumb.rotation.z = s * (0.462 + pull * 0.427)
      bead.position.y = 0.021 + 0.003 * Math.sin(t)
    }
    trail.count = 0
    const tail = 1 - ease(t, 6.1, 7.47),
      pulse = ease(t, 16.79, 17.46) * (1 - ease(t, 17.66, 19))
    dust.forEach(([x, y, z]) => {
      const u = (t * 0.78 + x) % 1,
        a = y * 6.283 + t * 2.5
      const size = (tail * 0.024 + pulse * 0.012) * Math.sin(u * Math.PI) * z
      if (size < 0.0005) return
      const rad = tail * (0.4 + u * 0.938) + pulse * u * 0.785
      dot.position.set(Math.cos(a) * rad, Math.sin(a) * rad + u * tail * 2.91 - 0.05, 0.043 + z * 0.09)
      dot.scale.set(size, size * 2.4, size)
      dot.updateMatrix()
      trail.setMatrixAt(trail.count++, dot.matrix)
    })
    trail.instanceMatrix.needsUpdate = true
  }
}
