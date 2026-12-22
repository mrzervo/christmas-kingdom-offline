import type { Task, Passport } from './activities.ts'

// A wish belongs to someone you can meet. Each part can be done in any order.
export type WishStory = {
  name: string
  owner: string
  color: string
  home: number
  tasks: Task[]
  letter: string
  thanks: string
}
export const wishes: WishStory[] = [
  {
    name: 'The parcel with no address',
    owner: 'Maisie',
    color: '#ff617d',
    home: 2,
    tasks: ['post', 'factory', 'belt', 'sky'],
    letter:
      'My little brother left his name off his letter. He thinks Santa won’t find us above the bookshop.',
    thanks: 'He heard the paper rustle and came running in one sock. You found us!',
  },
  {
    name: 'The last train home',
    owner: 'Milo',
    color: '#59d6ff',
    home: 8,
    tasks: ['cable', 'alpine', 'train', 'stable'],
    letter:
      'Grandpa is coming down from the mountain for Christmas. I promised I’d save him a seat by the fire.',
    thanks: 'That whistle! That’s Grandpa walking up the steps. You got him home in time.',
  },
  {
    name: 'A table for the night shift',
    owner: 'Bea',
    color: '#ffc256',
    home: 0,
    tasks: ['lake', 'bakery', 'cocoa', 'cottage'],
    letter:
      'Everyone has somewhere to eat tonight except the elves wrapping the last presents. Help me set a table for them.',
    thanks: 'We pushed two tables together. Nobody on the night shift has to eat alone.',
  },
  {
    name: 'Pip’s first day off',
    owner: 'Nell',
    color: '#60efb6',
    home: 5,
    tasks: ['forest', 'sled', 'duel', 'skate'],
    letter:
      'Pip works every Christmas. I’ve hidden his apron so we can spend a whole afternoon playing in the snow.',
    thanks:
      'Pip just asked if we could do it all again tomorrow. I haven’t heard him laugh like that in ages.',
  },
  {
    name: 'A carol for Gran',
    owner: 'June',
    color: '#daa0ff',
    home: 10,
    tasks: ['caves', 'chimes', 'bridge', 'dome'],
    letter: 'Gran can’t get to the square this year. Could we make the music reach her window?',
    thanks: 'Gran opened her window and sang the last line with us. I could hear her from the bridge.',
  },
  {
    name: 'A branch for everyone',
    owner: 'Kit',
    color: '#ff884e',
    home: 12,
    tasks: ['wheel', 'carousel', 'midway', 'tree'],
    letter:
      'This is our first Christmas here. My sister wants to know if there’s room on the tree for a decoration from home.',
    thanks: 'My sister spotted our ornament all the way from the flower shop. Now this feels like home.',
  },
]
export function wishFor(id: Task) {
  return wishes.find((w) => w.tasks.includes(id))!
}
export function parts(p: Passport, w: WishStory) {
  return w.tasks.filter((id) => !!p.data.wins[id]).length
}
export function nextPart(p: Passport, id: Task) {
  const tasks = wishFor(id).tasks,
    start = tasks.indexOf(id) + 1
  return tasks
    .slice(start)
    .concat(tasks.slice(0, start))
    .find((key) => !p.data.wins[key])
}
export function lightWindows(p: Passport, update: (index: number, count: number) => void) {
  for (const w of wishes) update(w.home, parts(p, w))
}
type Lesson = { why: string; steps: [string, string, string]; thanks: string }
function guide(why: string, one: string, two: string, three: string, thanks: string): Lesson {
  return { why, steps: [one, two, three], thanks }
}
export const lessons: Record<Task, Lesson> = {
  post: guide(
    'Find Maisie’s missing address in the Christmas post.',
    'Look at the symbol on each letter.',
    'Drag it to the bag with the same symbol.',
    'Sort 7 letters. Watch the bags change places.',
    'That little heart is my brother’s handwriting! Holly has the address now.',
  ),
  factory: guide(
    'Make the toys on Maisie’s family wish list.',
    'Drag the base to the stand. Fit the top piece.',
    'Dip into the listed paint. Brush across the toy.',
    'Drag the ribbon onto the toy. Wrap 3 orders.',
    'You even got the colours right. He’ll know someone read every word of his letter.',
  ),
  belt: guide(
    'Rescue Maisie’s parcel before it goes down the wrong chute.',
    'Find the matching ribbon symbol on a sack.',
    'Drag the moving gift into that sack.',
    'Sort 6 gifts before you lose 3 lives.',
    'There it is, tucked safely in the delivery sack. I’d know that ribbon anywhere.',
  ),
  sky: guide(
    'Make the Christmas Eve deliveries on Maisie’s street.',
    'Drag to steer and climb. Open Gift bag above the roofs.',
    'Drag the gift. Aim the little dot at the gold circle.',
    'Release when it turns green. Reach 3 homes.',
    'Three roofs, three parcels. My little brother is keeping watch in the bookshop window.',
  ),
  cable: guide(
    'Find the mittens the travellers lost on the mountain.',
    'Watch the hanging parcels sway.',
    'Tap the striped mitten among the toys.',
    'Find all 4 as the cable car speeds up.',
    'Grandpa’s hands will be warm on the platform. I know those stripes.',
  ),
  alpine: guide(
    'Signal the mountain train through the crystal tunnel.',
    'Watch the marker swing across the track.',
    'Tap Whistle as it crosses the middle band.',
    'Hit 5 signals. Each one comes a little faster.',
    'The signalman heard every whistle. The tunnel is clear.',
  ),
  train: guide(
    'Pick up the passengers waiting for the last train.',
    'Slide the brass lever up. Whistle inside 38 m.',
    'Hold Brake when the engine reaches the amber line.',
    'Stop in green, then accelerate. Serve 3 platforms.',
    'I counted every passenger getting on. Nobody was left in the snow.',
  ),
  stable: guide(
    'Choose the reindeer who will guide Grandpa from the station.',
    'Drag the carrot to any red nose.',
    'Stroke their side until the bar fills.',
    'Hold the bell on the red collar until it rings.',
    'I can hear that little harness bell from the door. Our guide is ready.',
  ),
  lake: guide(
    'Catch fish for Bea’s Christmas Eve chowder.',
    'Swipe up to cast. Wait for the float to dip.',
    'Press and hold to reel. Lift when tension runs high.',
    'Keep reeling in short pulls. Bring in 3 fish.',
    'The pot is bubbling. That last catch was big enough for another bowl.',
  ),
  bakery: guide(
    'Bake a gingerbread treat for each table.',
    'Rub to roll the dough. Tap the requested cutter.',
    'Tap Take out while the oven marker is in green.',
    'Trace the icing dots and add sweets. Bake 3 treats.',
    'The whole kitchen smells of cinnamon. We saved the first biscuit for the smallest elf.',
  ),
  cocoa: guide(
    'Make four warm drinks for the wrapping crew.',
    'Hold the pour button to fill the cup.',
    'Release when the cocoa reaches the cream band.',
    'Tap toppings in the order shown. Serve 4 cups.',
    'Even the elf who always asks for extra marshmallows is smiling.',
  ),
  cottage: guide(
    'Pair the place cards so old friends can sit together.',
    'Remember the portraits before they turn over.',
    'Tap two cards showing the same face.',
    'Match all 4 pairs. A wrong pair flips back.',
    'You sat the twins together. They’ve already swapped hats to confuse me.',
  ),
  forest: guide(
    'Follow the fox carrying Pip’s missing hat.',
    'Watch the paw prints light up.',
    'When it’s your turn, tap them in the same order.',
    'Follow 3 trails. Each one adds a step.',
    'The fox left the hat on a stump. Pip says the ears are still warm.',
  ),
  sled: guide(
    'Show Pip the safe route down Snowflake Run.',
    'Drag left or right to keep your marker between flags.',
    'Swipe up as the log approaches for a bonus.',
    'Clear 6 of 8 gates across two runs.',
    'You found the run with the best jump! Pip’s going back for his skis.',
  ),
  duel: guide(
    'Give Pip the snowball rematch he’s been waiting for.',
    'Start on the snowball and drag up towards Pip.',
    'Release to throw. Aim before he ducks.',
    'Hold Cover on red. Hit him 5 times before he hits you 3.',
    'You got him right on the bobble. He’s shaking snow out of his hat.',
  ),
  skate: guide(
    'Teach Pip and Pebble a new routine on the ice.',
    'Start at the golden dot.',
    'Follow the line from gold to blue in number order.',
    'Keep close to the line. Finish 3 patterns.',
    'Pip did a whole figure eight without holding my hand.',
  ),
  caves: guide(
    'Find the opening notes of Gran’s favourite carol.',
    'Watch the crystals and listen to the notes.',
    'Wait for your turn, then tap the same sequence.',
    'Echo 3 melodies. Each one grows longer.',
    'That little echo is just how Gran used to start the tune.',
  ),
  chimes: guide(
    'Play Gran’s melody on the village ice bells.',
    'Follow the moving light down the ice.',
    'Tap the ice itself as it turns gold.',
    'Play 10 notes correctly before 5 misses.',
    'The singers found their starting note. I could hear the ice ringing all the way home.',
  ),
  bridge: guide(
    'Carry the song across the bridge with the midnight bell.',
    'Follow the marker under the bell.',
    'Tap Ring bell as it crosses the green band.',
    'Ring 6 times. Listen as the tempo picks up.',
    'The sound crossed the river. The neighbours are opening their windows.',
  ),
  dome: guide(
    'Draw a light in the sky for Gran to follow.',
    'Find the gold point marked 1.',
    'Trace to each new number, or tap them one at a time.',
    'Complete 3 constellations above the observatory.',
    'She saw the lights through the curtains and knew just where to look.',
  ),
  wheel: guide(
    'Spot the decorations Kit brought from home.',
    'Look at the toy on the ticket.',
    'Tap its twin among the moving ornaments.',
    'Find 5 matches as the wheel turns.',
    'Those are our old toys! I thought they were still packed in the attic.',
  ),
  carousel: guide(
    'Win the little brass hoops that hold Kit’s ornaments.',
    'Touch the hoop and drag it up to aim.',
    'Aim at the gold guide. It shows where the peg will be.',
    'Release to throw. Land 4 hoops.',
    'Four little brass hoops. Now even the heavy ornaments can hang safely.',
  ),
  midway: guide(
    'Gather the golden baubles for the newcomers’ branch.',
    'Catch gold. Avoid cracked baubles.',
    'Watch the lights. Repeat each pattern.',
    'Drag to the matching hook or tap both shapes.',
    'These will catch the light beautifully. My sister can already see them sparkle.',
  ),
  tree: guide(
    'Give Kit and the other new families a place on the tree.',
    'Look at the symbol on the bottom bauble.',
    'Drag it onto the matching hook in the branches.',
    'Place all 6 to light the tree and start the fireworks.',
    'You left us a branch of our own. Look up! The fireworks are starting.',
  ),
}
