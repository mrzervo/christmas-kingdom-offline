import type { Game } from './game.ts'
import { clamp, mix, smooth } from './layout.ts'

// Projected hats in the 576 px square ride frames, in frame order.
// The conversation pin moves with the same crop and blend as the vehicle.
const hats = {
  cable: [
    [186, 302],
    [176, 265],
    [168, 239],
    [162, 219],
    [157, 204],
  ],
  wheel: [
    [452, 340],
    [389, 307],
    [367, 273],
    [394, 241],
    [459, 231],
    [529, 251],
    [557, 287],
    [523, 319],
  ],
  sled: [
    [170, 318],
    [170, 318],
    [170, 318],
    [170, 318],
    [161, 389],
  ],
}
export function illustratedSeat(g: Game, w: number, h: number) {
  const k = g.kingdom,
    id = k.id,
    s = k.state
  if (!k.selected || !g.social.guest || s.reverse || !['cable', 'wheel', 'sled'].includes(id)) return
  const table = hats[id as keyof typeof hats],
    count = table.length
  const phase =
    id === 'cable' ? k.gondola * (count - 1) : id === 'wheel' ? ((s.phase % 14) * count) / 14 : k.sled * count
  const i = Math.floor(phase),
    a = table[i],
    b = table[(i + 1) % count],
    blend = smooth((phase - i - 0.57) * 2.33)
  const u = mix(a[0], b[0], blend) / 576 - 0.5,
    v = mix(a[1], b[1], blend) / 576 - 0.5
  const size = Math.max(w, h),
    t = s.phase
  const scale = size * (h > w ? 1.15 : 1.06)
  const drift = id === 'sled' ? s.drift * 0.087 : 0
  const jump = id === 'sled' ? Math.sin(Math.PI * clamp((g.time - s.lift) / 1.08)) * 0.071 : 0
  const pan = Math.sin(g.look.x) * 0.24 - drift + (g.reduced ? 0 : 0.01 * Math.sin(0.91 * t))
  const shiftX = clamp(
    w * 0.26 * Math.sign(u) - u * scale,
    -size * (id === 'wheel' ? 0.207 : 0.115),
    size * 0.126,
  )
  const shiftY = clamp(h * 0.412 - v * scale - h * 0.5, -size * 0.24, 0)
  const x = clamp(w / 2 + pan * size + shiftX, w - scale / 2, scale / 2)
  const y = clamp(h / 2 + (jump + Math.sin(g.look.y) * 0.15) * size + shiftY, h - scale / 2, scale / 2)
  return { x, y, scale, pinX: (x + u * scale) / w, pinY: (y + v * scale) / h }
}
