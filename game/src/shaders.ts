import * as T from 'three'
import { V, seed, lamps } from './layout.ts'
export function uniforms() {
  return {
    clock: { value: 0 },
    wind: { value: 0 },
    wave: { value: -1 },
    inside: { value: 0 },
    energy: { value: 0 },
    bass: { value: 0 },
    treble: { value: 0 },
    glow: { value: 0 },
    rise: { value: -10 },
    dusk: { value: 0 },
    radiance: { value: 0 },
    skyLift: { value: 0 },
    ringRadius: { value: -20 },
    gust: { value: 0 },
    storm: { value: 0 },
    hue: { value: 0 },
    lanternPos: { value: V(-1.2, 2, 22) },
    burst: { value: new T.Color(0) },
    lamps: { value: lamps.map(([x, z]) => new T.Vector2(x, z)) },
  }
}
export type Uniforms = ReturnType<typeof uniforms>
const header = `uniform float wave,clock,wind,inside,energy,bass,treble,glow,rise,gust,storm,hue,dusk,radiance,skyLift,ringRadius;
uniform vec3 lanternPos,burst;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`
const end = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
function surface(u: Uniforms, body: string, options: T.ShaderMaterialParameters = {}) {
  return new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 world; varying vec3 N;
 void main(){world=(modelMatrix*vec4(position,1)).xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(world,1);}`,
    fragmentShader:
      header +
      `varying vec3 world;varying vec3 N;uniform vec2 lamps[10];
 void main(){vec3 ray=normalize(world-cameraPosition);` +
      body +
      end,
    ...options,
  })
}
export function groundSnow(u: Uniforms) {
  return surface(
    u,
    `
 vec2 xz=world.xz;
 float fibre=noise(xz*65.0);
 float crystal=hash(floor(xz*118.));
 vec3 n=normalize(vec3((fibre-.5)*.19,1.,(noise(xz*34.)-.5)*.18));
 float f=pow(1.-max(0.,dot(n,-ray)),4.);
 float spec=pow(max(0.,dot(reflect(ray,n),normalize(vec3(.16,.4,-1.)))),90.);
 float glitter=pow(max(0.,sin(crystal*57.+ray.z*9.+ray.x*12.)),28.)*step(.923,crystal);
 vec3 col=vec3(.087,.152,.298)*(.82+.14*fibre+.16*noise(xz*.87)) + f*vec3(.09,.165,.25);
 col+=vec3(.79,.96,1.3)*(spec*.66+glitter*.6)*(1.-smoothstep(2.,11.,distance(cameraPosition,world)));
 float pool=0.;
 for(int i=0;i<10;i++){vec2 d=xz-lamps[i];pool+=1.2/(1.+.5*dot(d,d));}
 vec2 l=xz-lanternPos.xz;pool+=2.2/(1.+dot(l,l));
 pool+=1.6*exp(-length((xz-vec2(-4,14))*vec2(.67,.38)));
 pool+=1.35*exp(-length((xz-vec2(-6,5))*vec2(.64,.43)));
 float tree=length(xz-vec2(0,-3));
 float radius=length(xz),sector=6.283185/14.;
 float angle=mod(atan(xz.x,xz.y)+sector*.5,sector)-sector*.5;
 vec2 street=radius*vec2(sin(angle),cos(angle));
 vec2 delta=vec2(abs(street.x)-2.85,street.y-clamp(street.y,27.5,33.7));
 pool+=1.36*exp(-dot(delta,delta)*.47)+.76*exp(-.4*length((street-vec2(0.,40.))*vec2(1.,1.25)));
 col*=1.-.49*exp(-pow(abs(radius-30.7)*.63,2.))-.34*exp(-pow(abs(radius-49.)*.7,2.));
 col+=vec3(.093,.121,.149)*smoothstep(26.,33.,radius)*exp(-.21*abs(street.x));
 col+=vec3(1.,.43,.092)*(.265*pool+(.2+glow*1.3)*exp(-.17*tree));
 // Tracks in the market snow and glancing blue light in their rims.
 vec2 path=vec2(xz.x-.72*sin(.7*xz.y),xz.y);
 vec2 stepUV=vec2((path.x-.17*sign(fract(path.y)-.5))/.099,(fract(path.y*2.)-.5)/.28);
 float prints=smoothstep(5.,8.,xz.y)*(1.-smoothstep(21.,23.,xz.y));
 col*=1.-prints*.32*(1.-smoothstep(.64,1.47,dot(stepUV,stepUV)));
 float breath=sin(clock*.85+0.45*xz.y+sin(xz.x*.63));
 col+=vec3(.022,.12,.128)*max(0.,breath)*(.2+energy*.56)*f;
 col*=1.-dusk*.50;
 float ring=1.-smoothstep(.12,2.45,abs(tree-ringRadius));
 col+=vec3(1.,.50,.115)*(ring*.86+(.45*radiance+.15*skyLift)*exp(-tree*.06));
 col+=.17*burst;
 col*=.6+.4*smoothstep(0.,5.,tree);
 col=mix(col,vec3(.115,.263,.41),inside*smoothstep(12.,44.,distance(cameraPosition,world))*.53);
 gl_FragColor=vec4(col,1.);`,
  )
}
export function sky(u: Uniforms) {
  return surface(
    u,
    `
 vec3 d=normalize(world-vec3(0.,16.,0.));
 float phi=atan(d.z,d.x),y=d.y;
 float t=clock*.075+energy*.13+storm*.62;
 vec3 col=mix(vec3(.012,.048,.145),vec3(.002,.008,.037),smoothstep(-.24,.76,y));
 col+=vec3(.014,.087,.145)*exp(-abs(y+.06)*5.);
 for(int i=0;i<3;i++){
 float k=float(i);
 float x=phi+sin(phi*4.+t)*.122+t*.071+k*2.7;
 float fold=sin(x*4.+t+noise(vec2(x*3.,t))*.91)*(.06+.026*energy)+sin(x*9.-t)*.027;
 float h=y-.1-.152*k-fold+.09*sin(x*2.+k+t*.58);
 float veil=smoothstep(-.042,.016,h)*exp(-max(0.,h)*(7.7-k))*(1.-smoothstep(.57,.96,y));
 float detail=.47+.65*noise(vec2(x*73.+h*5.,k+t))+.31*noise(vec2(x*235.+h*10.,k));
 vec3 light=mix(vec3(.011,.63,.44),vec3(.233,.065,.57),clamp(k*.46+h*3.,0.,1.));
 col+=vec3(.03,.25,.17)*veil*detail*skyLift*.6;
 col+=(hue<.5?light:hue<1.5?light.grb:light.brg)*veil*detail*(.28+.25*noise(vec2(x*5.,t)));
 }
 vec2 st=vec2(phi*53.,asin(clamp(y,-1.,1.))*55.);
 float s=hash(floor(st));float r=length(fract(st)-.5);
 col+=smoothstep(.94,1.,s)*exp(-r*r*235.)*(.72+.25*sin(12.*s+clock*1.6))*vec3(1.62,1.84,2.4);
 // Long curtains of light thread through the high cirrus above the ridge.
 float cirrus=noise(vec2(4.*sin(phi)+clock*.014, y*23.+cos(phi*4.)*.67));
 float wisp=exp(-abs(y-.014-.052*sin(phi*5.+clock*.053))*19.);
 col+=vec3(.061,.137,.232)*wisp*cirrus;
 float shimmer=sin(4.*phi+y*3.+clock*.54);
 float silk=y-.286-.108*shimmer-.034*sin(11.*phi+clock*.63);
 col+=mix(vec3(.04,.64,.34),vec3(.42,.12,.714),.5+.5*shimmer)*
   exp(-abs(silk)*24.)*(.12+.16*energy+.06*treble)*(.55+cirrus);
 col+=vec3(.62,.69,1.)*treble*step(.989,s)*exp(-r*r*36.);
 // The glass still catches the room lights from inside. Curved secondary
 // reflections move against the aurora as the observer crosses the globe.
 vec3 highlight = reflect(ray,d);
 float arc=dot(highlight,normalize(vec3(.28,.89,.33)));
 float arc2=dot(highlight,normalize(vec3(-.62,.61,-.33)));
 float band=exp(-abs(arc+.21)*64.)*.38+exp(-abs(arc+.235)*215.)*.34;
 float gleam=pow(max(0.,dot(highlight,normalize(vec3(-.63,-.48,.61)))),23.);
 float window=pow(max(0.,dot(highlight,normalize(vec3(.64,-.37,.68)))),11.);
 float shine=band*(.12+gleam)+exp(-abs(arc2-.066)*52.)*window*.27+gleam*.12;
 col+=vec3(.34,.58,.78)*shine*smoothstep(.7,.99,inside)*smoothstep(.05,.51,y);
 // Warm out-of-scale tree reflections and paired glints in the glass.
 vec3 R=normalize(ray-2.*d*dot(ray,d));
 float strip=dot(R,normalize(vec3(.29,.99,-.36)));
 float line=exp(-98.*abs(strip+.17))+.38*exp(-179.*abs(strip+.134));
 float fres=pow(clamp(1.-abs(dot(d,ray)),0.,1.),2.);
 float diamond=dot(R,normalize(vec3(.85,-.31,.441)));
 vec2 cell=vec2(phi*4.2+clock*.008,y*9.);
 vec2 glint=fract(cell)-.5;
 float room=exp(-dot(glint,glint)*42.)*smoothstep(.73,.98,hash(floor(cell)));
 col+=inside*(vec3(.64,.82,1.)*(.077+.85*fres)*line+
    vec3(1.,.501,.16)*(.127*room+.276*pow(max(0.,diamond),43.))+
    vec3(.21,.35,.54)*fres);
 col*=1.-.37*dusk;
 col+=burst*.065;
 gl_FragColor=vec4(col,1.);`,
    { side: T.BackSide },
  )
}
export function shell(u: Uniforms) {
  const m = surface(
    u,
    `
 float f=1.-abs(dot(ray,N));
 vec3 q=reflect(ray,N);float x=q.x,y=q.y;
 float arcs=pow(max(0.,dot(q,normalize(vec3(-.81,.64,.26)))),32.);
 float dash=pow(max(0.,dot(q,normalize(vec3(-.86,.795,.26)))),105.);
 float windowLight=(1.-smoothstep(.215,.23,abs(x+.71)))*(1.-smoothstep(.32,.335,abs(y-.52)))*step(.0,q.z)*smoothstep(.03,.055,abs(x+.69))*smoothstep(.025,.045,abs(y-.51));
 float edge=pow(f,3.9), side=exp(-abs(f-.642)*90.)*.28*max(0.,N.y+N.x);
 float alpha=.024+arcs*.23+dash*.39+windowLight*.196+edge*.93+side;
 vec3 lightTint=vec3(1.,.52,.16);
 float reflections=0.;
 for(int j=0;j<6;j++){
   float i=float(j);
   vec3 bulb=normalize(vec3(.22+.126*i,.65+.15*sin(i*1.36),.41));
   float b=dot(q,bulb);
   reflections+=.3*pow(max(0.,b),480.)+.43*pow(max(0.,b),2800.);
 }
 alpha+=reflections*.58;
 vec3 col=mix(vec3(.13,.34,.44),vec3(1.14,1.75,2.03),min(1.,edge*3.+arcs+dash+side+windowLight*.7));
 col+=reflections*lightTint*2.46;
 gl_FragColor=vec4(col,alpha*(1.-smoothstep(.58,.95,inside)));`,
    { transparent: true, depthWrite: false },
  )
  return m
}
export function flakes(u: Uniforms, n = 4200) {
  const obj = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader:
        header +
        `varying vec3 tint;varying vec2 v;uniform vec2 lamps[10];
 void main(){v=uv-.5;vec3 p=instanceMatrix[3].xyz;float s=hash(p.xy);p.y=mod(p.y-clock*(.54+s*.89),26.);
 p.x+=sin(p.z*1.7+clock*.7)*.47+wind*(p.y*.066+.33)+gust*1.4;
 p.z+=sin(p.x*.25+clock*.54)*.36;
 float swirl=storm*(.22+.06*sin(p.y));p.xz=mat2(cos(swirl),sin(swirl),-sin(swirl),cos(swirl))*p.xz;p.y+=storm*(3.+2.*sin(p.x+clock*3.));
vec4 eye=viewMatrix*vec4(p,1);float scale=(1.+storm*1.72)*(.018+s*.057)*(1.+(1.-inside)*1.26);
 eye.xy+=position.xy*scale;eye.x+=position.y*gust*.045;
 float lit=0.;for(int i=0;i<10;i++){vec3 d=p-vec3(lamps[i].x,2.5,lamps[i].y);lit+=1./(1.+dot(d,d));}
 tint=mix(vec3(.45,.66,.93),vec3(2.,1.05,.26),min(1.,lit*1.9+skyLift*(.36+s*.49)));
 gl_Position=projectionMatrix*eye;}`,
      fragmentShader:
        `varying vec3 tint;varying vec2 v;void main(){float r=length(v);gl_FragColor=vec4(tint,(1.-smoothstep(.14,.5,r))*.84);` +
        end,
    }),
    n,
  )
  const rand = seed(120),
    mat = new T.Matrix4()
  for (let i = 0; i < n; i++) {
    let a = rand() * 6.283,
      r = Math.sqrt(rand()) * 51.5
    obj.setMatrixAt(i, mat.makeTranslation(Math.cos(a) * r, rand() * 26, Math.sin(a) * r))
  }
  obj.frustumCulled = false
  obj.renderOrder = 5
  return obj
}
export type Bulb = { p: T.Vector3; col: number; r: number; tree?: boolean }
export function lights(u: Uniforms, list: Bulb[]) {
  const plane = new T.PlaneGeometry(1, 1)
  plane.setAttribute(
    'tree',
    new T.InstancedBufferAttribute(new Float32Array(list.map((b) => (b.tree ? 1 : 0))), 1),
  )
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader:
      header +
      `attribute float tree;varying vec3 tint;varying vec2 v;
 void main(){
 vec3 p=instanceMatrix[3].xyz;float r=instanceMatrix[0][0];float w=hash(p.xz);
 float spark=pow(max(0.,sin(clock*3.4+w*67.+p.y)),19.)*(.5+treble*3.);
 float phase=atan(p.z+3.,p.x)*.163+p.y*.4;
 float front=rise-p.y-.48*sin(phase*6.283);
 float flash=tree*(1.-smoothstep(.03,1.08,abs(front)));
 float trailing=smoothstep(-.28,.35,front);
 p.x+=wind*.041*sin(p.y);
 vec4 m=viewMatrix*vec4(p,1.);
 float a=clamp(-m.z*.00046,0.,.054);
 m.xy+=position.xy*(r+a)*(4.32+1.08*spark+flash*2.3);
 v=uv-.5;
 float chase=pow(max(0.,cos(clock*2.5+length(p.xz)*.74+p.y*.51)),6.);
 float district=mod(floor((atan(p.x,p.z)+3.141593)*2.22817+.5),7.);
 float kindle=smoothstep(district*1.23+.3,district*1.23+1.49,wave)*(1.-tree);
 // Ahead of the front only embers remain. Each light stays on behind it.
 float dim=mix(.58,.94,tree);
 float wake=1.-dusk*dim*(1.-tree*trailing);
 float body=(.9+spark+chase*(.22+treble*1.76)+kindle*.86)*wake;
 tint=instanceColor*(body+tree*(glow*(.53+.37*bass)+.45*trailing*dusk)+flash*5.6);
 tint+=vec3(1.,.67,.20)*(flash*1.5+radiance*.63+skyLift*.14);
 gl_Position=projectionMatrix*m;}`,
    fragmentShader:
      `varying vec3 tint;varying vec2 v;
 void main(){
 float r=length(v);
 float h=pow(max(0.,1.-r*2.),3.);
 vec3 col=tint*(.116*h+2.6*(1.-smoothstep(.025,.084,r)));
 gl_FragColor=vec4(col,clamp(1.-r*2.2,0.,1.));` + end,
  })
  const o = new T.InstancedMesh(plane, mat, list.length),
    m = new T.Matrix4()
  list.forEach(({ p, col, r }, i) => {
    o.setMatrixAt(i, m.makeScale(r, r, r).setPosition(p))
    o.setColorAt(i, new T.Color(col))
  })
  o.frustumCulled = false
  o.renderOrder = 4
  return o
}
export function mist(u: Uniforms, sources: T.Vector3[]) {
  const smoke = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader:
        header +
        `varying vec2 v;varying float alpha;
 void main(){vec3 p=instanceMatrix[3].xyz;float k=instanceMatrix[0][0];bool tea=p.y<3.;float t=fract(k+clock*(tea?.6:.18));v=uv-.5;
 p.y+=t*(tea?.76:4.1);p.x+=t*t*(wind+1.)*(tea?.21:1.55)+sin(k*9.+clock)*t*.16;
 vec4 m=viewMatrix*vec4(p,1.);m.xy+=position.xy*(.51+t*2.7)*(tea?.15:1.);
 alpha=.14*sin(t*3.14)*smoothstep(.2,1.8,-m.z)*(1.-smoothstep(35.,72.,-m.z)*inside);
 gl_Position=projectionMatrix*m;}`,
      fragmentShader:
        header +
        `varying vec2 v;varying float alpha;void main(){
 gl_FragColor=vec4(.71,.83,1.,alpha*(1.-smoothstep(.03,.5,length(v)))*(.53+noise(v*6.+clock*.5)));` +
        end,
    }),
    sources.length * 10,
  )
  sources.forEach((p, i) => {
    for (let j = 0; j < 10; j++)
      smoke.setMatrixAt(10 * i + j, new T.Matrix4().makeScale(0.1 * j, 1, 1).setPosition(p))
  })
  smoke.frustumCulled = false
  smoke.renderOrder = 3
  return smoke
}
