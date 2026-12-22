import * as T from 'three'
import { V, seed, tau } from './layout.ts'
import { group, kit, mesh, softMap, solid, type Surfaces } from './materials.ts'
import type { Game } from './game.ts'
import { portal } from './portal.ts'
const { cos, sin, PI } = Math
const rot = (x = 0, y = 0, z = 0) => new T.Euler(x, y, z)
const vertex = `
varying vec2 st;
varying vec3 wp;
void main(){
  st=uv;
  vec4 p=modelMatrix*vec4(position,1.);
  wp=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const noise = `
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float fb(vec2 p){return .57*n(p)+.27*n(p*2.09)+.12*n(p*4.3)+.04*n(p*8.9);}
`
function surface(clock: { value: number }, text: string) {
  return new T.ShaderMaterial({
    uniforms: { time: clock },
    vertexShader: vertex,
    fragmentShader: `
  uniform float time;
  varying vec2 st;
  varying vec3 wp;
  ${noise}
  void main(){
    vec3 col=vec3(0.);
    ${text}
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  })
}
// Quarter-sawn walnut with broken reflections and soft contact shadows.
// The reflection lobes follow the view across the table as the viewer leans in.
const polish = `
 vec2 p=wp.xz;
 float board=floor((p.y+8.)/29.);
 float z=p.y+.79*sin(p.x*.051)+2.64*n(.017*p)+board*48.;
 vec2 u=vec2(.018*p.x,z*.68);
 float grain=fb(u+2.*n(u*vec2(.37,.086)));
 float stripe=fract((p.y+8.)/29.);
 float seam=smoothstep(.002,.021,min(stripe,1.-stripe));
 float grain2=n(u*vec2(3.7,10.));
 float a=.13+.63*grain+.21*grain2+.17*hash(vec2(board,27.));
 col=vec3(.27,.059,.017)*a*mix(.21,1.,seam);
 float offset=(grain-.5)*10.+(grain2-.5)*4.;
 float fire=exp(-abs(p.x+93.+offset)*.029)*(.8+.21*sin(time*7.+offset*.4));
 float candle=exp(-abs(p.x+82.+offset*.34)*.135)*exp(-abs(p.y-1.)*.019);
 float bulbs=exp(-abs(p.x-78.+offset)*.052)*(.4+.5*n(u*.26));
 col+=vec3(1.3,.39,.043)*(fire*.31+bulbs*.27+1.27*candle)*a;
 col+=vec3(.041,.043,.062)*exp(-abs(p.x+offset)*.025)*a;
 col*=mix(.18,1.,smoothstep(47.,86.,length(p*vec2(.97,.95))));
 col*=mix(.61,1.,smoothstep(54.,58.,length(p)));
 col*=.24+.76*smoothstep(14.,27.,length(p-vec2(81.,9.)));
 col*=.32+.68*smoothstep(13.,26.,length(p-vec2(-82.,-7.)));
 vec2 pp=mat2(.966,.257,-.257,.966)*(p-vec2(-26.,93.));
 col*=.29+.71*smoothstep(-.5,2.9,max(abs(pp.x)-31.,abs(pp.y)-19.));
 col*=1.-.6*smoothstep(58.,198.,p.y);
 col+=vec3(1.,.45,.063)*.21*exp(-abs(length(p)-56.)*.25)*a;
`
const flames = `
 vec2 p=st*vec2(3.,2.15);
 float v=st.y;
 float shape=1.-.41*pow(abs(st.x*2.-1.),2.);
 float fire=0.;
 for(int i=0;i<3;i++){
  float k=float(i);
  vec2 f=vec2(p.x+k*9.+.14*sin(p.y*5.-time*3.1+k),p.y*.92-time*(1.07+.21*k));
  float lick=fb(f*vec2(3.4,1.1)+2.*fb(f*1.5));
  fire=max(fire,(.25+.75*lick)*(.91-.09*k)*shape-v);
 }
 float ember=smoothstep(.02,.22,fire);
 col=vec3(.073,.008,.003)+vec3(1.,.092,.006)*smoothstep(-.17,.12,fire);
 col+=vec3(2.74,.86,.027)*ember+vec3(2.,1.98,.76)*smoothstep(.21,.42,fire);
 col*=smoothstep(0.,.084,min(st.x,1.-st.x));
`
const outside = `
 col=mix(vec3(.19,.36,.74),vec3(.007,.019,.092),st.y);
 float mist=fb(st*6.);
 col+=vec3(.066,.124,.235)*mist;
 vec2 p=st-vec2(.6,.72);
 col+=vec3(.72,.87,1.)*(.32*exp(-length(p)*9.)+1.6*(1.-smoothstep(.064,.069,length(p))));
 for(int i=0;i<3;i++){
  float k=float(i);
  vec2 q=st*vec2(12.+k*7.,1.);
  float top=.17+.38*hash(vec2(floor(q.x),k))-.07*k;
  float y=top-st.y;
  float branch=(.07+.93*fract(y*15.))*.1;
  if(y>0. && abs(fract(q.x)-.5)<1.36*y+branch) col=vec3(.03,.075,.122)*(1.-k*.34);
 }
 for(int j=0;j<4;j++){
  float k=float(j);
  vec2 q=st*vec2(16.+k*7.,21.+k*8.)+vec2(.4*time+.1*sin(time+k),time*(1.32+k*.19));
  vec2 id=floor(q); vec2 uv=fract(q)-.5;
  uv+=vec2(hash(id),hash(id+26.))*.49-.245;
  col+=(1.-smoothstep(.0,.12,length(uv)))*(.85-.12*k)*step(.88,hash(id+44.));
 }
`
export function makeFireside(root: T.Group, game: Game, m: Surfaces) {
  const room = group(root),
    clock = { value: 0 },
    k = kit(room),
    rand = seed(78244)
  room.name = 'Christmas Eve · fireside room'
  const matte = solid(0xffffff, 0.83),
    rich = solid(0xffffff, 0.32, 0.16)
  const dark = 0x341510,
    wine = 0x91152b,
    oak = 0x743118,
    fir = 0x0b372a,
    cream = 0xffda9b
  const lamp = new T.MeshBasicMaterial({ color: new T.Color(4.6, 2.1, 0.54) })
  const box = (x: number, y: number, z: number, a: number, b: number, c: number, tone: number, r?: T.Euler) =>
    k.put('box', matte, V(x, y, z), V(a, b, c), r, tone)
  const ball = (
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    tone: number,
    shiny = false,
    r?: T.Euler,
  ) => k.put('ball', shiny ? rich : matte, V(x, y, z), V(a, b, c), r, tone)
  const metal = (x: number, y: number, z: number, a: number, b: number, c: number, r?: T.Euler) =>
    k.put('box', m.brass, V(x, y, z), V(a, b, c), r)
  const ring = (x: number, y: number, z: number, R: number, r?: T.Euler) =>
    k.put('band', m.brass, V(x, y, z), V(R, R, R), r)
  const orbs: { p: T.Vector3; r: number; c: number }[] = []
  const glow = (x: number, y: number, z: number, r: number, c = 0xff8e26) =>
    orbs.push({ p: V(x, y, z), r, c })
  const bulb = (x: number, y: number, z: number, r = 1.6) => {
    k.put('ball', lamp, V(x, y, z), V(r, r, r))
    glow(x, y, z + 2, r * 12, rand() < 0.68 ? 0xff9a39 : 0xffbd63)
  }
  const bow = (x: number, y: number, z: number, w: number) => {
    for (const s of [-1, 1]) {
      ball(
        x + s * w * 0.57,
        y + w * 0.08,
        z,
        w * 0.53,
        w * 0.41,
        w * 0.19,
        0xcc122b,
        true,
        rot(0, 0, s * 0.24),
      )
      ball(
        x + s * w * 0.37,
        y - w * 0.63,
        z - 1,
        w * 0.235,
        w * 0.82,
        w * 0.11,
        wine,
        false,
        rot(0, 0, s * 0.42),
      )
    }
    ball(x, y, z + 2, w * 0.29, w * 0.28, w * 0.21, 0xed2234, true)
  }
  const garland = (x: number, y: number, z: number, w: number, droop: number, r: number) => {
    const count = Math.floor((w / r) * 1.6)
    for (let i = 0; i <= count; i++) {
      const u = i / count,
        a = x + w * u,
        b = y - droop * Math.abs(sin(u * PI * 2))
      ball(
        a,
        b,
        z,
        r,
        r * (1 + rand() * 0.18),
        r * 0.91,
        i % 3 === 0 ? 0x185139 : fir,
        false,
        rot(0, 0, rand()),
      )
      if (i % 2 === 0) bulb(a, b + (rand() - 0.5) * r, z + r, r * 0.156)
      if (i % 4 === 1)
        ball(
          a,
          b - r * 0.54,
          z + r * 0.86,
          r * 0.52,
          r * 0.58,
          r * 0.5,
          i % 8 === 1 ? 0xb1101b : 0xde7116,
          true,
        )
    }
    for (const f of [0, 0.5, 1]) bow(x + f * w, y - 3, z + r, r * 1.74)
  }
  // The room is built around the actual globe, one unit is about two millimetres here.
  box(0, 86, -587, 3800, 1330, 40, 0x183933)
  box(0, -154, -260, 3400, 28, 2300, 0x522113)
  for (let j = -21; j <= 21; j++) {
    box(j * 70, 60, -557, 68.5, 840, 11, j % 2 === 0 ? 0x35180f : 0x421e13)
    for (let b = 0; b < 2; b++) box(j * 70 + 33 * b, 60, -550, 2.3, 840, 2.1, 0x6f351c)
  }
  for (const y of [0, 352, 379]) box(0, y, -548, 3280, 15, 36, oak)
  // Blue hour, mullions, brass curtain rod and deep velvet folds.
  const wx = 43
  box(wx, 137, -542, 202, 298, 25, dark)
  mesh(room, new T.PlaneGeometry(184, 279), surface(clock, outside), V(wx, 138, -526))
  for (const i of [-1, 0, 1]) box(wx + 92 * i, 138, -522, 6, 287, 6, oak)
  for (let j = 0; j <= 4; j++) box(wx, 1 + 68.9 * j, -522, 188, 5, 7, oak)
  box(wx, -3, -504, 237, 12, 58, oak)
  metal(wx, 303, -504, 268, 4, 5)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = wx + s * (94 + i * 8)
      ball(
        x,
        137,
        -507 + sin(i * 2) * 6,
        13,
        191,
        10,
        i % 2 ? 0x591126 : 0x811823,
        false,
        rot(0, 0, -s * 0.06),
      )
      ring(x, 302, -505, 6)
    }
    metal(wx + s * 113, 99, -489, 51, 9, 6)
  }
  garland(wx - 112, 280, -476, 224, 25, 9)
  // The hearth is inset into coursed masonry. Warm light bleeds into the mortar.
  const hx = -171
  box(hx, 95, -511, 245, 492, 86, 0x411e19)
  for (let row = 0; row < 20; row++)
    for (let i = -3; i <= 3; i++) {
      const x = 37 * i + (row % 2) * 15
      if (row < 9 && Math.abs(x) < 88) continue
      box(
        hx + x,
        -129 + row * 23.7,
        -458 - rand(),
        35.8,
        22.65,
        25,
        [0x692b1b, 0x8a402a, 0x713528, 0x57251b][Math.floor(rand() * 4)],
      )
    }
  box(hx, -61, -452, 171, 159, 36, 0x160a08)
  mesh(room, new T.PlaneGeometry(162, 143), surface(clock, flames), V(hx, -60, -431))
  box(hx, -132, -418, 302, 20, 141, dark)
  for (const y of [-121, 35, 67]) box(hx, y, -435, 305, 12, 93, y === 35 ? dark : oak)
  for (const s of [-1, 1]) {
    box(hx + s * 107, -45, -424, 39, 161, 60, oak)
    for (const j of [-1, 0, 1]) box(hx + s * 107 + j * 9, -45, -393, 5, 146, 7, 0x47211b)
    for (const y of [-103, 14]) box(hx + s * 107, y, -416, 50, 15, 68, 0x8c4b26)
    metal(hx + s * 107, 12, -378, 46, 3, 3)
  }
  box(hx, 51, -424, 278, 23, 68, 0x4f2418)
  metal(hx, 60, -387, 281, 3, 7)
  garland(hx - 143, 70, -381, 286, 19, 11)
  for (let i = 0; i < 7; i++)
    box(hx + (i - 3) * 18, -107, -416, 67, 14, 16, i % 3 ? dark : 0x722611, rot(0.19, 0, sin(i * 3) * 0.42))
  for (let j = 0; j < 4; j++) {
    const x = hx - 94 + 61 * j,
      h = 45 + (j % 2) * 4
    ball(x, 18, -378, 12, 28, 11, j % 2 ? 0xb00f23 : 0x144737, false, rot(0, 0, -0.21))
    ball(x + 6, -4, -377, 18, 11, 10, j % 2 ? 0xb00f23 : 0x144737)
    ball(x - 4, h - 4, -378, 16, 8, 14, cream)
    for (let i = -1; i < 2; i++) ball(x + i * 5, 17, -367, 1.75, 1.9, 1.6, cream)
  }
  glow(hx, -39, -407, 300, 0xb7460e)
  // Wreath, taper candles, stockings.
  for (let i = 0; i < 83; i++) {
    const a = (i * tau) / 83,
      r = 63 + 7 * sin(i * 3.7),
      x = hx + r * sin(a),
      y = 189 + r * cos(a)
    ball(x, y, -411, 13, 14, 13, i % 2 ? 0x0a3925 : 0x1d4f29)
    if (i % 3 === 1) bulb(x, y, -394, 1.68)
    if (i % 4 === 0) ball(x, y, -399, 7, 7, 7, i % 8 ? 0xb0111b : 0xe58b2e, true)
  }
  bow(hx, 239, -381, 31)
  function candle(x: number, y: number, z: number, h: number, r: number) {
    k.put('rod', matte, V(x, y + h * 0.5, z), V(r, h, r), undefined, 0xfbc579)
    k.put('ball', lamp, V(x, y + h + r * 0.73, z), V(0.18 * r, 0.58 * r, 0.18 * r))
    glow(x, y + h + r * 0.6, z + 1, r * 5.3)
    glow(x, y + h + r * 0.6, z + 2, r * 2.6, 0xffbd60)
    k.put('rod', m.brass, V(x, y + 1, z), V(1.3 * r, 2, 1.3 * r))
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) candle(hx + s * (84 + j * 19), 73, -417, 29 + j * 12, 6 + j)
  // Pine sprays, a spiral of little lamps, garlands of beads and gilt baubles.
  const tx = 181,
    tz = -328
  k.put('rod', matte, V(tx, -83, tz), V(13, 119, 13), undefined, dark)
  for (let j = 0; j < 17; j++) {
    const u = j / 17,
      r = 144 * (1 - u * 0.96),
      y = -85 + 421 * u
    k.put('cone', matte, V(tx, y + 61, tz), V(r, 132, r), rot(0, j, 0), 0x07261d)
    for (let i = 0; i < 44; i++) {
      const a = (i * tau) / 44 + j * 1.2,
        rr = r * (0.7 + 0.26 * rand())
      const end = V(tx + rr * sin(a), y - 22 * rand(), tz + rr * cos(a))
      k.beam(
        matte,
        end,
        V(tx + rr * 0.58 * sin(a), y + 45, tz + rr * 0.58 * cos(a)),
        r * 0.112 + 3,
        'cone4',
        i % 3 ? 0x143f25 : 0x0d2b1e,
      )
    }
  }
  for (let j = 0; j < 420; j++) {
    const u = j / 419,
      r = 153 * (1 - u * 0.92),
      a = u * tau * 9.5
    const x = tx + r * sin(a),
      z = tz + r * cos(a),
      y = -93 + 446 * u + 7 * sin(a * 5)
    bulb(x, y, z, 1.25 + rand() * 1.52)
    if (j % 5 === 0) {
      const rad = 3.6 + rand() * 6.2
      ball(x, y - 11, z, rad, rad, rad, [0xbd101e, 0xffab32, 0x9f0f2b, 0xe07819][j % 4], true)
      metal(x, y - 11 + rad, z, 4, 3.4, 4)
      ball(x - 2, y - 8, z + rad * 0.93, 1.43, 1.47, 1.2, 0xffdb92)
    }
    if (j % 48 === 0) bow(x, y, z, 13)
  }
  for (let j = 0; j < 5; j++) {
    const a = (j * tau) / 5
    k.put('cone', lamp, V(tx + sin(a) * 13, 375 + cos(a) * 13, tz), V(10, 36, 10), rot(0, 0, -a))
  }
  glow(tx, 375, tz + 12, 193)
  for (let j = 0; j < 16; j++) {
    const x = tx + (rand() - 0.5) * 279,
      z = tz + 50 + rand() * 84,
      a = 27 + rand() * 46
    box(x, -137 + a / 2, z, a, a, a, [wine, fir, 0xc68138][j % 3])
    metal(x, -137 + a / 2, z, a * 0.167, a + 1, a + 1)
    metal(x, -137 + a / 2, z, a + 1, a + 1, a * 0.167)
    bow(x, -136 + a, z, 9)
  }
  // Bookshelves and lamps at the sides of the wide composition.
  for (const s of [-1, 1]) {
    const x = s * 494
    box(x, 64, -422, 283, 512, 43, 0x271515)
    for (let row = 0; row < 7; row++) {
      const y = -120 + row * 67
      box(x, y, -396, 279, 11, 92, oak)
      for (let j = 0; j < 18; j++) {
        const h = 32 + rand() * 25
        box(
          x - 116 + j * 13.44,
          y + h / 2 + 5,
          -367,
          12.24,
          h,
          39,
          [0x692323, 0x734114, 0x103937, 0x212233][(j + row) % 4],
        )
        metal(x - 116 + j * 13.44, y + 15, -347, 11, 2.36, 1)
      }
    }
    garland(x - 136, 328, -337, 272, 46, 11)
    const lx = s * 326
    k.put('rod', m.brass, V(lx, -7, -241), V(4, 296, 4))
    mesh(
      room,
      new T.CylinderGeometry(31, 63, 74, 40),
      new T.MeshBasicMaterial({ color: 0xffbc65 }),
      V(lx, 145, -241),
    )
    glow(lx, 152, -185, 263)
    for (let j = 0; j < 36; j++) {
      const a = (j * tau) / 36
      k.beam(
        m.brass,
        V(lx + sin(a) * 63, 108, -241 + 63 * cos(a)),
        V(lx + sin(a) * 31, 182, -241 + 31 * cos(a)),
        0.82,
      )
    }
    ball(s * 256, -104, -109, 117, 38, 112, 0x6d0a23)
    ball(s * 314, -4, -109, 51, 133, 115, 0x880f1d)
    ball(s * 208, -69, -51, 66, 42, 42, wine)
  }
  // Table top, mulled cocoa and a letter sealed with ruby wax.
  box(0, -23, 0, 476, 13, 324, 0x602619)
  mesh(room, new T.PlaneGeometry(476, 324), surface(clock, polish), V(0, -16.12, 0)).rotation.x = -PI / 2
  for (const s of [-1, 1]) box(s * 186, -107, 109, 34, 166, 34, dark)
  metal(0, -19, 162, 474, 2, 2)
  const x = 81,
    z = 9
  const cup = solid(0xb40d22, 0.17, 0.14)
  const cupShape = [
    [0, 0.2],
    [12, 0.2],
    [14, 2],
    [16.2, 19],
    [16.1, 28],
    [15.3, 29],
    [14.6, 28],
    [14.1, 17],
    [0, 16],
  ]
  mesh(
    room,
    new T.LatheGeometry(
      cupShape.map((v) => new T.Vector2(...v)),
      48,
    ),
    cup,
    V(x, -15, z),
  )
  mesh(room, new T.TorusGeometry(9, 2.58, 14, 40), cup, V(x + 16, -0.1, z))
  for (const [y, r] of [
    [13.46, 15.84],
    [-14.55, 12.57],
    [-6, 15.46],
  ]) {
    mesh(room, new T.TorusGeometry(r, 0.42, 6, 48), m.brass, V(x, y, z)).rotation.x = PI * 0.5
  }
  k.put('rod', matte, V(x, 10.46, z), V(14.63, 1.08, 14.63), undefined, 0x35100b)
  for (let j = 0; j < 13; j++) {
    const a = j * 2.4,
      r = 3.3 * Math.sqrt(j)
    k.put(
      'rod',
      matte,
      V(x + r * sin(a), 12 + rand() * 2, z + r * cos(a)),
      V(2.4, 3.58, 2.4),
      rot(rand(), 0, rand()),
      0xffedcf,
    )
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    metal(x + sin(a) * 3.1, 3 + cos(a) * 3.1, z + 16, 0.45, 6, 0.46, rot(0, 0, -a))
  }
  candle(-82, -16, -7, 43, 11.4)
  candle(-109, -16, 1, 27, 8.4)
  candle(-66, -16, -31, 19, 8.8)
  // Folded note, a gilded deckle edge and a wax stamp.
  const note = group(room, V(-26, -14.68, 93))
  note.rotation.y = 0.26
  const paper = solid(0xf4d49b)
  mesh(note, new T.BoxGeometry(62, 1.42, 38), paper, V())
  for (const z of [-17.45, 17.45]) mesh(note, k.geometry.box, m.brass, V(0, 0.73, z), V(59, 0.16, 0.26))
  for (const s of [-1, 1]) {
    mesh(note, k.geometry.box, m.brass, V(s * 29.51, 0.73, 0), V(0.27, 0.16, 35))
    for (const j of [-1, 1])
      mesh(note, k.geometry.box, solid(0x9e6639), V(s * 14.7, 0.8, j * 8.8), V(34, 0.16, 0.29)).rotation.y =
        -s * j * 0.542
  }
  mesh(note, new T.CylinderGeometry(6.7, 7.47, 1, 18), cup, V(0, 1.52, 0))
  mesh(note, new T.TorusGeometry(5.6, 0.51, 6, 30), cup, V(0, 2.06, 0)).rotation.x = PI / 2
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    mesh(note, k.geometry.box, m.brass, V(1.8 * sin(a), 2.12, 1.8 * cos(a)), V(0.43, 0.23, 3.54)).rotation.y =
      a
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = s * (39 + i * 12),
        z = (s === 1 ? 86 : 45) + cos(i * 1.2) * 12
      const p = V(x, -14, z)
      for (let j = 0; j < 60; j++) {
        const u = rand() * 22,
          a = j % 2 === 0 ? 0.91 : -0.91
        const q = p.clone().add(V(s * u, 0.8 + rand() * 2, u * 0.28))
        k.beam(
          matte,
          q,
          q.clone().add(V(s * (2 + rand() * 6), rand() * 4, a * (4 + rand() * 8))),
          0.51,
          'cone4',
          j % 2 ? 0x205831 : 0x124027,
        )
      }
      for (let j = 0; j < 5; j++)
        ball(x + rand() * 9, -11 + rand() * 2, z + rand() * 10, 2.3, 2.3, 2.3, 0xb9141f, true)
    }
    for (let j = 0; j < 7; j++) bulb(s * (58 + rand() * 83), -11, 28 + j * 12, 0.96)
  }
  // A sleeping tabby on the table, its rib cage rising under the fur.
  const cat = group(room, V(34.8, -15.88, 72))
  const fur = kit(cat),
    ginger = 0xd9762a,
    milk = 0xffe8bf,
    cocoa = 0x5d2115
  const tuft = (c: number, x: number, y: number, z: number, w: number, h = w, d = w, rz = 0) =>
    fur.put('ball', matte, V(x, y, z), V(w, h, d), rot(0, 0, rz), c)
  tuft(0x143c39, 1, 1, -1, 17.1, 2.27, 12.93)
  tuft(ginger, 2.3, 6.18, -1.5, 12.88, 5.36, 8.71)
  for (let j = 0; j < 3; j++) tuft(cocoa, 2 + j * 2.26, 10.06 - j * 0.18, -0.91, 0.724, 1.43, 3.88, 0.21)
  tuft(ginger, -6.81, 7.93, 3.91, 6.82, 5.78, 5.66)
  tuft(milk, -7.05, 6, 8.17, 4.69, 2.64, 1.74)
  tuft(0xf18c80, -7, 6.46, 10.06, 0.64, 0.44, 0.31)
  for (const side of [-1, 1]) {
    fur.put(
      'cone',
      matte,
      V(-7 + side * 4.38, 12.12, 3.91),
      V(2.84, 6.78, 2.72),
      rot(0.16, 0, -0.44 * side),
      ginger,
    )
    fur.put(
      'cone',
      matte,
      V(-7 + side * 4.39, 12.22, 5.14),
      V(1.83, 4.57, 1.74),
      rot(0.16, 0, -0.46 * side),
      0xe38970,
    )
    tuft(cocoa, -7 + side * 2.68, 8.16, 9.14, 1.33, 0.226, 0.246, side * 0.23)
    tuft(milk, -6.64 + side * 2.85, 3.32, 7.62, 2.74, 1.83, 3.96)
  }
  for (let j = 0; j < 12; j++) {
    const a = 0.21 * j
    tuft(j === 11 ? milk : j % 3 ? ginger : 0x964016, 6.2 + 6.03 * cos(a), 4.21, 4.76 + 4.67 * sin(a), 2.37)
  }
  fur.end()
  k.end().forEach((o) => (o.castShadow = false))
  const halo = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: softMap(),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    orbs.length + 25,
  )
  halo.frustumCulled = false
  halo.renderOrder = 4
  room.add(halo)
  const obj = new T.Object3D()
  for (let i = 0; i < orbs.length; i++) {
    const { p, r, c } = orbs[i]
    obj.position.copy(p)
    obj.scale.setScalar(r)
    obj.updateMatrix()
    halo.setColorAt(i, new T.Color(c).multiplyScalar(0.7))
    halo.setMatrixAt(i, obj.matrix)
  }
  const particles = new T.InstancedMesh(
    halo.geometry,
    new T.MeshBasicMaterial({
      map: halo.material.map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    100,
  )
  particles.frustumCulled = false
  room.add(particles)
  const glowColor = new T.Color()
  const magic = portal(root, game, m)
  return (c: T.PerspectiveCamera) => {
    magic(c)
    room.visible =
      (game.delivering && game.entry < 0.999) ||
      game.mode === 'globe' ||
      game.intro < 17.41 ||
      (!game.kingdom.auto && !game.visit.outside && game.entry < 0.77)
    if (!room.visible) return
    note.visible = !game.delivering
    room.rotation.y = 0
    const t = game.time
    clock.value = t
    cat.scale.y = 1 + 0.028 * sin(t * 2.52)
    cat.visible = game.intro < 14.8 && !game.kingdom.ending
    halo.material.opacity = 0.61 + 0.033 * sin(t * 7.68) + game.treble * 0.12
    obj.quaternion.copy(c.quaternion)
    for (let i = 0; i < 100; i++) {
      const u = (i * 0.367 + t * (i < 30 ? 0.23 : 0.51)) % 1
      if (i < 30) {
        obj.position.set(x + sin(t * 2 + u * 6 + i * 0.21) * 5, 16 + u * 43, z + sin(i * 3.63) * 4)
        obj.scale.set(7 + u * 8, 15 + u * 10, 1)
        glowColor.setRGB(0.039, 0.029, 0.018).multiplyScalar(sin(PI * u))
      } else {
        obj.position.set(hx + 53 * sin(i * 37) + sin(t * 3 + i) * 7, -99 + u * (88 + 36 * sin(i * 3.9)), -413)
        obj.scale.set(1.8 + sin(i), 5 + sin(i) * 2, 1)
        glowColor.setRGB(2.2, 0.56, 0.061).multiplyScalar(1 - u)
      }
      obj.updateMatrix()
      particles.setMatrixAt(i, obj.matrix)
      particles.setColorAt(i, glowColor)
    }
    particles.instanceColor!.needsUpdate = particles.instanceMatrix.needsUpdate = true
  }
}
