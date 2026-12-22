import * as T from 'three'

type Place = { x: number; z: number; yaw: number; kind: string }
type Rect = [number, number, number, number]
const pi = Math.PI
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const branches = [-1, 1]
const faceAngles = [0, pi / 2, pi, -pi / 2]
const signName = (kind: string) =>
  (({ bakery: 'The Bakery', toys: 'Toymaker', cocoa: 'Hot Cocoa' }) as Record<string, string>)[kind] ?? kind

// All hand-painted shopfronts, old enamel signs, garlands and clock dials share one atlas.
function shopAtlas(places: Place[]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')!
  const areas: Record<string, Rect> = {}
  let col = 0,
    row = 0,
    seed = 4081
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tile = (name: string, width: number, draw: () => void) => {
    if (areas[name]) return
    if (col + width > 8) {
      row++
      col = 0
    }
    const x = 256 * col + 5,
      y = 256 * row + 5,
      w = width * 256 - 10,
      h = 246
    if (row >= 8) {
      areas[name] = areas.door
      return
    }
    areas[name] = [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048]
    c.save()
    c.translate(x, y)
    c.scale(w / (width * 256), h / 256)
    c.beginPath()
    c.rect(0, 0, width * 256, 256)
    c.clip()
    draw()
    c.restore()
    col += width
  }
  const rect = (x: number, y: number, w: number, h: number, s: string | CanvasGradient) => {
    c.fillStyle = s
    c.fillRect(x, y, w, h)
  }
  const dot = (x: number, y: number, r: number, s: string, ry = r) => {
    c.beginPath()
    c.ellipse(x, y, r, ry, 0, 0, 2 * pi)
    c.fillStyle = s
    c.fill()
  }
  const line = (s: string, lw: number, ...xy: number[]) => {
    c.strokeStyle = s
    c.lineWidth = lw
    c.beginPath()
    c.moveTo(xy[0], xy[1])
    for (let j = 2; j < xy.length; j += 2) c.lineTo(xy[j], xy[j + 1])
    c.stroke()
  }
  function halo(x: number, y: number, r: number, s: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, s)
    g.addColorStop(1, 'rgba(255,138,27,0)')
    rect(x - r, y - r, r * 2, r * 2, g)
  }
  function star(x: number, y: number, r: number, s: string) {
    c.save()
    c.translate(x, y)
    for (let j = 0; j < 6; j++) {
      c.rotate(pi / 3)
      for (let k of branches) line(s, Math.max(1, r * 0.047), 0, -r, 0, -0.42 * r, 0.25 * r * k, -0.65 * r)
      line(s, Math.max(1, r * 0.052), 0, 0, 0, -r)
    }
    dot(0, 0, 0.13 * r, s)
    c.restore()
  }
  function frost() {
    for (let i = 0; i < 850; i++) {
      const x = rnd() * 256,
        y = rnd() ** 4 * (21 + 13 * Math.sin(x * 0.24))
      c.globalAlpha = 0.18 + rnd() * 0.45
      if (i % 3 === 0) dot(x, i % 2 ? 256 - y : y, 0.7 + 1.7 * rnd(), '#ffe3bd')
      else dot(i % 2 ? y : 256 - y, x, 1 + 1.2 * rnd(), '#fbead9')
    }
    c.globalAlpha = 1
    for (let i = 0; i < 13; i++)
      star(i % 2 ? rnd() * 13 : 256 - rnd() * 15, rnd() * 256, 5 + rnd() * 8, '#ffebcc99')
    line('#fffede25', 16, 19, 131, 120, 0)
    line('#ffe5b02e', 5, 20, 151, 135, 0)
  }
  const green = '#15453b',
    crimson = '#a42c26',
    gold = '#fbc871'
  for (let k = 0; k < 8; k++)
    tile('pane' + k, 1, () => {
      // Interiors painted in depth. Projecting mullions and sills are true geometry.
      const g = c.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, k === 7 ? '#341b24' : '#76352b')
      g.addColorStop(0.24, k === 7 ? '#8d4941' : '#e27324')
      g.addColorStop(0.64, k === 7 ? '#f19850' : '#ffcf6d')
      g.addColorStop(1, '#902e1b')
      rect(0, 0, 256, 256, g)
      line('#51201b', 10, 0, 15, 42, 44, 220, 44, 256, 15)
      for (const x of [46, 213]) rect(x, 39, 5, 145, '#83401f')
      halo(128, 116, 134, k === 7 ? '#ffac62' : '#fff8bb')
      if (k === 2 || k === 3 || k === 6 || k === 7) {
        for (const s of branches) {
          c.save()
          c.translate(128 + s * 128, 0)
          c.scale(-s, 1)
          c.beginPath()
          c.moveTo(0, 0)
          c.lineTo(102, 0)
          c.bezierCurveTo(97, 70, 61, 95, 32, 128)
          c.lineTo(51, 256)
          c.lineTo(0, 256)
          c.closePath()
          c.fillStyle = k === 3 ? green : '#982e2c'
          c.fill()
          c.strokeStyle = '#ffd372'
          c.lineWidth = 4
          c.stroke()
          for (let i = 0; i < 5; i++) line('#38182d6b', 4, 10 + i * 18, 0, 8 + 5 * i, 127, 7 + 9 * i, 256)
          line(gold, 9, 0, 126, 36, 138)
          dot(34, 141, 6, gold)
          c.restore()
        }
        // Brass pendant lantern
        line('#5b2624', 3, 128, 0, 128, 51)
        halo(128, 69, 64, '#fff7a8')
        dot(128, 69, 12, '#fff6ae', 20)
        rect(112, 46, 32, 7, '#704527')
        rect(115, 85, 26, 5, '#bc7628')
        if (k === 3) {
          for (let i = 0; i < 4; i++) {
            c.beginPath()
            c.moveTo(124, 77 + i * 22)
            c.lineTo(97 - 9 * i, 147 + i * 20)
            c.lineTo(151 + 9 * i, 147 + i * 20)
            c.closePath()
            c.fillStyle = '#185042'
            c.fill()
          }
          for (let i = 0; i < 49; i++) {
            const y = 119 + rnd() * 80,
              x = 124 + (rnd() - 0.5) * (y - 70) * 0.83
            dot(x, y, 2 + rnd() * 3, ['#ffbc48', '#fff5b7', '#cb3d30'][i % 3])
          }
          star(124, 90, 14, '#fffcd2')
        }
      } else {
        for (let l = 0; l < 2; l++) {
          const y = 122 + l * 80
          rect(0, y, 256, 9, '#6b2b1a')
          rect(0, y, 256, 3, '#fcc170')
          for (let j = 0; j < 6; j++) {
            const x = 27 + 40 * j
            if (k === 0) {
              dot(x, y - 4, 20, '#612c17', 4)
              dot(x, y - 13, 19, '#af4a18', 12)
              dot(x, y - 17, 17, '#ffb83e', 9)
              for (let m = 0; m < 3; m++) line('#ffe38c', 3, x - 10 + m * 8, y - 22, x - 6 + m * 8, y - 16)
            } else if (k === 1) {
              const mh = rnd() * 19 + 18
              rect(x - 16, y - mh, 32, mh, [green, crimson, '#29455b'][j % 3])
              rect(x - 3, y - mh, 6, mh, gold)
              rect(x - 18, y - mh, 36, 7, gold)
              dot(x - 5, y - mh - 5, 5, crimson)
              dot(x + 5, y - mh - 5, 5, crimson)
            } else if (k === 4) {
              for (let i = 0; i < 4; i++) {
                const bh = 28 + rnd() * 28
                rect(x - 19 + i * 10, y - bh, 9, bh, [green, crimson, '#a15b2e', '#18384e'][(i + j + l) % 4])
                rect(x - 19 + i * 10, y - 6, 9, 2, gold)
                rect(x - 19 + i * 10, y - bh + 4, 9, 2, gold)
              }
            } else {
              const ch = 22 + rnd() * 23
              rect(x - 9, y - ch, 18, ch, '#f7cb85')
              rect(x - 9, y - ch, 6, ch, '#ca8146')
              halo(x, y - ch - 8, 30, '#ffca51')
              dot(x, y - ch - 7, 3.8, '#fffbc7', 8)
            }
          }
        }
      }
      for (let i = 0; i < 15; i++) {
        const x = i * 18 + 2,
          y = 14 + 18 * Math.sin((i * pi) / 14)
        halo(x, y, 15, '#ffb531')
        dot(x, y, 3, '#fffbd4')
      }
      line('#66251f', 7, 0, 229, 256, 229)
      const glaze = c.createLinearGradient(0, 0, 256, 0)
      for (const [p, col] of [
        [0, '#180d1d8f'],
        [0.15, '#e1782f00'],
        [0.85, '#e1782f00'],
        [1, '#180d1d8f'],
      ] as const)
        glaze.addColorStop(p, col)
      rect(0, 0, 256, 256, glaze)
      frost()
    })
  tile('hearth', 1, () => {
    rect(0, 0, 256, 256, '#36161e')
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 6; j++) {
        rect(-20 + 49 * j + (i % 2) * 23, 4 + 33 * i, 46, 29, i % 2 ? '#823224' : '#6e2b29')
      }
    halo(127, 193, 176, '#ff892b')
    dot(128, 165, 101, '#311217', 118)
    rect(27, 166, 202, 90, '#311217')
    halo(126, 217, 149, '#ff9b2a')
    for (let j = 0; j < 23; j++) {
      const x = 58 + rnd() * 138,
        y = 218,
        h = (0.4 + rnd() * 0.8) * (130 - Math.abs(x - 128))
      c.fillStyle = ['#ef3d0c', '#ff7215', '#ffbf41', '#fff6a0'][j % 4]
      c.beginPath()
      c.moveTo(x - 26, y)
      c.quadraticCurveTo(x - 10, y - h * 0.5, x + 5, y - h)
      c.quadraticCurveTo(x + 14, y - h * 0.23, x + 24, y)
      c.fill()
    }
    for (let j = 0; j < 4; j++) line('#541e14', 12, 40, 201 + 15 * j, 225, 228 - j * 12)
    halo(126, 191, 110, '#ffbb3d')
    for (let i = 0; i < 40; i++) dot(55 + 148 * rnd(), 215 - rnd() * 132, 1 + 1.5 * rnd(), '#fff3aa')
  })
  tile('door', 1, () => {
    rect(0, 0, 256, 256, '#173e3a')
    for (let j = 0; j < 10; j++) {
      rect(5 + j * 25, 0, 2, 256, '#0c2627')
      for (let k = 0; k < 5; k++) rect(7 + j * 25 + rnd() * 20, rnd() * 256, 1, 40, '#efd68623')
    }
    for (let i = 0; i < 2; i++) {
      c.strokeStyle = '#8a6939'
      c.lineWidth = 3
      c.strokeRect(20 + i * 114, 157, 100, 82)
      c.strokeStyle = '#0b251f'
      c.strokeRect(24 + i * 114, 161, 92, 74)
    }
    dot(128, 84, 107, '#623a27', 62)
    dot(128, 84, 98, '#d49a46', 57)
    dot(128, 84, 93, '#ffbd4d', 55)
    halo(128, 86, 70, '#fff5ac')
    for (const x of [92, 164]) line('#482517', 7, x, 32, x, 137)
    line('#482517', 6, 34, 83, 222, 83)
    star(128, 83, 27, '#fff4c5')
    for (let j = 0; j < 2; j++) {
      rect(0, 15 + j * 131, 62, 5, '#e7b16d')
      dot(62, 18 + j * 131, 8, '#b9814e', 4)
    }
    dot(223, 155, 15, '#74442a', 10)
    dot(220, 153, 11, '#f5c980', 7)
  })
  tile('clock', 1, () => {
    dot(128, 128, 126, '#5c321d')
    dot(128, 128, 121, '#e6ae5c')
    dot(128, 128, 115, '#432924')
    dot(128, 128, 109, '#ffc66d')
    halo(128, 128, 140, '#fff6ca')
    const roman = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    c.save()
    c.translate(128, 128)
    c.font = 'bold 23px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 60; i++) {
      const angle = (i * 2 * pi) / 60
      c.fillStyle = '#47261d'
      if (i % 5 === 0) c.fillText(roman[i / 5], Math.sin(angle) * 82, -Math.cos(angle) * 82)
      c.save()
      c.rotate(angle)
      line('#4b2721', i % 5 ? 1.3 : 3, 0, -105, 0, i % 5 ? -101 : -96)
      c.restore()
    }
    c.restore()
    star(128, 128, 58, '#ba7439')
  })
  tile('wreath', 1, () => {
    for (let j = 0; j < 130; j++) {
      c.save()
      c.translate(128, 128)
      c.rotate((2 * pi * j) / 130)
      c.translate(0, -89)
      for (let s of branches) {
        for (let l = 0; l < 6; l++)
          line(
            ['#1c4936', '#1c5f42', '#327052', '#699050', '#132f29'][Math.floor(5 * rnd())],
            2 + rnd() * 3,
            0,
            0,
            20 + rnd() * 34,
            (l * 4 + rnd() * 8) * s,
          )
      }
      c.restore()
    }
    for (let i = 0; i < 21; i++) {
      const a = (i * 2 * pi) / 21,
        r = i % 2 ? 77 : 96
      const x = 128 + Math.cos(a) * r,
        y = 128 + Math.sin(a) * r
      dot(x, y, i % 3 ? 7 : 10, i % 3 ? '#ce2a2e' : '#ffc248')
      dot(x - 2, y - 3, 2.4, '#fff2ce')
    }
    for (let s of branches) {
      line('#b51d2b', 22, 128, 39, 128 + s * 29, 93)
      dot(128 + 23 * s, 39, 26, '#e33438', 19)
      dot(128 + 26 * s, 46, 18, '#891322', 9)
    }
    dot(128, 40, 13, '#fa4950')
  })
  tile('bough', 4, () => {
    const sag = (x: number) => 37 + 140 * (1 - (x / 512 - 1) ** 2)
    for (let i = 0; i < 180; i++) {
      const x = i * 5.8,
        y = sag(x)
      for (let j = 0; j < 17; j++) {
        const dir = i > 88 ? -1 : 1
        line(
          ['#133426', '#103725', '#235235', '#346845', '#3e744c'][Math.floor(rnd() * 5)],
          2 + rnd() * 5,
          x,
          y,
          x + dir * (12 + rnd() * 46),
          y - 38 + rnd() * 85,
        )
      }
      if (i % 4 === 1) dot(x, y - 30, 16, '#d6e5ee', 7 + rnd() * 7)
      if (i % 7 === 2) {
        dot(x, y + 18, 10, i % 2 ? '#de3525' : '#ffba46')
        dot(x - 2, y + 14, 3, '#fff1b3')
        line('#997041', 2, x, y + 26, x, y + 51)
        dot(x, y + 50, 7, '#fbc862')
      }
    }
    for (let x = 11; x < 1024; x += 17) dot(x, sag(x) - 31, 11, '#dae9ef', 5 + rnd() * 4)
  })
  tile('rosette', 1, () => {
    star(128, 128, 122, '#f3d49b')
  })
  for (const kind of ['bakery', 'toys', 'cocoa'])
    tile('badge' + kind, 1, () => {
      const ink = kind === 'toys' ? '#8c2928' : kind === 'bakery' ? '#124a45' : '#59272b'
      dot(128, 128, 127, '#ffdc90')
      dot(128, 128, 121, '#8e522e')
      dot(128, 128, 118, ink)
      dot(128, 128, 108, gold)
      dot(128, 128, 106, ink)
      for (let i = 0; i < 32; i++)
        dot(128 + 99 * Math.sin((i * pi) / 16), 128 + 99 * Math.cos((i * pi) / 16), 1.8, gold)
      c.lineCap = 'round'
      c.lineJoin = 'round'
      if (kind === 'bakery') {
        // A baker's twisted pretzel on enamel.
        for (const [color, width] of [
          ['#bc702e', 29],
          ['#ffcf71', 21],
        ] as const) {
          c.strokeStyle = color
          c.lineWidth = width
          c.beginPath()
          c.moveTo(174, 159)
          c.bezierCurveTo(104, 140, 110, 67, 76, 93)
          c.bezierCurveTo(32, 126, 88, 185, 145, 169)
          c.bezierCurveTo(196, 165, 213, 115, 180, 93)
          c.bezierCurveTo(147, 67, 148, 148, 81, 159)
          c.stroke()
        }
        for (const [x, y] of [
          [109, 118],
          [75, 94],
          [96, 163],
          [119, 168],
          [181, 149],
          [145, 121],
          [185, 99],
          [129, 139],
        ])
          dot(x, y, 3, '#fff1b9')
      } else if (kind === 'toys') {
        rect(68, 108, 120, 71, gold)
        rect(61, 97, 134, 20, '#ffeeac')
        rect(119, 96, 18, 83, ink)
        dot(104, 81, 25, '#ffeeac', 17)
        dot(152, 81, 25, '#ffeeac', 17)
        dot(104, 81, 14, ink, 8)
        dot(152, 81, 14, ink, 8)
        dot(128, 90, 10, gold)
        for (let x of [95, 161]) star(x, 145, 17, ink)
      } else {
        dot(169, 136, 28, gold)
        dot(169, 136, 18, ink)
        dot(119, 132, 50, '#ffe7a4', 45)
        rect(69, 103, 100, 27, '#ffe7a4')
        dot(119, 103, 50, gold, 12)
        dot(119, 103, 42, ink, 8)
        line(gold, 7, 66, 180, 184, 180)
        for (let x of [97, 120, 143]) {
          c.beginPath()
          c.moveTo(x, 83)
          c.bezierCurveTo(x + 15, 73, x - 15, 62, x, 52)
          c.lineWidth = 5
          c.strokeStyle = gold
          c.stroke()
        }
        star(119, 141, 20, ink)
      }
      star(128, 207, 9, '#ffeab7')
    })
  const names = Array.from(new Set(places.map((p) => signName(p.kind))))
  names.forEach((name, k) =>
    tile('sign' + name, 2, () => {
      const ink = [green, '#7b2125', '#123043', '#5f2a26'][k % 4]
      const g = c.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, '#ecd29a')
      g.addColorStop(0.35, '#ffc76b')
      g.addColorStop(1, '#875327')
      rect(0, 0, 512, 256, g)
      rect(6, 9, 500, 238, ink)
      for (let i = 0; i < 400; i++) rect(rnd() * 512, rnd() * 256, 28 * rnd(), 1, '#ffde9422')
      c.strokeStyle = '#ffda8c'
      c.lineWidth = 2
      c.strokeRect(14, 20, 484, 216)
      for (let x of [14, 498])
        for (let y of [20, 236]) {
          dot(x, y, 9, gold, 13)
          dot(x, y, 4, ink, 6)
        }
      for (let s of branches) {
        const y = 128 + 78 * s
        line('#face82', 3, 82, y, 225, y)
        line('#face82', 3, 287, y, 430, y)
        star(256, y, 21, '#ffe5aa')
      }
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 87px "Cormorant Garamond",Georgia,serif'
      c.save()
      c.translate(256, 127)
      c.scale(1, 1.44)
      c.fillStyle = '#281421'
      c.fillText(name, 2, 5, 444)
      c.fillStyle = '#ffebb4'
      c.fillText(name, 0, 0, 444)
      c.restore()
    }),
  )
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const enamel = new T.MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.36 })
  return { areas, enamel }
}

