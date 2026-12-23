import { loadGallery, loadImage } from './gallery.ts'
import { featured, printPhoto, type Photo } from './memories.ts'
import { patrol } from './social.ts'
import { travellers, staff } from './neighbours.ts'
import { onAlpine } from './rideMounts.ts'
import { paintCoaches, paintWindow } from './paintRail.ts'
import { portrait } from './visitor.ts'
import { drawHands } from './handCanvas.ts'
import { walkers, choir, skaters, kids, type Resident } from './neighbours.ts'
import * as T from 'three'
import {
  V,
  seed,
  lamps,
  chimes,
  places,
  pines,
  tau,
  clamp,
  mix,
  smooth,
  flightAt,
  ground,
  bell,
  star,
} from './layout.ts'
import type { paint as drawKind } from './paint.ts'
import { colours, sparkAt } from './interactions.ts'
import { lights } from './finale.ts'
import { paperFinale } from './celebration.ts'
import { inside, paintRoute } from './pocketLodge.ts'
import { localLights } from './pocketLife.ts'
import { christmasEve, paintPortal } from './pocketOpening.ts'
import { globePose } from './tour.ts'
import { glow } from './hearth.ts'
import type { Game } from './game.ts'
import { surrounds, bench, miniature, passengers } from './projected.ts'
import { paintDistrict, paintGateways } from './painting.ts'
import globeURL from './globe.webp'
type C = CanvasRenderingContext2D
type Kind = Parameters<typeof drawKind>[0]
type Queue = { z: number; draw: () => void }
const rnd = seed(1809)
const snow = Array.from({ length: 1260 }, () => [rnd() * 38 - 19, rnd() * 18, rnd() * 38 - 19, rnd()])
const pinpoints = Array.from({ length: 350 }, () => [rnd(), rnd(), rnd()])
const ornaments = Array.from({ length: 600 }, () => [rnd(), rnd(), rnd()])
// These transparent sprites are generated from paint.ts before shipping. Decoding
// them avoids thousands of Path2D and gradient operations on low-end devices.
const files = import.meta.glob('./painted/*.webp', { eager: true, import: 'default' }) as Record<
  string,
  string
