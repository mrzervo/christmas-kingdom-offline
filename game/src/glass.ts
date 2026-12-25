import { lamps as snowLamps } from './layout.ts'
import { snowDuration, snowLimit } from './snowfall.ts'
import * as T from 'three'
import { V, clamp, seed, tau, smooth } from './layout.ts'
import type { Game } from './game.ts'

// Orbit in room space, keeping the original front view as the tour entry.
export class Glass {
  yaw = 0
  tilt = 0
  zoom = 1
  spin = 0
  hold = false
  focusX = 0
  focusY = 0
  returning = 0
  recenter() {
    this.spin = 0
    this.hold = false
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw))
    this.returning = 0.49
  }
  focus(x: number, y: number) {
    this.returning = this.spin = 0
    if (this.zoom > 1.65) {
      this.recenter()
      return
    }
    this.focusX = clamp(x, -0.43, 0.43) * 104
    this.focusY = clamp(y, -0.43, 0.43) * 104
    this.zoom = 2.18
  }
  private last = 0
  private distance = 0
  private sign = 0
  private reversals = 0
  reset() {
    this.spin = this.yaw = this.tilt = this.reversals = this.distance = this.last = this.sign = 0
    this.returning = this.focusX = this.focusY = 0
    this.zoom = 1
    this.hold = false
  }
  drag(g: Game, dx: number, dy: number, ms: number, span: number) {
    this.returning = 0
    this.yaw -= (dx * 4.2) / span
    this.tilt = clamp(this.tilt - (dy * 1.98) / span, -0.148, 1.208)
    const elapsed = ms - this.last
    const sign = Math.sign(dx)
    if (elapsed > 190) {
      this.reversals = 0
      this.distance = 0
    }
    if (sign !== this.sign && sign) {
      if (this.distance > span * 0.075 && elapsed < 190) this.reversals++
      this.distance = 0
      this.sign = sign
    }
    this.distance += Math.abs(dx)
    const v = Math.abs(dx) / Math.max(8, elapsed)
    this.spin = g.reduced ? 0 : clamp((-dx * 4000) / span / Math.max(8, elapsed), -4, 4)
    this.last = ms
    if (this.reversals >= 2 && v > 0.32 && this.distance > span * 0.035) {
      this.reversals = this.distance = 0
      g.kingdom.shake()
      this.spin *= 0.18
    }
  }
  magnify(factor: number) {
    this.returning = 0
    this.zoom = clamp(this.zoom * factor, 0.72, 2.85)
    if (this.zoom <= 1) this.focusX = this.focusY = 0
  }
  compose(g: Game, c: T.PerspectiveCamera, dt: number) {
    if (this.returning > 0) {
      const scale = (Math.max(0, this.returning - dt) / this.returning) ** 2
      this.yaw *= scale
      this.tilt *= scale
      this.focusX *= scale
      this.focusY *= scale
      this.zoom = 1 + (this.zoom - 1) * scale
      this.returning = Math.max(0, this.returning - dt)
    }
    if (!this.hold) {
      this.yaw += this.spin * dt
      this.spin *= Math.exp(-dt * 4.4)
    }
    const age = g.time - g.kingdom.stormAt
    const rock = g.reduced || age < 0 ? 0 : 0.072 * Math.sin(age * 22) * Math.exp(-age * 3.6)
    const d = c.position.distanceTo(center)
    const a = 0.201 + this.tilt,
      b = (g.reduced ? 0 : -0.109) + this.yaw + rock
    c.position.set(d * Math.cos(a) * Math.sin(b), 16 + d * Math.sin(a), d * Math.cos(a) * Math.cos(b))
    c.far = Math.max(c.far, d + 660)
    c.lookAt(0, 18.7, 0)
    if (this.focusX || this.focusY)
      c.lookAt(
        V(this.focusX, -this.focusY, 0)
          .applyQuaternion(c.quaternion)
          .add(V(0, 18.7, 0)),
      )
    c.fov = (360 / Math.PI) * Math.atan(Math.tan((26 * Math.PI) / 180) / this.zoom)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
}
const center = V(0, 16, 0),
  rng = seed(12389)
