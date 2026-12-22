import * as T from 'three'
import { V, seed, tau, clamp, mix } from './layout.ts'
import { group, kit, mesh, softMap, solid, type Surfaces } from './materials.ts'
import { ease, windowAt } from './opening.ts'
import type { Game } from './game.ts'
const { sin, cos, PI } = Math

// Knitted mittens are modelled around the fingertip, the fixed point of contact.
// Each palm, thumb, ribbed cuff and sleeve has its own joint.
function mitten(parent: T.Group, sign: number, m: Surfaces) {
  const hand = group(parent)
  hand.name = sign > 0 ? 'Right mitten' : 'Left mitten'
  hand.scale.x = sign
  const thumb = group(hand, V(-5.68, -15.3, 0))
  const wool = m.velvet.clone()
  wool.color.set(0xcd102a)
  wool.normalScale.setScalar(0.83)
  const border = m.snow.clone()
  border.color.set(0xffe4bb)
  border.emissive.set(0x371e0d)
  const knit = solid(0x73111d)
  knit.map = wool.map
  knit.normalMap = wool.normalMap
  const make = (o: T.Group, points: number[][], mat: T.Material, s: number) => {
    const curve = new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y)))
    return mesh(o, new T.LatheGeometry(curve.getPoints(54), 40), mat, V(), V(1, 1, s))
  }
  const palm = make(
    hand,
    [
      [0.02, -25],
      [6.8, -24],
      [7.31, -21],
      [8.44, -16],
      [8.81, -11],
      [8.31, -6.3],
      [6.46, -2.62],
      [3.68, -0.8],
      [0.01, 0],
    ],
    wool,
    0.573,
  )
  palm.rotation.z = 0.044
  make(
    thumb,
    [
      [0.01, -4],
      [2.22, -3.4],
      [3.46, -1],
      [3.24, 4.81],
      [2.57, 8],
      [0.94, 9.31],
      [0.01, 9.44],
    ],
    wool,
    0.97,
  )
  const sleeve = group(hand, V(0, -22, 0))
  make(
    sleeve,
    [
      [0.05, -229],
      [19, -223],
      [16, -126],
      [13.7, -46],
      [12.2, -18],
      [11.7, -12],
      [10.2, -6],
      [8.1, 2],
      [0.3, 3],
    ],
    knit,
    0.87,
  )
  make(
    sleeve,
    [
      [0.1, -8.8],
      [8, -8.79],
      [10.2, -7.14],
      [10.35, -0.26],
      [9.44, 1.74],
      [0.2, 2.24],
    ],
    border,
    0.82,
  )
  const details = kit(sleeve)
  for (let i = 0; i < 44; i++) {
    const a = (tau * i) / 44
    details.put('ball', border, V(sin(a) * 9.9, -3.2, cos(a) * 8.1), V(0.8, 4.7, 0.81))
  }
  for (const y of [-8, -6.5, 0.3])
    details.put('band', border, V(0, y, 0), V(10.04, 8.3, 9.53), new T.Euler(PI / 2, 0, 0))
  details.end()
  const pattern = kit(hand)
  const point = (x: number, y: number) => V(x, y, 5.05 - 0.033 * (x - 0.4) ** 2 - 0.014 * (y + 11.5) ** 2)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    const pt = (r: number, o = 0) => point(0.54 + sin(a) * r + cos(a) * o, -11.69 + cos(a) * r - sin(a) * o)
    pattern.beam(border, pt(0), pt(5.72), 0.245)
    for (const s of [-1, 1]) {
      pattern.beam(border, pt(3.5), pt(4.9, s * 1.38), 0.22)
      pattern.beam(border, pt(1.89), pt(2.86, s * 0.94), 0.19)
    }
    pattern.put('ball', border, pt(5.67), V(0.38, 0.38, 0.37))
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 1.77
    pattern.beam(border, point(x - 0.91, -19.35), point(x, -18.36), 0.24)
    pattern.beam(border, point(x, -18.36), point(x + 0.91, -19.35), 0.24)
  }
  pattern.end()
  const tip = sign === 1 ? V(16.8, 22.8, 0) : V(-29, 11.3, 0)
  tip.z = Math.sqrt(56 * 56 - tip.x * tip.x - (tip.y - 16) ** 2) + 1.42
  const reach = sign > 0 ? 9.94 : 11.17
  function pose(t: number) {
    const u = ease(t, reach - (sign > 0 ? 3.9 : 3.47), reach),
      v = ease(t, 13.38, 15.81)
    hand.visible = u > 0 && v < 1
    if (!hand.visible) return
    const s = 1 - u
    hand.position.copy(tip)
    hand.position.x += sign * (41 * s + 16 * sin(s * PI) + 43 * v)
    hand.position.y -= 100 * s - 9 * sin(s * PI) + 78 * v
    hand.position.z += 65 * s + 16 * sin(s * PI) + 15 * v
    hand.rotation.set(
      -0.74 + 0.24 * s - 0.084 * sin(PI * u) - 0.06 * v,
      sign * (-0.18 + 0.15 * u),
      sign * (0.456 - 0.18 * s - 0.22 * v),
      'YXZ',
    )
    thumb.rotation.set(-0.12 - 0.16 * u, 0.11, 0.94 - 0.44 * u + 0.14 * sin(PI * u), 'ZXY')
    sleeve.rotation.z = 0.13 + 0.21 * s - 0.12 * v
    sleeve.rotation.x = 0.18 - 0.26 * u + 0.16 * v
  }
  return { hand, tip, pose, reach }
}