export function createChalets(
  places: Place[],
  wood: T.MeshStandardMaterial,
  snow: T.Material,
  brass: T.Material,
) {
  const root = new T.Group()
  root.name = 'Guilds of the square'
  const bulbs: T.Vector3[] = [],
    chimneys: T.Vector3[] = []
  const atlas = shopAtlas(places)
  const cube = new T.BoxGeometry(1, 1, 1)
  const cylinder = new T.CylinderGeometry(1, 1, 1, 12)
  const ice = new T.ConeGeometry(1, 1, 6, 1, true).rotateX(pi)
  const spire = new T.ConeGeometry(1, 1, 4).rotateY(pi / 4)
  const gable = new T.BufferGeometry()
  gable.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5],
      3,
    ),
  )
  gable.setIndex([0, 1, 2, 3, 4, 5])
  gable.computeVertexNormals()
  const plaster = new T.MeshStandardMaterial({ roughness: 0.84 })
  const warm = new T.MeshBasicMaterial({ color: new T.Color(3.3, 1.48, 0.48) })
  const glaze = new T.MeshStandardMaterial({
    color: 0xc2f5ff,
    metalness: 0.25,
    roughness: 0.18,
    emissive: 0x274762,
  })
  const forge = new T.MeshStandardMaterial({ color: 0x322932, metalness: 0.57, roughness: 0.44 })
  const red = 0xa52f26,
    green = 0x145144,
    dark = 0x24161b
  const structs = new Map<
    string,
    { mesh: T.BufferGeometry; mat: T.Material; matrices: T.Matrix4[]; colors: T.Color[] }
  >()
  const allPos: number[] = [],
    uv: number[] = [],
    tint: number[] = [],
    tri: number[] = []
  const doorHinges: T.Group[] = [],
    fires: T.Mesh[] = [],
    handOrigins: T.Matrix4[] = []
  let frame = new T.Matrix4(),
    random = 326
  const rand = () => (random = (Math.imul(random, 1664525) + 1013904223) >>> 0) / 4294967296
  const orient = (x = 0, y = 0, z = 0, yaw = 0) => new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z)
  const world = (x: number, y: number, z: number) => v(x, y, z).applyMatrix4(frame)
  const light = (x: number, y: number, z: number) => bulbs.push(world(x, y, z))
  function add(
    mesh: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = 0xffffff,
    roll = 0,
    pitch = 0,
  ) {
    const key = mesh.id + '-' + mat.uuid
    if (!structs.has(key)) structs.set(key, { mesh, mat, matrices: [], colors: [] })
    const group = structs.get(key)!
    group.matrices.push(
      frame.clone().multiply(
        new T.Matrix4()
          .makeRotationFromEuler(new T.Euler(pitch, 0, roll))
          .scale(v(w, h, d))
          .setPosition(x, y, z),
      ),
    )
    group.colors.push(new T.Color(color))
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: T.Material = wood,
    color = 0xffffff,
    roll = 0,
    pitch = 0,
  ) {
    add(cube, mat, x, y, z, w, h, d, color, roll, pitch)
  }
  function post(x: number, y: number, z: number, r: number, h: number, mat: T.Material, col = 0xffffff) {
    add(cylinder, mat, x, y, z, r, h, r, col)
  }
  // Only the actual panes use flat artwork. Frames and eaves cast real shadows.
  const panes: number[] = []
  let house = 0
  const lit = { value: new Float32Array(places.length) },
    candles = { value: new Float32Array(places.length) },
    evening = { value: 0 },
    shimmer = { value: 0 }
  function panel(key: string, x: number, y: number, z: number, w: number, h: number, brightness = 1) {
    const [u0, v0, u1, v1] = atlas.areas[key]
    const offset = allPos.length / 3
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const point = world(x + sx * w * 0.5, y + sy * h * 0.5, z)
      allPos.push(point.x, point.y, point.z)
      uv.push(sx < 0 ? u0 : u1, sy < 0 ? v0 : v1)
      tint.push(brightness, brightness, brightness)
      panes.push((sx + 1) * 0.5, (sy + 1) * 0.5, key.startsWith('pane') ? house + 1 : 0, offset * 0.317)
    }
    tri.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  }
  function animatedPanel(key: string, w: number, h: number) {
    const geo = new T.PlaneGeometry(w, h)
    const [l, b, r, t] = atlas.areas[key]
    geo.setAttribute('uv', new T.Float32BufferAttribute([l, t, r, t, l, b, r, b], 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(new Array(12).fill(1.15), 3))
    return new T.Mesh(geo, atlas.enamel)
  }
  // Deliberately inset aperture behind the swinging door.
  function workingDoor() {
    const hinge = new T.Group()
    frame
      .clone()
      .multiply(orient(-1.56, 0, 3.015))
      .decompose(hinge.position, hinge.quaternion, hinge.scale)
    const mount = new T.Group()
    const leaf = new T.Mesh(cube, wood)
    leaf.scale.set(1.1, 2.2, 0.096)
    leaf.position.set(0.55, 1.105, 0)
    const face = animatedPanel('door', 1.1, 2.2)
    face.position.set(0.55, 1.105, 0.051)
    const knob = new T.Mesh(new T.SphereGeometry(0.065, 9, 7), brass)
    knob.position.set(0.95, 0.91, 0.09)
    mount.add(leaf, face, knob)
    hinge.add(mount)
    root.add(hinge)
    doorHinges.push(mount)
    box(-1, 1.2, 1.05, 2.6, 2.4, 0.11, plaster, 0xa14b26)
    for (let s of branches) box(-1 + s * 1.23, 1.15, 2, 0.1, 2.3, 2, plaster, 0x814429)
    box(-1, 0.02, 2.07, 2.6, 0.05, 2.16)
    box(-1, 2.19, 2.1, 2.5, 0.1, 2, plaster, 0xb85f25)
    panel('hearth', -1, 0.88, 1.115, 2.35, 1.7, 1.6)
    for (const x of [-1.38, -0.62]) light(x, 0.72, 1.28)
  }
  function casement(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    k: number,
    shutters = false,
    shop = false,
  ) {
    box(x, y, z + 0.039, w + 0.16, h + 0.17, 0.1)
    panel('pane' + k, x, y, z + 0.095, w, h, k === 7 ? 0.84 : shop ? 1.85 : 1.38)
    box(x, y + 0.12 * h, z + 0.119, w, 0.055, 0.045)
    if (w > 1.5) {
      for (let s of branches) box(x + w * 0.18 * s, y, z + 0.12, 0.058, h, 0.048)
    } else box(x, y, z + 0.12, 0.047, h, 0.05)
    box(x, y - h * 0.5 - 0.08, z + 0.102, w + 0.32, 0.135, 0.26)
    box(x, y - h * 0.5 - 0.005, z + 0.158, w + 0.29, 0.061, 0.195, snow)
    if (shutters)
      for (let s of branches) {
        const sx = x + (w * 0.5 + 0.22) * s
        const stain = k % 2 ? red : green
        box(sx, y, z + 0.047, 0.263, h + 0.06, 0.088, plaster, stain)
        for (let n of [-1, 1]) box(sx, y + 0.39 * h * n, z + 0.099, 0.255, 0.05, 0.033)
        panel('rosette', sx, y, z + 0.104, 0.207, 0.207, 0.91)
      }
  }
  function sconce(x: number, y: number, z: number) {
    box(x, y + 0.21, z + 0.136, 0.064, 0.072, 0.32, forge)
    post(x, y, z + 0.259, 0.094, 0.27, warm)
    for (let s of branches) {
      post(x, y + 0.167 * s, z + 0.259, 0.132, 0.071, brass)
      box(x + 0.076 * s, y, z + 0.303, 0.018, 0.28, 0.022, forge)
    }
    light(x, y, z + 0.339)
  }
  function caption(text: string, x: number, y: number, z: number, w: number, h: number) {
    box(x, y, z, w + 0.08, h + 0.08, 0.118)
    panel('sign' + text, x, y, z + 0.061, w, h, 1.29)
    box(x, y + h * 0.5 + 0.062, z, w + 0.167, 0.071, 0.163, snow)
    for (let s of branches) box(x + w * 0.39 * s, y + h * 0.5 + 0.115, z - 0.01, 0.025, 0.205, 0.035, brass)
  }
  function swag(x: number, y: number, z: number, w: number, h: number) {
    panel('bough', x, y, z, w, h)
    for (let i = 0; i <= 18; i++) {
      const u = i / 18
      light(x + (u - 0.5) * w, y + h * (0.322 - 2.09 * u * (1 - u)), z + 0.024)
    }
  }
  function icicles(x: number, y: number, z: number, width: number, count: number) {
    for (let i = 0; i < count; i++) {
      const h = 0.098 + rand() ** 2 * 0.327,
        r = 0.021 + rand() * 0.025
      add(ice, glaze, x + ((i + rand() * 0.61) / count - 0.5) * width, y - h * 0.49, z, r, h, r)
    }
  }
  function tradeSign(kind: string, x: number, y: number) {
    // A projecting double-sided enamel medallion reads even when the shop is edge-on.
    const wall = frame
    box(x, y, 3.81, 0.061, 0.069, 1.661, forge)
    box(x, y - 0.174, 3.35, 0.046, 0.052, 0.687, forge, 0xffffff, 0, -0.623)
    box(x, y - 0.112, 3.137, 0.155, 0.674, 0.084, forge)
    for (const s of branches) {
      box(x, y - 0.169, 4.032 + s * 0.263, 0.03, 0.32, 0.029, brass)
      post(x, y + 0.028, 4.032 + s * 0.263, 0.048, 0.077, brass)
    }
    const pendant = wall.clone().multiply(orient(x, y - 0.68, 4.032, pi / 2))
    frame = pendant
    add(cylinder, brass, 0, 0, 0, 0.504, 0.062, 0.504, 0xffffff, 0, pi / 2)
    panel('badge' + kind, 0, 0, 0.033, 0.993, 0.993, 1.225)
    frame = pendant.clone().multiply(orient(0, 0, 0, pi))
    panel('badge' + kind, 0, 0, 0.033, 0.993, 0.993, 1.225)
    frame = wall
    light(x, y - 0.082, 4.032)
  }
  function chimney(x: number, z: number, roofY: number) {
    const top = roofY + 1.28
    box(x, roofY - 0.09, z, 0.61, 2.52, 0.62, plaster, 0x955746)
    box(x, top - 0.204, z, 0.735, 0.173, 0.746, plaster, 0x6b413b)
    box(x, top - 0.075, z, 0.743, 0.1, 0.751, snow)
    post(x, top + 0.126, z, 0.196, 0.42, forge)
    post(x, top + 0.335, z, 0.222, 0.059, brass)
    chimneys.push(world(x, top + 0.36, z))
  }
  function chalet(p: Place, idx: number, cocoa: boolean) {
    const base = frame.clone()
    const bakery = p.kind === 'bakery',
      toys = p.kind === 'toys'
    const wall = [0xe0a363, 0x9c3e37, 0x3a7569, 0xc8824d, 0x485870, 0xbf7557, 0xdfc5a1, 0x956477, 0x9e6542][
      idx % 9
    ]
    const rise = cocoa ? 1.29 : 2.09 + rand() * 1.19
    const eave = cocoa ? 2.92 : 4.84 + rand() * 0.42,
      peak = eave + rise
    const sign = signName(p.kind)
    if (bakery || toys || cocoa) tradeSign(p.kind, toys ? 2.49 : -2.49, cocoa ? 3.47 : 3.83)
    if (cocoa) {
      box(0, 1.453, -0.82, 5.99, 2.9, 4.36)
      for (let s of branches) {
        box(s * 2.86, 1.433, 2.84, 0.205, 2.96, 0.196)
        box(s * 2.86, 2.531, 2.43, 0.147, 0.94, 0.15, wood, 0xffffff, 0, 0.82)
        box(s * 1.722, 0.484, 2.85, 2.367, 0.969, 0.849, plaster, 0x783831)
        box(s * 1.748, 1, 2.88, 2.48, 0.1, 0.94)
        box(s * 1.748, 0.91, 3.322, 2.456, 0.07, 0.049, brass)
        casement(s * 1.428, 1.7, 1.36, 1.89, 1.25, 5)
        swag(s * 1.721, 0.638, 3.298, 2.265, 0.458)
        sconce(s * 2.68, 2.03, 2.78)
      }
      // Copper boiler over a little iron firebox. The counter is split at the hearth.
      box(0, 0.516, 2.82, 1.02, 0.986, 0.908, forge)
      panel('hearth', 0, 0.52, 3.28, 0.834, 0.816, 2.15)
      for (let x = -2; x <= 2; x++) box(x * 0.152, 0.498, 3.302, 0.024, 0.761, 0.03, forge)
      for (let s of branches) box(0, 0.52 + s * 0.431, 3.286, 0.931, 0.048, 0.041, brass)
      post(0, 1.083, 2.882, 0.442, 0.155, brass)
      post(0, 1.35, 2.857, 0.344, 0.45, plaster, 0xb25c31)
      post(0, 1.572, 2.857, 0.36, 0.073, brass)
      post(0, 1.667, 2.857, 0.099, 0.137, brass)
      post(0, 2.875, 2.38, 0.12, 3.896, forge)
      post(0, 4.811, 2.38, 0.157, 0.081, brass)
      chimneys.push(world(0, 4.87, 2.38))
      for (let i = 0; i < 3; i++) {
        const x = 1.5 + i * 0.278
        post(x, 1.206, 3.04, 0.107, 0.314, plaster, [red, 0xffcf86, green][i])
        post(x, 1.376, 3.04, 0.107, 0.041, brass)
      }
      caption(sign, 0, 2.48, 3.26, 2.42, 0.595)
      const flame = animatedPanel('hearth', 0.78, 0.71)
      frame
        .clone()
        .multiply(orient(0, 0.501, 3.283))
        .decompose(flame.position, flame.quaternion, flame.scale)
      root.add(flame)
      fires.push(flame)
    } else {
      // Lower front is cut away at the bakery. There is a real little room behind the door.
      if (bakery) {
        box(-2.286, 1.133, 0, 1.426, 2.266, 6, plaster, wall)
        box(1.286, 1.133, 0, 3.426, 2.266, 6, plaster, wall)
        box(-1, 1.133, -1.014, 1.152, 2.266, 3.97, plaster, wall)
        box(0, (2.243 + eave) / 2, 0, 6, eave - 2.243, 6, plaster, wall)
      } else box(0, eave * 0.5, 0, 6, eave, 6, plaster, wall)
    }
    add(gable, plaster, 0, eave, 0, 6, rise, 6, wall)
    // Overhanging steep roof, narrow fascia board and the snow mantle above it.
    const theta = Math.atan(rise / 3)
    const span = 3.24,
      len = span / Math.cos(theta),
      depth = 6.77
    for (let s of branches) {
      const pitch = -theta * s,
        x = span * 0.5 * s,
        y = peak - (rise * span) / 6
      box(x, y, 0, len + 0.07, 0.169, depth, wood, 0xffffff, pitch)
      box(x, y + 0.18, 0, len + 0.077, 0.248, depth + 0.035, snow, 0xffffff, pitch)
      box(x, y, 3.405, len + 0.028, 0.172, 0.075, wood, 0xffffff, pitch)
      for (let i = 0; i < 14; i++) {
        const xx = ((i + 0.5) * span) / 14
        light(xx * s, peak - (xx * rise) / 3 - 0.059, 3.453)
        if (i % 2 === 1) {
          const icicleH = 0.09 + rand() * 0.221
          add(ice, glaze, xx * s, peak - (xx * rise) / 3 - icicleH * 0.45, 3.416, 0.03, icicleH, 0.03)
        }
      }
    }
    box(0, peak + 0.292, 0, 0.275, 0.093, depth + 0.011, snow)
    if (!cocoa) chimney((idx % 2 ? 1 : -1) * 1.71, -1.49, peak - rise * 0.57)
    for (let side = 0; side < 4; side++) {
      frame = base.clone().multiply(orient(0, 0, 0, faceAngles[side]))
      const front = side === 0,
        wide = side === 0 || side === 2
      if (!cocoa) {
        box(-2.926, eave * 0.5, 3.011, 0.189, eave, 0.168)
        box(0, 0.199, 3.028, 6, 0.349, 0.108, plaster, 0x6c5b54)
        box(0, 0.392, 3.056, 6, 0.074, 0.154)
        box(0, 2.688, 3.082, 6, 0.196, 0.208)
        box(0, eave - 0.078, 3.08, 6, 0.157, 0.21)
        if (front) {
          if (bakery) workingDoor()
          else {
            box(-1, 1.122, 3.027, 1.112, 2.244, 0.074)
            panel('door', -1, 1.119, 3.077, 1.073, 2.193, 1.07)
          }
          for (let s of branches) {
            box(-1 + s * 0.615, 1.135, 3.096, 0.13, 2.27, 0.14)
            box(s * 2.644, 2.412, 3.112, 0.104, 0.69, 0.106, wood, 0xffffff, (-s * pi) / 4)
          }
          box(-1, 2.26, 3.092, 1.401, 0.126, 0.15)
          box(-1, 0.054, 3.139, 1.58, 0.111, 0.318)
          box(-1, 0.104, 3.184, 1.512, 0.044, 0.232, snow)
          casement(-2.235, 1.436, 3, 0.782, 1.125, idx % 2 ? 5 : 7)
          const pattern =
            bakery || p.kind === 'Bakery' || p.kind === 'Chocolat'
              ? 0
              : toys || p.kind === 'Gifts'
                ? 1
                : p.kind === 'Books'
                  ? 4
                  : 5
          casement(1.313, 1.453, 3, 2.311, 1.452, pattern, false, true)
          if (toys) panel('wreath', 1, 1.65, 3.169, 0.789, 0.789, 1.135)
          else if (idx % 3 !== 0) panel('wreath', -1, 1.4, 3.153, 0.631, 0.631, 1.1)
          sconce(-0.22, 1.933, 3.018)
          caption(sign, 0.74, 2.654, 3.265, 2.824, 0.592)
          for (let s of branches) swag(s * 2.025, 2.52, 3.221, 1.948, 0.492)
          // Projecting timber eyebrow, packed with a little snow.
          box(0, 2.996, 3.149, 6.094, 0.143, 0.47)
          box(0, 3.101, 3.169, 6.127, 0.116, 0.509, snow)
          icicles(0, 2.977, 3.371, 5.967, 15)
        } else {
          for (let s of branches) casement(1.431 * s, 1.487, 3, 1.238, 1.249, (idx + side) % 3 === 1 ? 3 : 7)
          box(0, 1.496, 3.061, 0.127, 2.26, 0.139)
        }
        for (let s of branches) {
          casement(1.489 * s, 3.868, 3, 1.091, 1.158, (idx + side) % 2 === 0 ? 2 : s > 0 ? 3 : 6, front)
          box(s * 2.626, 3.184, 3.062, 0.143, 0.951, 0.152, wood, 0xffffff, -s * 0.576)
        }
        box(0, 3.807, 3.072, 0.136, 2.114, 0.169)
      } else if (!front) {
        if (wide) {
          casement(0, 1.493, 3, 2.53, 1.35, 3, true)
          box(0, 2.39, 3.065, 6, 0.135, 0.16)
        } else casement(side === 1 ? 0.718 : -0.718, 1.538, 3, 1.88, 1.243, 5)
      }
      if (wide) {
        box(0, eave + 0.03, 3.029, 6.231, 0.176, 0.217)
        if (!cocoa) {
          for (let s of branches) {
            const x = s * 1.059
            box(x, eave + rise * 0.31, 3.067, 0.143, rise * 0.622, 0.139)
            box(s * 1.802, eave + rise * 0.178, 3.072, 0.119, rise * 0.52, 0.126, wood, 0xffffff, s * 0.809)
          }
          panel('rosette', 0, eave + rise * 0.665, 3.05, 0.502, 0.502, 1.14)
          casement(0, eave + rise * 0.27, 3, 1.282, rise * 0.34, idx % 2 ? 7 : 6)
        }
        if (front) swag(0, eave - 0.12, 3.195, 5.958, 0.573)
      } else {
        icicles(0, eave - 0.166, 3.23, 5.89, 15)
        for (let i = 0; i < 13; i++) light((i - 6) * 0.469, eave - 0.209, 3.273)
      }
    }
    frame = base
  }
  function tower() {
    const base = frame.clone()
    box(0, 5.3, 0, 4.34, 10.6, 4.34, plaster, 0xb98862)
    box(0, 12, 0, 4.58, 3.25, 4.58, plaster, 0x724032)
    for (const [y, w] of [
      [0.44, 4.52],
      [3.214, 4.59],
      [8.1, 4.696],
      [10.206, 5.141],
      [13.693, 5.29],
    ]) {
      box(0, y - 0.127, 0, w, 0.238, w)
      box(0, y + 0.037, 0, w + 0.079, 0.119, w + 0.079, snow)
      box(0, y - 0.293, 0, w - 0.08, 0.06, w - 0.08, brass)
    }
    for (let j = 0; j < 4; j++) {
      frame = base.clone().multiply(orient(0, 0, 0, faceAngles[j]))
      for (let s of branches) {
        box(2.047 * s, 5.324, 2.193, 0.232, 10.591, 0.203)
        box(2.106 * s, 11.973, 2.296, 0.199, 3.008, 0.18)
        casement(s * 0.927, 5.616, 2.17, 0.709, 2.615, 7)
        for (let i = 0; i < 6; i++) light((i + 0.5) * s * 0.424, 13.413, 2.619)
        for (let y of [1.447, 4.461, 6.391, 8.77, 9.647, 11, 12.8])
          box(s * 1.779, y, 2.185, 0.234, 0.204, 0.107, brass, 0xffffff, pi / 4)
      }
      panel('clock', 0, 11.873, 2.324, 2.906, 2.906, 1.68)
      handOrigins.push(frame.clone().multiply(orient(0, 11.873, 2.386)))
      icicles(0, 13.44, 2.58, 4.93, 21)
      for (let s = -1; s <= 1; s++) casement(s * 0.958, 9.038, 2.175, 0.597, 1.205, 5)
      if (j === 0) {
        panel('door', 0, 1.402, 2.182, 1.642, 2.721)
        for (let s of branches) sconce(1.301 * s, 1.91, 2.176)
        swag(0, 2.891, 2.319, 3.909, 0.474)
      } else casement(0, 1.763, 2.182, 1.722, 1.927, 7, true)
    }
    frame = base
    add(spire, wood, 0, 14.552, 0, 3.862, 1.798, 3.862)
    add(spire, snow, 0, 14.737, 0, 3.949, 1.789, 3.949)
    box(0, 15.586, 0, 1.665, 1.676, 1.665)
    for (let j = 0; j < 4; j++) {
      frame = base.clone().multiply(orient(0, 0, 0, faceAngles[j]))
      casement(0, 15.777, 0.835, 0.666, 0.647, 5)
    }
    frame = base
    add(spire, wood, 0, 16.924, 0, 1.716, 1.391, 1.716)
    add(spire, snow, 0, 17.02, 0, 1.743, 1.372, 1.743)
    post(0, 17.648, 0, 0.04, 0.655, brass)
    post(0, 17.972, 0, 0.11, 0.132, brass)
    light(0, 18.06, 0)
  }
  places.forEach((p, i) => {
    house = i
    frame = orient(p.x, 0, p.z, p.yaw)
    if (p.kind === 'toys') return
    if (p.kind === 'tower') tower()
    else chalet(p, i, p.kind === 'cocoa')
  })
  for (const { mesh, mat, matrices, colors } of structs.values()) {
    const inst = new T.InstancedMesh(mesh, mat, matrices.length)
    matrices.forEach((matrix, i) => {
      inst.setMatrixAt(i, matrix)
      inst.setColorAt(i, colors[i])
    })
    inst.receiveShadow = mat !== warm
    inst.userData.scenery = true
    inst.castShadow = mat === wood || mat === plaster
    inst.computeBoundingSphere()
    root.add(inst)
  }
  if (allPos.length) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(allPos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
    geo.setIndex(tri)
    geo.setAttribute('pane', new T.Float32BufferAttribute(panes, 4))
    const windows = atlas.enamel.clone()
    windows.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { lit, candles, evening, shimmer })
      shader.vertexShader =
        'attribute vec4 pane; varying vec4 vPane; varying float lanterns; uniform float candles[' +
        places.length +
        ']; varying float arrival; uniform float lit[' +
        places.length +
        '];\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        vPane=pane; arrival=lit[int(max(0.,pane.z-1.))]; lanterns=candles[int(max(0.,pane.z-1.))];`,
        )
      shader.fragmentShader =
        'varying vec4 vPane; varying float lanterns; varying float arrival; uniform float evening,shimmer;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        if(vPane.z>.5){
          vec2 q=vPane.xy;
          float t=vPane.w+evening*(.57+.17*sin(vPane.w));
          float a=.5+.93*sin(t);
          vec2 r=q-vec2(a,.48+.032*cos(t*12.));
          float body=1.-smoothstep(.14,.164,length(vec2(r.x,(r.y+.31)*.44)));
          float head=1.-smoothstep(.082,.101,length(r*vec2(1.,.87)));
          float curtain=smoothstep(.32,.49,abs(q.x-.5)+.037*cos(t*1.31+q.y*3.));
          float fire=.105*sin(t*3.)+.04*cos(t*5.7);
          diffuseColor.rgb*=vec3(.95,.84,.76)+fire+.135*shimmer+arrival*vec3(2.36,1.35,.75);
          diffuseColor.rgb*=1.-.57*max(head,body)*step(.05,q.y)-.29*curtain;
          if(lanterns>.5){
            // One candle for every different game won for this household.
            float n=clamp(floor((q.x-.14)/.18),0.,3.);
            vec2 offset=q-vec2(.23+n*.18,.24+.018*sin(7.*evening+n*2.));
            float flame=length(offset*vec2(1.,.76));
            float candle=step(n+.5,lanterns);
            diffuseColor.rgb+=candle*(3.*exp(-25.*flame)+2.4*(1.-smoothstep(.018,.044,flame)))*vec3(1.,.68,.21);
          }
        }`,
        )
    }
    windows.customProgramCacheKey = () => 'Snowy windows'
    root.add(new T.Mesh(geo, windows))
  }
  const hands = new T.InstancedMesh(cube, forge, handOrigins.length * 2)
  hands.frustumCulled = false
  if (handOrigins.length) root.add(hands)
  const transform = new T.Matrix4(),
    scale = new T.Vector3()
  function update(
    t: number,
    door: number,
    wind: number,
    homes?: Float32Array,
    treble = 0,
    progress?: Float32Array,
  ) {
    if (progress) candles.value.set(progress)
    if (homes) lit.value.set(homes)
    evening.value = t
    shimmer.value = treble
    const openness = T.MathUtils.clamp(door, 0, 1)
    for (const m of doorHinges) m.rotation.y = openness * (1.388 + 0.032 * wind)
    for (const flame of fires)
      flame.scale.y = 0.98 + 0.065 * Math.sin(t * 8.53 + wind) + 0.053 * Math.sin(12.4 * t)
    handOrigins.forEach((m, i) => {
      for (let h = 0; h < 2; h++) {
        const a = h ? -pi * 0.335 - (t * pi) / 1800 : pi * 0.965 - (t * pi) / 21600
        const len = h ? 1.055 : 0.753
        transform.makeRotationZ(a).scale(scale.set(h ? 0.05 : 0.081, len, 0.042))
        transform.setPosition(-Math.sin(a) * len * 0.347, Math.cos(a) * len * 0.347, 0.037 * h)
        transform.premultiply(m)
        hands.setMatrixAt(i * 2 + h, transform)
      }
    })
    if (handOrigins.length) hands.instanceMatrix.needsUpdate = true
  }
  update(0, 0, 0)
  return { root, bulbs, chimneys, update }
}
