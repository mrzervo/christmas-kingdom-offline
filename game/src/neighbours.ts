import { V, blocked, clamp, walkable, ground } from './layout.ts'
import type { PerspectiveCamera, Ray, Vector3 } from 'three'
import type { Task } from './activities.ts'
import type { Game } from './game.ts'
import { illustratedSeat } from './illustratedSeat.ts'
import { cabHidden } from './rideMounts.ts'
import { wishes, parts } from './wishes.ts'

type Local = {
  name: string
  portrait: string
  where: string
  job: Task
  hello: string
  action: string
  reply: string
  returning: string
  sound: string
}
function resident(
  name: string,
  pic: number,
  where: string,
  job: Task,
  hello: string,
  action: string,
  reply: string,
  returning: string,
  sound = 'chime',
): Local {
  return {
    name,
    portrait: pic < 0 ? 'dog0' : 'person' + pic,
    where,
    job,
    hello,
    action,
    reply,
    returning,
    sound,
  }
}
// The same characters appear in both the rigged village and its low-power renderer.
export const neighbours = {
  rory: resident(
    'Rory',
    4,
    'Gate postmaster',
    'post',
    'Six little letters arrived after Santa left. One has no address, just a heart where the name should go.',
    'Read the first letter',
    'It’s from Maisie above the bookshop. You can help her little brother by finding his letter in the post bags.',
    'Any more lost letters? Let’s check the mail together.',
    'paper',
  ),
  ada: resident(
    'Maisie',
    2,
    'Bookshop steps',
    'post',
    'Have you seen an envelope with a tiny heart? It slipped out of my pocket.',
    'Help look for the letter',
    'Try the post office. My brother draws a little heart where his name should go.',
    'Still looking for that tiny heart? I’ve got a spare stamp for you.',
    'paper',
  ),
  milo: resident(
    'Milo',
    3,
    'Station lane',
    'train',
    'I’ve been counting the whistles. One of those trains is bringing Grandpa.',
    'Listen for the train',
    'Hear that double whistle? That’s his line. Do you know how to drive a train?',
    'I’ve kept the seat by the window for you.',
    'steam',
  ),
  bea: resident(
    'Bea',
    4,
    'Market square',
    'bakery',
    'Do you think four tables will fit beside the stove? The wrapping crew must be hungry.',
    'Set another place',
    'There. Room for one more. Would you help with the gingerbread?',
    'The kitchen door is always open for you.',
    'clink',
  ),
  nell: resident(
    'Nell',
    0,
    'Snowball lane',
    'forest',
    'Have you ever seen a fox wearing a red hat? Pip insists he has.',
    'Follow the paw prints',
    'Two tiny prints and a red thread. They lead straight into the forest.',
    'Our little detective is back!',
    'warble',
  ),
  june: resident(
    'June',
    1,
    'Carollers',
    'chimes',
    'I keep losing the first note of Gran’s song. Could you hum it with me?',
    'Sing along',
    'That’s the one! I’ll keep the harmony if you play the ice bells.',
    'We saved your place in the choir.',
    'echo',
  ),
  kit: resident(
    'Kit',
    5,
    'Village square',
    'wheel',
    'We just moved here. Our decorations got mixed up with the toys on the wheel.',
    'Offer to help',
    'Look for two toys that match. Those were packed together in our old house.',
    'I know my way to the wheel now. Want to come?',
  ),
  sol: resident(
    'Sol',
    0,
    'Carollers',
    'bridge',
    'The snow makes every sound softer. Even my boots have gone quiet.',
    'Try a low note',
    'Oh! The bridge sent it back an octave higher. Clara should hear this.',
    'I’m still trying to beat that echo.',
    'bell',
  ),
  ivy: resident(
    'Ivy',
    2,
    'Carollers',
    'caves',
    'We practise in the caverns. The crystals sing the high part for us.',
    'Echo her tune',
    'You got it! Try the last three notes on the coloured crystals.',
    'Back for another rehearsal?',
    'echo',
  ),
  finn: resident(
    'Finn',
    3,
    'Carollers',
    'dome',
    'See those lights above the mountain? I trace pictures in them with my mitten.',
    'Make a wish',
    'I’ll keep it a secret. You can draw it up at the observatory.',
    'I think I saw your picture last night.',
    'glint',
  ),
  otis: resident(
    'Otis',
    1,
    'Station platform',
    'alpine',
    'Evening! One blast for the platform, two for the tunnel.',
    'Ask for a whistle',
    'Toot toot! Now you know how to tell the engineer the tunnel is clear.',
    'Perfect timing. We’re heading for the pass.',
    'steam',
  ),
  lou: resident(
    'Lou',
    3,
    'Sleigh parcels',
    'belt',
    'This bow keeps undoing itself the minute I turn my back.',
    'Tie the bow',
    'A double knot! Why didn’t I think of that? Pip needs you on the belt.',
    'Your knot is still holding.',
    'paper',
  ),
  pipkin: resident(
    'Pipkin',
    3,
    'Snowball lane',
    'duel',
    'Pip always hides behind the same snowbank. Shall I tell you his trick?',
    'Ask for the trick',
    'Watch for red. Duck behind Cover before the snowball flies!',
    'How’s your throwing arm today?',
    'snow',
  ),
  polly: resident(
    'Polly',
    4,
    'Sledge crossing',
    'sled',
    'My sled goes faster than my scarf. It takes a whole second to catch up.',
    'Race her to the flags',
    'I’ll meet you downhill. Jump the log just before your runners reach it.',
    'There’s fresh snow on the run!',
    'gust',
  ),
  ellis: resident(
    'Ellis',
    1,
    'Fountain path',
    'cocoa',
    'My fingers are so cold I can hardly turn the page of my book.',
    'Share your cocoa',
    'Oh, cinnamon! I think Mrs Claus could use you behind the counter.',
    'I kept a mug warm for you.',
    'sip',
  ),
  dot: resident(
    'Dot',
    2,
    'Fountain path',
    'cottage',
    'Everyone looks the same in these woolly hats. I’m trying to sort the family album.',
    'Look at a photograph',
    'Those two are twins. Look for the matching scarves in the album.',
    'I found an old picture of the fountain.',
    'paper',
  ),
  theo: resident(
    'Theo',
    3,
    'Sledge crossing',
    'midway',
    'I’m collecting gold baubles for the smallest branches.',
    'Polish a bauble',
    'I can see my freckles in it! Look for that shine at the arcade.',
    'The tree still has a few empty branches.',
    'glint',
  ),
  ari: resident(
    'Ari',
    5,
    'Fountain rink',
    'skate',
    'Could you clap a beat? It helps me keep my balance on the bends.',
    'Clap along',
    'One, two, turn! Try that rhythm with Pebble at the lake.',
    'Ready to try a figure eight?',
    'chime',
  ),
  wyn: resident(
    'Wyn',
    5,
    'Fountain rink',
    'lake',
    'A golden fin just flashed under my skates. It must have come from the lake.',
    'Peer through the ice',
    'There it goes! Take care with the line. It’s a strong swimmer.',
    'Quiet now. I’ve seen that fin again.',
    'clink',
  ),
  moss: resident(
    'Moss',
    -1,
    'Village pup',
    'stable',
    'A damp nose finds your mitten. A sleigh bell is tangled in his collar.',
    'Scratch his ears',
    'The bell comes free. It belongs to a reindeer! Moss trots along beside you for a little while.',
    'Moss recognises your footsteps and bounds over.',
    'snuffle',
  ),
  robin: resident(
    'Robin',
    4,
    'Toy courier',
    'factory',
    'This parcel rattles every time I take a step. What do you think is inside?',
    'Give it a little shake',
    'A drum! Holly is making another one at the workbench.',
    'A special delivery for my favourite helper.',
    'wood',
  ),
}
// These neighbours work a shift at a station, then walk the outer ring.
// A stable key keeps their friendship in the same passport across both places.
export const staff = {
  lark: resident(
    'Lark',
    2,
    'Toy workshop',
    'factory',
    'This little bear has two left paws. He gives marvellous hugs.',
    'Give him a test hug',
    'The squeak was me. The bear is quite shy.',
    'There’s a bear here who remembers you.',
    'wood',
  ),
  bax: resident(
    'Bax',
    4,
    'Wrapping line',
    'belt',
    'Which end of a parcel is the top when it’s a ball?',
    'Tie a bow on it',
    'Brilliant. Wherever the bow is, that’s the top.',
    'Your trick with the bow saved us twelve rolls of paper.',
    'paper',
  ),
  wren: resident(
    'Wren',
    1,
    'Village railway',
    'train',
    'I keep the last seat by the window for someone special.',
    'Who sits there?',
    'A robin. He rides one stop every morning to see his old nest.',
    'Our little passenger came back this morning.',
    'rail',
  ),
  gil: resident(
    'Gil',
    4,
    'Alpine railway',
    'alpine',
    'Count the echoes in the next tunnel.',
    'Whistle twice',
    'Three replies! The last one is the night porter.',
    'Can you hear the porter today?',
    'rail',
  ),
  alba: resident(
    'Alba',
    2,
    'Gondola lift',
    'cable',
    'That blue line on the ridge is my first ski run.',
    'Look over the edge',
    'It ends in the only snowbank soft enough to sleep in.',
    'I’ve saved you a window seat.',
  ),
  kip: resident(
    'Kip',
    0,
    'Snowflake Run',
    'sled',
    'I stitched a bell onto my hat after I lost it racing.',
    'Listen for the bell',
    'Hear it? My hat reached the finish before I did.',
    'Care for another run? I tied my hat on.',
    'trot',
  ),
  pearl: resident(
    'Pearl',
    1,
    'Crystal caverns',
    'caves',
    'I can hear colours in this cave.',
    'Hum a low note',
    'There it is! Deep blue with just a little silver.',
    'I left a blue note here for you.',
  ),
  nova: resident(
    'Nova',
    3,
    'Observatory',
    'dome',
    'I watch the northern lights from up here.',
    'What colour comes next?',
    'My mitten says violet. It has been right all week.',
    'The mitten predicted your visit.',
  ),
  fern: resident(
    'Fern',
    5,
    'Woodland trail',
    'forest',
    'A fox left tiny paw prints all the way to the lantern.',
    'Light the trail',
    'Look closely. Two little sets of prints have joined the big ones.',
    'The little foxes know that step.',
    'glint',
  ),
  rue: resident(
    'Rue',
    2,
    'Starlight wheel',
    'wheel',
    'The roofs look like gingerbread from here.',
    'Find the bakery',
    'Follow that thin curl of cinnamon smoke.',
    'The whole square fits in your mitten from here.',
  ),
  peach: resident(
    'Peach',
    0,
    'Carousel',
    'carousel',
    'Every pony has a secret name.',
    'Whisper a name',
    'The little chestnut just twitched an ear. You guessed it!',
    'Your pony has been waiting.',
    'trot',
  ),
  fernley: resident(
    'Fernley',
    3,
    'Bauble arcade',
    'midway',
    'I polish the baubles between games.',
    'Peek at a reflection',
    'There are two of you! One is upside down.',
    'I saved the shiniest one for you.',
  ),
  skye: resident(
    'Skye',
    1,
    'Ice rink',
    'lake',
    'My new skates draw a heart when I stop.',
    'Show me',
    'One curve, two curves, and a little wobble in the middle.',
    'I can do it backwards now.',
    'snow',
  ),
  clove: resident(
    'Clove',
    0,
    'Gingerbread Lane',
    'bakery',
    'We’re building a biscuit house. The door keeps disappearing.',
    'Inspect the crumbs',
    'Right into my apron pocket. How strange.',
    'Another door? I’ll try to save you half.',
    'wood',
  ),
  quill: resident(
    'Quill',
    4,
    'Post office',
    'post',
    'I have a stamp for a destination called Home.',
    'Press the stamp',
    'It smells exactly like the first Christmas you remember.',
    'I kept your stamp for next year.',
    'paper',
  ),
  kitto: resident(
    'Kitto',
    5,
    'Cottage hearth',
    'cottage',
    'Can you hear the tapping down the chimney?',
    'Tap three times',
    'A sleepy little owl answers. He thinks it’s morning.',
    'The owl has been asking about you.',
    'wood',
  ),
  tansy: resident(
    'Tansy',
    3,
    'Stable yard',
    'stable',
    'Chestnut likes to be greeted nose first.',
    'Offer a mitten',
    'He sneezed straight into my pocket. That means he likes you.',
    'He recognised your scarf from the gate.',
    'trot',
  ),
  ash: resident(
    'Ash',
    1,
    'Sleigh crew',
    'sky',
    'I find the rooftops by following the smell of hot cocoa.',
    'Point out your house',
    'That’s the one with the extra marshmallows.',
    'Can you see your roof yet?',
    'flypast',
  ),
}
export const travellers = Object.keys(staff) as (keyof typeof staff)[]
export const residents = { ...neighbours, ...staff }
export type Resident = keyof typeof residents
export const friendship = (n: number) =>
  n >= 5 ? 'Best friends' : n >= 3 ? 'Friends' : n >= 2 ? 'Familiar faces' : 'Just met'
