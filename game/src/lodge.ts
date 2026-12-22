import type { Game } from './game.ts'
import { seed, tau, V, smooth } from './layout.ts'
import { games } from './activities.ts'
import type { Landmark } from './paths.ts'

// Shared set dressing for WebGL and the low-power perspective renderer.
// Numbers are full lengths in metres, with the origin at the floor.
export type Part = {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  color: number
  shape: number
  light: boolean
  anim: string
}
export function furnish(room: Landmark) {
  const parts: Part[] = [],
    index = room.house!,
    rng = seed(744 + index),
    id = room.game!
  const pine = 0x12574a,
    brass = 0xf9bf54,
    berry = 0xc42d41,
    ivory = 0xffefd0,
    sky = 0x255277,
    dark = 0x301c27,
    oak = 0x854632,
    walnut = 0x502839
  const colors = [berry, pine, brass, 0x487ea2, 0x9b3562, 0x2a8d85]
  const coat = colors[index % 6],
    paint = [0x204a55, 0x783246, 0x315347, 0x3a455c, 0x58324d][index % 5]
  function add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    shape = 0,
    light = false,
    anim = '',
  ) {
    parts.push({ x, y, z, w, h, d, color, shape, light, anim })
  }
  function ball(x: number, y: number, z: number, s: number, c: number, glow = false, anim = '') {
    add(x, y, z, s, s, s, c, 1, glow, anim)
  }
  function gift(x: number, y: number, z: number, w: number, c: number, unwrap = '') {
    add(x, y + w * 0.4, z, w, w * 0.8, w, c)
    add(x, y + w * 0.4, z, w * 0.205, w * 0.82, w * 1.014, brass)
    add(x, y + w * 0.81, z, w * 1.05, w * 0.14, w * 1.05, c, 0, false, unwrap)
    for (const s of [-1, 1]) ball(x + s * w * 0.12, y + w * 0.94, z, w * 0.26, brass, false, unwrap)
  }
  function tree(x: number, y: number, z: number, h: number, snow = false) {
    add(x, y + 0.22 * h, z, h * 0.084, h * 0.44, h * 0.084, oak)
    for (let i = 0; i < 4; i++) {
      const w = h * (0.574 - 0.087 * i)
      add(x, y + h * (0.38 + 0.148 * i), z, w, h * 0.395, w, i % 2 ? 0x166359 : 0x0f4439, 2)
      if (snow) add(x, y + h * (0.423 + 0.148 * i), z, w * 0.88, h * 0.36, w * 0.88, ivory, 2)
    }
    if (!snow)
      for (let i = 0; i < 48; i++) {
        const u = i / 48,
          a = u * tau * 5,
          r = h * (0.267 - 0.195 * u)
        ball(
          x + r * Math.sin(a),
          y + h * (0.21 + u * 0.68),
          z + r * Math.cos(a),
          h * (i % 2 ? 0.029 : 0.045),
          i % 3 ? brass : berry,
          i % 3 !== 0,
        )
      }
    ball(x, y + h, z, 0.19, ivory, true)
  }
  // Panelling, wainscot, timber ceiling, parquet, gold-edged rug.
  for (let j = 0; j < 29; j++)
    add(0, -0.076, -5.82 + j * 0.415, 11.1, 0.15, 0.413, j % 2 ? 0x995437 : 0x80412f)
  for (const s of [-1, 1]) {
    add(5.57 * s, 3.53, 0, 0.2, 7.2, 12, paint)
    for (let i = 0; i < 14; i++) add(s * 5.42, 0.61, i * 0.86 - 5.55, 0.16, 1.22, 0.83, i % 2 ? walnut : oak)
    for (const y of [0.1, 1.27, 3.11, 6.36]) add(s * 5.28, y, 0, 0.42, 0.153, 12, oak)
    for (const x of [-5.22, -2.85, 2.85, 5.22]) add(x, 3.4, s * 5.77, 0.29, 6.8, 0.29, oak)
    for (const y of [0.1, 2.9, 3.19, 6.3]) add(0, y, s * 5.78, 11, 0.18, 0.2, oak)
  }
  add(0, 6.94, 0, 11, 0.16, 12, walnut)
  for (let i = -5; i <= 5; i += 2) add(0, 6.7, i, 11, 0.33, 0.25, oak)
  add(0, 3.36, 6, 11, 7, 0.2, paint)
  add(0, 1.32, 5.84, 1.98, 2.66, 0.18, oak, 0, false, 'door')
  for (const x of [-1.09, 1.09]) add(x, 1.35, 5.71, 0.13, 2.69, 0.19, brass)
  ball(-0.72, 1.2, 5.61, 0.17, brass, true, 'door')
  for (let i = 0; i < 3; i++)
    add(-0.57, 0.011 + i * 0.01, 1.15, 4.92 - 0.23 * i, 0.013, 5 - 0.23 * i, [berry, brass, coat][i])
  for (let j = -5; j < 6; j++)
    for (const s of [-1, 1]) add(-0.57 + j * 0.375, 0.044, 1.14 + s * 1.97, 0.142, 0.015, 0.136, ivory)
  // Through the windows. A second row of roofs beyond the real mullions.
  add(0, 3, -19, 34, 18, 0.18, 0x193867, 0, true)
  add(0, -0.14, -12, 28, 0.25, 13, 0xd5e8ff)
  for (let j = -4; j <= 4; j++) {
    const x = j * 3.12,
      z = -13 - rng() * 2
    add(x, 1.65, z, 2.96, 3.3, 3, colors[(j + 4) % 6])
    add(x, 3.7, z, 4.1, 2, 4.1, 0xe7ecff, 2)
    for (const side of [-0.68, 0.68]) add(x + side, 1.94, z + 1.52, 0.58, 0.8, 0.04, brass, 0, true)
    if (j % 2) tree(x, 0, -9, 2.9 + rng() * 3, true)
  }
  for (let j = 0; j < 86; j++)
    ball(rng() * 20 - 10, rng() * 8, -6.55 - rng() * 5, 0.018 + rng() * 0.051, 0xffffff, true, 'snow')
  for (const y of [0.42, 3.18, 6.55]) add(0, y, -5.96, 11, 0.85, 0.25, paint)
  for (const x of [-5.18, -3.68, -2.18, 0, 2.18, 3.68, 5.18]) {
    add(x, 3.19, -5.92, 0.13, 6.7, 0.19, oak)
    for (const y of [1.88, 4.92]) add(x, y, -5.87, 2.55, 0.073, 0.14, oak)
  }
  // Stairs lead to the gallery, with a break in the rail at the landing.
  add(-1.03, 3.11, -3.55, 8.93, 0.2, 4.7, oak)
  add(4.45, 3.11, -4.31, 2.15, 0.2, 3.41, oak)
  for (let i = 0; i < 16; i++) {
    const z = 3.28 - i * 0.38125,
      y = (i + 1) * 0.2
    add(4.42, y - 0.1, z, 2.12, 0.205, 0.392, i % 2 ? oak : 0xa66541)
    add(4.42, y, z + 0.17, 2.09, 0.022, 0.054, brass)
    if (i % 2 === 0) {
      add(3.43, y + 0.43, z, 0.092, 0.86, 0.092, walnut)
      ball(3.43, y + 0.875, z, 0.117, brass, true)
    }
  }
  add(-1.05, 4.01, -1.26, 8.82, 0.13, 0.16, oak)
  for (let i = 0; i <= 21; i++) add(i * 0.409 - 5.36, 3.58, -1.26, 0.082, 0.8, 0.087, oak)
  function garland(y: number, z: number) {
    for (let i = 0; i < 65; i++) {
      const x = (i - 32) * 0.163,
        v = y - 0.39 * Math.abs(Math.sin(x * 1.19))
      ball(x, v, z, 0.255, pine)
      if (i % 2 === 0)
        ball(
          x,
          v - 0.059,
          z + 0.118,
          i % 8 === 0 ? 0.184 : 0.085,
          i % 8 === 0 ? berry : 0xffd375,
          i % 8 !== 0,
        )
    }
  }
  garland(3.12, -1.06)
  garland(6.22, -5.56)
  // Tall fire surround.
  add(0.1, 1.43, -5.59, 2.9, 2.94, 0.65, walnut)
  for (let j = 0; j < 7; j++)
    for (const s of [-1, 1])
      add(0.1 + s * 1.14, 0.2 + j * 0.395, -5.19, 0.59, 0.38, 0.325, j % 2 ? 0xaa5a42 : 0x854331)
  add(0.1, 0.79, -5.21, 1.76, 1.6, 0.21, dark)
  add(0.1, 1.68, -5.08, 3, 0.21, 0.67, oak)
  for (let j = 0; j < 8; j++)
    add(
      j * 0.196 - 0.61,
      0.45,
      -4.99,
      0.36,
      0.4 + rng() * 0.76,
      0.29,
      j % 2 ? 0xff7422 : 0xffcf5c,
      2,
      true,
      'flame',
    )
  for (let i = 0; i < 22; i++) {
    const a = (i * tau) / 22
    ball(0.1 + Math.sin(a) * 0.45, 2.35 + Math.cos(a) * 0.45, -5.11, 0.224, pine)
    if (i % 3 === 0) ball(0.1 + Math.sin(a) * 0.45, 2.35 + Math.cos(a) * 0.45, -4.99, 0.084, brass, true)
  }
  // Furniture and interactive props.
  for (const y of [0, 3.2]) {
    const shift = y ? 'shelf' : ''
    add(-5.08, y + 1.19, -2.98, 0.72, 2.41, 3.91, walnut, 0, false, shift)
    for (let j = 0; j < 4; j++) {
      add(-4.846, y + j * 0.593 + 0.07, -2.97, 0.91, 0.096, 4.13, oak, 0, false, shift)
      for (let i = 0; i < 17; i++) {
        const h = 0.24 + rng() * 0.256
        add(
          -4.565,
          y + j * 0.593 + 0.126 + h * 0.5,
          -4.8 + i * 0.22,
          0.33,
          h,
          0.2,
          colors[Math.floor(rng() * 6)],
          0,
          false,
          shift,
        )
      }
    }
  }
  add(-4.85, 0.765, 0.39, 1.07, 1.53, 1.99, oak)
  for (let j = 0; j < 3; j++) {
    add(-4.26, 0.31 + j * 0.45, 0.39, 0.21, 0.401, 1.86, walnut, 0, false, j === 1 ? 'drawer' : '')
    ball(-4.11, 0.31 + j * 0.45, 0.39, 0.126, brass, false, j === 1 ? 'drawer' : '')
  }
  for (const s of [-1, 1]) add(-4.36, 0.57, 2.96 + s * 0.775, 1.57, 0.85, 0.31, berry)
  add(-4.32, 0.43, 2.96, 1.47, 0.59, 1.26, 0xd53a48)
  add(-5.09, 0.96, 2.96, 0.43, 1.86, 1.62, berry)
  tree(-3.57, 0, -4.44, 2.86)
  tree(2.27, 0, 3.9, 3.18)
  gift(2.46, 0.02, -4.14, 0.84, coat, 'parcel')
  gift(1.85, 0.02, 3.27, 0.66, berry)
  gift(2.51, 0.02, 3, 0.5, pine)
  add(-0.88, 3.53, -4.74, 2.08, 0.69, 1.29, walnut)
  gift(-0.88, 3.9, -4.74, 0.69, brass)
  add(-0.48, 0.49, -1.95, 3.55, 0.95, 1.27, walnut)
  add(-0.48, 1, -1.95, 3.86, 0.17, 1.53, oak)
  add(-0.48, 0.55, -1.296, 3.32, 0.66, 0.07, brass)
  add(-0.48, 0.55, -1.24, 3.21, 0.55, 0.07, paint)
  for (let j = -3; j <= 3; j++) ball(-0.48 + j * 0.42, 0.55, -1.16, 0.107, brass, true)
  // A different craft on each counter.
  if (['train', 'alpine', 'cable'].includes(id)) {
    for (let i = 0; i < 16; i++) add(-2 + i * 0.2, 1.11, -1.88, 0.11, 0.03, 0.83, walnut)
    for (let i = 0; i < 3; i++) {
      const x = 0.6 - i * 1.04
      add(x, 1.425, -1.88, 0.93, 0.354, 0.54, colors[i])
      for (const q of [-1, 1]) ball(x + q * 0.278, 1.26, -1.58, 0.26, dark)
      add(x, 1.73, -1.889, 0.53, 0.31, 0.45, brass, 0, true)
      add(x, 1.914, -1.889, 0.61, 0.109, 0.54, dark)
    }
  } else if (['bakery', 'cocoa'].includes(id)) {
    for (let i = 0; i < 3; i++) {
      const x = -1.62 + i * 1.13
      add(x, 1.153, -1.9, 0.96, 0.12, 0.81, ivory, 1)
      for (let j = -1; j <= 1; j++)
        ball(x + j * 0.25, 1.297, -1.93 + j * 0.12, 0.303, i === 1 ? 0x643224 : 0xca7d3d)
      ball(x, 1.48, -1.91, 0.269, ivory)
      ball(x, 1.63, -1.9, 0.122, berry)
    }
  } else if (['stable', 'forest', 'carousel'].includes(id)) {
    for (let j = 0; j < 3; j++) {
      const x = -1.61 + j * 1.12
      ball(x, 1.45, -1.89, 0.736, 0xb1723a)
      for (const s of [-1, 1]) {
        ball(x + s * 0.16, 1.54, -1.586, 0.091, dark)
        add(x + s * 0.237, 1.83, -1.9, 0.111, 0.488, 0.13, oak)
      }
      ball(x, 1.38, -1.54, 0.312, 0xe0b889)
      ball(x, 1.439, -1.388, 0.149, berry)
    }
  } else if (['caves', 'chimes', 'dome', 'wheel'].includes(id)) {
    for (let j = 0; j < 8; j++)
      add(
        j * 0.405 - 1.89,
        1.41,
        -1.85,
        0.29,
        0.58 + 0.47 * Math.sin(j * 0.48),
        0.29,
        [0x8bdbff, 0xb19cfb, 0x62ebbd][j % 3],
        2,
        true,
      )
  } else if (id === 'post' || index === 2) {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++)
        add(-1.63 + j * 1.13, 1.15 + i * 0.14, -1.9, 0.88, 0.126, 0.65, i % 2 ? ivory : colors[(j + i) % 6])
  } else
    for (let j = -1; j <= 1; j++)
      gift(-0.46 + j * 1.07, 1.1, -1.89, 0.72 + rng() * 0.24, colors[(j + index + 1) % 6])
  // Each address has a shop window, a swinging clock and its own collection.
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      add(sign * 5.36, 2.1, j * 0.81 - 5.03, 0.042, 1.68, 0.043, oak)
      add(sign * 5.36, 4.95, j * 0.81 - 5.03, 0.042, 2.86, 0.043, oak)
    }
    for (const j of [-1, 1]) {
      const px = sign * 3.48
      add(px, 1.83, 5.78, 2.22, 2.39, 0.19, oak)
      add(px, 1.88, 5.64, 1.95, 2.06, 0.1, sky, 0, true)
      for (let k = 0; k < 12; k++)
        ball(px + rng() * 1.79 - 0.89, 0.97 + rng() * 1.83, 5.56, 0.042, ivory, true)
      add(px, 1.84, 5.52, 0.083, 2.39, 0.15, brass)
      add(px, 1.84, 5.52, 2.06, 0.073, 0.15, brass)
      add(px + j * 0.96, 1.91, 5.38, 0.49, 2.52, 0.33, coat)
      add(px + j * 0.96, 1.37, 5.32, 0.514, 0.11, 0.48, brass)
    }
  }
  for (const y of [1.83, 4.78]) {
    const zz = y > 3 ? -2 : 2.72
    add(-5.33, y + 0.49, zz, 0.134, 1.48, 1.96, brass)
    add(-5.222, y + 0.49, zz, 0.091, 1.343, 1.81, sky)
    for (let i = 0; i < 4; i++)
      add(-5.174, y + 0.285, zz - 0.63 + i * 0.414, 0.047, 0.58 + rng() * 0.82, 0.57, i % 2 ? ivory : pine, 2)
    ball(-5.108, y + 0.897, zz + 0.385, 0.268, brass, true)
  }
  // A small music box on the gallery table turns among the gold pins.
  for (let j = 0; j < 12; j++)
    ball(
      -0.88 + 0.46 * Math.sin((j * tau) / 12),
      4.09,
      -4.74 + 0.46 * Math.cos((j * tau) / 12),
      0.074,
      brass,
      true,
      'clock',
    )
  const displayY = 3.69
  if (['caves', 'dome', 'chimes', 'wheel'].includes(id)) {
    // A miniature orrery with orbiting planets.
    for (let j = 0; j < 28; j++) {
      const a = (j * tau) / 28
      ball(
        Math.cos(a) * 1.39,
        displayY + 1.41 + 0.59 * Math.sin(a),
        -3.4 + 0.57 * Math.sin(a),
        j % 4 === 0 ? 0.23 : 0.066,
        j % 4 === 0 ? colors[(j + index) % 6] : brass,
        true,
        'orbit',
      )
    }
    ball(0, displayY + 1.41, -3.4, 0.566, brass, true)
  } else if (['train', 'alpine', 'belt', 'factory', 'post', 'cable'].includes(id)) {
    for (let j = -8; j <= 8; j++) add(j * 0.37, 3.41, -1.57, 0.244, 0.06, 0.486, walnut)
    for (let j = 0; j < 3; j++) {
      add(-1.2 + j * 0.97, 3.69, -1.56, 0.91, 0.431, 0.362, colors[j], 0, false, 'rail')
      for (const s of [-1, 1]) {
        ball(-1.2 + s * 0.242 + j * 0.97, 3.51, -1.335, 0.165, dark, false, 'rail')
        add(-1.2 + s * 0.217 + j * 0.97, 3.743, -1.368, 0.228, 0.147, 0.049, brass, 0, true, 'rail')
      }
    }
  } else {
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.816
      add(x, 3.64, -1.59, 0.36, 0.69, 0.416, colors[(index + i + 6) % 6])
      add(x + 0.086, 3.421, -1.54, 0.56, 0.25, 0.42, colors[(index + i + 6) % 6])
      add(x, 3.939, -1.59, 0.458, 0.144, 0.459, ivory)
    }
  }
  if (['bakery', 'cocoa', 'cottage'].includes(id)) {
    for (let j = 0; j < 13; j++) {
      const x = -1.2 + 0.114 * j
      add(x, 1.946, -4.874, 0.098, 0.396, 0.449, colors[(j + index) % 6])
    }
    for (let j = 0; j < 9; j++) ball(-1.48 + j * 0.23, 1.76, -1.92, 0.056, ivory, false, 'steam')
  }
  // Carved seats and embroidery.
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36
    add(-0.57 + Math.sin(a) * 1.15, 0.053, 1.15 + Math.cos(a) * 1.15, 0.112, 0.01, 0.112, brass)
    add(
      -0.57 + Math.sin(a) * (0.8 + 0.21 * Math.cos(6 * a)),
      0.054,
      1.15 + Math.cos(a) * (0.8 + 0.21 * Math.cos(6 * a)),
      0.125,
      0.01,
      0.125,
      ivory,
    )
  }
  for (let j = -2; j <= 2; j++)
    for (let i = 0; i < 3; i++) ball(-4.862, 1.02 + i * 0.235, 2.96 + j * 0.224, 0.063, brass)
  const host = games[id].host,
    santa = host === 'Santa',
    x = -2.69,
    z = -2.43
  const headStart = parts.length
  for (const s of [-1, 1]) {
    add(x + s * 0.16, 0.244, z, 0.212, 0.49, 0.22, dark)
    ball(x + s * 0.168, 0.137, z + 0.08, 0.302, walnut)
    ball(x + s * 0.345, 0.85, z + 0.02, 0.254, santa ? berry : pine)
  }
  add(x, 0.725, z, 0.803, 0.842, 0.674, santa ? berry : coat, 1)
  ball(x, 1.362, z, 0.857, 0xf8b280)
  for (const s of [-1, 1]) {
    ball(x + s * 0.15, 1.405, z + 0.397, 0.099, dark)
    ball(x + s * 0.16, 1.423, z + 0.436, 0.039, ivory, true)
  }
  if (santa) ball(x, 1.092, z + 0.252, 0.692, ivory)
  ball(x, 1.293, z + 0.423, 0.151, 0xea8461)
  add(x, 1.928, z, 0.87, 0.81, 0.87, santa ? berry : pine, 2)
  add(x, 1.636, z, 0.916, 0.2, 0.916, ivory, 1)
  ball(x, 2.336, z, 0.226, ivory)
  for (let j = headStart; j < parts.length; j++) if (parts[j].y > 0.82) parts[j].anim = 'breathe'
  // Brass chandeliers.
  for (const z of [1.96, -3.92]) {
    add(0, 5.96, z, 0.063, 1.95, 0.061, brass)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      const x = Math.sin(a) * 0.78,
        w = z + Math.cos(a) * 0.78
      add(x, 4.875, w, 0.148, 0.379, 0.148, ivory, 0, true)
      ball(x, 4.62, w, 0.134, brass, true)
    }
  }
  return parts
}
export function animated(p: Part, g: Game) {
  const e = g.explore,
    t = g.time
  let { x, y, z, w, h, d } = p
  switch (p.anim) {
    case 'clock': {
      const a = t + p.x * 9 + p.z * 5
      x = -0.88 + 0.46 * Math.sin(a)
      z = -4.74 + 0.46 * Math.cos(a)
      break
    }
    case 'orbit': {
      const a = t * 0.31 + Math.atan2((z + 3.4) / 0.57, x / 1.39)
      x = 1.39 * Math.cos(a)
      y = 5.1 + 0.59 * Math.sin(a)
      z = -3.4 + 0.57 * Math.sin(a)
      break
    }
    case 'rail':
      x += 1.79 * Math.sin(t * 0.79)
      break
    case 'steam': {
      const a = (t * 0.61 + x * 2 + 40) % 1
      x += Math.sin(a * 5 + t) * 0.04
      y += a * 0.6
      w = h = d = 0.045 * (1 - a)
      break
    }
    case 'breathe':
      y += 0.026 * Math.sin(t * 2)
      x += 0.028 * Math.sin(t * 1.2)
      break
    case 'snow':
      y = (y + 8 - ((t * 0.53) % 8)) % 8
      x += 0.38 * Math.sin(t + x)
      break
    case 'flame':
      h *= e.fire ? 0.86 + 0.24 * Math.sin(x * 23 + t * 8) : 0.001
      y = 0.13 + h * 0.5
      break
    case 'door':
      x += 2.03 * (1 - smooth((t - e.roomStart) / 0.87))
      break
    case 'shelf':
      if (e.secret) z -= 2.17 * smooth((t - e.bookAt) * 1.8)
      break
    case 'drawer':
      if (e.drawer) x += 0.68 * smooth((t - e.drawerAt) * 3)
      break
    case 'parcel':
      if (e.opened) y += 0.43
      break
  }
  return { x, y, z, w, h, d }
}
