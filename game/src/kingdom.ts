import { Snowfall, outdoors, protectedScene } from './snowfall.ts'
import { autoMotion } from './snowMotion.ts'
import type { Game } from './game.ts'
import { extension, seconds } from './opening.ts'
import { Euler } from 'three'
import type { WalkAim } from './aim.ts'
import { V, smooth, clamp, tau } from './layout.ts'
import { say, type Speaker } from './dialogue.ts'

// Normalised steering. The physical posts and the slalom gauge use the same lane.
export const gateReach = 0.46
export const gateLane = (gate: number) => Math.sin(gate * 2 * 1.44)
export const venues = {
  belt: [1, 'Toyworks gallery', 'Ride the wrapping line', 'Speed', 'Paint', 'Toy bench'],
  alpine: [13, 'Alpine railway', 'Cross the high viaduct', 'Whistle', 'Express', 'Village line'],
  cable: [7, 'Snowflake Mountain', 'Ascend in a glass gondola', 'Up / down', 'Look back', 'Go sledding'],
  sled: [7, 'Snowflake run', 'Slalom between golden flags', 'Left', 'Jump', 'Right'],
  caves: [6, 'Crystal caverns', 'Echo the three-note melody', 'Low', 'Middle', 'High'],
  dome: [8, 'Aurora observatory', 'Paint the sky with stars', 'Add star', 'Aurora', 'New sky'],
  forest: [9, 'Enchanted forest', 'Wake the woodland lanterns', 'Call fox', 'Fireflies', 'Lanterns'],
  wheel: [3, 'Starlight wheel', 'Watch the kingdom turn below', 'Faster', 'Look back', 'Carousel'],
  carousel: [4, 'Ribbon carousel', 'Ride a painted pony', 'Gallop', 'New pony', 'Ring toss'],
  midway: [12, 'Bauble arcade', 'Catch moving ornaments', 'Left', 'Centre', 'Right'],
  lake: [5, 'Crystal Lake', 'Skate with Pebble and Buttons', 'Skate', 'Snowball', 'Fish'],
  bakery: [2, 'Gingerbread Lane', 'Decorate the biscuit cottage', 'Icing', 'Sweets', 'Build'],
  post: [0, 'North Pole post', 'Seal a letter for someone', 'Stamp', 'Edit card', 'Send'],
  cottage: [11, 'Santa’s cottage', 'Sit by the fire with Mrs Claus', 'Stoke fire', 'Drawer', 'Album'],
  stable: [10, 'Reindeer stables', 'Make a friend for the flight', 'Carrot', 'Pet', 'Next deer'],
} as const
export type Place = keyof typeof venues
export const districts = Object.keys(venues) as Place[]
export const isPlace = (s: string): s is Place => Object.hasOwn(venues, s)
export function site(id: Place) {
  const a = (venues[id][0] * tau) / 14,
    angle = a + Math.PI
  const point = (x = 0, y = 0, z = 0) => V(x, y, z - 40).applyAxisAngle(V(0, 1, 0), angle)
  return { point, angle }
}
export const railPoint = (a: number, delta = 0, h = 0) =>
  V((30.7 + delta) * Math.sin(a), 3.65 + 1.18 * Math.cos(a * 3) + h, (30.7 + delta) * Math.cos(a))