export const walkers: Resident[] = ['ada', 'milo', 'bea', 'kit', 'nell']
export const choir: Resident[] = ['sol', 'june', 'ivy', 'finn']
export const kids: Resident[] = ['pipkin', 'polly']
export const skaters: Resident[] = ['ari', 'wyn']
export const couple: Resident[] = ['ellis', 'dot']
export function errand(g: Game, who: Resident) {
  const n = residents[who],
    story = wishes.find((w) => w.tasks.includes(n.job))!
  const remaining = story.tasks.filter((id) => !g.passport.data.wins[id])
  const complete = parts(g.passport, story) === 4
  return { n, story, complete, id: remaining.includes(n.job) ? n.job : (remaining[0] ?? n.job) }
}
export type Encounter = { key: Resident; p: Vector3; h: number; t: number }
export class Village {
  actors = new Map<Resident, Encounter>()
  nearby: Resident | null = null
  badge = V()
  markers: { key: Resident; x: number; y: number; d: number; weight: number }[] = []
  private screen = V()
  reaction: Resident | null = null
  until = 0
  // Moss keeps pace a few steps ahead, then finds his way back to his lane.
  private companion: Vector3 | null = null
  private trailUntil = 0
  private strideTime = 0
  private destination = V()
  stroll(g: Game, usual: Vector3, t: number) {
    const p = this.companion
    if (!p) return usual
    if (g.mode !== 'walk' || g.visit.active || g.visit.pending || g.reading) {
      this.companion = null
      return usual
    }
    const dt = clamp(t - this.strideTime, 0, 0.22)
    this.strideTime = t
    const { eye, yaw } = g.feet
    const to = this.destination
    if (t < this.trailUntil) {
      to.set(
        eye.x - 3.1 * Math.sin(yaw) + 0.85 * Math.cos(yaw),
        0,
        eye.z - 3.1 * Math.cos(yaw) - 0.85 * Math.sin(yaw),
      )
      if (!walkable(to.x, to.z, 0.16)) to.set(eye.x, 0, eye.z)
    } else {
      to.copy(usual)
      if (p.distanceTo(to) < 0.26) {
        this.companion = null
        return usual
      }
    }
    const fraction = Math.min(1, (4.7 * dt) / Math.max(0.12, p.distanceTo(to)), 1 - Math.exp(-dt * 4))
    const x = p.x + (to.x - p.x) * fraction,
      z = p.z + (to.z - p.z) * fraction
    if (walkable(x, p.z, 0.15)) p.x = x
    if (walkable(p.x, z, 0.15)) p.z = z
    p.y = ground(p.x, p.z)
    return p
  }

