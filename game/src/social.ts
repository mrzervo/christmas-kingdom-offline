import { V, tau, blocked, clamp } from './layout.ts'
import {
  railFrame,
  cabDeck,
  cableFrame,
  lookoutFrame,
  ponyFrame,
  secondSled,
  sleighPoint,
} from './rideMounts.ts'
import { residents, travellers, staff, type Encounter, type Resident } from './neighbours.ts'
import type { Game } from './game.ts'
import type { Vector3, PerspectiveCamera } from 'three'
import type { Actions } from './interactions.ts'
type Shot = Actions['shots'][number]
type Guest = { key: keyof typeof staff; foot: Vector3; height: number; yaw: number }
export function patrol(i: number, t: number) {
  const a = (tau * (i + 0.5)) / travellers.length + t * 0.034
  return {
    key: travellers[i],
    foot: V(28 * Math.sin(a), 0.048 * Math.abs(Math.sin(t * 5 + i)), 28 * Math.cos(a)),
    height: 1.36,
    yaw: a + Math.PI / 2,
  }
}
// On rides a travelling helper has a seat, skate, or sled of their own.
// All movement is expressed in attraction coordinates, independently of the lens.
function companion(g: Game): Guest | null {
  const v = g.visit,
    k = g.kingdom,
    a = v.active,
    t = g.time
  if (!a || g.mode !== 'walk' || v.pending || g.round || v.outside) return null
  const id = a === 'outing' ? k.id : a
  const key = travellers.find((key) => staff[key].job === id)
  if (!key) return null
  const u = k.state.phase,
    P = k.pose.point
  let p = V(),
    height = 1.44
  // Anchor soles to the surface underneath them. A change of camera
  // (including Look back) must never move the passenger to a different seat.
  switch (id) {
    case 'factory':
      p.set(6.72, 1.0755, 16.39)
      height = 0.64
      break
    case 'train':
    case 'alpine': {
      const alpine = id === 'alpine'
      p = railFrame(g, alpine, 0).point(alpine ? 0.393 : 0.136, cabDeck, 0.363)
      height = 0.39
      break
    }
    case 'sky':
      p = sleighPoint(g, -0.34, 1.06, 2.04)
      height = 0.509
      break
    case 'wheel':
      p = P(
        ...lookoutFrame(g)
          .add(V(-0.34, 0.1215, 1.94))
          .toArray(),
      )
      height = 0.505
      break
    case 'carousel':
      p = P(...ponyFrame(g).saddle.toArray())
      height = 0.99
      break
    case 'belt':
      p = P(-0.72, 0.965, 3.22 - (u % 10) * 1.36)
      height = 0.84
      break
    case 'cable':
      p = P(...cableFrame(g).seat.toArray())
      height = 0.652
      break
    case 'sled':
      p = P(
        ...secondSled(g)
          .add(V(0, 0.209, 0))
          .toArray(),
      )
      height = 0.82
      break
    case 'dome':
      p = P(-0.91, 3.25, -0.76)
      height = 1.65
      break
    case 'forest':
      p = P(-1.52, 0.014, 1.34)
      break
    case 'lake':
      p = P(1.42 * Math.cos(t * 0.46), 0.11, 1.42 * Math.sin(t * 0.46))
      break
    case 'stable':
      p = P(-1.15, 0.012, 0.78)
      break
    case 'midway':
      p = P(-0.77, 1.0465, 0.67)
      height = 0.68
      break
    case 'caves':
      p = P(-1.22, 0.01, 1.22)
      height = 1.12
      break
    case 'post':
    case 'bakery':
      p = P(-0.92, 1.0745, 0.72)
      height = 0.71
      break
    case 'cottage':
      p = P(-0.69, 0.722, 1.32)
      height = 0.74
      break
    default:
      p = P(-0.92, 0, 0.74)
  }
  return { key, foot: p, height, yaw: Math.atan2(g.feet.eye.x - p.x, g.feet.eye.z - p.z) }
}
const playful = new Set<Resident>([
  'polly',
  'pipkin',
  'theo',
  'ada',
  'milo',
  'nell',
  'lou',
  'kit',
  'skye',
  'kip',
  'fernley',
  'peach',
])
const quick: Partial<Record<Resident, string>> = {
  rory: 'Has anyone seen a letter with a heart?',
  ada: 'My little brother is still awake!',
  moss: 'Woof!  ♫',
  ellis: 'Two marshmallows or three?',
  ivy: 'Sing the high part with us!',
  otis: 'Last call for the window seat!',
  theo: 'Race you to the red lantern!',
  robin: 'Something in this parcel is ticking…',
  pipkin: 'Polly, behind the postbox!',
  polly: 'I can see your hat!',
  lou: 'I saw a reindeer on the platform!',
}
const chatter = [
  ['Has the last train gone?', 'No, the driver is still buying biscuits!'],
  ['Did you hear bells up there?', 'Look just above the rooftops!'],
  ['Who left those tiny paw prints?', 'Moss. He’s after the gingerbread again.'],
  ['Snow all the way to the rooftops?', 'Only if they shake the globe again.'],
]
const choose = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)]
export class Social {
  guest: Guest | null = null
  speaker: Resident | null = null
  phrase = ''
  until = -1
  private reply: { at: number; key: Resident; text: string } | null = null
  private next = 0
  private nextSnow = 0
  private region = ''
  private throwAt = 0
  private rallyUntil = 0
  private turns = 0
  opponent: Resident | null = null
  waiting = false
  volley = 0
  splat = -60
  private balls = new Map<Shot, { key: Resident; incoming: boolean; arrival: number }>()
  private last: Resident | null = null
  hush() {
    this.speaker = null
    this.phrase = ''
    this.reply = null
    this.waiting = false
    this.opponent = null
    this.volley = 0
    for (const b of this.balls.keys()) b.life = 0
    this.balls.clear()
  }
  speak(g: Game, key: Resident, line: string, seconds = 3) {
    this.speaker = key
    this.phrase = line
    this.until = g.time + seconds
    const a = g.people.actors.get(key)
    if (!g.muted && g.santa.dialogue.sound) g.audio.cue('pipNote', a?.p, key.length % 6)
    g.people.reaction = key
    g.people.until = g.time + 1.42
    this.last = key
    g.notify()
  }
  populate(g: Game) {
    this.guest = companion(g)
    if (g.mode !== 'walk' || g.round || g.visit.pending) return
    if (g.visit.active) {
      const o = this.guest
      if (o) g.people.place(o.key, o.foot.x, o.foot.y, o.foot.z, o.height, g.time)
    } else if (Math.hypot(g.feet.eye.x, g.feet.eye.z) > 15) {
      travellers.forEach((_, i) => {
        const { foot: p, key, height } = patrol(i, g.time)
        if (p.distanceTo(g.feet.eye) < 14) g.people.place(key, p.x, p.y, p.z, height, g.time)
      })
    }
  }
  canPlay(g: Game, key: Resident) {
    return !g.visit.active && playful.has(key) && !!g.people.actors.get(key)
  }
  act(g: Game, key: Resident, invited = false) {
    const a = g.people.actors.get(key)
    if (
      !a ||
      !g.people.available(g) ||
      !playful.has(key) ||
      g.visit.active ||
      (!invited && g.time - this.nextSnow < 0)
    )
      return
    this.opponent = key
    this.volley = this.turns = 0
    this.waiting = invited
    this.region = 'square'
    this.rallyUntil = g.time + 9
    this.throwAt = invited ? 0 : g.time + 1.44
    this.nextSnow = g.time + 23 + Math.random() * 19
    this.speak(
      g,
      key,
      invited
        ? 'You go first! Three hits for a scarf.'
        : choose(['Snowball coming your way!', 'Ready? Duck!', 'Quick, behind the snowman!']),
      2.1,
    )
  }
  windup(g: Game, key: Resident) {
    if (this.opponent !== key || !this.throwAt) return 0
    return clamp(1 - Math.abs(g.time - this.throwAt + 0.14) / 0.62)
  }
  duck(g: Game) {
    if (!this.opponent || g.time - g.player.duckAt < 0.62) return
    g.player.duckAt = g.time
    g.audio.cue('step')
  }
  lob(g: Game, incoming: boolean) {
    const key = this.opponent
    if (!key) return
    const a = g.people.actors.get(key),
      b = g.fx.shots.find((o) => o.life <= 0)
    if (!a || !b) return
    const origin = g.feet.eye.clone().add(V(0, -0.34, 0))
    const end = g.feet.eye.clone().add(V(0, -0.32, 0))
    const start = a.p.clone().add(V(0.06, 0.27, 0))
    if (a.p.distanceTo(origin) > 11 || blocked(start, origin)) return
    b.p.copy(incoming ? start : origin)
    const dest = incoming ? end : a.p
    const duration = clamp(b.p.distanceTo(dest) / 9, 0.6, 1.25)
    b.life = duration + 0.67
    b.v.subVectors(dest, b.p).divideScalar(duration)
    b.v.y += 4.9 * duration
    this.balls.set(b, { key, incoming, arrival: g.time + duration })
    g.audio.cue('throw', b.p)
    if (!incoming) g.fx.thrown = g.time
  }
  returnBall(g: Game) {
    if (!this.opponent || !this.waiting || !g.people.available(g)) return
    this.waiting = false
    this.speaker = null
    this.phrase = ''
    this.turns++
    this.lob(g, false)
    if (this.turns < 5) this.throwAt = g.time + 2.9
    this.rallyUntil = g.time + (this.turns < 5 ? 9 : 3)
    g.notify()
  }
  // Called by the same substepped collision loop as the player's loose throws.
  impact(g: Game, b: Shot) {
    const event = this.balls.get(b)
    if (!event) return false
    const { incoming, key, arrival } = event
    const a = g.people.actors.get(key)
    if (!a) {
      this.balls.delete(b)
      return true
    }
    const target = incoming ? g.feet.eye.clone().add(V(0, -0.32, 0)) : a.p
    const duck = g.time - g.player.duckAt < 0.68
    const hit = (!incoming || !duck) && b.p.distanceTo(target) < (incoming ? 0.35 : 0.65)
    if (!hit && g.time < arrival + 0.16) return false
    this.balls.delete(b)
    if (incoming) {
      if (hit) this.splat = g.time
      this.waiting = true
      this.speak(g, key, hit ? 'Got you! Your turn.' : 'Nice dodge! Throw one back.', 2.3)
    } else {
      if (hit) this.volley++
      if (this.volley === 3) {
        g.passport.data.snowpal = true
        g.passport.data.met[key] = Math.max(3, g.passport.data.met[key] || 0)
        g.passport.save()
        g.fx.burst(a.p, 64, 1.82, 1)
        g.audio.cue('resolve', a.p)
        this.speak(g, key, 'Three hits! A Glacier scarf for you!', 3)
        this.throwAt = 0
        this.rallyUntil = g.time + 2.42
      } else
        this.speak(
          g,
          key,
          hit ? choose(['Right on my hat!', 'Cold ears!', 'Good throw!']) : 'Ooh, just missed!',
          1.65,
        )
    }
    return hit
  }
  update(g: Game, dt: number, c: PerspectiveCamera) {
    const t = g.time,
      room = g.visit.active === 'outing' ? g.kingdom.id : g.visit.active || 'square'
    if (
      g.mode !== 'walk' ||
      g.round ||
      g.visit.pending ||
      g.kingdom.overview ||
      g.reading ||
      room !== this.region
    ) {
      if (this.opponent || this.speaker || this.reply || this.balls.size) this.hush()
      this.region = g.mode === 'walk' && !g.visit.pending && !g.round ? room : ''
      this.next = t + 2.35
      this.nextSnow = t + 5.25
      return
    }
    if (!dt || !g.people.available(g)) return
    for (const b of this.balls.keys()) if (b.life <= 0) this.balls.delete(b)
    if (t > this.until && this.speaker) {
      this.speaker = null
      this.phrase = ''
      g.notify()
    }
    if (this.opponent) {
      const a = g.people.actors.get(this.opponent)
      if (
        !a ||
        a.p.distanceTo(g.feet.eye) > 10.5 ||
        t > this.rallyUntil ||
        t - a.t > 0.42 ||
        g.visit.active
      ) {
        this.hush()
        this.next = t + 3.7
        g.notify()
        return
      }
      if (this.throwAt && t >= this.throwAt) {
        this.throwAt = 0
        this.lob(g, true)
        g.notify()
      }
      return
    }
    if (this.reply && t > this.reply.at) {
      const r = this.reply
      this.reply = null
      this.speak(g, r.key, r.text)
      return
    }
    if (this.speaker || this.reply || t < this.next || t - g.fx.finale < 13 || g.player.view === 3) return
    const pool: Encounter[] = []
    for (const a of g.people.actors.values()) {
      if (t - a.t > 0.4 || (g.visit.active ? a.key !== this.guest?.key : a.p.distanceTo(g.feet.eye) > 9.5))
        continue
      const q = a.p.clone().project(c)
      if (
        q.z < 0 ||
        q.z >= 1 ||
        Math.abs(q.x) > 1.09 ||
        Math.abs(q.y) > 0.91 ||
        (!g.visit.active && blocked(g.feet.eye, a.p))
      )
        continue
      pool.push(a)
    }
    if (!pool.length) {
      this.next = t + 0.6
      return
    }
    this.next = t + 6.9 + Math.random() * 4.5
    const targets = pool.filter((a) => playful.has(a.key))
    if (
      targets.length &&
      !g.visit.active &&
      t >= this.nextSnow &&
      (Math.random() < 0.75 || t > this.nextSnow + 6)
    ) {
      this.act(g, choose(targets).key)
      return
    }
    const options = pool.filter((a) => a.key !== this.last)
    const a = choose(options.length ? options : pool),
      id = a.key
    const pair = pool.find((b) => b !== a && b.key !== 'moss' && b.p.distanceTo(a.p) < 4.8)
    if (pair && id !== 'moss' && Math.random() < 0.47) {
      const lines = choose(chatter)
      this.speak(g, id, lines[0], 2.4)
      this.reply = { at: t + 2.45, key: pair.key, text: lines[1] }
    } else {
      const known = (g.passport.data.met[id] || 0) > 0
      const text = known ? residents[id].returning : (quick[id] ?? residents[id].hello.split(/[.!?] /)[0])
      this.speak(g, id, text.length > 68 ? text.slice(0, 65).replace(/\s+\S*$/, '') + '…' : text, 3.37)
    }
  }
}
