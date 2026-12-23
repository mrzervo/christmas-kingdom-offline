import { lightWindows } from './wishes.ts'
import type { Stop } from './excursions.ts'
import type { Game } from './game.ts'
import { V, places } from './layout.ts'
import type { Ray } from 'three'

// Every invitation is also a route in the passport. The short hint is
// always available in play, the longer lesson belongs to the character.
function task(
  where: Stop,
  title: string,
  host: string,
  goal: number,
  seconds: number,
  tip: string,
  lesson: string,
  welcome: string,
  stamp: string,
) {
  return { where, title, host, goal, seconds, tip, lesson, welcome, stamp }
}
export const games = {
  factory: task(
    'factory',
    'Toymaker’s challenge',
    'Holly',
    3,
    78,
    'Build the order on the ticket',
    'Fit the two pieces on the turntable. Dip into the requested paint and brush the toy. Drag the ribbon onto it.',
    'The letters are piling up! Could you build three toys before the train leaves?',
    'Toymaker',
  ),
  belt: task(
    'belt',
    'Parcel rush',
    'Pip',
    6,
    35,
    'Slide each gift into its matching sack',
    'Match the ribbon symbol on the parcel. Catch each gift before it reaches the far end. Miss three and the belt jams.',
    'I turned the dial all the way up. Now the toys are coming out too fast!',
    'Ribbon master',
  ),
  train: task(
    'train',
    'Snowbell driver',
    'Theodore',
    3,
    88,
    'Stop in three green platform zones',
    'Slide the brass lever up to accelerate. Blow the whistle inside 38 metres. Hold Brake at the distance shown to stop in the green band.',
    'I saved you the best seat on the train. It comes with a whistle.',
    'Conductor',
  ),
  alpine: task(
    'alpine',
    'Tunnel signals',
    'Theodore',
    5,
    44,
    'Sound the whistle in the centre band',
    'The signal moves down the rail. Tap as it passes the brass marker. Watch for shorter gaps in the tunnel.',
    'In the pass, even the mountain whistles back. Can you answer the signals?',
    'Mountain pilot',
  ),
  cable: task(
    'cable',
    'Cable car lookout',
    'Jasper',
    4,
    38,
    'Find the lost mittens',
    'Look among the hanging parcels. Tap the striped mitten before it passes. The wind changes its speed.',
    'Four passengers left mittens on the mountain. Eyes open on the way up!',
    'Lookout',
  ),
  sled: task(
    'sled',
    'Race down Snowflake Run',
    'Jasper',
    6,
    24,
    'Drag to steer. Swipe up to jump.',
    'Two runs, eight gates. Line up with the flag markers. Jump the fallen log on each descent for bonus points.',
    'Pip says he cleared six gates. Can you take his record?',
    'Alpine racer',
  ),
  caves: task(
    'caves',
    'Crystal echoes',
    'Clara',
    3,
    48,
    'Listen, then echo the crystals',
    'Watch the colours and listen. Repeat the notes in order. Each successful echo adds a note.',
    'These crystals are shy. Sing their own song back to them and they’ll shine.',
    'Crystal singer',
  ),
  dome: task(
    'dome',
    'Trace the North Star',
    'Santa',
    3,
    51,
    'Join the stars in the order shown',
    'Follow the numbered stars without skipping one. You can lift your finger between stars. Each design has another turn.',
    'The stars know the way home. Let’s draw something to remember it by.',
    'Stargazer',
  ),
  forest: task(
    'forest',
    'Follow the fox',
    'Pip',
    3,
    48,
    'Remember the trail of paw prints',
    'The fox jumps from patch to patch. Tap its route in order, starting where the first tracks appeared.',
    'My hat flew off on the mountain! I think a little fox picked it up.',
    'Forest friend',
  ),
  wheel: task(
    'wheel',
    'Above the rooftops',
    'Holly',
    5,
    38,
    'Spot the toy on the ticket',
    'Study the tiny toy at the top. Tap the matching ornament as it glides past the window. The wheel speeds up each turn.',
    'I can see my workshop from up here. Can you spot the toys we made?',
    'Eagle eye',
  ),
  carousel: task(
    'carousel',
    'Carousel ring toss',
    'Pip',
    4,
    42,
    'Flick a hoop over the moving peg',
    'Slide up from the brass ring. The dotted arc shows where it will land. Aim a little ahead of the peg.',
    'Four rings over the pegs and I’ll give you my lucky gold bauble.',
    'Ring champion',
  ),
  midway: task(
    'midway',
    'Bauble dash',
    'Pip',
    3,
    60,
    'Catch, remember and decorate',
    'Catch the gold, echo the lights and hang each ornament on the hook with its symbol.',
    'Catch those runaway baubles before someone steps on one!',
    'Bauble keeper',
  ),
  lake: task(
    'lake',
    'Ice fishing',
    'Finnley',
    3,
    67,
    'Swipe up to cast',
    'Wait for the bobber to dip, then hold to reel. Let go before the line snaps. The last fish is a fighter.',
    'I swear there’s a golden fish beneath this ice. Think you can catch it?',
    'Golden angler',
  ),
  duel: task(
    'lake',
    'Snowball showdown',
    'Pip',
    5,
    50,
    'Hold, aim at an elf and release',
    'Start at the snowball, drag over a peeking elf and release. Hold Cover when a red scarf appears. Three hits and I win!',
    'Are you sure you want to challenge me? I’ve been practising all morning.',
    'Snowball ace',
  ),
  skate: task(
    'lake',
    'Skate with Pebble',
    'Jasper',
    3,
    44,
    'Trace the blue path across the ice',
    'Follow the numbered path with your finger. Stay on the line as you round each bend.',
    'Pebble drew a figure eight in the ice with his feet. Want to try?',
    'Ice dancer',
  ),
  bakery: task(
    'bakery',
    'Gingerbread bake-off',
    'Maple',
    3,
    85,
    'Roll, bake and pipe the icing',
    'Roll across the dough. Choose a cutter, stop the oven in the green band and pipe the icing along the dots. Finish with sweets.',
    'It smells like cinnamon in here. Can you bake three treats for our window?',
    'Master baker',
  ),
  cocoa: task(
    'cocoa',
    'Cocoa counter',
    'Mrs Claus',
    4,
    58,
    'Pour to the line, then add toppings',
    'Hold the jug to fill the cup. Let go in the cream band. Match the customer’s toppings from left to right.',
    'The carollers are frozen through! Help me get their drinks ready.',
    'Cocoa artist',
  ),
  post: task(
    'post',
    'North Pole sorting',
    'Holly',
    7,
    42,
    'Drag each letter to its destination',
    'Read the postcard. Match its picture to the correct postbag. Check carefully when the bags change places.',
    'Some of these addresses are just pictures. Can you get our post out in time?',
    'Postmaster',
  ),
  cottage: task(
    'cottage',
    'Fireside memories',
    'Mrs Claus',
    4,
    45,
    'Find the matching pairs',
    'Peek at the photos, then turn over two at a time. Remember where old friends are hiding.',
    'Every picture in this album has a twin. Some were taken years apart.',
    'Memory maker',
  ),
  chimes: task(
    'chimes',
    'Ice orchestra',
    'Clara',
    10,
    36,
    'Play the ice keys as they light up',
    'Tap each hanging ice chime when it glows gold. Follow the first phrase of Jingle Bells. You can miss four notes.',
    'We’re short one musician tonight. Will you take the ice bells?',
    'Ice musician',
  ),
  bridge: task(
    'bridge',
    'The midnight bells',
    'Clara',
    6,
    37,
    'Strike when the clapper reaches gold',
    'The clapper swings through the gold stripe. Ring only on the bright beat. The tempo rises after each note.',
    'Six clear bells tell Santa the bridge is ready. Let’s count them in.',
    'Bell ringer',
  ),
  stable: task(
    'stable',
    'Choose your leader',
    'Chestnut',
    3,
    65,
    'Feed, groom and train your reindeer',
    'Drag the carrot to a red nose. Rub the reindeer’s side, then hold the bell against the collar until it rings.',
    'A soft nose nudges your mitten. Someone has noticed the carrots.',
    'Reindeer friend',
  ),
  sky: task(
    'sky',
    'Christmas Eve delivery',
    'Santa',
    3,
    100,
    'Drag the reins to fly. Aim from the gift bag.',
    'Open the bag over the roofs. Slide the gift onto a glowing chimney, allow for the breeze and release. Only a clean landing counts.',
    'You take the reins. I’ll hold the sack. Three houses are still waiting for us.',
    'Night pilot',
  ),
  tree: task(
    'tree',
    'Dress the grand tree',
    'Santa',
    6,
    55,
    'Hang each ornament on its matching branch',
    'Drag each bauble to the hook with its symbol. Look for ornaments you earned at the fair. We’ll light the tree together.',
    'Every branch holds a little piece of our journey. Help me hang the last few decorations.',
    'Keeper of light',
  ),
} as const
export type Task = keyof typeof games
export const ids = Object.keys(games) as Task[]
export const hosts: Record<string, string> = {
  Santa: 'fatherChristmas',
  Pip: 'pip',
  Holly: 'holly',
  'Mrs Claus': 'claus',
  Chestnut: 'chestnut',
  Jasper: 'person3',
  Maple: 'person0',
  Theodore: 'person4',
  Finnley: 'person2',
  Clara: 'person1',
}
// Each host has an optional story. Santa's tour never has to wait.
export const stories: Record<string, [string, string]> = {
  Santa: [
    'How did you get in the globe?',
    'Same way you did. I put a finger on the glass. Mind you, it took me three tries with these mittens.',
  ],
  Holly: [
    'Who made the first toy?',
    'Pip carved a train from a broken spinning top. It went round in circles, so I built a village inside the track.',
  ],
  Pip: [
    'What happened to your hat?',
    'I jumped the log on Snowflake Run. I came down. My hat kept going. Last I saw, a fox was wearing it.',
  ],
  'Mrs Claus': [
    'Who gets the first cocoa?',
    'The night shift. The elves come in so quietly I only know they’re here when the spoons start clinking.',
  ],
  Chestnut: [
    'Offer your mitten',
    'Chestnut sniffs your mitten, then tucks a soft nose into your palm. A tiny brass bell answers from the stall next door.',
  ],
  Jasper: [
    'Where did you learn to ski?',
    'Right here, following the cable car uphill. Nobody told me the tricky part was getting back down.',
  ],
  Maple: [
    'What’s in the gingerbread?',
    'Cinnamon, cloves and a pinch of orange. Pip asked for a door that opens, so I made the hinges out of toffee.',
  ],
  Theodore: [
    'Why three platforms?',
    'One for the toy makers, one for the carollers and a tiny one where we stop for a family of field mice.',
  ],
  Finnley: [
    'Is the golden fish real?',
    'I saw its tail under the ice just once. I’d have taken a picture, but I was holding a sandwich in my camera hand.',
  ],
  Clara: [
    'Who taught you the bells?',
    'I used to skate under the bridge. I could tell how cold it was from the note the icicles made when they touched.',
  ],
}
export function here(g: Game): Task | undefined {
  const a = g.visit.active
  if (a) return a === 'outing' ? g.kingdom.id : a
  const { x, z } = g.feet.eye
  if (Math.hypot(x + 5.8, z - 5.8) < 3.45) return 'cocoa'
  if (Math.hypot(x - 10.5, z + 4.8) < 3.8) return 'bridge'
  if (Math.hypot(x - 9.4, z - 3.6) < 4.4) return 'chimes'
  if (Math.hypot(x, z - 1.6) < 4.6) return 'tree'
  return undefined
}
export function hostSpots(g: Game) {
  const guide = g.santa.host
  const spots: [Task, number, number, number][] = [
    ['bakery', -3.65, 1.1, 13],
    ['factory', 3.61, 1, 18],
    ['duel', 2.4, 0.76, 11.8],
    ['skate', 14, 1, 4],
    ['cocoa', -5.8, 1.55, 6],
  ]
  if (guide) spots.unshift(['tree', guide.p.x, guide.p.y + 1.12, guide.p.z])
  if (g.visit.active === 'factory') spots.unshift(['factory', 7.61, 1.51, 17.85], ['sky', 7.81, 1.67, 16.36])
  if (g.kingdom.selected) {
    const p = g.kingdom.pose.point(-1.36, 1.18, 0.36)
    spots.unshift([g.kingdom.id, p.x, p.y, p.z])
  }
  return spots
}
export function personAt(g: Game, ray: Ray): Task | undefined {
  for (const [id, x, y, z] of hostSpots(g)) {
    const point = V(x, y, z)
    if (ray.origin.distanceTo(point) < 6.4 && ray.distanceToPoint(point) < 0.63) return id
  }
}
export class Passport {
  data: {
    best: Partial<Record<Task, number>>
    seen: Task[]
    talked: string[]
    learned: Task[]
    met: Record<string, number>
    comet?: boolean
    snowpal?: boolean
    wins: Partial<Record<Task, number>>
    houses: number[]
    lead: number
    ornaments: number
    icing: number
    melody: number
    toy?: { toy: number; paint: number; ribbon: number }
  } = {
    best: {},
    seen: [],
    talked: [],
    learned: [],
    met: {},
    wins: {},
    houses: [],
    lead: -1,
    ornaments: 0,
    icing: -1,
    melody: 0,
  }
  key = 'christmas-kingdom.passport.v1'
  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.key) || 'null')
      // Recover independent fields. Older and interrupted writes can have valid
      // JSON even if one collection is the wrong type.
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return
      const whole = (n: unknown, max = Number.MAX_SAFE_INTEGER): n is number =>
        typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max
      const keep = <T>(v: unknown, valid: (k: T) => boolean): T[] =>
        Array.isArray(v) ? [...new Set<T>(v.filter(valid))] : []
      const task = (v: unknown): v is Task => typeof v === 'string' && Object.hasOwn(games, v)
      const d = this.data
      d.seen = keep<Task>(raw.seen, task)
      d.learned = keep<Task>(raw.learned, task)
      const hosts = new Set(Object.values(games).map((x) => x.host))
      d.talked = keep<string>(raw.talked, (k) => hosts.has(k))
      d.houses = keep<number>(raw.houses, (k) => whole(k, places.length - 1))
      for (const field of ['wins', 'best', 'met'] as const) {
        const values = raw[field]
        if (!values || typeof values !== 'object' || Array.isArray(values)) continue
        for (const [k, v] of Object.entries(values)) {
          if (!whole(v) || v === 0) continue
          if (field === 'met') {
            if (/^[a-z][a-z0-9_-]{0,35}$/i.test(k) && !(k in Object.prototype)) d.met[k] = v
          } else if (task(k)) d[field][k] = v
        }
      }
      if (whole(raw.lead, 2)) d.lead = raw.lead
      if (whole(raw.icing, 3)) d.icing = raw.icing
      if (whole(raw.ornaments, 12)) d.ornaments = raw.ornaments
      if (whole(raw.melody)) d.melody = raw.melody
      if (raw.comet === true) d.comet = true
      if (raw.snowpal === true) d.snowpal = true
      const toy = raw.toy
      if (toy && whole(toy.toy, 2) && whole(toy.paint, 3) && whole(toy.ribbon, 3))
        d.toy = { toy: toy.toy, paint: toy.paint, ribbon: toy.ribbon }
    } catch {
      /* Private windows can still play the entire adventure. */
    }
  }
  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.data))
    } catch {}
  }
  visit(id: Task, talk = false) {
    const d = this.data,
      host = games[id].host
    if (!talk && d.seen.includes(id)) return
    if (!d.seen.includes(id)) d.seen.push(id)
    if (talk && !d.talked.includes(host)) d.talked.push(host)
    this.save()
  }
  get count() {
    return Object.keys(this.data.wins).length
  }
  record(id: Task, score: number) {
    const d = this.data
    d.wins[id] = (d.wins[id] || 0) + 1
    d.best[id] = Math.max(score, d.best[id] || 0)
    if (!d.seen.includes(id)) d.seen.push(id)
    this.save()
  }
  restore(g: Game) {
    const d = this.data,
      k = g.kingdom
    if (d.melody > 0) g.audio.layers |= 128
    if (d.lead >= 0) k.deer = d.lead
    k.baubles = Math.max(k.baubles, d.ornaments)
    if (d.icing >= 0) {
      k.icing = d.icing
      k.build = 3
      k.sweets = 4
    }
    if (d.wins.forest) {
      g.eve.hatHome = true
      k.friend = true
      k.lights = 3
    }
    lightWindows(this, (i, count) => {
      g.eve.candles[i] = count
      if (count === 4) g.eve.litAt[i] = g.time
    })
    d.houses.forEach((i) => {
      if (i >= 0 && i < g.eve.litAt.length) g.eve.litAt[i] = g.time
    })
    if (d.toy && !g.visit.presents.length) g.visit.presents.push({ ...d.toy })
  }
  line(id: Task) {
    const d = this.data
    if (id === 'duel' && d.wins.duel) return 'That last snowball knocked my hat clean off. Rematch?'
    if (id === 'forest' && d.wins.forest) return 'My hat is back! That fox has a better nose than I do.'
    if (id === 'factory' && d.wins.sky)
      return 'I saw those windows light up from the workshop. Your presents made it!'
    if (id === 'sky' && d.lead >= 0)
      return ['Chestnut', 'Cinnamon', 'Biscuit'][d.lead] + ' is ready. Shall we take another bag of presents?'
    if (id === 'tree' && this.count)
      return (
        'You’ve earned ' +
        this.count +
        (this.count === 1 ? ' stamp' : ' stamps') +
        '! Let’s put the last decorations on together.'
      )
    if (games[id].host === 'Pip' && d.wins.forest)
      return 'I’m keeping my hat on tight this time! ' + games[id].welcome
    if (d.wins[id]) return 'Your best is ' + d.best[id] + ' points. Think we can beat that together?'
    return games[id].welcome
  }
}