  place(key: Resident, x: number, y: number, z: number, h: number, t: number) {
    let a = this.actors.get(key)
    if (!a) {
      a = { key, p: V(), h, t }
      this.actors.set(key, a)
    }
    a.p.set(x, y + h * 0.58, z)
    a.h = h
    a.t = t
    return this.reaction === key && t < this.until
  }
  clear() {
    this.companion = null
    this.actors.clear()
    this.markers.length = 0
    this.nearby = this.reaction = null
  }
  available(g: Game) {
    return (
      g.mode === 'walk' &&
      !g.visit.outside &&
      !g.player.photo &&
      !g.round &&
      !g.paused &&
      !g.lesson &&
      !g.visit.pending &&
      !g.kingdom.overview &&
      !g.panel &&
      !g.reading &&
      !g.book &&
      !g.chat &&
      g.entry > 0.98
    )
  }
  closeBy(g: Game) {
    if (!this.available(g)) return []
    const accessible: Encounter[] = []
    for (const a of this.actors.values()) {
      if (g.time - a.t > 0.4) continue
      if (g.visit.active) {
        if (a.key === g.social.guest?.key) accessible.push(a)
      } else if (g.feet.eye.distanceTo(a.p) <= 10.5 && !blocked(g.feet.eye, a.p)) {
        accessible.push(a)
      }
    }
    return accessible
      .sort((a, b) => a.p.distanceToSquared(g.feet.eye) - b.p.distanceToSquared(g.feet.eye))
      .map((a) => a.key)
  }
  pick(g: Game, ray: Ray) {
    if (!this.available(g) || cabHidden(g)) return
    let match: Resident | undefined,
      best = Infinity
    for (const { key, p, h, t } of this.actors.values()) {
      if (g.visit.active && key !== g.social.guest?.key) continue
      const d = ray.origin.distanceTo(p)
      const reach = g.visit.active ? d : g.feet.eye.distanceTo(p)
      if (reach > 10.5 || d < 0.24 || g.time - t > 0.4) continue
      const q = ray.closestPointToPoint(p, this.screen)
      q.y -= clamp(q.y - p.y, -0.29 * h, 0.27 * h)
      const off = q.distanceTo(p)
      if (off > 0.245 + d * 0.032 || off + d * 0.044 >= best || (!g.visit.active && blocked(ray.origin, p)))
        continue
      match = key
      best = off + d * 0.044
    }
    return match
  }
  locate(g: Game, c: PerspectiveCamera) {
    const pins = this.markers
    pins.length = 0
    if (this.available(g) && !cabHidden(g)) {
      for (const { key, p, h, t } of this.actors.values()) {
        if (g.visit.active && key !== g.social.guest?.key) continue
        // Reach belongs to the visitor. Pulling the follow camera back must
        // not put someone standing beside the visitor out of talking range.
        const d = c.position.distanceTo(p),
          reach = g.visit.active ? d : g.feet.eye.distanceTo(p)
        if (d < 0.24 || reach > 10.5 || g.time - t > 0.4) continue
        if (!g.webgl && g.visit.active) {
          const seat = illustratedSeat(g, c.aspect, 1)
          if (seat) {
            if (seat.pinX >= -0.04 && seat.pinX <= 1.04)
              pins.push({
                key,
                d,
                weight: 0,
                x: clamp(seat.pinX, 0.11, 0.89),
                y: clamp(seat.pinY - 0.045, 0.2, 0.58),
              })
            continue
          }
        }
        const q = this.screen.copy(p).project(c)
        if (q.z < 0 || q.z >= 1 || Math.abs(q.x) > 0.99 || Math.abs(q.y) > 1.04) continue
        if (!g.visit.active && blocked(c.position, p)) continue
        const x = q.x,
          y = q.y
        const weight =
          (key === g.social.speaker ? -8 : 0) +
          Math.abs(x) * 2.45 +
          Math.abs(y) * 1.5 +
          0.31 * reach +
          (key === 'moss' && this.companion ? 1.92 : 0) -
          (key === this.nearby ? 0.48 : 0)
        q.copy(p)
        q.y += h * 0.47
        q.project(c)
        pins.push({
          key,
          weight,
          d,
          x: clamp(0.5 + 0.5 * x, 0.07, 0.93),
          y: clamp(
            Math.min(0.5 - 0.5 * y - 0.059, 0.5 - 0.5 * q.y - 0.025),
            0.2,
            g.visit.active ? 0.59 : 0.72,
          ),
        })
      }
    }
    pins.sort((a, b) => a.weight - b.weight)
    const first = pins[0]
    this.nearby = first?.key ?? null
    if (first) this.badge.set(first.x, first.y, first.d)
  }
  meet(g: Game, key: Resident) {
    if (!this.available(g)) return
    g.focus()
    g.social.hush()
    const { id } = errand(g, key),
      data = g.passport.data
    data.met[key] = (data.met[key] || 0) + 1
    g.passport.save()
    g.chat = { id, hint: false, local: key }
    if (!g.muted && g.santa.dialogue.sound) g.audio.cue('pipNote', this.actors.get(key)?.p, key.length % 6)
    g.notify()
  }
  greet(g: Game, key: Resident) {
    g.player.waveTo = g.time + 2.6
    this.reaction = key
    this.until = g.time + 3.25
    const a = this.actors.get(key)
    if (a) {
      if (key === 'moss') {
        this.companion = a.p.clone()
        this.companion.y = ground(a.p.x, a.p.z)
        this.trailUntil = g.time + 24
        this.strideTime = g.time
      }
      if (key === 'ellis') g.fx.action(8)
      if (key === 'june') g.fx.action(2)
      if (key === 'sol') g.fx.action(0)
      if (key === 'ivy') g.fx.action(5)
      const p = a.p.clone().add(V(0, a.h * 0.44, 0))
      g.fx.burst(p, 25, 1.14, 1, 1.42)
      if (!g.muted) g.audio.cue(residents[key].sound, p, 3)
    }
  }
}