// Blend into the open side of the coach before its roof passes under the ice.
// Measured on the passenger car so the same limits work at express speed.
export function viaductTunnel(angle: number) {
  const a = (((angle - 0.103) % tau) + tau) % tau
  return smooth((a - 1.56) / 0.31) * smooth((3.0 - a) / 0.32)
}
export const hill = (z: number) => Math.max(0.03, (7 - z) * 0.68)
export const friends = ['Chestnut', 'Cinnamon', 'Biscuit']
function stop(at: number, id: Place, length: number, by: Speaker, line: string, reply: string) {
  return {
    at,
    id,
    length,
    lines: [
      say(0.32, length * 0.48, by, line.split('|'), [by === 'Santa' ? 0 : 4, 6], 0.41),
      say(
        length * 0.53,
        length - 0.41,
        by === 'Santa' ? 'Pip' : id === 'sled' ? 'Pip' : 'Santa',
        id === 'forest'
          ? (g) => (g.eve.hatLost ? reply.split('|') : ['There you are,', 'little fox.'])
          : reply.split('|'),
        [2, 4],
        0.4,
      ),
    ],
  }
}
export const journey = [
  stop(
    25,
    'belt',
    10,
    'Pip',
    'Mind the ribbon!|You’re the size of a toy.',
    'So that’s where|my mitten went.',
  ),
  stop(62, 'alpine', 16, 'Holly', 'Track two!|Next stop, the mountain.', 'That tunnel’s made|of blue ice.'),
  stop(62, 'cable', 11, 'Santa', 'See those tiny lights?|That’s our village.', 'I can see|my workshop!'),
  stop(62, 'sled', 10, 'Pip', 'Race you down!|Bend your knees.', 'Left at the flags!|My hat!'),
  stop(62, 'caves', 11, 'Holly', 'Three notes open|the secret grotto.', 'Listen.|The mountain’s singing.'),
  stop(62, 'dome', 12, 'Santa', 'Let’s draw a star|for the journey home.', 'I’ll keep the sky|lit for you!'),
  stop(62, 'forest', 10, 'Holly', 'Shh…|Someone followed us.', 'Look what our fox found!|Pip’s hat.'),
  stop(62, 'wheel', 12, 'Santa', 'Look down!|It’s a sea of lanterns.', 'I can nearly|touch the moon.'),
  stop(62, 'carousel', 9, 'Pip', 'Pick a pony!|Mine’s called Toffee.', 'I think mine|wants a biscuit.'),
  stop(62, 'midway', 8, 'Holly', 'Catch the gold one!|Ready?', 'A bauble|for our tree!'),
  stop(62, 'lake', 13, 'Pebble', 'Follow my footprints!|Oh… I slid.', 'Watch out for|flying snowballs!'),
  stop(62, 'bakery', 12, 'Buttons', 'Snow for icing?|Too cold?', 'That roof could use|a gumdrop.'),
  stop(84, 'post', 10, 'Holly', 'One special letter.|Needs a stamp.', 'Save that one|for the last bell.'),
  stop(
    84,
    'cottage',
    12,
    'Mrs Claus',
    'Have a seat.|Look in the drawer.',
    'Some memories|travel all the way home.',
  ),
  stop(113, 'stable', 12, 'Chestnut', 'Did somebody|say carrots?', 'You can lead|the team tonight.'),
]
export const sparks = ['Kindness', 'Courage', 'Wonder', 'Hope', 'Friendship', 'Joy', 'Love'] as const
export const sparkActions = [
  'Wrap a toy in Santa’s factory',
  'Jump on Snowflake Run',
  'Play low, high, middle in the caverns',
  'Draw an observatory star',
  'Call the woodland fox',
  'Catch a golden bauble',
  'Open the album at Santa’s cottage',
]
export type Spark = (typeof sparks)[number]
export const total = 178 + extension + journey.reduce((n, b) => n + b.length, 0)
const blank = () => ({
  cinematic: false,
  elapsed: 0,
  phase: 0,
  speed: false,
  reverse: false,
  turn: 0,
  drift: 0,
  lift: -10,
  score: 0,
  streak: 0,
  last: -1,
  hit: -50,
  cast: -10,
  skate: false,
  fish: 0,
  photo: 0,
})
export class Kingdom {
  g: Game
  full = false
  cursor = 0
  id: Place = 'post'
  state = blank()
  bookmark?: { id: Place; state: ReturnType<typeof blank> }
  visited = new Set<Place>()
  stormAt = -100
  readonly snowfall = new Snowfall()
  motion = autoMotion()
  overview = false
  azimuth = 0
  elevation = 0
  ending = false
  keepsake?: { toy: number; paint: number }
  gear = 0
  deer = 0
  fed = [0, 0, 0]
  pet = [0, 0, 0]
  stars: { x: number; y: number }[] = []
  aurora = 0
  lights = 0
  friend = false
  icing = 0
  sweets = 0
  build = 0
  drawer = false
  fire = 0
  stamp = 0
  sent = false
  fragments = new Set<Spark>()
  sparkAt = -100
  lastSpark: Spark = 'Kindness'
  // Walking progress survives re-entry. Santa can lend his seven lights
  // during the assisted ending without awarding unearned stars.
  hasLight(s: Spark) {
    const g = this.g
    // A visitor may have skipped stops before replaying the finale.
    if (g.mode === 'tour' && g.trip >= 162.8) return true
    if (g.mode === 'walk' && (g.explore.ending || g.fx.lit))
      return g.explore.skip || g.explore.earned.has(s) || this.fragments.has(s)
    return this.fragments.has(s)
  }
  collect(s: Spark) {
    this.g.explore.earn(s)
    if (this.fragments.has(s)) return
    this.lastSpark = s
    this.fragments.add(s)
    this.sparkAt = this.g.time
    this.g.audio.cue('chime', undefined, this.fragments.size)
    this.g.notify()
  }
  baubles = 0
  crystal = false
  rings = 0
  steering = 0
  lane = 0
  constructor(g: Game) {
    this.g = g
  }
  reset(full: boolean) {
    this.full = full
    this.fragments.clear()
    this.sparkAt = -100
    this.cursor = 0
    this.overview = false
    this.ending = false
    this.bookmark = undefined
    this.keepsake = undefined
    this.rings = this.lane = this.steering = 0
    this.stars = []
    this.sent = false
    this.visited.clear()
    this.g.audio.layers = 0
    this.stormAt = -100
    this.snowfall.reset()
    this.crystal = false
    if (full) {
      this.stamp = 0
      this.deer = 0
      this.fed.fill(0)
      this.pet.fill(0)
      this.gear = 0
    }
    this.baubles = 0
    this.drawer = false
    this.friend = false
    this.lights = this.build = this.sweets = this.icing = this.aurora = 0
  }
  get block() {
    return journey[this.cursor]
  }
  get storm() {
    if (protectedScene(this.g) || !outdoors(this.g) || this.g.reduced) return 0
    // The original five-second tree and aurora response is independent of snowfall.
    return smooth(1 - (this.g.time - this.stormAt) / 5) * this.snowfall.power
  }
  get selected() {
    return this.g.visit.active === 'outing'
  }
  get veil() {
    if (!this.selected || !this.block) return 0
    const t = Math.min(this.state.elapsed, this.block.length - this.state.elapsed)
    return Math.exp(-Math.pow(t * 5, 2))
  }
  get progress() {
    return (
      (this.full ? seconds(this.g.trip) : this.g.trip) +
      journey.slice(0, this.cursor).reduce((n, b) => n + b.length, 0) +
      (this.selected ? this.state.elapsed : 0)
    )
  }
  get target() {
    return Math.floor((this.state.phase * 1.55) % 3)
  }
  get rail() {
    if (this.auto && this.g.intro < 37) return ((this.g.intro - 5.1) * tau) / 19.94
    return this.selected && this.id === 'alpine'
      ? (this.state.phase * tau) / 16 - tau / 14
      : this.g.time * 0.105
  }
  get wheel() {
    return this.selected && this.id === 'wheel' ? (this.state.phase * tau) / 14 : this.g.time * 0.23
  }
  get pony() {
    return this.selected && this.id === 'carousel' ? this.state.phase * 0.73 : this.g.time * 0.41
  }
  get sled() {
    return (this.state.phase % 10) / 10
  }
  get affection() {
    const f = this.fed[this.deer],
      p = this.pet[this.deer]
    return (
      friends[this.deer] +
      ' · ' +
      f +
      (f === 1 ? ' carrot' : ' carrots') +
      ' · ' +
      p +
      (p === 1 ? ' pat' : ' pats')
    )
  }
  get gondola() {
    const t = (this.state.phase % 22) / 11
    return smooth(t <= 1 ? t : 2 - t)
  }
  get auto() {
    return this.full && this.g.mode === 'tour'
  }
  get pose() {
    return site(this.id)
  }
  steer(d: number) {
    this.lane = clamp(this.lane + d, -1, 1)
    this.g.audio.cue('trot')
    this.g.notify()
  }
  shake(strength = 1, origin = this.g.feet.eye) {
    const g = this.g
    if (g.reduced || protectedScene(g) || !outdoors(g) || g.round) return
    if (g.time - this.stormAt < 1) {
      if (strength > this.snowfall.power) this.snowfall.stir(g.time, strength, origin)
      return
    }
    this.snowfall.stir(g.time, strength, origin)
    this.stormAt = g.time
    if (!g.muted) g.audio.cue('gust')
    g.notify()
  }
  zoom() {
    const g = this.g
    if (g.explore.room) g.explore.leave()
    if (g.mode === 'tour') g.takeOver()
    if (g.mode === 'globe') {
      g.start('walk')
      g.trip = 8
    }
    g.drawer('')
    this.overview = !this.overview
    this.azimuth = this.elevation = 0
    g.visit.cut = g.time
    g.audio.cue('gust')
    g.notify()
  }
  offerVisits(aim: WalkAim) {
    if (aim.eye.length() < 28) return
    for (const id of districts) {
      const p = site(id).point(id === 'sled' ? 1.7 : id === 'cable' ? -1.7 : 0, 1.7, 2)
      // A wide attraction entrance must yield to a specific nearby door.
      aim.offer(p, {
        range: 8, radius: 3.2, bias: 0.9, nearby: 5,
        label: 'Visit ' + venues[id][1], use: () => this.g.visit.go(id),
      })
    }
  }
  save() {
    if (this.selected) this.bookmark = { id: this.id, state: { ...this.state } }
  }
  restore() {
    this.overview = false
    if (this.bookmark) {
      this.id = this.bookmark.id
      this.state = this.bookmark.state
      this.bookmark = undefined
    }
  }
  enter(id: Place) {
    const g = this.g
    this.id = id
    this.state = blank()
    this.state.cinematic = this.auto
    this.visited.add(id)
    g.audio.layers |= 1 << (districts.indexOf(id) % 8)
    g.visit.active = 'outing'
    g.visit.message = ''
    g.visit.view = 0
    g.visit.cut = g.time
    g.look.set(0, 0)
    g.feet.release()
    g.fx.bell = -100
    g.santa.dialogue.clear()
    g.audio.cue(id === 'alpine' ? 'steam' : id === 'cottage' ? 'door' : 'glint')
    if (!this.auto) g.visit.note(venues[id][2])
    g.notify()
  }
  land() {
    const p = this.pose.point(0, 0, 6.6)
    return [p.x, p.z, this.pose.angle, 0.1]
  }
  skip(next?: number) {
    if (!this.full) return false
    const g = this.g
    if (this.selected) {
      const at = this.block.at
      this.cursor++
      if (this.block?.at === at) {
        this.enter(this.block.id)
        return true
      }
      g.visit.active = ''
      g.trip = at - 0.00001
      g.santa.advance(0.00002)
      g.visit.cut = g.time
      return true
    }
    if (this.block && next !== undefined && this.block.at <= next) {
      g.trip = this.block.at - 0.00001
      this.enter(this.block.id)
      return true
    }
    return false
  }
  direct(dt: number) {
    if (!this.auto || !this.block) return false
    const b = this.block,
      g = this.g
    if (!this.selected && g.trip + dt < b.at) return false
    if (!this.selected) {
      dt = Math.max(0, g.trip + dt - b.at)
      g.trip = b.at - 0.00001
      this.enter(b.id)
    }
    const s = this.state,
      old = s.elapsed
    s.elapsed += dt
    if (g.santa.dialogue.sync(g, old, s.elapsed, b.lines)) g.notify()
    const perform = (t: number, i: number) => {
      if (old >= t || s.elapsed < t) return
      const chosen = g.eve.choices
      if (this.id === 'dome' && i === 0 && this.stars.length && chosen.has('dome0')) return
      if (this.id === 'dome' && i === 1 && chosen.has('dome1')) return
      if (this.id === 'bakery' && chosen.has('bakery' + i)) return
      if (this.id === 'post' && (this.sent || (i === 0 && chosen.has('post0')))) return
      this.action(i)
    }
    switch (this.id) {
      case 'bakery':
        perform(2, 0)
        perform(4, 1)
        perform(6, 2)
        perform(8, 2)
        break
      case 'stable':
        perform(3, 0)
        perform(7, 1)
        break
      case 'dome':
        for (let i = 1; i <= 7; i++) perform(1.15 * i, 0)
        perform(9, 1)
        break
      case 'caves':
        perform(2, 0)
        perform(4, 2)
        perform(6, 1)
        break
      case 'forest':
        perform(2, 0)
        perform(4, 1)
        perform(6, 2)
        break
      case 'lake':
        perform(0.55, 0)
        perform(5, 1)
        perform(8, 2)
        perform(10.6, 2)
        break
      case 'post':
        perform(2, 0)
        perform(6, 2)
        break
      case 'cottage':
        perform(2, 0)
        perform(4, 1)
        perform(7, 2)
        break
      case 'midway':
        perform(3, this.target)
        perform(6, this.target)
        break
      case 'alpine':
        perform(6, 0)
        break
      case 'sled':
        perform(4, 1)
        break
    }
    if (s.elapsed < b.length) return true
    this.cursor++
    if (this.block?.at === b.at) {
      this.enter(this.block.id)
      return true
    }
    g.visit.active = ''
    g.visit.cut = g.time
    g.trip = b.at - 0.00001
    return false
  }
  action(i = 0, x?: number, y?: number) {
    const g = this.g,
      s = this.state,
      id = this.id,
      v = g.visit
    const note = (text: string) => {
      if (!this.auto) v.note(text, 2)
    }
    const go = (which: Place | 'train' | 'factory') => v.go(which)
    const faster = () => {
      s.speed = !s.speed
      note(s.speed ? 'Full speed' : 'Easy pace')
    }
    s.hit = g.time
    s.last = i
    let cue = 'chime',
      degree = 2 * i + 1
    if (x !== undefined && ['caves', 'midway', 'sled'].includes(id)) i = x < -0.28 ? 0 : x > 0.28 ? 2 : 1
    if (!this.auto) g.eve.choices.add(id + i)
    switch (id) {
      case 'belt':
        if (i === 2) return go('factory')
        if (i === 1) {
          v.choose(v.toy, (v.paint + 1) % 4)
          note('Next toy recoloured')
        } else faster()
        break
      case 'alpine':
        if (i === 2) return go('train')
        if (i === 1) faster()
        else cue = 'steam'
        break
      case 'wheel':
      case 'cable':
      case 'carousel':
        if (i === 2) return go(id === 'wheel' ? 'carousel' : id === 'cable' ? 'sled' : 'midway')
        if (i === 1) {
          s.reverse = !s.reverse
          if (id === 'carousel') s.score = (s.score + 1) % 6
        } else if (id === 'cable') {
          // Mirror only the current trip. A negative phase clamps to the valley.
          s.phase = (22 - (s.phase % 22)) % 22
          cue = 'bell'
        } else faster()
        break
      case 'sled':
        if (i === 1) {
          s.lift = g.time
          this.collect('Courage')
          cue = 'gust'
        } else s.turn = clamp(s.turn + i - 1, -1, 1)
        break
      case 'caves': {
        degree = [0, 2, 4][i]
        s.streak = i === [0, 2, 1][s.streak] ? s.streak + 1 : i === 0 ? 1 : 0
        if (s.streak === 3) {
          this.crystal = true
          this.collect('Wonder')
          s.streak = 0
          cue = 'resolve'
          note('Hidden crystal found!')
        } else note('Low · High · Middle   ' + s.streak + '/3')
        break
      }
      case 'dome':
        if (i === 0) {
          this.collect('Hope')
          const n = this.stars.length
          if (n >= 12) this.stars = []
          this.stars.push({ x: x ?? Math.sin(n * 2.513) * 0.61, y: y ?? 0.18 + Math.cos(n * 2.513) * 0.37 })
          note(this.stars.length + ' stars in your constellation')
        } else if (i === 1) {
          this.aurora = (this.aurora + 1) % 3
          note(['Northern emerald', 'Rose sky', 'Ice blue'][this.aurora])
        } else this.stars = []
        break
      case 'forest':
        if (i === 0) {
          this.friend = true
          this.collect('Friendship')
          note('The fox followed you!')
        } else {
          this.lights = this.lights | (1 << (i - 1))
          note(i === 1 ? 'Fireflies are dancing' : 'The forest is awake')
        }
        break
      case 'midway':
        if (i === this.target) {
          s.score++
          this.baubles++
          this.collect('Joy')
          cue = 'resolve'
          note('Baubles won · ' + s.score)
        } else {
          cue = 'wood'
          note('Aim for the gold one')
        }
        break
      case 'lake':
        if (i === 0) {
          s.skate = !s.skate
          s.cast = -10
          cue = 'gust'
          note(s.skate ? 'Skating with Pebble' : 'Resting by the lake')
        }
        if (i === 1) {
          cue = 'throw'
          note('Snowball!')
          s.score++
        }
        if (i === 2) {
          s.skate = false
          const lag = g.time - s.cast
          if (lag >= 1.6 && lag < 4) {
            s.fish++
            s.cast = -10
            cue = 'resolve'
            note('Silver fish · ' + s.fish)
          } else if (lag < 1.6) note('Wait for a ripple…')
          else {
            s.cast = g.time
            note('Reel in when the float dips!')
          }
        }
        break
      case 'bakery':
        if (i === 0) this.icing = (this.icing + 1) % 4
        else if (i === 1) this.sweets = (this.sweets + 1) % 5
        else this.build = (this.build + 1) % 4
        note(['Fresh icing', 'Gumdrops added', 'Cottage level ' + (this.build + 1)][i])
        break
      case 'post':
        if (i === 1) {
          g.drawer('edit')
          return
        }
        if (i === 0) {
          this.stamp = (this.stamp + 1) % 4
          this.sent = false
          note(['Star', 'Fir', 'Snowflake', 'Heart'][this.stamp] + ' stamp')
        }
        if (i === 2) {
          this.sent = true
          cue = 'paper'
          note('Sealed for ' + (g.wish.to || 'you') + ' · See the tree')
        }
        break
      case 'cottage':
        if (i === 1) this.drawer = !this.drawer
        else if (i === 2) {
          s.photo = (s.photo % (g.wish.photos?.length || 3)) + 1
          this.collect('Love')
        } else {
          g.fx.mug = g.time
          this.fire = g.time
          cue = 'wood'
        }
        break
      case 'stable':
        if (i === 2) this.deer = (this.deer + 1) % 3
        else if (i === 0) this.fed[this.deer]++
        else this.pet[this.deer]++
        note(this.affection)
        break
    }
    s.last = i
    g.audio.cue(cue, undefined, degree)
    const dir = V(0, 0, -1).applyEuler(new Euler(g.feet.pitch, g.feet.yaw, 0, 'YXZ'))
    g.fx.burst(g.feet.eye.clone().addScaledVector(dir, 1.92), 22, 1, i === 1 ? 1 : 3, 0.65)
    g.notify()
  }