>
const decoded = new Map<string, HTMLImageElement>()
function paint(kind: Kind, variant = 0) {
  return decoded.get(kind + variant)!
}
function releasePaint() {
  decoded.clear()
}
export async function prepare(g: Game, signal: AbortSignal) {
  const list = Object.entries(files)
    .filter(([path]) => !path.includes('/neighbour-'))
    .map(([file, url]): [string, string] => [file.split('/').pop()!.split('.')[0], url])
  const images = await loadGallery([['globe', globeURL], ...list], signal, loadImage, (n) => {
    if (signal.aborted) return
    g.ready = 0.1 + (0.84 * n) / (list.length + 1)
    if (n % 10 === 0) g.notify()
  })
  const image = images.get('globe')!
  if (!signal.aborted) {
    decoded.clear()
    for (const [id, asset] of images) if (id !== 'globe') decoded.set(id, asset)
  }
  return image
}
function skyLayer(c: C, w: number, h: number, hz: number, t: number, yaw: number, g: Game) {
  const sky = c.createLinearGradient(0, Math.min(hz - h * 0.6, 0), 0, Math.max(h * 0.35, hz))
  sky.addColorStop(0, '#06102d')
  sky.addColorStop(0.58, '#14355c')
  sky.addColorStop(1, '#87acbf')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  for (const [u, v, a] of pinpoints) {
    const x = ((((u + yaw * 0.7) % 1) + 1) % 1) * w,
      y = hz - h * v * 1.5
    if (y < 0 || y >= h) continue
    c.fillStyle = 'rgba(255,253,222,' + (0.55 + a * 0.39) + ')'
    c.fillRect(x, y, a * 1.74, a * 1.74)
  }
  c.save()
  c.globalCompositeOperation = 'screen'
  for (let j = 0; j < 2; j++) {
    const off = h * (j ? 0.26 : 0.31)
    const wave = (x: number) =>
      Math.min(h * 1.06, hz) -
      off +
      h * 0.068 * Math.cos((x / h) * 3 + yaw * 4 + j * 2 + t * 0.087) +
      h * 0.03 * Math.sin((x / h) * 8 + t * 0.17 + 3 * j + 4 * yaw)
    const light = c.createLinearGradient(0, 0, 0, -0.33 * h)
    light.addColorStop(0, j ? '#21ebb8' : '#9254ff')
    light.addColorStop(1, '#06152b00')
    for (let x = 0; x < w; x += 4) {
      c.save()
      c.translate(x, wave(x))
      c.globalAlpha = (0.28 + g.energy * 0.24) * (0.87 + 0.13 * Math.cos(x * 21.7))
      c.fillStyle = light
      c.fillRect(0, -0.33 * h, 4, 0.33 * h)
      c.restore()
    }
  }
  c.restore()
  c.save()
  c.strokeStyle = '#d8fff91a'
  c.lineWidth = Math.max(0.6, w * 0.0018)
  for (let j = 0; j < 2; j++) {
    c.beginPath()
    c.ellipse(
      w * (0.48 + 0.025 * Math.sin(yaw)),
      hz + 0.3 * h,
      0.68 * w + j * 4,
      h * 0.91 + j * 3,
      0,
      Math.PI * 1.1,
      Math.PI * 1.84,
    )
    c.stroke()
  }
  c.restore()
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ['#638bb6', '#456a91', '#2d5479'][i]
    c.beginPath()
    c.moveTo(0, hz + 5)
    for (let x = 0; x < w + 20; x += 9) {
      const u = x / h - yaw - 2 * i
      c.lineTo(
        x,
        hz -
          (0.22 - 0.048 * i + 0.063 * Math.cos(u * 13) + 0.032 * Math.sin(u * 42) + 0.02 * Math.sin(85 * u)) *
            h,
      )
    }
    c.lineTo(w, hz + 8)
    c.fill()
  }
  if (hz < h) {
    const grad = c.createLinearGradient(0, hz, 0, hz + h * 0.64)
    grad.addColorStop(0, '#8ea8c9')
    grad.addColorStop(0.53, '#bed0e1')
    grad.addColorStop(1, '#7192b7')
    c.fillStyle = grad
    c.fillRect(0, hz, w, h - hz)
  }
}
function dot(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, Math.max(0.34, r), 0, tau)
  c.fillStyle = color
  c.fill()
}
export function paintedWorld(canvas: HTMLCanvasElement, g: Game, image: HTMLImageElement) {
  const c = canvas.getContext('2d')!,
    v = V(),
    q: Queue[] = []
  let w = 0,
    h = 0,
    focal = 0,
    t = 0,
    cam: T.PerspectiveCamera
  let cue = lights(g)
  const returnView = document.createElement('canvas')
  let keepsake: Photo | undefined
  const memento = new Image()
  const project = (x: number, y: number, z: number) => {
    v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse)
    if (v.z > -0.075) return null
    const k = focal / -v.z
    return { x: w * 0.5 + v.x * k, y: h * 0.5 - v.y * k, k, z: -v.z }
  }
  function sprite(
    kind: Kind,
    x: number,
    y: number,
    z: number,
    H: number,
    index = 0,
    angle = 0,
    opacity = 1,
    width = 1,
  ) {
    const a = project(x, y + H * 0.5, z)
    if (!a) return
    const img = paint(kind, index),
      hh = Math.min(H * a.k, h * 5.35),
      ww = ((hh * img.width) / img.height) * width
    if (a.x < -ww * 0.57 || a.x > w + ww * 0.57 || a.y < -hh * 0.56 || a.y > h + 0.56 * hh) return
    const ground = project(x, y, z)
    // The painted chalet's chimney cap is at (530,88) on its 680x800
    // artwork. Align that detail with the same target ray used for scoring.
    const round = g.round
    if (kind === 'chalet' && round?.id === 'sky' && round.blend > 0.25 && index === 100 + round.roof) {
      const amount = smooth((round.blend - 0.25) / 0.75)
      a.x = mix(a.x, w * round.flag[0] - (530 / 680 - 0.5) * ww, amount)
      a.y = mix(a.y, h * round.flag[1] - (88 / 800 - 0.5) * hh, amount)
    }
    if (kind === 'spruce') {
      // Project the tip at its own depth. A billboard centred halfway up
      // a tall tree would otherwise extend well into the sky above its star.
      const tip = project(star.x, star.y, star.z)
      if (tip && ground && Math.abs(cam.getWorldDirection(V()).y) > 0.15) {
        a.y = tip.y + 0.445 * hh
      }
    }
    q.push({
      z: a.z,
      draw: () => {
        c.save()
        c.globalAlpha = opacity
        if (ground && ground.z > 1.2 && y < 0.15 && kind !== 'arch' && kind !== 'chime') {
          c.save()
          c.translate(ground.x, ground.y)
          c.scale(1, 0.2)
          glow(c, 0, 0, ww * 0.63, '#14233c', 0.6)
          c.restore()
        }
        c.translate(a.x, a.y)
        c.rotate(angle)
        if (kind === 'spruce' && cue.dusk > 0) {
          // The painted tree has lights baked in. Reveal the bright image
          // behind the same moving boundary as the instanced ornaments.
          c.save()
          c.globalAlpha *= 1 - 0.92 * cue.dusk
          c.drawImage(img, -ww / 2, -hh / 2, ww, hh)
          c.restore()
          if (cue.rise > 0) {
            const edge = hh * (0.446 - 0.89 * clamp(cue.rise / 14.25))
            c.save()
            c.beginPath()
            c.rect(-ww / 2, edge, ww, hh)
            c.clip()
            c.drawImage(img, -ww / 2, -hh / 2, ww, hh)
            c.restore()
            glow(c, 0, edge, hh * 0.17, '#ffd677', cue.dusk * 0.51)
          }
          glow(c, 0, hh * 0.21, hh * 0.12, '#ffc457', cue.pulse * 0.72)
        } else c.drawImage(img, -ww / 2, -hh / 2, ww, hh)
        if (kind === 'spruce') {
          if (cue.bloom) glow(c, 0, -hh * 0.445, hh * 0.36, '#ffde7f', cue.bloom * 0.87)
          for (const [n, u, b] of ornaments) {
            const y = n * 0.775 - 0.369,
              x = (u - 0.5) * (0.8 * n + 0.074)
            const phase = clamp(g.fx.lit ? 0.56 : 1 - Math.abs(1 - n - (t - g.fx.finale) / 4) * 17)
            const power = (0.46 + 0.49 * Math.cos(t * 2 + n * 8 + b * 38)) ** 6
            if (power + phase < 0.095) continue
            c.globalAlpha = clamp(power + phase) * (cue.rise < (1 - n) * 14.25 ? 1 - 0.94 * cue.dusk : 1)
            dot(c, x * ww, y * hh, hh * (0.0014 + 0.0017 * phase), '#ffed96')
          }
          c.globalAlpha = 1
          if (g.fx.lit || Math.abs(t - g.fx.glint - 0.43) < 0.34)
            glow(c, 0, -hh * 0.445, hh * 0.131, '#ffca41', 0.73)
        }
        if (kind === 'arch') {
          c.font = '600 ' + ww * 0.026 + 'px Georgia,serif'
          c.textAlign = 'center'
          c.fillStyle = '#ffe7a0'
          c.fillText(g.wish.to || 'Noël', -ww * 0.319, hh * 0.063, ww * 0.119)
          glow(c, -ww * 0.319 + Math.sin(t * 2) * ww * 0.009, -hh * 0.07, hh * 0.18, '#ffb337', 0.36)
        }
        if (kind === 'chime') {
          const dt = t - g.fx.struck[index]
          glow(c, 0, hh * (clamp(dt * 1.5) - 0.5), hh * 0.29, '#ffe19c', Math.exp(-dt * 2.4))
        }
        if (kind === 'mug')
          for (let i = 0; i < 4; i++) {
            const p = (t * 0.74 + i * 0.25) % 1
            glow(
              c,
              ww * 0.076 * Math.sin(t * 3 + i),
              -hh * (0.45 + p * 1.66),
              hh * (0.18 + p * 0.37),
              '#ffffff',
              0.67 * (1 - p),
            )
          }
        c.restore()
      },
    })
  }
  function polygon(points: T.Vector3[], color: string) {
    const p = points.map((v) => project(v.x, v.y, v.z))
    if (p.some((a) => !a)) return
    const z = p.reduce((s, v) => s + v!.z, 0) / p.length
    q.push({
      z,
      draw: () => {
        c.beginPath()
        for (const v of p) c.lineTo(v!.x, v!.y)
        c.closePath()
        c.fillStyle = color
        c.fill()
      },
    })
  }
  function paintVillage() {
    const skyward = g.intro < 32
    const pitch = skyward ? cam.rotation.x : Math.asin(clamp(cam.getWorldDirection(V()).y, -1, 1))
    const hz = h / 2 + Math.tan(pitch) * focal,
      fx = g.fx
    // Keep the globe edge in sight over the engine and on elevated passes.
    const eye = cam.position
    const along = eye.x * Math.sin(g.feet.yaw) + eye.z * Math.cos(g.feet.yaw)
    const rimDepth = Math.max(
      1,
      along + Math.sqrt(Math.max(0, along * along + 53.59 ** 2 - eye.x ** 2 - eye.z ** 2)),
    )
    const line = h * 0.5 + Math.tan(clamp(pitch + Math.atan2(eye.y, rimDepth), -1.46, 1.46)) * focal
    skyLayer(c, w, h, g.visit.active ? line : hz, t, g.feet.yaw, g)
    q.length = 0
    surrounds(c, w, h, g, decoded, project, q)
    paintGateways(c, g, w, h, decoded, project, q)
    for (const [x, z, H] of pines) sprite('pine', x, 0, z, H, 0, 0.009 * g.wind)
    places.forEach(({ x, z, kind, yaw }, i) => {
      if (kind === 'toys') return
      const tower = kind === 'tower',
        cocoa = kind === 'cocoa'
      const d = cam.position.distanceTo(V(x, 1.65, z))
      const shift = cocoa ? 2.12 : tower ? 0 : 2.05 * clamp((13 - d) / 8)
      sprite(
        tower ? 'tower' : cocoa ? 'cocoa' : 'chalet',
        x + Math.sin(yaw) * shift,
        0,
        z + Math.cos(yaw) * shift,
        tower ? 18 : cocoa ? 4.53 : 7.6 + (i % 3) * 0.38,
        tower || cocoa ? 0 : i === 0 && t - fx.door < 3 ? 6 : 100 + i,
      )
    })
    for (const [x, z] of lamps) {
      const p = project(x, 0.02, z)
      if (p && p.y > hz && p.z > 1.2) {
        c.save()
        c.translate(p.x, p.y)
        c.scale(1, 0.35)
        glow(c, 0, 0, p.k * 2.7, '#ffc157', 0.46)
        c.restore()
      }
      sprite('lamp', x, 0, z, 3.5)
    }
    for (let j = 0; j < 4; j++) {
      const z = [18, 13, 10, -10][j]
      let prev: ReturnType<typeof project> = null
      for (let i = 0; i < 29; i++) {
        const a = i / 28,
          point = project((a - 0.5) * 9, 4.96 - Math.sin(a * Math.PI), z - a * 0.8)
        const old = prev
        prev = point
        if (!old || !point || point.z < 0.4 || point.y < -0.4 * h) continue
        q.push({
          z: point.z,
          draw: () => {
            const { x, y, k } = point
            c.lineWidth = Math.max(1, k * 0.012)
            c.strokeStyle = '#122030'
            c.beginPath()
            c.moveTo(old.x, old.y)
            c.lineTo(x, y)
            c.stroke()
            glow(c, x, y, k * 0.183, i % 3 ? '#ffad39' : '#fa4236', 0.55)
            dot(c, x, y, k * 0.043, i % 5 ? '#fff1b9' : '#f8373a')
          },
        })
      }
    }
    const local = (
      name: Resident,
      x: number,
      y: number,
      z: number,
      height: number,
      index: number,
      angle = 0,
    ) => {
      const wave = g.mode === 'walk' && !g.visit.active && g.people.place(name, x, y, z, height, t)
      sprite(
        name === 'moss' ? 'dog' : 'person',
        x,
        y + (wave ? 0.11 * Math.abs(Math.sin(t * 7)) : 0),
        z,
        height,
        index,
        angle + (wave ? 0.17 * Math.sin(t * 5) : 0),
      )
    }
    if (g.mode === 'walk' && !g.visit.active) {
      travellers.forEach((key, i) => {
        const { foot, height } = patrol(i, t)
        if (foot.distanceTo(cam.position) < 16)
          local(
            key,
            foot.x,
            foot.y,
            foot.z,
            height,
            Number(staff[key].portrait.slice(-1)),
            0.09 * Math.sin(t * 5 + i),
          )
      })
    }
    const pawZ = 11.2 + 4.6 * Math.sin(t * 0.32),
      pawX = -1.85 + 1.15 * Math.sin(t * 0.64)
    const pup = g.people.stroll(g, new T.Vector3(pawX, 0, pawZ), t)
    local('moss', pup.x, pup.y + 0.034 * Math.abs(Math.sin(t * 6)), pup.z, 0.66, 0)
    sprite('person', -3.29, 0, 13, 1.74, 0, 0.09 * Math.sin(t * 1.2))
    local('ellis', 4.69, 0, 5.58, 1.79, 1, 0.022 * Math.sin(t))
    local('dot', 5.45, 0, 6.01, 1.69, 2)
    const child = 11.55 + 1.8 * Math.sin(t * 0.48)
    local('theo', 2.33, 0.046 * Math.abs(Math.sin(t * 4)), child, 1.13, 3)
    sprite('sled', 2.6, 0, child + 0.87, 0.44)
    sprite('person', 3.3, 0, 17.7, 1.66, 4, 0.086 * Math.sin(t * 1.6))
    for (let i = 0; i < 2; i++)
      local(
        skaters[i],
        14 + 2.1 * Math.sin(0.54 * t + i * 3),
        0,
        4 + 2.1 * Math.cos(0.54 * t + i * 3),
        1.66,
        5,
        0.15 * Math.sin(t + i),
      )
    for (let j = 0; j < 4; j++)
      local(
        choir[j],
        1.16 + j * 0.716,
        0,
        9.34 + Math.cos(j) * 0.32,
        1.41 + (j % 2) * 0.19,
        j,
        0.088 * Math.sin(2.68 * t + j * 0.2),
      )
    for (let i = 0; i < 5 && g.eve.scene < 0; i++) {
      const a = t * (0.24 + i * 0.027) + i * 2.1
      local(
        walkers[i],
        -1.04 + 1.58 * Math.cos(a) + 0.43 * i,
        0.036 * Math.abs(Math.sin(t * 5)),
        7.4 + 2.13 * i + 2.6 * Math.sin(a),
        1.18 + 0.44 * (i % 2),
        (i + 2) % 6,
        0.05 * Math.sin(t * 5.8 + i),
      )
    }
    if (g.mode === 'walk' && !g.visit.active) {
      local('rory', -1.04, 0, 19.94, 1.68, 4, 0.06 * Math.sin(2 * t))
      for (const [i, s] of [-1, 1].entries())
        local(kids[i], s * 1.98, 0, 17.1 + s * 0.52, 1.22, 3 + i, 0.1 * Math.sin(t * 2 + s))
      local(
        'robin',
        1.25 + 1.4 * Math.sin(t * 0.417 + 0.83),
        0,
        16.07 + 1.07 * Math.cos(t * 0.417 + 0.83),
        1.56,
        4,
      )
    }
    const bustle = g.kingdom.auto ? smooth((g.trip - 25) / 5.76) : 0.5 + 0.5 * Math.sin(t * 0.57)
    local('lou', 3.7 - 3.95 * bustle, 0, 23.7 + 0.39 * bustle, 1.36, 3, 0.116 * Math.cos(t * 7.3))
    local('otis', -1.1, 0, 24.2, 1.71, 1, 0.09 * Math.sin(t * 2))
    if (g.eve.scene > 1) {
      sprite('person', 1.21, 0, 1.64, 1.38, 3, 0.12 * Math.sin(4 * t))
      sprite('person', 1.86, 0, 0.55, 1.74, 4, 0.071 * Math.sin(3 * t))
      sprite('person', -1.79, 0, 1.34, 1.09, 2, 0.096 * Math.cos(t * 4.1))
    }
    sprite('fountain', 6, 0, 4, 2.85)
    sprite('lever', 0, 0, 1.15, 1.33, 0, Math.sin(clamp((t - fx.finale) * 2) * Math.PI) * 0.45)
    sprite('spruce', 0, 0, -3, 15, fx.lit ? 1 : 0)
    const gem = featured(g.wish)
    if (gem && fx.lit) {
      if (gem !== keepsake) {
        keepsake = gem
        memento.src = gem.src
      }
      const p = project(0.83, 4.18, 0.3)
      if (p && p.z > 1.1 && memento.naturalWidth)
        q.push({
          z: p.z,
          draw: () => {
            c.save()
            c.translate(p.x, p.y)
            const r = 0.42 * p.k
            c.strokeStyle = '#ffdd8b'
            c.lineWidth = r * 0.093
            c.beginPath()
            c.moveTo(0, -1.82 * r)
            c.lineTo(0, -r)
            c.stroke()
            c.beginPath()
            c.arc(0, 0, r, 0, tau)
            c.stroke()
            c.clip()
            printPhoto(c, memento, gem, -r, -r, r * 2, r * 2)
            c.restore()
          },
        })
    }
    const keys = g.round?.id === 'chimes' && !g.round.done ? 5 : 8
    for (let i = 0; i < keys; i++) {
      const d = t - fx.struck[i]
      sprite('chime', 8.6, 0.36 + i * 0.105, 7 - i, 2.3 - i * 0.105, i, 0.17 * Math.exp(-d) * Math.sin(9 * d))
    }
    for (let i = 0; i < 26; i++) {
      const z = -1 - (8 * i) / 26,
        p = -1 - (8 * (i + 1)) / 26,
        y = ground(10.5, z),
        Y = ground(10.5, p)
      polygon([V(9, y, z), V(12, y, z), V(12, Y, p), V(9, Y, p)], i % 2 ? '#976443' : '#865537')
      for (const x of [9, 12]) {
        polygon([V(x, y + 1, z), V(x, y + 0.86, z), V(x, Y + 0.86, p), V(x, Y + 1, p)], '#77442b')
        if (i % 3 === 0)
          polygon([V(x, y, z), V(x, y + 1, z), V(x, Y + 1, z - 0.14), V(x, Y, z - 0.14)], '#513221')
      }
    }
    sprite(
      'bell',
      11.55,
      2.02,
      -4.8,
      1.37,
      0,
      g.round?.id === 'bridge' && !g.round.done
        ? -0.34 * g.round.beat
        : Math.sin((t - fx.swingAt) * 6) * Math.exp(-(t - fx.swingAt) * 0.8) * 0.5,
    )
    const sip = t - fx.mug,
      reach = smooth(sip / 1.15) * smooth((3.9 - sip) / 1.25)
    if (reach < 0.98) sprite('mug', -5.8, 1.05, 5.8, 0.39, 0, 0, 1 - reach)
    if (g.flight < 0 && g.mode === 'walk' && g.visit.active !== 'sky')
      sprite('santa', 1.82, 0.09, -8, 2.12, Math.floor(t * 3) % 2)
    if (g.flight >= 0) {
      const p = flightAt(g.flight)
      sprite('santa', p.x - 3, p.y - 1.2, p.z, 2.8, Math.round(t * 5) % 2, -0.09 * Math.sin(g.flight * tau))
    }
    sprite('arch', w < h ? 1.03 : 0, 0, 22, 4.79)
    for (const o of fx.marks)
      if (o.life > 0) {
        const p = project(o.p.x, o.p.y, o.p.z)
        if (p) {
          c.save()
          c.translate(p.x, p.y)
          c.scale(1, 0.51)
          glow(c, 0, 0, p.k * o.size, '#405078', o.life * 0.66, 0.51)
          c.restore()
        }
      }
    const guide = g.santa.host
    if (guide && !g.visit.active) {
      const { p, yaw, motion } = guide
      const a = project(p.x, p.y + 1.108, p.z)
      const bearing = Math.atan2(cam.position.x - p.x, cam.position.z - p.z)
      const direction = (Math.round(((bearing - yaw) * 8) / tau) + 16) % 8
      const step = Math.floor(t * (direction === 0 ? 5.26 : 4.13)) % (direction === 0 ? 5 : 4)
      const img = decoded.get('host' + direction + (motion < 0.08 && direction !== 0 ? 1 : step))!
      if (a && a.z > 0.36) {
        const size = a.k * 2.64
        q.push({
          z: a.z,
          draw: () => {
            c.save()
            const foot = project(p.x, p.y, p.z)
            if (foot) {
              c.translate(foot.x, foot.y)
              c.scale(1, 0.19)
              glow(c, 0, 0, 0.62 * a.k, '#1d2940', 0.72)
            }
            c.restore()
            c.drawImage(img, a.x - size / 2, a.y - size / 2, size, size)
            if (direction === 0) glow(c, a.x - 0.52 * a.k, a.y + 0.21 * a.k, 0.36 * a.k, '#ffae2a', 0.42)
          },
        })
      }
    }
    const railway = onAlpine(g) || g.visit.active === 'train'
    if (g.player.visible && !railway) {
      const xyz = g.player.position,
        p = project(xyz.x, xyz.y + 0.88, xyz.z)
      if (p)
        q.push({
          z: p.z,
          draw: () => {
            if (!g.player.seated) {
              const foot = project(xyz.x, xyz.y, xyz.z)
              if (foot) {
                c.save()
                c.translate(foot.x, foot.y)
                c.scale(1, 0.3)
                glow(c, 0, 0, p.k * 0.56, '#142034', 0.56)
                c.restore()
              }
            }
            portrait(c, g, w, h, cam)
          },
        })
    }
    if (cue.wave > 0) {
      const p = project(0, 0, -3)
      if (p) q.push({ z: p.z + 0.1, draw: () => {
        c.save()
        c.beginPath()
        c.ellipse(p.x, p.y, cue.wave * p.k, 0.25 * cue.wave * p.k, 0, 0, tau)
        c.strokeStyle = '#ffde80'
        c.lineWidth = Math.max(1, p.k * 0.41)
        c.globalAlpha = 0.86 * (1 - cue.wave / 33)
        c.stroke()
        c.restore()
      } })
    }
    paperFinale(c, g, decoded, project, q)
    q.sort((a, b) => b.z - a.z)
    for (const it of q) it.draw()
    if (cue.dusk) {
      c.save()
      c.globalAlpha = cue.dusk * 0.34
      c.fillStyle = '#071332'
      c.fillRect(0, 0, w, h)
      c.restore()
    }
    if (cue.sky) glow(c, w / 2, 0, w * 0.64, '#63f3c2', cue.sky * 0.23)
    for (const v of fx.bits)
      if (v.life > 0) {
        const p = project(v.p.x, v.p.y, v.p.z)
        if (!p) continue
        const rad = v.size * p.k * clamp(v.life * 2)
        if (v.p.y > 10 && v.len > 1.94 && v.color >= 2 && v.color < 6) {
          const k = Math.min(v.len - v.life, 0.26) * Math.min(1, v.life * 1.32)
          const a = project(v.p.x - v.v.x * k, v.p.y - v.v.y * k, v.p.z - v.v.z * k)
          if (a) {
            c.beginPath()
            c.moveTo(a.x, a.y)
            c.lineTo(p.x, p.y)
            c.lineWidth = Math.max(rad * 0.6, 0.5)
            c.strokeStyle = colours[v.color] + '99'
            c.stroke()
          }
        }
        if (v.color > 0 && v.color < 6) glow(c, p.x, p.y, rad * 3, colours[v.color], 0.41)
        dot(c, p.x, p.y, rad, colours[v.color])
      }
    for (const v of fx.shots)
      if (v.life > 0) {
        const p = project(v.p.x, v.p.y, v.p.z)
        if (p) dot(c, p.x, p.y, p.k * 0.104, '#fffbef')
      }
    if (g.trip > 2.85 && g.trip < 8.65) {
      const s = sparkAt(g.trip),
        p = project(s.x, s.y, s.z)
      if (p) {
        glow(c, p.x, p.y, p.k * 0.41, '#ff9226', 0.87)
        dot(c, p.x, p.y, p.k * 0.053, '#fff9ac')
      }
    }
    c.fillStyle = '#fff'
    for (let j = 0; j < (g.low ? 610 : 1260); j++) {
      const [x, y, z, r] = snow[j],
        p = project(x + Math.sin(t * 0.7 + y) * 0.82 + g.wind, (y + 180000 - t * (0.54 + r * 0.96)) % 18, z)
      if (p && p.x > 0 && p.x < w && p.y > 0 && p.y < h) {
        c.globalAlpha = 0.37 + r * 0.55
        dot(c, p.x, p.y, clamp(p.k * 0.017, 0.5, 3.5), cue.sky && j % 3 === 0 ? '#ffda88' : '#fff6df')
      }
    }
    c.globalAlpha = 1
    localLights(c, w, h, g, project)
    paintRoute(c, g, project)
    if (railway && g.player.visible) paintCoaches(c, w, h, g, cam, project)
    else if (!g.player.visible) {
      passengers(c, w, h, g, decoded, focal)
      if (railway) paintWindow(c, w, h, g)
      if (!railway || g.visit.view === 0) paintHelper()
    }
    if (reach > 0 && !g.player.visible) {
      const sz = reach * Math.min(w, h) * 0.27
      c.drawImage(paint('mug'), w * 0.52, h * 0.74 - sz * 0.5, sz * 1.2, sz)
    }
  }
  function paintHelper() {
    const o = g.social.guest
    if (!o || (g.kingdom.selected && ['wheel', 'sled', 'cable'].includes(g.kingdom.id))) return
    const p = project(o.foot.x, o.foot.y, o.foot.z)
    if (!p || p.z < 0.36) return
    const host = staff[o.key],
      img = decoded.get(host.portrait)
    if (!img) return
    const panorama = ['wheel', 'sky', 'sled', 'cable'].includes(host.job)
    const H = Math.min(h * (panorama ? 0.147 : 0.46), p.k * o.height)
    if (p.x < -H || p.x > w + H || p.y < 0 || p.y > h + H) return
    const rail = host.job === 'train' || host.job === 'alpine'
    const car = ['cable', 'wheel', 'sky'].includes(host.job)
    const ground = ['lake', 'stable', 'forest', 'caves'].includes(host.job)
    // Sprite art has a small transparent margin below the shoes. Anchor
    // the shoes to the projected deck, even when looking up or downhill.
    c.save()
    c.translate(p.x, p.y)
    c.scale(H, H)
    if (!ground && !['cable', 'wheel'].includes(host.job)) {
      const extent = h / H
      const span = rail ? 0.49 : car ? 1.05 : 0.45
      if (car && !panorama) {
        c.fillStyle = '#53142a'
        c.fillRect(-span, -0.27, span * 2, 0.31)
        c.fillStyle = '#ffbd66'
        c.fillRect(-span, -0.295, span * 2, 0.035)
        for (const x of [-span, span]) c.fillRect(x, -extent, 0.035, extent)
      }
      const velvet = c.createLinearGradient(0, 0, 0, 0.69)
      velvet.addColorStop(0, car ? '#274468' : '#864729')
      velvet.addColorStop(1, '#281529')
      c.fillStyle = velvet
      if (panorama) {
        // The side bench is fixed into the near edge of the car, with the
        // far side left open. Keep the portrait and the tap point aligned.
        const side = p.x < w * 0.5 ? -1 : 1
        const edge = side < 0 ? -p.x / H : (w - p.x) / H
        const end = -side * 0.345
        c.fillRect(end, -0.055, edge - end, 0.197)
        c.fillStyle = '#7d203b'
        c.fillRect(end, 0.1, edge - end, 0.064)
        c.fillStyle = '#fbc074'
        c.fillRect(end, -0.062, edge - end, 0.032)
        c.fillRect(end, 0.161, edge - end, 0.017)
        c.fillRect(side * 0.27, 0.164, 0.046, 0.55)
      } else c.fillRect(-span, 0, span * 2, extent)
      c.fillStyle = '#febd62'
      if (!panorama) c.fillRect(-span, 0.097, span * 2, 0.035)
      c.fillStyle = '#401725'
      if (!panorama) c.fillRect(-span, 0.14, span * 2, 0.049)
    }
    c.fillStyle = '#10132c88'
    c.beginPath()
    c.ellipse(0, 0, 0.232, 0.046, 0, 0, tau)
    c.fill()
    c.drawImage(img, -0.32, panorama ? -0.923 : -0.968, 0.64, 1)
    c.restore()
  }
  function draw(camera: T.PerspectiveCamera) {
    cue = lights(g)
    cam = camera
    w = canvas.width
    h = canvas.height
    focal = h / (2 * Math.tan((cam.fov * Math.PI) / 360))
    t = g.time
    c.clearRect(0, 0, w, h)
    if (g.delivering) {
      const blend = smooth((g.delivery.time - 9.3) / 2.34)
      if (blend < 1) paintVillage()
      if (blend >= 1) christmasEve(c, w, h, g, decoded, image)
      else if (blend > 0) {
        if (returnView.width !== w || returnView.height !== h) {
          returnView.width = w
          returnView.height = h
        }
        christmasEve(returnView.getContext('2d')!, w, h, g, decoded, image)
        c.save()
        c.globalAlpha = blend
        c.drawImage(returnView, 0, 0)
        c.restore()
      }
      if (blend >= 1 && returnView.width > 1) {
        returnView.width = returnView.height = 1
      }
      return
    }
    if (g.explore.room) {
      inside(c, w, h, cam, g)
      return
    }
    if (g.round?.hands.ready && (g.round.hands.active || (g.round.id === 'tree' && g.round.done === 'won'))) {
      drawHands(c, w, h, cam, g.round, decoded, paintVillage)
      return
    }
    if (g.intro < 21.37) {
      if (g.intro < 17.4) christmasEve(c, w, h, g, decoded, image)
      else paintVillage()
      paintPortal(c, w, h, g, decoded)
      return
    }
    if (g.intro > 49 && g.intro < 52) {
      paintVillage()
      const open = smooth((g.intro - 49) / 3)
      c.save()
      c.beginPath()
      const gap = (w * 0.5 + 8) * open
      c.rect(w / 2 - gap, 0, gap * 2, h)
      c.clip()
      bench(c, w, h, g, decoded)
      c.restore()
      return
    }
    if (!g.visit.outside && g.kingdom.selected && !onAlpine(g)) {
      paintDistrict(c, w, h, g, decoded)
      paintHelper()
      if (g.kingdom.id === 'sled' && g.rideHands && g.kingdom.gear === 0) {
        c.save()
        c.translate(w * 0.5, h)
        const d = Math.min(w, h * 0.58)
        c.scale(d, d)
        for (const sign of [-1, 1]) {
          const y = -0.36 + g.kingdom.state.drift * sign * 0.04
          c.lineCap = 'round'
          const limb = (color: string, r: number, a: number, b: number, x: number, z: number) => {
            c.beginPath()
            c.strokeStyle = color
            c.lineWidth = r
            c.moveTo(a * sign, b)
            c.lineTo(x * sign, z)
            c.stroke()
          }
          limb('#24345a', 0.114, 0.122, 0.02, 0.09, -0.245)
          limb('#422021', 0.114, 0.09, -0.24, 0.09, -0.294)
          limb('#143c35', 0.133, 0.4, 0.02, 0.277, y + 0.08)
          limb('#ffedca', 0.147, 0.277, y + 0.089, 0.269, y + 0.071)
          limb('#ad1839', 0.119, 0.26, y + 0.039, 0.25, y)
          limb('#d12946', 0.053, 0.219, y + 0.027, 0.196, y + 0.014)
        }
        c.restore()
      }
      return
    }
    if (!g.visit.outside && g.visit.active === 'factory') {
      bench(c, w, h, g, decoded)
      paintHelper()
      return
    }
    const entry = g.visit.outside ? 0 : smooth(g.entry)
    if (entry > 0.885) paintVillage()
    if (entry < 1) {
      const r = h * globePose(w / h).size * 0.5
      const zoom = 1 / (1 - entry * 0.932),
        d = (r * 2 * zoom * 1400) / (2200 * 0.618)
      const y = h * 0.5 - d * (0.5 + 0.27 * entry)
      c.save()
      c.globalAlpha = 1 - smooth((entry - 0.885) / 0.097)
      if (g.kingdom.overview) {
        const a = (((g.kingdom.azimuth / tau) % 1) + 1) * 16,
          first = Math.floor(a)
        const img = (n: number) => decoded.get('orbit' + (n % 16))!
        c.drawImage(img(first), (w - d) * 0.5, y, d, d)
        c.globalAlpha = a - first
        c.drawImage(img(first + 1), (w - d) * 0.5, y, d, d)
        c.globalAlpha = 1
      } else c.drawImage(image, (w - d) * 0.5, y, d, d)
      c.beginPath()
      c.arc(w * 0.5, y + d * 0.5, d * 0.481, 0, tau)
      c.clip()
      miniature(c, w, y, d, g, decoded)
      for (const [a, b, v] of pinpoints) {
        const j = (b + t * (0.04 + 0.037 * v)) % 0.677
        dot(
          c,
          w * 0.5 + d * (a - 0.5) * 0.94 + d * Math.sin(t + 31 * v) * 0.008,
          y + d * (0.029 + j),
          (0.48 + v) * d * 0.0021,
          '#fff7d8',
        )
      }
      c.restore()
    }
  }
  return { draw, dispose: releasePaint }
}
