import { takeControls, closeGame } from './challenges.ts'
import { Vector2, PerspectiveCamera } from 'three'
import { V, clamp, walkable, ground, onBridge } from './layout.ts'
import type { Game } from './game.ts'
export class Feet {
  eye = V(-0.44, 1.65, 24.66)
  yaw = 0
  pitch = 0.177
  velocity = new Vector2()
  keys = new Set<string>()
  stick = new Vector2()
  walk = 0
  side = 1
  release() {
    this.keys.clear()
    this.velocity.set(0, 0)
    this.stick.set(0, 0)
  }
  move(dt: number, g: Game) {
    const down = (a: string, b: string) => Number(this.keys.has(a) || this.keys.has(b))
    const v = new Vector2(
      down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
      down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp'),
    )
      .add(this.stick)
      .clampLength(0, 1)
      .multiplyScalar(3.05)
    const freeLook = g.player.view >= 2 && g.player.allowed(g)
    const a = this.yaw + (freeLook ? g.player.spin + (g.player.view === 3 ? Math.PI : 0) : 0),
      c = Math.cos(a),
      s = Math.sin(a)
    v.set(c * v.x + s * v.y, -s * v.x + c * v.y)
    this.velocity.lerp(v, 1 - Math.exp(-dt * 11))
    if (dt > 0 && freeLook && g.player.view === 2 && this.velocity.length() > 0.09) {
      // Orbit turns the traveller with the walk. Keep yaw + spin unchanged so
      // the camera and the next movement input retain their world direction.
      const facing = Math.atan2(-this.velocity.x, -this.velocity.y)
      g.player.spin += this.yaw - facing
      this.yaw = facing
    }
    const p = this.eye,
      x0 = p.x,
      z0 = p.z
    const n = Math.max(1, Math.ceil(dt / 0.042))
    for (let i = 0; i < n; i++) {
      const x = p.x + (this.velocity.x * dt) / n,
        z = p.z + (this.velocity.y * dt) / n
      if (g.explore.room) {
        if (g.explore.move(x, p.z)) p.x = x
        if (g.explore.move(p.x, z)) p.z = z
        continue
      }
      if (x >= 3.63 && x < 4.08 && Math.abs(z - 17) < 0.93 && !g.visit.pending) {
        g.visit.go('factory')
        return
      }
      if (walkable(x, p.z)) p.x = x
      if (walkable(p.x, z)) p.z = z
    }
    this.walk += Math.hypot(x0 - p.x, z0 - p.z)
    if (this.walk >= 0.69) {
      this.walk %= 0.69
      this.side *= -1
      const foot = V(p.x + c * 0.11 * this.side, ground(p.x, p.z) + 0.012, p.z - s * 0.11 * this.side)
      const wood = !!g.explore.room || onBridge(p.x, p.z)
      if (g.explore.room) foot.y = g.explore.level(p.x, p.z)
      g.audio.cue(wood ? 'wood' : 'step', foot)
      if (!wood) g.fx.mark(foot, this.yaw, 0.105, false)
    }
    p.y =
      (g.explore.room && g.explore.sitting ? 1.04 : 1.65) +
      (g.explore.room ? g.explore.level(p.x, p.z) : ground(p.x, p.z)) +
      (g.reduced
        ? 0
        : 0.027 * Math.sin((this.walk / 0.69) * Math.PI * 2) * Math.min(1, this.velocity.length()))
  }
}
export function bindInput(target: HTMLCanvasElement, g: Game, c: PerspectiveCamera) {
  const bag = new AbortController(),
    o = { signal: bag.signal }
  const fingers = new Map<number, Vector2>()
  const gap = () => {
    const [a, b] = fingers.values()
    return b ? a.distanceTo(b) : 0
  }
  target.addEventListener(
    'wheel',
    (e) => {
      if (!g.controlling || !g.player.allowed(g)) return
      e.preventDefault()
      g.player.magnify(Math.exp(-e.deltaY * 0.0016))
    },
    { signal: bag.signal, passive: false },
  )
  let drag: { id: number; x: number; y: number; u: number; v: number; moved: boolean } | undefined
  function rotate(dx: number, dy: number) {
    if (g.explore.framing) {
      g.explore.framing = false
      g.notify()
    }
    const scale = 1.36 / Math.max(300, target.clientHeight)
    const f = g.feet
    if (g.player.allowed(g) && (g.player.view >= 2 || (g.visit.active && g.player.view === 1))) {
      g.player.drag(dx * scale, dy * scale)
      return
    }
    if (g.kingdom.overview) {
      g.kingdom.azimuth -= dx * scale * 3
      g.kingdom.elevation = clamp(g.kingdom.elevation + dy * scale, -0.24, 1.1)
      return
    }
    if (g.mode === 'tour' || g.visit.active) {
      if (g.visit.active === 'factory') {
        g.look.x = clamp(g.look.x - dx * scale, -0.72, 0.72)
        g.look.y = clamp(g.look.y - dy * scale, -0.45, 0.44)
        g.lastLook = g.time
        return
      }
      g.look.x -= dx * scale
      g.look.y = clamp(g.look.y - dy * scale, -1.1, 1.1)
      g.lastLook = g.time
    } else {
      f.yaw -= dx * scale
      f.pitch = clamp(f.pitch - dy * scale, -1.32, 1.38)
    }
  }
  target.addEventListener(
    'pointerdown',
    (e) => {
      if (!g.controlling || g.round || e.button !== 0) return
      // The first background tap wakes faded controls. An explicit Take over still works.
      if (g.mode === 'tour' && target.closest('main')?.classList.contains('quietTour')) return
      if (g.player.allowed(g)) {
        fingers.set(e.pointerId, new Vector2(e.clientX, e.clientY))
        if (fingers.size > 1) {
          target.setPointerCapture?.(e.pointerId)
          drag = undefined
          return
        }
      }
      if (drag) return
      if (!document.pointerLockElement) target.setPointerCapture?.(e.pointerId)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, u: e.clientX, v: e.clientY, moved: false }
    },
    o,
  )
  target.addEventListener(
    'pointermove',
    (e) => {
      if (!g.controlling || g.round) return
      const finger = fingers.get(e.pointerId)
      if (finger && fingers.size > 1 && g.player.allowed(g)) {
        const before = gap()
        finger.set(e.clientX, e.clientY)
        if (before > 12 && gap() > 12) g.player.magnify(gap() / before)
        return
      }
      finger?.set(e.clientX, e.clientY)
      if (document.pointerLockElement === target) {
        rotate(e.movementX, e.movementY)
        return
      }
      if (!drag || drag.id !== e.pointerId) return
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true
      if (drag.moved) rotate(e.clientX - drag.u, e.clientY - drag.v)
      drag.u = e.clientX
      drag.v = e.clientY
    },
    o,
  )
  target.addEventListener(
    'pointerup',
    (e) => {
      fingers.delete(e.pointerId)
      if (!drag || drag.id !== e.pointerId) return
      if (g.controlling && !g.round && !drag.moved) {
        const atGlass = g.intro < 32
        if (g.mode === 'tour') {
          takeControls(g)
          drag = undefined
          return
        }
        if (atGlass) {
          drag = undefined
          return
        }
        const r = target.getBoundingClientRect(),
          locked = document.pointerLockElement === target
        g.fx.pick(
          c,
          locked ? 0 : (2 * (e.clientX - r.left)) / r.width - 1,
          locked ? 0 : 1 - (2 * (e.clientY - r.top)) / r.height,
          true,
          locked && !!g.hint,
        )
      }
      drag = undefined
    },
    o,
  )
  target.addEventListener(
    'pointercancel',
    (e) => {
      fingers.delete(e.pointerId)
      drag = undefined
    },
    o,
  )
  target.addEventListener(
    'lostpointercapture',
    (e) => {
      fingers.delete(e.pointerId)
      if (drag?.id === e.pointerId) drag = undefined
    },
    o,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented || e.repeat) return
        if (document.pointerLockElement) document.exitPointerLock()
        else if (g.explore.table || g.explore.album) {
          e.preventDefault()
          g.explore.closeTable()
        } else if (g.explore.dialog) g.explore.dismiss()
        else if (g.lesson || g.chat || g.book) {
          // This Escape belongs to the top dialog, never to the game below.
          e.preventDefault()
          if (g.lesson) {
            if (g.lesson === g.round?.id && !g.round.done && g.round.t === 0) closeGame(g)
            else g.lesson = null
          } else if (g.chat) g.chat = null
          else g.book = false
          g.notify()
        } else if (g.panel) g.drawer('')
        else if (g.reading && !g.finalRead) g.closeLetter()
        else if (g.explore.room && !g.reading) g.explore.leave()
        return
      }
      if (g.round || !g.controlling || e.target instanceof HTMLInputElement) return
      if (e.code === 'KeyM' && !e.repeat) {
        g.drawer('map')
        return
      }
      if (g.mode === 'tour' && /^(Key[WEASD]|Arrow)/.test(e.code)) {
        takeControls(g)
        if (g.round) return
      }
      if (g.mode !== 'walk') return
      if (g.player.allowed(g)) {
        if (e.code === 'KeyB') g.social.returnBall(g)
        if (e.code === 'KeyC') g.social.duck(g)
        if (e.code === 'KeyV' && !e.repeat) g.player.switch(g, g.player.view + 1)
        if (e.code === 'Equal' || e.code === 'Minus') g.player.magnify(e.code === 'Equal' ? 1.18 : 1 / 1.18)
        if (e.code === 'Digit0') g.player.switch(g, g.player.view)
      }
      if (g.visit.active) {
        if (!e.repeat && /^(Key[AD]|ArrowLeft|ArrowRight|Space)$/.test(e.code)) {
          const d = e.code === 'Space' ? 0 : e.code === 'KeyA' || e.code === 'ArrowLeft' ? -1 : 1
          if (g.visit.active === 'sky' && d) g.kingdom.steer(d)
          if (g.visit.active === 'outing') g.kingdom.action(d + 1)
        }
        if (e.code === 'KeyE' && !e.repeat) g.fx.pick(c, 0, 0, true, true)
        return
      }
      if (e.code === 'KeyE' && !e.repeat) g.fx.pick(c, 0, 0, true, true)
      if (/^(Key[WASD]|Arrow)/.test(e.code)) {
        e.preventDefault()
        g.feet.keys.add(e.code)
      }
    },
    o,
  )
  window.addEventListener('keyup', (e) => g.feet.keys.delete(e.code), o)
  const interrupt = () => {
    g.feet.release()
    fingers.clear()
    drag = undefined
    g.round?.cancel()
    if (g.kingdom.selected && g.kingdom.id === 'sled') g.kingdom.steer(0)
  }
  window.addEventListener('blur', interrupt, o)
  document.addEventListener(
    'visibilitychange',
    () => {
      g.audio.hidden(document.hidden)
      g.resetClock = true
      interrupt()
    },
    o,
  )
  return () => bag.abort()
}
