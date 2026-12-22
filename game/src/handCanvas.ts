import type { PerspectiveCamera } from 'three'
import type { Round, Point } from './challenges.ts'
import { heldTools } from './handArt.ts'
import { jointHeights, hooks } from './hands.ts'
import { ribbonColors } from './eve.ts'
import { smooth, clamp, tau } from './layout.ts'
import { glow } from './hearth.ts'

// The small Canvas renderer reuses captures of the models, split at the
// same joints. Its inputs, clock, projected targets and rewards are shared.
export function drawHands(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  c: PerspectiveCamera,
  r: Round,
  pics: Map<string, HTMLImageElement>,
  village: () => void,
) {
  const hand = r.hands,
    g = r.g,
    v = g.visit,
    unit = Math.min(w, h),
    t = g.time
  const focal = (h * 0.5) / Math.tan((c.fov * Math.PI) / 360)
  const image = (key: string) => pics.get('hand-' + key)!
  const plate = (key: string, opacity = 1) => {
    const s = 2.64 * focal
    ctx.globalAlpha = opacity
    const ptr = image(key),
      x = (w - s) * 0.5,
      y = (h - s) * 0.5
    ctx.drawImage(ptr, x, y, s, s)
    if (x > 0) {
      ctx.drawImage(ptr, 0, 0, 1, ptr.height, 0, y, x + 1, s)
      ctx.drawImage(ptr, ptr.width - 1, 0, 1, ptr.height, w - x - 1, y, x + 1, s)
    }
    ctx.globalAlpha = 1
  }
  const place = (img: HTMLImageElement, at: Point, size: number, tilt = 0, shift = 0) => {
    ctx.save()
    ctx.translate(at[0] * w, at[1] * h)
    ctx.rotate(-tilt)
    ctx.drawImage(img, -size * 0.5, size * (shift - 0.5), size, size)
    ctx.restore()
  }
  const prop = (name: string, pt: Point, size: number, angle = 0) => {
    const wide = size * unit * 1.2
    place(image(name), pt, wide, angle, name.startsWith('paint') ? 0.333 : 0)
  }
  ctx.save()
  ctx.fillStyle = '#2c2837'
  ctx.fillRect(0, 0, w, h)
  if (r.id === 'factory') {
    plate('works')
    const base = 1.144,
      world = focal / 2.127
    const turntable = (dy: number): Point => [0.5, 0.5 + ((1.44 - base - dy) * world) / h]
    const toy = hand.occupied ? v.toy : r.ticket[0]
    if (hand.occupied) {
      const u = v.craftTime
      const gift = u > 0.72
      const lift = smooth((u - 1.56) / 0.92)
      const size =
        world *
        (gift ? 0.683 : 1) *
        (gift ? smooth((u - 0.72) / 0.32) * (1 - lift) : 1 - smooth((u - 0.36) / 0.36))
      const sprite = gift ? pics.get('gift' + v.paint)! : image('enamel' + toy + v.paint)
      const x = w * 0.5 + lift * world * 0.74,
        y = turntable(0)[1] * h - lift * world * 1.31
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(lift * 0.57)
      ctx.drawImage(sprite, -size * 0.5, gift ? -size : -0.9 * size, size, size)
      if (gift) {
        ctx.fillStyle = '#' + ribbonColors[g.eve.ribbon].toString(16).padStart(6, '0')
        ctx.fillRect(-size * 0.068, -size * 0.7, size * 0.136, size * 0.66)
        for (const sign of [-1, 1]) {
          ctx.beginPath()
          ctx.ellipse(sign * size * 0.086, -size * 0.799, size * 0.131, size * 0.067, -0.55 * sign, 0, tau)
          ctx.fill()
        }
      }
      ctx.restore()
      glow(ctx, x, y - size * 0.5, 0.55 * world, '#fff1a3', Math.exp(-((u - 0.78) ** 2) * 12))
    } else {
      const drawShelf = () => prop('shelf', [0.5, hand.dock[0][1] + hand.yUnit * 0.102], 0.975)
      if (r.phase < 2) drawShelf()
      for (const i of [0, 1, 2]) {
        const first = r.phase < 2 && i !== hand.picked
        const key = (r.phase === 1 ? 'top' : 'base') + i
        if (first)
          place(image(key), hand.dock[i], (unit * 0.202) / [0.62, 0.84, 0.737][i], 0.03 * Math.sin(t * 2 + i))
      }
      if (r.phase >= 1) place(image('base' + toy), turntable(jointHeights[toy][0]), world)
      if (r.phase >= 2) {
        place(image('top' + toy), turntable(jointHeights[toy][1]), world)
        const amount = r.phase === 3 ? 1 : hand.paint
        if (amount > 0) {
          const img = image('enamel' + toy + r.ticket[1])
          ctx.globalAlpha = amount
          place(img, turntable(0.4), world)
          ctx.globalAlpha = 1
        }
      }
      if (r.phase < 2 && hand.cursor && hand.picked >= 0) {
        place(
          image((r.phase === 1 ? 'top' : 'base') + hand.picked),
          hand.cursor,
          (unit * 0.239) / [0.62, 0.84, 0.737][hand.picked],
          0.106,
        )
      }
    }
  } else if (r.id === 'stable') {
    const k = 'deer' + g.kingdom.deer
    ctx.save()
    const nod = g.reduced
      ? 0
      : Math.sin((t - hand.sparkAt) * 10) * Math.exp(-Math.max(0, t - hand.sparkAt) * 3) * unit * 0.02
    ctx.translate(0, nod)
    if (hand.turn < 1) plate(k + '0')
    if (hand.turn) plate(k + '1', hand.turn)
    ctx.restore()
    const nose = hand.noses[g.kingdom.deer]
    if (nose)
      for (let i = 0; i < 7; i++) {
        const f = (t * 0.59 + i * 0.024) % 1
        glow(
          ctx,
          nose[0] * w + (0.038 + 0.093 * f) * unit,
          nose[1] * h - (f * 0.16 - 0.052) * unit,
          unit * (0.01 + f * 0.057),
          '#ffeacb',
          0.17 * Math.sin(f * Math.PI),
        )
      }
  } else {
    village()
    if (r.id === 'tree')
      hooks.forEach((pos, i) => {
        if (i >= r.count) return
        const scale = focal / (unit * pos.distanceTo(c.position))
        prop('bauble' + i, hand.stations[i], 0.58 * scale, 0.108 * Math.sin(t * 2 + i))
      })
  }
  if (hand.active && hand.dock[0]) heldTools(r, prop)
  if (t - hand.sparkAt < 0.71)
    glow(
      ctx,
      w * hand.sparkPoint[0],
      h * hand.sparkPoint[1],
      unit * 0.18,
      '#fff3a2',
      0.67 * (1 - clamp((t - hand.sparkAt) / 0.71)),
    )
  ctx.restore()
}
