import { useEffect, useRef } from 'react'
import type { Game } from './game.ts'
import { envelope } from './postArt.ts'
import { letterPose, releaseAt } from './delivery.ts'
import { ease } from './opening.ts'
import { clamp } from './layout.ts'

// The same envelope artwork, projected flight, and clock as the WebGL meshes.
// A static canvas is also used by the editor before the seal is broken.
export default function DeliveryPaint({ g, time }: { g: Game; time: () => number }) {
  const el = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = el.current!,
      c = canvas.getContext('2d')!
    const [back, flap, stamp, lining] = (['back', 'flap', 'wax', 'lining'] as const).map((part) => {
      const layer = document.createElement('canvas')
      layer.width = 1200
      layer.height = 780
      envelope(layer.getContext('2d')!, g.wish, part)
      return layer
    })
    let frame = 0,
      prev = -1,
      aspect = 0
    function draw() {
      const t = time(),
        dpr = Math.min(2, devicePixelRatio),
        w = Math.ceil(canvas.clientWidth * dpr),
        h = Math.ceil(canvas.clientHeight * dpr)
      if (t >= 20.78 || !h) return
      frame = requestAnimationFrame(draw)
      if (t < releaseAt || (t === prev && aspect === w / h)) return
      prev = t
      aspect = w / h
      if (w !== canvas.width || h !== canvas.height) {
        canvas.width = w
        canvas.height = h
      }
      c.clearRect(0, 0, w, h)
      const f = letterPose(t, aspect),
        s = f.scale * h
      const point = (x: number, y: number) => [w / 2 + x * h, h / 2 + y * h] as const
      if (t < 7.58) {
        c.save()
        c.globalCompositeOperation = 'lighter'
        for (let j = 1; j <= 82; j++) {
          const past = t - j * 0.011
          if (past < releaseAt) break
          const q = letterPose(past, aspect)
          c.globalAlpha = clamp(1 - j / 85) * clamp((7.58 - t) / 0.91)
          const [x, y] = point(
            q.x + 0.00067 * j * Math.sin(j * 1.33 + t * 4),
            q.y + 0.00061 * j * Math.cos(j * 3 + t * 4),
          )
          c.fillStyle = j % 3 ? '#ffbb3c' : '#fff5b5'
          c.beginPath()
          c.arc(x, y, h * (0.0016 + 0.001 * Math.sin(j * 13)), 0, 2 * Math.PI)
          c.fill()
        }
        c.restore()
      }
      c.save()
      c.translate(...point(f.x, f.y))
      c.rotate(f.roll)
      c.scale(s * Math.max(0.024, Math.abs(Math.cos(f.turn))), s * Math.cos(f.pitch))
      const hand = (side: number, thumb: boolean) => {
        if (!g.finalRead || !f.hands) return
        c.save()
        c.scale(side, 1)
        c.translate(0.47 + 0.47 * (1 - f.hands), 0.214 + 0.61 * (1 - f.hands))
        c.rotate(-0.36)
        if (!thumb) {
          c.fillStyle = '#10392d'
          c.fillRect(-0.109, 0.132, 0.215, 2)
          c.fillStyle = '#c09744'
          c.fillRect(-0.109, 0.226, 0.214, 0.015)
          c.fillStyle = '#77112e'
          c.beginPath()
          c.ellipse(0, 0.012, 0.105, 0.173, 0, 0, Math.PI * 2)
          c.fill()
          for (let j = 0; j < 9; j++) {
            c.fillStyle = j % 2 ? '#fbe3b9' : '#fff1dc'
            c.beginPath()
            c.ellipse(-0.099 + j * 0.025, 0.132, 0.025, 0.064, 0.03, 0, Math.PI * 2)
            c.fill()
          }
        } else {
          const g = c.createLinearGradient(-0.129, -0.057, 0.04, 0.05)
          g.addColorStop(0, '#ed4257')
          g.addColorStop(0.55, '#bc1c38')
          g.addColorStop(1, '#77112e')
          c.fillStyle = g
          c.shadowColor = '#49162172'
          c.shadowBlur = 5
          c.shadowOffsetY = 3
          c.beginPath()
          c.ellipse(-0.05, -0.012, 0.056, 0.115, -0.5, 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
      }
      for (const v of [1, -1]) hand(v, false)
      c.save()
      c.shadowColor = '#210e1466'
      c.shadowBlur = 21
      c.shadowOffsetY = 12
      c.drawImage(back, -0.5, -0.325, 1, 0.65)
      c.restore()
      c.save()
      c.translate(0, -0.325)
      c.scale(1, Math.cos(f.open * Math.PI))
      c.drawImage(f.open > 0.5 ? lining : flap, -0.5, 0, 1, 0.398)
      c.restore()
      if (f.seal > 0) {
        c.save()
        c.translate(0, 0.047)
        c.rotate(-0.25 * (1 - f.seal))
        c.globalAlpha = f.seal
        c.scale(1.22 - 0.22 * f.seal, 1.22 - 0.22 * f.seal)
        c.drawImage(stamp, -0.146, -0.095, 0.292, 0.19)
        c.restore()
      }
      for (const v of [1, -1]) hand(v, true)
      c.restore()
      const a = ease(t, 10, 11.15) * (1 - ease(t, 11.15, 12.14))
      if (a) {
        const ring = c.createRadialGradient(0.5 * w, 0.5 * h, 0.12 * h, 0.5 * w, 0.5 * h, 0.61 * h)
        ring.addColorStop(0, '#ffe1ab00')
        ring.addColorStop(1, '#ffe5a0bc')
        c.save()
        c.globalAlpha = a
        c.fillStyle = ring
        c.fillRect(0, 0, w, h)
        c.restore()
      }
    }
    draw()
    return () => {
      cancelAnimationFrame(frame)
      for (const layer of [back, flap, stamp, lining]) layer.width = 1
    }
  }, [g, time])
  return <canvas className="arrivalArt" aria-hidden="true" ref={el} />
}
