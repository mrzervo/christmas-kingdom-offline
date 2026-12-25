import { clamp } from './layout.ts'
import type { Game } from './game.ts'
import { acceptsMotion } from './snowfall.ts'

type Sample = {x: number | null; y: number | null; z: number | null}
type Input = { acceleration?: Sample | null; accelerationIncludingGravity?: Sample | null; timeStamp: number }
const valid = (a?: Sample | null) => a && (Number.isFinite(a.x) || Number.isFinite(a.y) || Number.isFinite(a.z))
const axis = (n: number | null) => Number.isFinite(n) ? n! : 0
const preference = 'kingdom.shakeSnow.v1'
export function motionAPI() {
  if (typeof window === 'undefined' || typeof window.DeviceMotionEvent !== 'function' || !window.isSecureContext) return
  return window.DeviceMotionEvent as typeof DeviceMotionEvent & { requestPermission?: () => Promise<string> }
}
export function motionPreference() {
  try { return localStorage.getItem(preference) } catch { return null }
}
export function autoMotion() {
  const device = motionAPI()
  if (!device || device.requestPermission || motionPreference() === 'off') return false
  return (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) || motionPreference() === 'on'
}
export async function chooseMotion(g: Game, on: boolean) {
  const device = motionAPI()
  if (on && (!device || g.reduced)) return false
  if (on && device?.requestPermission) {
    try {
      if (await device.requestPermission() !== 'granted' || g.reduced) return false
    } catch { return false }
  }
  g.kingdom.motion = on
  try { localStorage.setItem(preference, on ? 'on' : 'off') } catch {}
  g.notify()
  return true
}

// Ignore ordinary tilts. A light shake needs two opposite impulses. A firm
// one is enough on its own. Never compare samples from different sensors.
export function shakeDetector() {
  let x = 0, y = 0, z = 0, last = -1000, gravity = false
  let px = 0, py = 0, pz = 0, peak = -1000
  let fired = -1000, level = 0
  function clear() { last = peak = fired = -1000; level = 0 }
  function sample(e: Input) {
    const raw = !valid(e.acceleration)
    const a = raw ? e.accelerationIncludingGravity : e.acceleration
    if (!a || !valid(a)) { clear(); return 0 }
    const now = e.timeStamp, gap = now - last
    const nx = axis(a.x), ny = axis(a.y), nz = axis(a.z)
    const dx = nx - (raw ? x : 0), dy = ny - (raw ? y : 0), dz = nz - (raw ? z : 0)
    const fresh = gravity !== raw || gap > 380 || gap < 0
    gravity = raw
    x = nx; y = ny; z = nz; last = now
    if (fresh) { peak = -1000; if (raw) return 0 }
    const magnitude = Math.hypot(dx,dy,dz)
    if (magnitude < 5.4) return 0
    const reversal = now - peak <= 380 && now - peak >= 32 && dx*px + dy*py + dz*pz < -.25*magnitude*Math.hypot(px,py,pz)
    if (now - peak >= 32) { px = dx; py = dy; pz = dz; peak = now }
    if (!reversal && magnitude < 17) return 0
    const power = clamp(.34 + (magnitude - 5.4) / 25, .34, 1)
    if (now - fired < 1350 && power <= level + .18) return 0
    level = power; fired = now
    return power
  }
  return {sample,clear}
}
export function bindSnowMotion(g: Game, camera: { position: Game['feet']['eye'] }) {
  if (!motionAPI() || !g.kingdom.motion || g.reduced) return
  const detector = shakeDetector()
  function listen(e: DeviceMotionEvent) {
    if (document.hidden || !acceptsMotion(g)) { detector.clear(); return }
    const power = detector.sample(e)
    if (power > 0) {
      const view = camera.position
      // High rides have a separate eye point. During entry the lens can
      // still be outside the glass, so use the visitor until it is inside.
      const inside = g.entry >= .99 && Math.hypot(view.x, view.y - 16, view.z) < 52
      g.kingdom.shake(power, inside && g.mode === 'tour' ? view : g.feet.eye)
    }
  }
  window.addEventListener('devicemotion', listen, {passive:true})
  document.addEventListener('visibilitychange', detector.clear)
  return () => {
    window.removeEventListener('devicemotion', listen)
    document.removeEventListener('visibilitychange', detector.clear)
  }
}
