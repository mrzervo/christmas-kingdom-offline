import type { Game } from './game.ts'
import { toys } from './excursions.ts'
import { friends } from './kingdom.ts'
import { clusters } from './url.ts'

// Every phrase has a note on the same clock as the action it accompanies.
// The second and third notes are triggered on arrival, never queued across a pause.
export type Speaker = 'Santa' | 'Pip' | 'Chestnut' | 'Holly' | 'Mrs Claus' | 'Buttons' | 'Pebble'
export const storyPortraits: Record<Speaker, string> = {
  Santa: 'fatherChristmas',
  Pip: 'pip',
  Holly: 'holly',
  Chestnut: 'chestnut',
  Pebble: 'pebble',
  Buttons: 'buttons',
  'Mrs Claus': 'claus',
}
type Script = {
  start: number
  end: number
  by: Speaker
  words: string[] | ((g: Game) => string[])
  spacing: number
  degrees: number[]
}
export function say(
  start: number,
  end: number,
  by: Speaker,
  words: Script['words'],
  degrees: number[],
  spacing = 0.37,
): Script {
  return { start, end, by, words, spacing, degrees }
}
const opening = (g: Game) => {
  // Keep a long dedication in the greeting where it can flow across pages.
  const name = g.wish.to.trim().replace(/\s+/gu, ' ')
  const short = name && name.length < 72 && clusters(name).length <= 16
  return [short ? 'There you are, ' + name + '!' : 'There you are!', 'I saved you a seat.']
}
const custom = (g: Game) => (g.santa.picked ? toys[g.visit.toy].toLowerCase() : '')
export const arrival = [
  say(3.02, 4.8, 'Santa', (g) => [opening(g)[0], 'I’ve been waiting for you.'], [0, 4], 0.29),
  say(4.95, 6.88, 'Santa', ['Come along!', 'I want to show you something.'], [4, 7], 0.29),
  say(7.37, 9.86, 'Santa', ['Our tree lost seven sparks.', 'One followed you through the glass!'], [2, 4]),
  say(10.05, 12.66, 'Santa', ['Quick, through here!', 'Pip’s got the doors.'], [4, 0]),
  say(
    13.39,
    16.52,
    'Pip',
    (g) =>
      custom(g)
        ? ['A ' + custom(g) + '!', 'Excellent choice.']
        : ['Look what we made!', 'It’s the train from your globe.'],
    [4, 7],
  ),
  say(16.8, 20.22, 'Santa', ['Let’s wrap it up.', 'It’s a gift for a friend.'], [0, 2]),
  say(20.62, 24.64, 'Pip', ['You made a gift!', 'Look what’s inside the ribbon.'], [7, 4]),
]
export const script: Script[] = [
  say(3.02, 7.9, 'Santa', opening, [0, 4]),
  say(8.27, 12.64, 'Santa', ['Follow my lantern.', 'The elves are still up!'], [2, 4]),
  say(
    13.26,
    16.55,
    'Pip',
    (g) => (custom(g) ? ['A ' + custom(g) + '!', 'Excellent choice.'] : ['One tiny train,', 'as ordered!']),
    [4, 7],
    0.29,
  ),
  say(
    16.78,
    20.32,
    'Santa',
    (g) => (custom(g) ? ['Pip…', 'did we save a ribbon?'] : ['Pip…', 'where do we sit?']),
    [0, 2],
    0.55,
  ),
  say(
    20.56,
    24.62,
    'Pip',
    (g) => (custom(g) ? ['Of course!', 'The sparkly one.'] : ['On the big one', 'outside, silly!']),
    [7, 4],
    0.29,
  ),
  say(25.44, 30.91, 'Santa', ['Hear that whistle?', 'That’s our ride!'], [4, 2]),
  say(32.48, 37.53, 'Santa', ['All aboard!', 'The whistle’s yours.'], [0, 4]),
  say(42.6, 47.38, 'Santa', ['Look up!', 'Pip hung every one of those lights.'], [2, 4]),
  say(
    53.05,
    57.86,
    'Santa',
    (g) =>
      g.visit.outside
        ? ['That little train down there?', 'That’s us!']
        : ['One more bend', 'and we’re home.'],
    [4, 0],
  ),
  say(62.43, 67.55, 'Santa', ['Is that cinnamon?', 'Follow your nose.'], [2, 0]),
  say(75.37, 80.82, 'Santa', ['I asked for one marshmallow.', 'I got twelve.'], [0, 4], 0.56),
  say(85.18, 89.32, 'Santa', ['Tiptoe here.', 'The ice knows a tune.'], [4, 2]),
  say(97.27, 101, 'Santa', ['One bell.', 'Eight ears.', 'Watch the sky!'], [0, 2, 4], 0.36),
  say(106.31, 111.74, 'Santa', ['There they are!', 'Hop in beside me.'], [4, 0]),
  say(
    113.4,
    118.03,
    'Santa',
    (g) =>
      g.kingdom.full && g.kingdom.deer
        ? ['Lead the way, ' + friends[g.kingdom.deer] + '!', 'Hold on to your hat!']
        : ['Hold on', 'to your hat!'],
    [0, 4],
  ),
  say(
    121.08,
    125.08,
    'Santa',
    (g) => {
      const parcel = g.santa.parcel
      return parcel && g.visit.presents.includes(parcel)
        ? ['First delivery…', 'our ' + toys[parcel.toy].toLowerCase() + '!']
        : ['See that chimney?', 'Aim for the top.']
    },
    [2, 4],
  ),
  say(132.03, 137, 'Santa', ['I think a star', 'just winked at you.'], [4, 2]),
  say(146.44, 151.75, 'Santa', ['There’s the clock tower.', 'Nearly home.'], [4, 0]),
  say(
    155.57,
    161.27,
    'Santa',
    (g) =>
      g.kingdom.fragments.size === 7
        ? ['All seven sparks!', 'Let’s give them back to the star.']
        : ['See that striped lever?', 'Keep an eye on the star.'],
    [0, 2],
  ),
  say(162.98, 165.95, 'Santa', ['Three…', 'two…', 'one!'], [0, 2, 4], 0.99),
  say(
    170.86,
    176.83,
    'Santa',
    (g) =>
      g.kingdom.full
        ? ['Do you know what made this Christmas special?', 'It was having you here.']
        : ['One last present.', 'This one’s for you.'],
    [4, 0],
    0.6,
  ),
]
export class Dialogue {
  current?: Script
  chunks: string[] = []
  visible = 0
  private beat = 0
  sound = true
  clear() {
    this.current = undefined
    this.chunks = []
    this.visible = 0
    this.beat = 0
  }
  sync(g: Game, prev: number, now: number, lines = script) {
    const current = lines.find((s) => now >= s.start && now < s.end)
    const changed = current !== this.current
    if (changed) {
      this.current = current
      this.chunks = !current ? [] : typeof current.words === 'function' ? current.words(g) : current.words
    }
    const count = current
      ? Math.min(this.chunks.length, 1 + Math.floor((now - current.start) / current.spacing))
      : 0
    if (current && this.sound && !g.muted && now > prev && !g.paused && !g.panel && !g.reading) {
      // At most one sound per update. Rejoining mid-line never replays old notes.
      const beat = count - 1
      if (changed || this.beat !== count)
        g.audio.cue(
          current.by === 'Pip' ? 'pipNote' : current.by === 'Santa' ? 'santaNote' : current.by,
          undefined,
          current.degrees[beat],
        )
    }
    const painted = g.reduced ? this.chunks.length : count
    const redraw = changed || painted !== this.visible
    this.beat = count
    this.visible = painted
    return redraw
  }
}
