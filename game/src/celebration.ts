import * as T from 'three'
import { seed, smooth, clamp, tau } from './layout.ts'
import type { Game } from './game.ts'

// A single-line script drawn with splines. Each sample is an individual shell
// fragment, shared by the WebGL and illustrated renderers. No font downloads.
const letters: Record<string, [number, ...number[]]> = {
  M: [
    1.53, -0.18, 0.32, 0, -0.03, 0.3, -0.12, 0.22, 0.44, -0.03, 1, 0.18, 0.4, 0.75, -0.1, 0.6, 0.95, 0.97,
    0.37, 1.42, -0.12, 1.17, 0.83, 1.24, 0.99, 1.53, 0.71,
  ],
  e: [0.56, 0, 0.72, 0.34, 0.58, 0.37, 0.4, 0.18, 0.42, 0.04, 0.71, 0.12, 0.94, 0.37, 0.94, 0.56, 0.73],
  r: [0.53, 0, 0.73, 0.18, 0.42, 0.18, 0.29, 0.09, 0.42, 0.43, 0.45, 0.31, 0.79, 0.32, 0.95, 0.53, 0.73],
  y: [
    0.68, 0, 0.73, 0.21, 0.38, 0.11, 0.86, 0.23, 0.96, 0.56, 0.5, 0.62, 0.36, 0.42, 1.09, 0.09, 1.55, -0.04,
    1.36, 0.39, 1.08, 0.83, 0.71,
  ],
  C: [1.08, 0.74, 0.32, 0.99, -0.07, 0.67, -0.12, 0.21, 0.21, 0.04, 0.66, 0.12, 0.94, 0.51, 1.02, 1.08, 0.72],
  h: [0.68, 0, 0.72, 0.55, -0.19, 0.42, -0.22, 0.02, 0.95, 0.48, 0.39, 0.42, 0.87, 0.51, 0.98, 0.68, 0.73],
  i: [0.41, 0, 0.73, 0.24, 0.4, 0.1, 0.9, 0.21, 0.97, 0.41, 0.73],
  s: [0.54, 0, 0.73, 0.29, 0.35, 0.31, 0.51, 0.37, 0.87, 0.17, 0.99, 0.07, 0.87, 0.33, 0.91, 0.54, 0.73],
  t: [0.53, 0, 0.73, 0.46, 0.02, 0.09, 0.83, 0.21, 0.97, 0.53, 0.73],
  m: [
    0.98, 0, 0.73, 0.23, 0.4, 0.1, 0.94, 0.51, 0.41, 0.4, 0.94, 0.81, 0.4, 0.75, 0.85, 0.83, 0.98, 0.98, 0.73,
  ],
  a: [
    0.67, 0, 0.73, 0.32, 0.38, 0.47, 0.5, 0.31, 0.41, 0.07, 0.7, 0.09, 0.97, 0.38, 0.78, 0.57, 0.36, 0.44,
    0.9, 0.54, 0.97, 0.67, 0.73,
  ],
}
let samples: number[][] | undefined
function script() {
  if (samples) return samples
  const rng = seed(107),
    out: number[][] = []
  for (const [line, str] of ['Merry', 'Christmas'].entries()) {
    let left = -[...str].reduce((a, b) => a + letters[b][0], 0) * 0.5
    const path = (coords: number[]) => {
      const vec: T.Vector3[] = []
      for (let i = 0; i < coords.length; i += 2) vec.push(new T.Vector3(left + coords[i], coords[i + 1], 0))
      const curve = new T.CatmullRomCurve3(vec)
      for (const p of curve.getSpacedPoints(Math.ceil(curve.getLength() * 35))) {
        out.push([p.x, p.y, line, rng(), rng(), rng()])
      }
    }
    for (const letter of str) {
      const [advance, ...coords] = letters[letter]
      path(coords)
      if (letter === 'i') path([0.29, 0.14, 0.32, 0.05, 0.34, 0.13])
      if (letter === 't') path([0.03, 0.36, 0.34, 0.32, 0.64, 0.32])
      left += advance
    }
    if (line) path([-0.22, 0.9, 0.03, 0.64, 0.24, 0.62, 0.35, 0.57])
  }
  return (samples = out)
}
// A pair of independent flight paths, measured in metres from the plaza.
// The team faces local +Z. The second pass flies in front of the star,
// leaving the world-space lettering above Santa's hat.
export function sleighArc(t: number) {
  const high = t >= 8.18
  const u = high ? (t - 8.18) / 3.81 : (t - 3.64) / 4.54
  if (u < 0 || u > 1) return null
  const sign = high ? 1 : -1
  const x = sign * (u - (high ? 0.52 : 0.56)) * 40
  const y = (high ? 10.34 : 14.85) + 1.03 * Math.sin(tau * u + 1.1) + 0.62 * u
  const z = (high ? -1.5 : -0.8) + 1.37 * Math.sin(Math.PI * u)
  const yaw = (sign * Math.PI) / 2 - sign * 0.13 * Math.cos(Math.PI * u)
  return { x, y, z, u, yaw, pitch: -0.147 * Math.cos(tau * u + 1.1), scale: high ? 0.75 : 0.94 }
}
// Sample the dedication once. Only coordinates are retained, never an overlay.
// This last volley is brief, so keep a long dedication for the written letter.
let lastName = '',
  dedication: number[][] = []
