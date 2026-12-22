import { illustratedSeat } from './illustratedSeat.ts'
import { featured, printPhoto, type Photo } from './memories.ts'
const mantel = new WeakMap<Photo, HTMLImageElement>()
import { districtMoments } from './pocketLife.ts'
import { glow } from './hearth.ts'
import { clamp, smooth, seed, tau } from './layout.ts'
import type { Game } from './game.ts'
import { districts, site, venues, type Place } from './kingdom.ts'
type Context = CanvasRenderingContext2D
type Assets = Map<string, HTMLImageElement>
const random = seed(754)
const specks = Array.from({ length: 190 }, () => [random(), random(), random()])
const sets: Partial<Record<Place, [number, number]>> = {
  alpine: [9, 16],
  carousel: [6, 8.6],
  belt: [5, 10],
  wheel: [8, 14],
  cable: [5, 22],
  sled: [5, 10],
  lake: [5, 7.85],
}
// A small set of views exported by the scene renderer is used only after a
// WebGL failure. Actions, clock, notes, motion and particles stay live.
export function paintDistrict(c: Context, w: number, h: number, g: Game, pics: Assets) {
  const k = g.kingdom,
    id = k.id,
    s = k.state,
    t = g.time,
    life = t - s.hit
  const size = Math.max(w, h),
    u = s.phase
  const [count, duration] = sets[id] ?? [1, 1]
  const arcade = id === 'midway' && g.round?.id === 'midway' && !g.round.done
  const phase =
    id === 'cable'
      ? k.gondola * (count - 1)
      : id === 'midway'
        ? arcade
          ? 0
          : k.target
        : id === 'stable'
          ? k.deer
          : id === 'lake' && !s.skate
            ? 0
            : ((u % duration) / duration) * count
  const seat = illustratedSeat(g, w, h)
  const reverse = s.reverse && (id === 'wheel' || id === 'cable')
  const key = (i: number) =>
    (seat ? pics.get('passenger' + id + i) : reverse ? pics.get('reverse' + id + i) : undefined) ??
    pics.get(i === 0 ? 'spot' + id : 'frame' + id + i)!
  const a = Math.floor(phase),
    b = (a + 1) % count
  const f = count === 1 ? 0 : smooth((phase - a - 0.57) * 2.33)
  const drift = id === 'sled' ? s.drift * 0.087 : 0,
    jump = id === 'sled' ? Math.sin(Math.PI * clamp((t - s.lift) / 1.08)) * 0.071 : 0
  const zoom = g.reduced ? 1 : 1.1 + 0.04 * Math.sin(0.64 * u)
  const scale = seat?.scale ?? zoom * size
  const x =
    seat?.x ??
    w * 0.5 + ((g.reduced ? 0 : 0.03 * Math.sin(0.91 * u)) + Math.sin(g.look.x) * 0.24 - drift) * size
  const y = seat?.y ?? h * 0.5 + (jump + Math.sin(g.look.y) * 0.15) * size
  c.save()
  c.fillStyle = '#09192d'
  c.fillRect(0, 0, w, h)
  if (id === 'dome' && k.aurora) c.filter = 'hue-rotate(' + k.aurora * 89 + 'deg)'
  const draw = (i: number) => c.drawImage(key(i), x - scale * 0.5, y - scale * 0.5, scale, scale)
  draw(a)
  if (f > 0.001) {
    c.globalAlpha = f
    draw(b)
    c.globalAlpha = 1
  }
  c.filter = 'none'
  if (arcade) {
    // The illustrated booth has three permanently painted prizes. Close the
    // velvet curtain behind the moving targets, including on wide displays.
    c.save()
    c.translate(x - scale / 2, y - scale / 2)
    c.scale(scale / 576, scale / 576)
    const velvet = c.createLinearGradient(0, 191, 0, 327)
    velvet.addColorStop(0, '#120d1b')
    velvet.addColorStop(0.6, '#521226')
    velvet.addColorStop(1, '#290b1b')
    c.fillStyle = velvet
    c.fillRect(112, 191, 352, 136)
    for (let i = 112; i < 464; i += 16) {
      c.fillStyle = '#1802134a'
      c.fillRect(i, 191, 6, 136)
      c.fillStyle = '#f56a590f'
      c.fillRect(i + 6, 191, 4, 136)
    }
    c.fillStyle = '#c79758'
    for (const edge of [112, 462]) c.fillRect(edge, 191, 2, 136)
    c.restore()
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  if (id === 'bakery') {
    const palette = ['#ffd990', '#f08fad', '#72edcc', '#fffad4']
    for (let i = 0; i < k.sweets * 3; i++)
      dot(x + (i - 5.5) * 0.016 * scale, y + 0.049 * scale, scale * 0.0072, palette[i % 4])
    for (let i = -6; i <= 6; i++)
      dot(x + i * 0.014 * scale, y + (-0.064 + Math.abs(i) * 0.008) * scale, scale * 0.0061, palette[k.icing])
    for (let i = 0; i < k.build; i++)
      dot(x + scale * 0.021 * (i - 1), y - scale * (0.083 + 0.009 * Math.sin(i)), 0.01 * scale, '#f67b71')
  }
  if (id === 'cottage') {
    const pic = featured(g.wish, true)
    if (pic) {
      let img = mantel.get(pic)
      if (!img) {
        img = new Image()
        img.src = pic.src
        mantel.set(pic, img)
      }
      if (img.naturalWidth) {
        c.save()
        c.translate(x, y - 0.145 * scale)
        c.scale(scale, scale)
        c.fillStyle = '#693516'
        c.fillRect(-0.082, -0.064, 0.164, 0.128)
        c.fillStyle = '#ffd578'
        c.fillRect(-0.079, -0.061, 0.158, 0.122)
        c.fillStyle = '#fff4cf'
        c.fillRect(-0.074, -0.056, 0.148, 0.112)
        printPhoto(c, img, pic, -0.0675, -0.05, 0.135, 0.1)
        c.restore()
      }
    }
  }
  if (id === 'cottage' && k.drawer)
    c.drawImage(pics.get('plaything00')!, x - size * 0.067, y + 0.07 * size, 0.135 * size, 0.135 * size)
  if (id === 'post') {
    const pos = k.sent ? smooth(life / 2) : 0
    c.save()
    c.translate(x, y - 0.41 * size * pos)
    c.rotate((t * 0.04) % 0.07)
    c.fillStyle = '#fbe7b6'
    c.fillRect(-size * 0.127, -size * 0.055, 0.254 * size, 0.129 * size)
    c.fillStyle = '#842433'
    c.textAlign = 'center'
    c.font = 'italic ' + size * 0.029 + 'px Georgia'
    c.fillText(g.wish.to || 'Noël', 0, 0, size * 0.192)
    c.font = size * 0.037 + 'px Georgia'
    c.fillText(['✦', '♠', '❄', '♥'][k.stamp], 0, size * 0.049)
    c.restore()
  }
  districtMoments(c, w, h, x, y, scale, g)
  if (id === 'forest' && k.friend)
    glow(c, x + 0.048 * size, y + 0.115 * size, size * 0.119, '#ffd585', 0.34, 0.22)
  if (id === 'sled' && k.gear) {
    c.save()
    c.translate(w * 0.5, h * 0.93)
    c.rotate(s.drift * 0.14)
    c.fillStyle = k.gear === 1 ? '#df1429' : '#169789'
    for (const sign of [-1, 1]) {
      c.beginPath()
      c.roundRect(
        k.gear === 1 ? sign * 0.103 * w : -w * 0.17,
        -0.19 * h,
        k.gear === 1 ? 0.063 * w : 0.34 * w,
        h * 0.32,
        35,
      )
      c.fill()
    }
    c.restore()
  }
  if (id === 'lake') {
    if (t - s.cast < 4) {
      const r = clamp((t - s.cast - 1.6) / 2.4)
      dot(x, y + size * 0.165, 0.011 * size, '#e34f27')
      glow(c, x, y + size * 0.165, (0.02 + 0.09 * r) * size, '#82edff', r ? 1 : 0.08)
    }
    if (s.last === 1 && life < 0.83)
      dot(
        x + size * 0.08 * life,
        y + size * (0.26 - life * 0.32 - 0.19 * Math.sin(life * 4)),
        size * (0.064 - 0.051 * life),
        '#fff',
      )
  }
  if (id === 'caves' && k.crystal) glow(c, x, y - 0.165 * size, size * 0.14, '#ffc655', 0.88, 0.19)
  for (const [a, b, d] of specks) {
    const x0 = w * ((a + t * 0.014 + 1) % 1),
      y0 = h * ((b + t * 0.038 * (0.3 + d)) % 1)
    c.globalAlpha = 0.25 + d * 0.58
    dot(x0, y0, Math.max(0.7, size * (0.00064 + 0.00152 * d)), '#fff9df')
    if (d > 0.93 && id === 'forest' && k.lights) glow(c, x0, y0, 0.029 * size, '#ffce66', 1, 0.16)
    if (life < 1.15) {
      const energy = life * 0.24 * size * d
      const px = w * 0.5 + Math.cos(a * tau) * energy,
        py = h * 0.5 + Math.sin(a * tau) * energy - 0.109 * size * life
      glow(c, px, py, 0.011 * size, '#ffbf58', 0.87 * (1 - life / 1.15), 0.16)
    }
  }
  c.restore()
}
export function paintGateways(
  c: Context,
  g: Game,
  w: number,
  h: number,
  pics: Assets,
  project: (x: number, y: number, z: number) => { x: number; y: number; k: number; z: number } | null,
  q: { z: number; draw: () => void }[],
) {
  for (const id of districts) {
    if (id === 'sled') continue
    const p = site(id).point(0, 2.69, 0),
      pt = project(p.x, p.y, p.z)
    if (!pt || pt.z < 2 || pt.z > 48) continue
    const r = Math.min(4.19 * pt.k, h * 0.62)
    if (pt.x < -r || pt.x > w + r) continue
    q.push({
      z: pt.z,
      draw: () => {
        c.save()
        const x = pt.x,
          y = pt.y
        if (pt.z < 14 && g.visit.active !== 'train' && !g.kingdom.selected) {
          c.fillStyle = '#c39251'
          c.beginPath()
          c.roundRect(x - 0.92 * r, y - 0.78 * r, 1.84 * r, r * 1.41, r * 0.11)
          c.fill()
          c.beginPath()
          c.roundRect(x - 0.9 * r, y - 0.76 * r, 1.8 * r, r * 1.37, r * 0.11)
          c.clip()
          c.drawImage(pics.get('spot' + id)!, x - 0.9 * r, y - 0.96 * r, 1.8 * r, 1.8 * r)
          c.fillStyle = '#06142feb'
          c.fillRect(x - 0.92 * r, y + r * 0.31, 1.84 * r, r * 0.4)
          c.fillStyle = '#ffe9a8'
          c.font = 'bold ' + r * 0.115 + 'px Georgia'
          c.textAlign = 'center'
          c.fillText(venues[id][1], x, y + 0.49 * r, r * 1.68)
        } else {
          // Place the chalet's foundation on the snow, including when the
          // camera is above the building on the high viaduct.
          const art = pics.get('chalet' + (100 + venues[id][0])) ?? pics.get('chalet100')!
          const foot = project(p.x, 0, p.z)
          c.drawImage(art, x - r, foot ? foot.y - r * 1.93 : y - r * 1.37, r * 2, r * 2)
        }
        c.restore()
      },
    })
  }
}