const tunnel = `
uniform float t,opacity,aspect,energy,cover;
varying vec2 uvp;
float hash(float i){return fract(sin(mod(i,1867.)*127.1+311.7)*43758.5453);}
float sat(float x){return clamp(x,0.,1.);}
void main(){
 vec2 p=uvp*vec2(aspect,1.);
 float mt=t-14.;
 float r=length(p),a=atan(p.y,p.x);
 float v=1./(.105+r);
 float swirl=1.46*log(.157+r)+.52*mt+.38*sin(v*.68-1.74*mt);
 vec3 teal=vec3(.024,.82,.83);
 vec3 amber=vec3(1.,.47,.056);
 vec3 violet=vec3(.42,.09,1.);
 vec3 col=vec3(.002,.009,.04);
 float z=v+mt*2.1;
 float ribbon=sin(a*3.+swirl*3.+.34*sin(a*4.+swirl*4.)+.43*cos(z*2.4));
 float rim=pow(.5+.5*ribbon,5.);
 float veil=pow(.5+.5*sin(17.*a+17.*swirl-3.*cos(z)),3.);
 vec3 hue=mix(violet,teal,.5+.5*cos(a*2.+swirl*2.));
 hue=mix(hue,amber,pow(.5+.5*sin(5.*a+swirl*5.-1.3),4.));
 col+=hue*(.11+(.67+.31*veil)*rim+.09*veil)*(.64+.43*energy);
 for(int i=0;i<3;i++){
   float l=float(i);
   float f=(a+swirl*.28+4.*l)*(23.+23.*l);
   float id=floor(f), cell=fract(f);
   float w=hash(id+l*173.);
   float d=abs(fract(v*.37+mt*(1.31+l*.42)+w*13.)-.5);
   float ray=pow(sat(1.-abs(cell-.5)*2.),13.)*pow(sat(1.-d*2.),2.);
   col+=mix(vec3(.66,1.,1.27),vec3(1.4,.64,.1),w)*ray*(.28+w*.95);
 }
 float rings=sin(8.3*log(.035+r)-mt*9.5+.35*sin(a*8.+swirl));
 col+=hue*pow(.5+.5*rings,12.)*.36;
 col+=vec3(1.,.54,.094)*.42*rim;
 col+=vec3(1.,.83,.48)*1.72*exp(-r*9.5);
 float escape=smoothstep(17.3,19.73,t);
 float portal=1.-smoothstep(.01,.29,abs(r-escape*1.36));
 col+=vec3(.96,.56,.18)*portal*(.68+.19*sin(19.*a+mt*6.));
 float vis=opacity*(1.-smoothstep(.0,.53,escape*1.36-r));
 gl_FragColor=vec4(col*cover*vec3(.81,.68,.92),vis);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
const contact = `
uniform float t;
uniform vec3 first,second;
varying vec3 wp;
vec3 wave(vec3 point,float start){
 float s=t-start;
 float d=length(wp-point);
 if(s<0.)return vec3(0.);
 float front=s*26.;
 float delta=front-d;
 float ring=pow(max(0.,.5+.5*cos(delta*.775)),7.);
 float trail=(.078+ring)*smoothstep(-1.,.6,delta)*(1.-smoothstep(0.,33.,delta));
 vec3 col=vec3(1.4,.68,.104)*trail;
 col+=vec3(1.6,.93,.27)*(.17+.38*sin(s*5.)*sin(s*5.))*exp(-d*.085);
 col+=vec3(1.7,1.45,1.)*exp(-abs(delta)*2.5);
 return col;
}
void main(){
 vec3 col=wave(first,9.94)+wave(second,11.17);
 gl_FragColor=vec4(col, .39*(1.-smoothstep(14.3,16.78,t)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function portal(root: T.Group, g: Game, m: Surfaces) {
  const stage = group(root)
  stage.name = 'First touch · entrance to the kingdom'
  const left = mitten(stage, -1, m),
    right = mitten(stage, 1, m)
  const uniforms = {
    t: { value: 0 },
    opacity: { value: 1 },
    aspect: { value: 1 },
    energy: { value: 0 },
    cover: { value: 1 },
    first: { value: right.tip },
    second: { value: left.tip },
  }
  const flash = mesh(
    stage,
    new T.SphereGeometry(56.21, 88, 62, 0, tau, 0, 1.86),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 wp;
     void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: contact,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    V(0, 16, 0),
  )
  flash.renderOrder = 14
  const portal = mesh(
    stage,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 uvp;void main(){uvp=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: tunnel,
    }),
    V(),
  )
  portal.frustumCulled = false
  portal.renderOrder = 19
  const disc = softMap()
  const fireflies = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: disc,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    640,
  )
  fireflies.frustumCulled = false
  fireflies.renderOrder = 16
  stage.add(fireflies)
  const d = new T.Object3D(),
    rand = seed(192)
  const seeds = Array.from({ length: 700 }, () => [rand(), rand(), rand(), rand(), rand()])
  const dash = new T.InstancedMesh(
    fireflies.geometry,
    new T.MeshBasicMaterial({
      map: disc,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.AdditiveBlending,
    }),
    690,
  )
  dash.frustumCulled = false
  dash.renderOrder = 21
  stage.add(dash)
  const glow = new T.Color()
  const warm = new T.Color(2.7, 1.24, 0.164),
    pearl = new T.Color(1.42, 2.26, 2.42)
  const pop = (ob: T.InstancedMesh) => {
    d.updateMatrix()
    ob.setMatrixAt(ob.count, d.matrix)
    ob.setColorAt(ob.count++, glow)
  }
  const finish = (ob: T.InstancedMesh) => {
    ob.instanceMatrix.needsUpdate = true
    if (ob.instanceColor) ob.instanceColor.needsUpdate = true
  }
  return (c: T.PerspectiveCamera) => {
    const t = g.intro
    stage.visible = g.kingdom.auto && t > 6 && t < 21.4
    if (!stage.visible) return
    left.pose(t)
    right.pose(t)
    flash.visible = t > right.reach && t < 16.78 && !g.reduced
    portal.visible = t > 13.86 && t < 20.15
    uniforms.t.value = g.reduced && t > 14 ? 16.98 : t
    uniforms.aspect.value = c.aspect
    uniforms.energy.value = g.energy
    uniforms.opacity.value = windowAt(t, 13.86, 16.74, 18.84, 20.15)
    uniforms.cover.value = g.reduced ? 0.18 : 1
    fireflies.count = dash.count = 0
    if (!g.reduced && t > 9.94 && t < 16.83) {
      for (let i = 0; i < 585; i++) {
        const [a, b, w, h, j] = seeds[i],
          hand = i % 2 ? left : right
        const u = t - hand.reach - 1.92 * w
        if (u < 0) continue
        const spread = clamp(u / 2.52)
        const rx = hand.tip.x,
          ry = hand.tip.y - 16
        const angle = Math.atan2(ry, rx) + u * (1 + 0.74 * b) + a * tau * spread
        const r = mix(Math.hypot(rx, ry), 52 * (0.44 + 0.56 * h), spread)
        const z = Math.sqrt(56 * 56 - r * r)
        d.position.set(cos(angle) * r, 16 + sin(angle) * r, z + 2 + 11 * j * spread)
        d.quaternion.copy(c.quaternion)
        d.rotateZ(angle)
        const s = (0.5 + a * 1.1) * (1 + 0.7 * sin(u * 8 + h * 26))
        d.scale.set(s, s * (i % 7 === 0 ? 3.4 : 1.2), 1)
        glow.copy(i % 3 ? warm : pearl).multiplyScalar(windowAt(t, 9.94, 10.44, 15.64, 16.83) * 0.83)
        pop(fireflies)
      }
      for (const hand of [left, right]) {
        const u = t - hand.reach
        if (u < 0) continue
        d.position.copy(hand.tip).add(V(0, 1.5, 7))
        d.quaternion.copy(c.quaternion)
        for (let i = 0; i < 4; i++) {
          d.rotateZ(i === 3 ? 1.57 : 0.51)
          d.scale.set(i < 2 ? 22 - i * 12 : 1.73, i < 2 ? 22 - i * 12 : 27, 1)
          glow.setRGB(1.37, 0.65, 0.117).multiplyScalar(windowAt(u, 0, 0.23, 2.12, 4.55))
          pop(fireflies)
        }
      }
    }
    if (!g.reduced && t > 13.26) {
      const power = windowAt(t, 13.26, 16.46, 18.45, 21.37)
      const velocity = ease(t, 13.26, 15.81)
      for (let i = 0; i < 690; i++) {
        const [a, b, w, v, h] = seeds[i]
        const z = (w + 0.47 * (t - 13.26) + 0.053 * (t - 13.26) ** 2) % 1
        const theta = tau * a + 0.86 * (1 - z) + 0.31 * t
        const r = (0.12 + 1.77 * b) * (0.45 + z)
        const depth = 0.74 + 10 * (1 - z)
        d.position
          .set(r * cos(theta), r * sin(theta), -depth)
          .applyQuaternion(c.quaternion)
          .add(c.position)
        d.quaternion.copy(c.quaternion)
        d.rotateZ(theta - 0.106)
        const rad = 0.01 + 0.025 * h
        d.scale.set(rad * (1 + z * z * velocity * (v < 0.29 ? 31 : 4)), rad, 1)
        glow.copy(i % 2 ? pearl : warm).multiplyScalar((0.42 + 0.86 * v) * power * ease(z, 0, 0.12))
        pop(dash)
      }
    }
    finish(fireflies)
    finish(dash)
  }
}