  tick(dt: number) {
    const g = this.g,
      s = this.state,
      t = g.time,
      prev = s.phase
    if (!this.auto) s.elapsed += dt
    s.phase += dt * (s.speed ? 1.7 : this.id === 'sled' ? [1, 1.15, 1.23][this.gear] : 1)
    const u = s.phase
    const { point: p } = this.pose
    let eye = p(0.65 * Math.sin(u * 0.5), 1.72, 5.25 + 0.43 * Math.cos(u * 0.57)),
      target = p(0, 1.5, 0)
    switch (this.id) {
      case 'alpine': {
        const a = this.rail
        eye = railPoint(a - 0.025, 0.12, 2.62)
        target = railPoint(a + 0.275, -0.95, 1.24)
        // Manual sightseeing uses the same outside and side-window
        // positions as the village line. Leave every guided pose intact.
        if (!this.auto && g.visit.view === 3) {
          eye = railPoint(a - 0.103, 0.27, 1.99)
          target = railPoint(a - 0.011, -15, 2.49)
        } else if (!this.auto && g.visit.view === 1) {
          eye = railPoint(a - 0.31, 3.5, 5.9)
          target = railPoint(a - 0.07, 0, 1)
          const tunnel = viaductTunnel(a)
          eye.lerp(railPoint(a - 0.164, 1.27, 2.39), tunnel)
          target.lerp(railPoint(a - 0.118, 0, 1.79), tunnel)
        } else if (this.auto && s.cinematic && !g.reduced) {
          const f = smooth((u - 2.3) / 1.7) * smooth((6 - u) / 1.09)
          eye.lerp(railPoint(a - 0.31, 3.5, 5.9), f)
          target.lerp(railPoint(a - 0.07, 0, 1), f)
        }
        if (Math.floor(prev * 6) !== Math.floor(u * 6)) g.audio.cue('rail')
        break
      }
      case 'wheel': {
        const a = this.wheel,
          x = 6.5 * Math.sin(a),
          y = 8.35 - 6.5 * Math.cos(a)
        // The reverse seat faces away on the opposite side of the hub.
        eye = p(x, y + 0.86, s.reverse && !this.auto ? -1.82 : 1.82)
        target = p(x * 0.15, Math.max(2, y * 0.5), s.reverse ? -18 : 29)
        if (s.cinematic && !g.reduced) {
          const f = 1 - smooth((u - 2.28) / 1.98)
          eye.lerp(p(7 - u, 6, 17), f)
          target.lerp(p(0, 7, 0), f)
        }
        break
      }
      case 'carousel': {
        const a = this.pony + (s.score * tau) / 6
        eye = p(Math.sin(a + 0.14) * 3.24, 2.78 + 0.19 * Math.sin(u * 3 + s.score), Math.cos(a + 0.14) * 3.24)
        target = p(Math.sin(a + 1.19) * 4.1, 2.06, Math.cos(a + 1.19) * 4.1)
        if (s.cinematic && !g.reduced) {
          const f = 1 - smooth((u - 2) / 1.6)
          eye.lerp(p(2 - u, 2, 9), f)
          target.lerp(p(0, 2.7, 0), f)
        }
        break
      }
      case 'cable': {
        const z = 6 - this.gondola * 15,
          h = hill(z) + 3.36
        eye = p(-2.78, h + 0.24, z + 0.83)
        target = p(0, s.reverse ? h + 2 : 2.4, s.reverse ? -16 : 26)
        break
      }
      case 'sled': {
        const z = -9 + this.sled * 16,
          jump = Math.max(0, Math.sin(clamp((t - s.lift) / 1.08) * Math.PI))
        if (this.auto) s.turn = Math.sin(u * 1.44) * 0.86
        s.drift += (s.turn - s.drift) * (1 - Math.exp(-dt * [5, 7, 3.6][this.gear]))
        eye = p(1.25 + s.drift * 1.4, hill(z) + [1.41, 1.65, 1.53][this.gear] + jump * 1.6, z)
        target = p(1.2 + s.drift * 1.56, Math.max(1, hill(z + 5) + 1.79), z + 5)
        for (let i = 0; i < 4; i++)
          if (
            prev % 10 < 2 + i * 2 &&
            u % 10 >= 2 + i * 2 &&
            Math.abs(s.drift - gateLane(i + 1)) < (g.round?.id === 'sled' ? gateReach : 0.83)
          ) {
            s.score++
            g.audio.cue('chime', undefined, i)
            g.notify()
          }
        break
      }
      case 'belt': {
        const x = s.reverse ? 1 : 0,
          z = 6.7 - (u % 10) * 1.36
        eye = p(x, 1.64, z)
        target = p(0, 1.81, z - 5.2)
        break
      }
      case 'caves':
        eye = p(0.68 * Math.sin(u * 0.5), 1.58, 5 + 0.74 * Math.cos(u * 0.51))
        target = p(0, 1.84, 0)
        break
      case 'lake': {
        const a = s.skate ? u * 0.8 : 0
        eye = p(4.95 * Math.sin(a), 1.54, 4.95 * Math.cos(a))
        target = p(0, 1.1, 0)
        for (const n of [1.6, 4])
          if (t - s.cast >= n && t - s.cast - dt < n) {
            g.notify()
            if (n === 1.6) g.audio.cue('clink')
          }
        break
      }
      case 'midway':
        if (Math.floor(prev * 1.55) !== Math.floor(u * 1.55)) g.notify()
        eye = p(0, 1.7, 5.4)
        target = p(0, 1.65, 0)
        break
      case 'dome':
        eye = p(0, 4.35, 2.58)
        target = p(0, 7.6, -3)
        break
      case 'forest':
        eye = p(0.56 * Math.sin(u * 0.65), 1.59, 6.6 + 2.1 * Math.cos(u * 0.32))
        target = p(0.2, 1.6, 0)
        break
      case 'post':
      case 'cottage':
      case 'bakery':
        eye = p(0.43 * Math.sin(u * 0.48), 1.75, 3.8 + 0.31 * Math.cos(u * 0.63))
        target = p(0, 1.43, 0)
        break
      case 'stable':
        eye = p(0.52 * Math.sin(u * 0.48), 1.81, 4.4 + 0.25 * Math.cos(u * 0.61))
        target = p(0, 1.6, 0.4)
        break
    }
    const d = target.sub(eye).normalize()
    g.feet.eye.copy(eye)
    g.feet.yaw = Math.atan2(-d.x, -d.z) + g.look.x
    g.feet.pitch = clamp(Math.asin(d.y) + g.look.y, -1.28, 1.35)
  }
}
