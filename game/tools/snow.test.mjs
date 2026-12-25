import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group, PerspectiveCamera } from 'three'
import { Game } from '../src/game.ts'
import { snowInGlass } from '../src/glass.ts'
import { shakeDetector } from '../src/snowMotion.ts'
import { acceptsMotion, snowFloor, snowLimit } from '../src/snowfall.ts'

function world(mode='walk') {
  const g = new Game('')
  g.ready = 1
  if (mode!=='globe') g.start(mode,true)
  g.kingdom.motion = true
  return g
}
const sample = (x,timeStamp) => ({acceleration:{x,y:0,z:0},timeStamp})
test('Stillness, light reversals, a firm shake, stronger second impulse and cooldown',()=>{
  const detector=shakeDetector()
  for(let t=0;t<800;t+=25) assert.equal(detector.sample(sample(2*Math.sin(t),t)),0)
  assert.equal(detector.sample(sample(7,900)),0)
  const gentle=detector.sample(sample(-7,1010))
  assert.ok(gentle>.3 && gentle<.6)
  assert.equal(detector.sample(sample(29,1120)),1)
  assert.equal(detector.sample(sample(-29,1240)),0)
  assert.ok(detector.sample(sample(18,2710))>.7)
})
test('Unavailable acceleration uses gravity, skips first sample, does not compare across a pause',()=>{
  const d=shakeDetector()
  const gravity=(x,t)=>d.sample({timeStamp:t,acceleration:{x:null,y:null,z:null},
    accelerationIncludingGravity:{x,y:9.81,z:null}})
  assert.equal(gravity(8,1000),0)
  assert.equal(gravity(-14,1050)>.7,true)
  d.clear()
  assert.equal(gravity(12,2120),0)
  assert.equal(gravity(-12,3100),0)
  assert.equal(d.sample({timeStamp:3200}),0)
  assert.equal(d.sample(sample(NaN,3300)),0)
})
test('Snow has physical depth, respects the roofline, stays behind when the visitor moves and dies away',()=>{
  const g=world()
  g.time=15
  g.kingdom.shake()
  const cloud=()=>{const pts=[];g.kingdom.snowfall.draw(g,(x,y,z,r)=>pts.push([x,y,z,r]));return pts}
  g.time+=1.8
  const pts=cloud()
  assert.ok(pts.length>400 && pts.length<=snowLimit)
  for(const [x,y,z,r] of pts){
    assert.ok(y>snowFloor(x,z) && r>0 && x*x+z*z+(y-16)**2<54**2)
  }
  assert.ok(snowFloor(-9,5)>=5)
  g.feet.eye.x+=8
  assert.deepEqual(cloud(),pts)
  g.time=21.4
  assert.ok(cloud().length>50)
  g.time=24.1
  assert.ok(cloud().length<pts.length)
  g.time=25.01
  assert.equal(cloud().length,0)
})
test('Intensity and particle budget scale with motion and device quality',()=>{
  function run(strength,low){
    const g=world()
    g.quality=2
    g.low=low
    g.kingdom.shake(strength)
    g.time+=1.2
    let count=0
    g.kingdom.snowfall.draw(g,()=>count++)
    return {count,end:g.kingdom.snowfall.until}
  }
  const strong=run(1,false), light=run(.38,false), saver=run(1,true)
  assert.ok(strong.count>light.count && strong.end>light.end && light.end>7)
  assert.ok(strong.count>saver.count && saver.count<=1100)
})
test('One depth-tested point buffer for the globe and village, no DOM snow layer',()=>{
  const g=world('globe'), root=new Group(), draw=snowInGlass(root,g)
  const flakes=root.children[0]
  assert.ok(flakes.isPoints && flakes.material.depthTest && !flakes.material.depthWrite)
  assert.equal(root.children.length,1)
  const buf=flakes.geometry.attributes.position
  g.kingdom.shake()
  g.time+=1
  draw()
  assert.ok(flakes.visible && flakes.geometry.drawRange.count>500)
  g.start('walk',true)
  draw()
  assert.ok(!flakes.visible)
  g.kingdom.shake()
  g.time+=1
  draw()
  assert.ok(flakes.visible && flakes.geometry.drawRange.count>400)
  assert.equal(buf,flakes.geometry.attributes.position)
  g.time+=10
  draw()
  assert.ok(!flakes.visible)
  for(const name of ['KingdomUI.tsx','kingdom.css']){
    assert.doesNotMatch(readFileSync('src/'+name,'utf8'),/className="flurry"|\.flurry\b|@keyframes swirl/)
  }
})
test('No shake while reading, in a menu, indoors, or during the protected ending',()=>{
  const g=world()
  assert.ok(acceptsMotion(g))
  for(const key of ['reduced','paused','round','panel','reading']){
    g[key]=true;assert.ok(!acceptsMotion(g),key);g[key]=false
  }
  g.visit.active='factory';assert.ok(!acceptsMotion(g));g.visit.active=''
  g.explore.room={key:'room'};assert.ok(!acceptsMotion(g));g.explore.room=null
  g.mode='tour';g.trip=163;assert.ok(!acceptsMotion(g))
  g.kingdom.shake();assert.ok(g.kingdom.stormAt<0)
})
test('Repeated shakes do not change any full-tour camera sample, fade, finale or letter handoff',()=>{
  const a=world('kingdom'), b=world('kingdom')
  const ca=new PerspectiveCamera(),cb=new PerspectiveCamera()
  let shakes=0
  for(let i=0;i<8000&&!a.reading;i++){
    if(i%153===0 && acceptsMotion(b)){b.kingdom.shake();shakes++}
    a.step(.05,ca,.46);b.step(.05,cb,.46)
    assert.ok(ca.matrixWorld.equals(cb.matrixWorld) && ca.projectionMatrix.equals(cb.projectionMatrix))
    assert.equal(a.santa.veil,b.santa.veil)
    assert.equal(a.visit.veil,b.visit.veil)
    assert.equal(a.fx.finale,b.fx.finale)
    assert.equal(a.fx.lit,b.fx.lit)
    assert.equal(a.reading,b.reading)
  }
  assert.ok(shakes>14 && a.reading && b.fx.lit)
})