function sparksFor(name: string) {
  if (name === lastName) return dedication
  lastName = name
  dedication = []
  if (typeof document === 'undefined' || !name) return dedication
  const canvas = document.createElement('canvas')
  canvas.width = 232
  canvas.height = 54
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return dedication
  ctx.font = 'bold italic 39px Georgia,serif'
  ctx.textAlign = 'center'
  ctx.fillText(name, 116, 39, 223)
  const image = ctx.getImageData(0, 0, 232, 54).data
  const random = seed(477)
  const unit = Math.min(0.092, 11.8 / Math.max(ctx.measureText(name).width, 1))
  const k = Math.max(11.8 / 223, unit)
  for (let y = 0; y < 54; y += 2)
    for (let x = 0; x < 232; x += 2) {
      if (image[4 * (y * 232 + x) + 3] < 115) continue
      dedication.push([(x - 116) * k, (26 - y) * k, random(), random()])
    }
  return dedication
}
type Emit = (x: number, y: number, z: number, size: number, strength: number, color: number) => void
// A field of gold shells climbs out of the belfry. Bursts fan out along
// two curved rows, then stream down under gravity. No camera or screen inputs.
export function burstScript(t: number, reduced: boolean, emit: Emit, recipient = '') {
  const fullName = recipient.trim()
  const name = Array.from(fullName).length > 19 ? fullName.split(/\s+/)[0] : fullName
  const personal = name && Array.from(name).length <= 19 ? name : ''
  if (t < 4.7 || t >= 12) return
  const dots = script()
  for (let i = 0; i < dots.length; i++) {
    const [dx, dy, line, k, q, j] = dots[i]
    const age = t - (5.05 + line * 0.73 + 0.105 * dx + q * 0.27)
    if (age < 0) continue
    const fall = Math.max(0, t - 10.35 - 0.62 * j),
      fade = 1 - smooth(fall / 1.03)
    const bloom = reduced ? 1 : 1 - (1 - clamp(age / 1.16)) ** 3
    const x = (dx + (q - 0.5) * 0.031) * 2.24
    const height = (0.5 - dy + (line ? -0.91 : 0.93) + (k - 0.5) * 0.047) * 1.94
    const px = x * bloom + Math.round(x / 1.94) * 1.94 * (1 - bloom) + fall * (k - 0.5) * 3
    const py = 21.76 + height * 0.45 - (1 - bloom) * 10 - 4.5 * fall * fall
    const pz = -2.68 + height * 0.89 - 0.012 * x * x + (k - 0.5) * 0.11 - 1.9 * (1 - bloom)
    const power =
      (personal ? 1 - smooth((t - 10.05) / 0.64) : 1) *
      fade *
      (0.78 + 0.22 * Math.sin(j * 63 + t * (reduced ? 2 : 13))) *
      smooth(age / 0.35)
    emit(px, py, pz, 0.54 + j * 0.25, power, 0)
    if (i % 2 === 0) {
      const v = (t * 0.66 + j) % 1
      emit(
        px + (0.57 - q) * v * 1.32,
        py - v * v * 2.42,
        pz + v * (0.45 - j),
        0.29 + 0.3 * k,
        power * (1 - v) * 0.94,
        1,
      )
    }
  }
  if (personal && t > 10.08) {
    for (const [dx, dy, q, z] of sparksFor(personal)) {
      const age = t - 10.08 - q * 0.28
      if (age < 0) continue
      const b = reduced ? 1 : smooth(age / 0.48),
        fall = Math.max(0, t - 11.47 - z * 0.14)
      const brightness =
        smooth(age / 0.24) *
        (1 - smooth(fall / 0.33)) *
        (0.67 + 0.3 * Math.sin(q * 39 + (reduced ? 0 : t * 9)))
      emit(
        dx * b,
        21.76 + dy * 0.45 - 4.2 * (1 - b) - 6 * fall * fall,
        -2.68 + dy * 0.89 + 0.07 * z,
        0.76,
        brightness,
        0,
      )
    }
  }
  if (!reduced && t > 9.6) {
    const age = t - 9.6
    const fade = smooth(age / 0.9) * (1 - smooth((age - 1.58) / 0.82))
    for (let i = 0; i < 64; i++) {
      emit(11 * Math.sin(73 * i) + 0.23 * age, 5 + (i * 17.39) % 14 - age * (1 + i % 3),
        -1 + 2 * Math.cos(7 * i), 0.22 + (i % 4) * 0.06, 0.57 * fade, 0)
    }
  }
  if (!reduced)
    for (let n = 0; n < 8; n++) {
      const a = t - 5.17 - n * 0.79
      if (a < 0 || a > 2.6) continue
      for (let i = 0; i < 96; i++) {
        const u = i * 2.4,
          b = (1 - Math.exp(-a * 2.63)) * (2.3 + 1.8 * Math.sin(3.7 * i) ** 2)
        emit(
          (n % 2 ? -1 : 1) * (8.14 + n * 0.4) + Math.cos(u) * b,
          20 + 3.6 * Math.sin(3.7 * n) + Math.sin(u) * b - 1.13 * a * a,
          -6 + (i % 5) + Math.sin(i * 67) * b,
          0.38 + 0.65 / (1 + a),
          (1 - a / 2.6) ** 2,
          2 + (n % 3),
        )
      }
    }
}
const tint = [
  [1, 0.69, 0.26],
  [1, 0.36, 0.065],
  [1, 0.09, 0.055],
  [0.05, 1, 0.56],
  [0.41, 0.64, 1],
]
export function fireLetters(root: T.Group, g: Game) {
  const geo = new T.BufferGeometry(),
    cap = 6200
  const p = new T.BufferAttribute(new Float32Array(3 * cap), 3).setUsage(T.DynamicDrawUsage)
  const col = new T.BufferAttribute(new Float32Array(4 * cap), 4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', p)
  geo.setAttribute('light', col)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: { res: { value: 800 } },
    vertexShader: `attribute vec4 light; varying vec3 energy;uniform float res;
 void main(){energy=light.rgb; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(light.a*res*.5*projectionMatrix[1][1]/max(.01,gl_Position.w),2.6,80.);}`,
    fragmentShader: `varying vec3 energy;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);
 float glow=exp(-r*139.)*1.24+exp(-r*18.)*.094;
 if(glow<.002)discard;
 gl_FragColor=vec4(energy*1.34,glow/1.34);}`,
  })
  const pts = new T.Points(geo, material)
  pts.name = 'Merry Christmas · golden willow fireworks'
  pts.frustumCulled = false
  pts.renderOrder = 8
  root.add(pts)
  const viewport = new T.Vector2()
  pts.onBeforeRender = (r) => {
    material.uniforms.res.value = r.getDrawingBufferSize(viewport).y
  }
  return (cam: T.PerspectiveCamera) => {
    const f = g.time - g.fx.finale
    pts.visible = f > 4.8 && f < 12 && g.mode !== 'globe' && !g.visit.active
    if (!pts.visible) return
    let n = 0
    burstScript(
      f,
      g.reduced,
      (x, y, z, size, level, k) => {
        if (n >= cap || level < 0.003) return
        p.setXYZ(n, x, y, z)
        const rgb = tint[k]
        col.setXYZW(n++, rgb[0] * level, rgb[1] * level, rgb[2] * level, size)
      },
      g.wish.to,
    )
    geo.setDrawRange(0, n)
    p.needsUpdate = col.needsUpdate = true
  }
}
type Projection = (x: number, y: number, z: number) => { x: number; y: number; z: number; k: number } | null
export function paperFinale(
  ctx: CanvasRenderingContext2D,
  g: Game,
  assets: Map<string, HTMLImageElement>,
  project: Projection,
  queue: { z: number; draw: () => void }[],
) {
  const f = g.skyTime
  if (f < 3.64 || f >= 12 || g.visit.active) return
  const arc = sleighArc(f)
  const center = project(0, 21.76, -2.68)
  if (center && !g.delivering)
    queue.push({
      z: center.z,
      draw: () => {
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        burstScript(
          f,
          g.reduced,
          (x, y, z, r, v, k) => {
            const p = project(x, y, z)
            if (!p || v < 0.01) return
            ctx.fillStyle = ['#ffd979', '#ff8f16', '#ff3935', '#34efa3', '#75aaff'][k]
            const s = Math.max(0.85, r * 0.18 * p.k)
            ctx.globalAlpha = v
            ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s)
            if (k === 0) {
              ctx.globalAlpha = v * 0.07
              ctx.fillRect(p.x - 1.6 * s, p.y - 1.6 * s, s * 3.2, s * 3.2)
            }
          },
          g.wish.to,
        )
        ctx.restore()
      },
    })
  const team = assets.get('santa' + (Math.floor(g.time * 5) % 2))
  if (arc && team) {
    const p = project(arc.x, arc.y + 1, arc.z)
    const ahead = project(arc.x + Math.sin(arc.yaw), arc.y + 1 - arc.pitch, arc.z + Math.cos(arc.yaw))
    if (p && ahead)
      queue.push({
        z: p.z,
        draw: () => {
          const d = p.k * 8.4 * arc.scale
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(Math.atan2(p.y - ahead.y, p.x - ahead.x))
          if (ahead.x > p.x) ctx.scale(1, -1)
          ctx.drawImage(
            team,
            -0.84 * d,
            ((-d * team.height) / team.width) * 0.5,
            d,
            (d * team.height) / team.width,
          )
          ctx.restore()
        },
      })
  }
}
