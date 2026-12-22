import * as T from 'three'
import { seed, V, clamp } from './layout.ts'
export const rgb = (x: number) => new T.Color(x)
export const solid = (color: number, roughness = 0.74, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
export function makeMap(kind: 'wood' | 'fabric' | 'brass' | 'snow', type: number) {
  const n = 128,
    data = new Uint8Array(n * n * 4),
    rnd = seed(741),
    value = new Float32Array(n * n)
  for (let i = 0; i < value.length; i++) {
    const x = i % n,
      y = Math.floor(i / n)
    const grain =
      kind === 'wood'
        ? Math.sin(y * 0.98 + Math.sin(x * 0.14726 + y * 0.2) + Math.sin(0.0491 * x) * 2)
        : kind === 'fabric'
          ? (x % 2) + (y % 2) - 1
          : 0
    value[i] = 0.42 * grain + (rnd() - 0.5) * (kind === 'brass' ? 0.64 : 1)
  }
  for (let i = 0; i < value.length; i++) {
    const d = value[i],
      u = value[(i + 1) % value.length] - d,
      v = value[(i + n) % value.length] - d
    for (let j = 0; j < 3; j++)
      data[4 * i + j] =
        type === 0
          ? clamp(206 + 56 * d, 0, 255)
          : type === 1
            ? [128 + 51 * u, 128 + 51 * v, 249][j]
            : clamp(190 + d * 69, 0, 255)
    data[4 * i + 3] = 255
  }
  const tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  tex.repeat.set(kind === 'wood' ? 2 : 4, kind === 'wood' ? 2 : 4)
  if (!type) tex.colorSpace = T.SRGBColorSpace
  return tex
}
export function materials() {
  const textured = (k: Parameters<typeof makeMap>[0], color: number, roughness: number, metalness = 0) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      map: makeMap(k, 0),
      normalMap: makeMap(k, 1),
      normalScale: new T.Vector2(0.45, 0.45),
      roughnessMap: makeMap(k, 2),
    })
  const wood = textured('wood', 0xb56b3d, 0.92),
    snow = textured('snow', 0xffffff, 0.94),
    brass = textured('brass', 0xffc368, 0.42, 0.52),
    velvet = textured('fabric', 0xea2038, 0.96)
  snow.emissive.setHex(0x182944)
  brass.emissive.setHex(0x572303)
  const fir = solid(0x144139),
    green = solid(0x21705b),
    dark = solid(0x152433, 0.5, 0.3),
    ice = new T.MeshPhysicalMaterial({
      color: 0x89ebff,
      roughness: 0.26,
      metalness: 0.12,
      thickness: 1.2,
      transmission: 0.3,
      ior: 1.32,
      transparent: true,
      opacity: 0.91,
      emissive: 0x085577,
    })
  const honey = new T.MeshBasicMaterial({ color: new T.Color(3, 1.25, 0.25) })
  return { wood, snow, brass, velvet, fir, green, dark, ice, honey }
}
export function mesh(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  m: T.Material,
  p: T.Vector3,
  s = T.Object3D.DEFAULT_UP.clone().set(1, 1, 1),
) {
  const o = new T.Mesh(geo, m)
  o.position.copy(p)
  o.scale.copy(s)
  parent.add(o)
  return o
}
export function group(parent: T.Object3D, p = V()) {
  const o = new T.Group()
  o.position.copy(p)
  parent.add(o)
  return o
}
export function kit(root: T.Group) {
  const geometry = {
    box: new T.BoxGeometry(),
    cone: new T.ConeGeometry(1, 1, 9),
    ball: new T.SphereGeometry(1, 9, 6),
    cone4: new T.ConeGeometry(1, 1, 4),
    rod: new T.CylinderGeometry(1, 1, 1, 9),
    gem: new T.IcosahedronGeometry(1, 0),
    band: new T.TorusGeometry(1, 0.06, 6, 20),
  }
  type Name = keyof typeof geometry
  const bags = new Map<string, { m: T.Material; geo: T.BufferGeometry; a: T.Matrix4[]; cs: number[] }>()
  const node = new T.Object3D()
  function put(
    k: Name,
    m: T.Material,
    p: T.Vector3,
    s: T.Vector3,
    rot?: T.Quaternion | T.Euler,
    c = 0xffffff,
  ) {
    const id = k + m.uuid
    if (!bags.has(id)) bags.set(id, { m, geo: geometry[k], a: [], cs: [] })
    const bag = bags.get(id)!
    node.position.copy(p)
    node.scale.copy(s)
    node.quaternion.identity()
    if (rot) rot instanceof T.Euler ? node.rotation.copy(rot) : node.quaternion.copy(rot)
    node.updateMatrix()
    bag.a.push(node.matrix.clone())
    bag.cs.push(c)
  }
  function beam(m: T.Material, a: T.Vector3, b: T.Vector3, r: number, k: Name = 'rod', c?: number) {
    const dir = b.clone().sub(a),
      s = V(r, dir.length(), r)
    put(
      k,
      m,
      a.clone().lerp(b, 0.5),
      s,
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()),
      c,
    )
  }
  function end() {
    const made: T.InstancedMesh[] = []
    bags.forEach(({ m, geo, a, cs }) => {
      const o = new T.InstancedMesh(geo, m, a.length)
      a.forEach((mat, i) => {
        o.setMatrixAt(i, mat)
        o.setColorAt(i, rgb(cs[i]))
      })
      o.userData.scenery = geo !== geometry.cone4 && root.parent===null
      o.receiveShadow = true
      o.castShadow = a.length < 380 && m instanceof T.MeshStandardMaterial
      root.add(o)
      made.push(o)
    })
    return made
  }
  return { put, beam, end, geometry }
}
export type Kit = ReturnType<typeof kit>
export type Surfaces = ReturnType<typeof materials>
export function label(text: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 144
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#16252b'
  ctx.fillRect(0, 0, 768, 144)
  ctx.strokeStyle = '#e9b255'
  ctx.lineWidth = 6
  ctx.strokeRect(6, 6, 756, 132)
  ctx.font = 'bold 88px "Cormorant Garamond", Georgia, serif'
  ctx.fillStyle = '#ffeab5'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 384, 77, 682)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map })
}
export function softMap() {
  const a = new Uint8Array(128 * 128 * 4)
  for (let j = 0; j < 128 * 128; j++) {
    const r = Math.hypot((j % 128) - 63.5, Math.floor(j / 128) - 63.5) / 64
    a[4 * j] = a[4 * j + 1] = a[4 * j + 2] = 255
    a[4 * j + 3] = 255 * Math.pow(clamp(1 - r * r), 3)
  }
  const m = new T.DataTexture(a, 128, 128)
  m.needsUpdate = true
  m.magFilter = T.LinearFilter
  return m
}
