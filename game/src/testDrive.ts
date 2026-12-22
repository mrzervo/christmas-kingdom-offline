import type { PerspectiveCamera } from 'three'
import type { Game } from './game.ts'
import { begin, closeGame } from './challenges.ts'
import { games, type Task } from './activities.ts'
import { journey, total, venues } from './kingdom.ts'
import { seconds } from './opening.ts'
import { stops } from './santaTour.ts'

// The panel is a client of the tour. Camera curves, lenses, fades and the
// director's time mapping are owned exclusively by the original game modules.
export type Cue = { at:number; name:string; key:string; number:number; sample:number }
const standard = ['gate','factory','station','train','cocoa','chimes','bridge','sky','tree']
const tour = [
  ...journey.map(j=>({clock:j.at,name:venues[j.id][1] as string, key:j.id as string, add:j.length})),
  ...stops.map(([t,label],i)=>({clock:t,name:label as string,key:standard[i],add:0}))
].sort((a,b)=>a.clock-b.clock)
const samples=[35,56,74,84,92,121,139,148,159,170,182,194,204,212,222,235,252,268,279,291,303,321,334,375]
let inserted=0
export const chapters:Cue[]=tour.map((x,i)=>{
  const at = seconds(x.clock)+inserted
  inserted+=x.add
  return {at,name:x.name,key:x.key,number:i+1,sample:samples[i]}
})
export const cues:Cue[]=[
  {at:0,name:'Christmas Eve',key:'room',number:1,sample:5},
  {at:9,name:'A touch of magic',key:'touch',number:1,sample:13},
  {at:15,name:'Through the glass',key:'warp',number:1,sample:17},
  {at:21,name:'Above the kingdom',key:'above',number:1,sample:23},
  {at:27,name:'Village gate',key:'gate',number:1,sample:29},
  {at:32,name:'Meet Santa',key:'santa',number:1,sample:35},
  ...chapters.slice(1),
  {at:total-13,name:'Tree lighting & fireworks',key:'fireworks',number:24,sample:385},
  // The last second lets the normal delivery inherit the original camera pose.
  {at:total-1,name:'Santa’s letter',key:'letter',number:24,sample:398.2},
]
export const sceneAt=(s:number)=>cues.reduce((a,b)=>b.at<=s+.001?b:a,cues[0])
export const stamp=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
export const sceneFor=(id:Task)=>cues.find(q=>q.key===games[id].where)!
export function release(g:Game) {
  g.focus()
  g.round?.cancel()
  g.panel=''
  g.paused=false
  g.audio.hold(false)
  if(g.reading){ g.reading=false; g.audio.letter(false) }
  g.finalRead=false
  g.delivery.reset()
  g.player.photo=''
  g.explore.returning=false
  g.visit.pending=null
  closeGame(g)
}
// Only explicit jumps use pre-roll. Keep its temporary audio, visits and
// subscriber events out of the active playthrough, and never issue wins.
export function jump(g:Game, c:PerspectiveCamera, cue:Cue, aspect:number) {
  release(g)
  // The previous guided parcel belongs to that run. Keep all hand-made gifts.
  const parcel=g.santa.parcel
  if(parcel)g.visit.presents=g.visit.presents.filter(item=>item!==parcel)
  g.visit.deliveries=0
  const sound=g.muted, live=g.active, notify=g.notify, passport=g.passport
  const from=Math.min(total-.5,Math.max(0,cue.at))
  if(from===0) {
    g.start('kingdom')
    g.resetClock=true
    return
  }
  try {
    g.notify=()=>{}
    g.active=false
    g.passport=Object.create(passport)
    g.passport.visit=()=>{}
    g.start('kingdom',true)
    g.resetClock=false
    // Coarse silent simulation reconstructs the workshop parcel, window lights,
    // sparks and sleigh. The last frames use the normal 60 Hz step at the cut.
    const target=from+0.035
    for(let n=0;n<6000&&!g.reading;n++) {
      const left=target-g.kingdom.progress
      if(left<0.00001)break
      if(left<.56) {
        g.step(Math.min(left,1/60),c,aspect)
        continue
      }
      // Off-camera pre-roll needs no picking, listener panning, mesh updates
      // or camera projection. Preserve the story cues and ride state only.
      const dt=.125
      g.time+=dt
      g.age+=dt
      g.santa.advance(dt)
      g.visit.tick(dt)
      g.eve.update(g,dt,g.feet.eye)
      // Age earlier particles out before the cut and reconstruct any fireworks.
      if(left<5 || g.trip>164) g.fx.update(dt,g.feet.eye)
    }
  } finally {
    g.passport=passport
    g.active=live
    g.notify=notify
    g.muted=sound
    g.sound()
    if(g.recordingRequested&&!g.muted)void g.recording(true,true)
    g.resetClock=true
    g.notify()
  }
}

// The normal arrival path also resets a moving ride's vehicle, the workbench,
// its lesson and its inputs. Keep the exact suspended guided tour bookmark.
export function launch(g:Game, id:Task) {
  release(g)
  if(g.mode==='globe')g.start('walk')
  if(g.mode==='tour')g.takeOver()
  if(g.explore.room?.game===id) {
    g.explore.playTable()
    return
  }
  if(g.explore.room)g.explore.leave()
  g.player.reset()
  g.visit.go(games[id].where)
  if(g.visit.pending) g.queued=id
  else begin(g,id)
  g.resetClock=true
  g.notify()
}

export function setPanel(g:Game,on:boolean) {
  const d=g.testDrive
  if(on===d.open)return
  if(on) {
    d.savedPause=g.paused
    g.focus()
    g.round?.cancel()
    g.paused=true
    g.audio.hold(true)
  } else {
    g.paused=d.savedPause
    g.audio.hold(g.paused)
    g.resetClock=true
  }
  d.samples++
  d.open=on
  g.notify()
}