const snow = Array.from({ length: 3200 }, () => [rng(), rng(), rng(), rng(), rng()])
// Launch a finite cloud from the snow bed, swirl, drift down and settle.
// Radial bound is computed from the glass sphere at each flake's elevation.
export function flurry(
  g: Game,
  count: number,
  emit: (x: number, y: number, z: number, size: number) => void,
) {
  const age = g.time - g.kingdom.stormAt
  const strength = g.kingdom.snowfall.power
  const duration = snowDuration(strength)
  if (g.mode !== 'globe' || g.reduced || age < 0 || age >= duration) return
  const max = Math.min(snow.length, count) * (g.low || g.quality === 0 ? .38 : 1) * (.36 + .64 * strength)
  for (let i = 0; i < max; i++) {
    const [u, v, w, b, d] = snow[i]
    const t = age - d * 0.39
    const life = (duration - d * .39) * (.61 + .39 * w)
    if (t < 0 || t >= life) continue
    const lift = 1 - (1 - clamp(t / (0.52 + u * 1.11))) ** 3
    const drop = clamp((t - 1.05) / (life - 1.05))
    const y = 0.24 + (24 + 38 * strength) * (0.12 + 0.88 * b) * lift * (1 - drop ** 1.2)
    const a = tau * v + (.36 + strength * .64) * (3.5 * lift + u * t * 0.96 + 0.25 * Math.sin(t * 3 + b))
    const r =
      Math.sqrt(Math.max(0, 54 ** 2 - (y - 16) ** 2)) *
      Math.sqrt(u) *
      (0.86 + 0.12 * Math.sin(t * 2 + v * 37))
    emit(Math.sin(a) * r, y, Math.cos(a) * r, (0.27 + 0.74 * d) * smooth((life - t) * 1.5))
  }
}
export function snowInGlass(root: T.Group, g: Game) {
  const geom = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(snowLimit * 3), 3).setUsage(T.DynamicDrawUsage)
  const radius = new T.BufferAttribute(new Float32Array(snowLimit), 1).setUsage(T.DynamicDrawUsage)
  geom.setAttribute('position', pos)
  geom.setAttribute('radius', radius)
  geom.setDrawRange(0, 0)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      height: { value: 750 },
      street: { value: 0 },
      lamps: { value: snowLamps.map(([x,z])=>new T.Vector2(x,z)) }
    },
    vertexShader: `uniform float height,street; uniform vec2 lamps[10];
    attribute float radius; varying vec4 shade;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*eye;
      float px=height*projectionMatrix[1][1]*radius/max(.05,-eye.z);
      gl_PointSize=clamp(px,1.,mix(17.,11.,street));
      float light=0.;
      for(int i=0;i<10;i++){
        vec3 delta=position-vec3(lamps[i].x,2.5,lamps[i].y);
        light+=1./(1.+dot(delta,delta));
      }
      vec3 color=mix(vec3(.84,.93,1.),vec3(1.,.78,.42),clamp(1.66*light,0.,1.));
      shade=vec4(mix(vec3(.91,.98,1.),color,street),
        .94*mix(1.,smoothstep(.38,1.45,-eye.z)*smoothstep(.16,1.6,px),street));
    }`,
    fragmentShader: `varying vec4 shade;
    void main(){float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(shade.rgb,shade.a*(1.-smoothstep(.15,.49,d)));}`,
  })
  const flakes = new T.Points(geom, mat)
  flakes.name = 'Snow in the kingdom'
  flakes.frustumCulled = false
  flakes.renderOrder = 10
  root.add(flakes)
  const view = new T.Vector2()
  flakes.onBeforeRender = (r) => {
    mat.uniforms.height.value = r.getDrawingBufferSize(view).y
  }
  return () => {
    let n = 0
    const emit = (x:number, y:number, z:number, s:number) => {
      pos.setXYZ(n, x, y, z)
      radius.setX(n++, s)
    }
    mat.uniforms.street.value = g.mode === 'globe' ? 0 : 1
    if (g.mode === 'globe') flurry(g, snow.length, emit)
    else g.kingdom.snowfall.draw(g, emit)
    flakes.visible = n > 0
    if (!n) return
    geom.setDrawRange(0, n)
    pos.needsUpdate = radius.needsUpdate = true
  }
}
