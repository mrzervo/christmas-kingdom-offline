import type { Game } from './game.ts'
import { V, clamp, ground, smooth } from './layout.ts'
import type { Ray, Vector3, PerspectiveCamera } from 'three'
import { games, type Task } from './activities.ts'
import { sparks, type Spark } from './kingdom.ts'
import { begin, closeGame, speak } from './challenges.ts'
import { type Landmark, doors, doorstep, stations, routes, findTrail, rewards } from './paths.ts'
import { travellers } from './neighbours.ts'
import { curios, gems, puzzle, tableGames, TableGame, bob } from './treasures.ts'
import { patrol } from './social.ts'
import { WalkAim } from './aim.ts'
const dist = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
const key = 'christmas-kingdom.stars.v1'
export type ObjectKey =
  'desk' | 'talk' | 'books' | 'drawer' | 'chair' | 'gift' | 'loft' | 'exit' | 'passage' | 'fire'
export type Detail = { id: ObjectKey; p: Vector3; label: string }
export class Expedition {
  earned = new Set<Spark>()
  found = new Set<string>()
  treasures = new Set<string>()
  stamps = new Set<number>()
  tables = new Set<string>()
  table?: TableGame
  album = false
  journal = false
  skip = false
  get unlocked() {
    return this.skip || this.earned.size === 7
  }
  room?: Landmark
  roomStart = 0
  bookAt = -20
  drawerAt = -20
  near?: Landmark
  target?: Landmark
  path: Vector3[] = []
  lastPath = -20
  dialog = false
  lock = false
  drawer = false
  opened = false
  sitting = false
  secret = false
  fire = true
  localLine = ''
  lineAt = -20
  news = ''
  newsAt = -50
  foot = 0
  previous = V()
  showHelp = true
  cinematic = true
  fullscreen = true
  returning = false
  ending = false
  framing = false
  frame(c: PerspectiveCamera) {
    const g = this.g
    if (g.mode !== 'walk' || !this.ending || !this.framing || g.round || g.visit.active || this.room) return
    if (g.feet.velocity.lengthSq() > 0.025) {
      this.framing = false
      g.notify()
      return
    }
    const age = g.time - g.fx.finale
    const u = g.reduced ? 1 : smooth((age - 0.09) / 3.69),
      v = g.reduced ? 1 : smooth((age - 0.17) / 5.16)
    const q = c.quaternion.clone(),
      p = c.position.clone()
    c.position.set(0, 5.2 + v * 3, 12.75 + v * 5.9)
    c.lookAt(0, 9.2 + v * 7.32, -3)
    c.quaternion.slerp(q, 1 - u)
    c.position.lerp(p, 1 - u)
    // This is a temporary framing pass over the player's existing lens.
    // Never write to the orbit, zoom, pose, or the tour camera.
    const fit = Math.min(94, Math.max(54, 2 * Math.atan(0.37 / c.aspect) * 180 / Math.PI))
    c.fov += (fit - c.fov) * u
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
  isLit = false
  get inRange() {
    return (
      !!this.target && dist(this.g.feet.eye, this.target.p) < (this.target.person !== undefined ? 3.6 : 1.95)
    )
  }
  g: Game
  constructor(g: Game) {
    this.g = g
    try {
      const d = JSON.parse(localStorage.getItem(key) || '{}')
      if (!d || typeof d !== 'object') return
      const keys = (input: unknown) => new Set<unknown>(Array.isArray(input) ? input : [])
      const valid = <T>(input: unknown, known: readonly T[]) => {
        const set = keys(input)
        return new Set(known.filter((k) => set.has(k)))
      }
      this.earned = valid(d.earned, sparks)
      this.stamps = valid(
        d.stamps,
        curios.map((_, i) => i),
      )
      const rooms = doors().map((l) => l.key)
      this.treasures = valid(d.treasures, rooms)
      this.tables = valid(d.tables, rooms)
      this.found = valid(d.found, [
        ...rooms,
        ...stations().map((l) => l.key),
        ...gems.map((l) => l.key),
        ...travellers.map((_, i) => 'pal' + i),
      ])
      if (this.treasures.size >= 3) this.stamps.add(5)
      this.fullscreen = d.fullscreen !== false
      this.cinematic = d.cinematic !== false
      this.showHelp = d.showHelp !== false
      this.isLit = d.isLit === true
    } catch {}
  }
  restoreWins() {
    // Honour stamps from previous editions on this device. A guided visit
    // alone leaves wins unchanged and never marks a challenge as completed.
    routes.forEach((r, i) => {
      if (r.some((id) => this.g.passport.data.wins[id])) this.earned.add(sparks[i])
    })
  }
  save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          earned: [...this.earned],
          stamps: [...this.stamps],
          tables: [...this.tables],
          found: [...this.found],
          treasures: [...this.treasures],
          cinematic: this.cinematic,
          fullscreen: this.fullscreen,
          showHelp: this.showHelp,
          isLit: this.isLit,
        }),
      )
    } catch {}
  }
  reset() {
    this.clear()
    this.skip = false
    this.news = ''
    this.ending = false
    this.foot = 0
  }
  clear() {
    this.table = undefined
    this.album = this.journal = false
    this.framing = false
    this.ending = false
    const indoors = !!this.room
    this.near = this.room = this.target = undefined
    this.path = []
    this.dialog = this.lock = false
    this.localLine = ''
    if (indoors) this.g.adjust()
  }
  announce(s: string) {
    this.news = s
    this.newsAt = this.g.time
    this.g.notify()
  }
  earn(s: Spark) {
    if (this.g.mode !== 'walk' || this.earned.has(s)) return
    this.earned.add(s)
    this.save()
    this.announce(
      '★ ' +
        s +
        ' · ' +
        (this.earned.size === 7 ? 'The tree switch is ready!' : rewards[sparks.indexOf(s)] + ' lit'),
    )
  }
  win(id: Task) {
    const n = routes.findIndex((r) => r.includes(id))
    if (n >= 0) this.g.kingdom.collect(sparks[n])
  }
  stamp(i: number) {
    if (this.stamps.has(i) || !curios[i]) return
    this.stamps.add(i)
    this.save()
    this.g.audio.cue('phrase')
    const line = '✦ ' + curios[i][0] + ' · ' + this.stamps.size + ' / ' + curios.length
    if (this.room) this.line(line)
    else this.announce(line)
  }
  playTable() {
    if (!this.room?.game) return
    const g = this.g
    closeGame(g)
    g.panel = ''
    this.dialog = this.album = false
    this.localLine = ''
    g.focus()
    this.table = new TableGame(this.room.game)
    g.notify()
  }
  finishTable() {
    const r = this.room,
      t = this.table
    if (!r?.game || !t?.won) return
    this.tables.add(r.key)
    this.win(r.game)
    if (this.tables.size >= 3) this.stamp(6)
    if (t.kind === 'echo' && !t.misses) this.stamp(7)
    this.save()
    this.g.audio.cue('phrase')
    this.g.notify()
  }
  closeTable() {
    this.table = undefined
    this.album = false
    this.g.focus()
    this.g.notify()
  }
  showAlbum() {
    this.dialog = false
    this.table = undefined
    this.album = true
    this.g.focus()
    this.g.notify()
  }
  quest(lock = false) {
    this.g.focus()
    this.dialog = true
    this.lock = lock
    this.showHelp = false
    this.save()
    this.g.audio.cue('santaNote', undefined, 2)
    this.g.notify()
  }
  dismiss() {
    this.dialog = false
    this.g.notify()
  }
  help() {
    const g = this.g
    this.skip = true
    this.dismiss()
    if (!g.visit.active && !this.room && dist(g.feet.eye, V(0, 0, 1.1)) < 4.8) {
      g.fx.action(10)
    } else {
      g.visit.go('tree')
      this.announce('Santa lent you his stars · Pull the brass switch')
    }
  }
  finish(home: boolean) {
    const g = this.g,
      keep = g.santa.parcel ?? { toy: g.visit.toy, paint: g.visit.paint }
    const wasFull = g.kingdom.full
    if (wasFull) g.eve.remember(g)
    g.reading = false
    g.audio.letter(false)
    this.isLit = true
    this.save()
    if (home) {
      g.home()
      g.kingdom.ending = true
      g.kingdom.keepsake = keep
      g.fx.lit = true
    } else if (g.mode === 'walk') {
      // Resume in the same place and lens, even when on a detour from Santa.
      g.focus()
      this.clear()
      g.paused = false
      g.fx.lit = true
      g.fx.finale = g.time - 22
      this.announce('Santa · I’ll keep the lights on for you.')
    } else {
      closeGame(g)
      g.focus()
      g.santa.reset()
      g.visit.reset()
      g.mode = 'walk'
      g.trip = 13
      g.kingdom.full = false
      g.kingdom.overview = false
      g.look.set(0, 0)
      g.feet.eye.set(0.28, 1.65, 5.2)
      g.feet.yaw = 0.04
      g.feet.pitch = 0.43
      g.fx.lit = true
      g.fx.finale = g.time - 22
      g.player.reset()
      this.clear()
      this.ending = false
      g.paused = false
      this.announce('Santa · I’ll keep the lights on for you.')
    }
    g.audio.cue('santaNote', undefined, 4)
    g.notify()
  }
  // Leave a ride without dropping the saved point in Santa's itinerary.
  onFoot() {
    const g = this.g
    if (g.mode === 'globe') g.start('walk')
    if (g.mode === 'tour') g.takeOver()
    if (g.visit.active) {
      g.visit.pending = 'exit'
      g.visit.arrive()
    }
    if (this.room) this.leave()
    closeGame(g)
    g.panel = ''
    g.focus()
    g.paused = false
    g.kingdom.overview = false
    g.trip = 13
    this.clear()
    g.notify()
  }
  guide(l: Landmark, instant = false) {
    const g = this.g
    this.onFoot()
    if (instant) {
      if (l.house !== undefined) this.enter(l)
      else if (l.person !== undefined) {
        this.place(l)
        g.people.meet(g, travellers[l.person])
      } else begin(g, l.game!)
      return
    }
    this.target = l
    this.reroute()
    g.audio.cue('glint')
    g.notify()
  }
  reroute() {
    const t = this.target
    if (t) {
      this.path = findTrail(this.g.feet.eye, t)
      this.lastPath = this.g.time
    }
  }
  place(l: Landmark) {
    const g = this.g,
      p = doorstep(l, 1.51)
    if (l.person !== undefined) {
      p.copy(doorstep({ ...l, p: l.p.clone().multiplyScalar(0.94) }))
    }
    g.feet.eye.set(p.x, 1.65 + ground(p.x, p.z), p.z)
    g.feet.yaw = Math.atan2(p.x - l.p.x, p.z - l.p.z)
    g.feet.pitch = -0.09
  }
  use(l: Landmark) {
    this.target = undefined
    this.path = []
    if (l.egg !== undefined) {
      this.near = undefined
      this.stamp(l.egg)
    } else if (l.house !== undefined) this.enter(l)
    else if (l.person !== undefined) this.g.people.meet(this.g, travellers[l.person])
    else if (l.game === 'tree') this.g.fx.action(10)
    else begin(this.g, l.game!)
    this.g.notify()
  }
  nearby() {
    const g = this.g,
      eye = g.feet.eye
    let best: Landmark | undefined,
      score = Infinity
    for (const l of [...doors(), ...stations(), ...gems]) {
      if (l.egg !== undefined && this.stamps.has(l.egg)) continue
      const d = dist(eye, l.p)
      if (d > (l.house !== undefined ? 2.55 : l.game === 'tree' ? 2.85 : 1.8)) continue
      const a = Math.cos(Math.atan2(eye.x - l.p.x, eye.z - l.p.z) - g.feet.yaw)
      const weight = d - 0.82 * a
      if (weight < score) {
        best = l
        score = weight
      }
      if (!this.found.has(l.key)) {
        this.found.add(l.key)
        this.save()
      }
    }
    if (best !== this.near) {
      this.near = best
      g.notify()
    }
  }
  outdoor(dt: number) {
    const g = this.g
    if (this.news && g.time - this.newsAt > 4.25) {
      this.news = ''
      g.notify()
    }
    if (g.mode === 'tour' && !g.kingdom.full && !g.visit.active && g.entry > 0.96 && dt) {
      const travel = dist(this.previous, g.feet.eye)
      if (travel < 1.3) this.foot += travel
      if (this.foot > 0.88) {
        this.foot %= 0.88
        g.audio.cue('step', g.feet.eye)
      }
    }
    this.previous.copy(g.feet.eye)
    if (
      g.mode !== 'walk' ||
      g.visit.active ||
      g.visit.pending ||
      g.round ||
      g.kingdom.overview ||
      g.entry < 0.98
    )
      return
    if (this.framing) return
    this.nearby()
    if (!this.target) return
    const t = this.target,
      eye = g.feet.eye
    if (t.person !== undefined) t.p.copy(patrol(t.person, g.time).foot)
    while (this.path.length > 1 && dist(this.path[0], eye) < 0.76) this.path.shift()
    if (
      g.time - this.lastPath > 0.8 &&
      (t.person !== undefined || !this.path.length || dist(this.path[0], eye) > 1.65)
    )
      this.reroute()
  }
  doorRay(ray: Ray, fire: boolean) {
    const aim = new WalkAim(this.g, ray, false)
    this.offerDoors(aim)
    return aim.resolve(fire)
  }
  offerDoors(aim: WalkAim) {
    if (this.g.mode !== 'walk' || this.g.visit.active || this.framing) return
    for (const l of gems) {
      const i = l.egg!
      if (this.stamps.has(i) || dist(l.p, aim.eye) >= 3.4) continue
      aim.offer(l.p.clone().setY(l.p.y + bob(this.g.time, i)), {
        range: 3.55, radius: 0.52, nearby: 2.2, label: 'Collect ' + l.title, use: () => this.use(l),
      })
    }
    for (const d of doors()) {
      if (dist(d.p, aim.eye) >= 3.45) continue
      aim.offer(d.p.clone().setY(1.14), {
        range: 3.6, radius: 0.88, nearby: 2.55, label: 'Enter ' + d.title, use: () => this.enter(d),
      })
    }
  }
  enter(l: Landmark) {
    const g = this.g
    g.focus()
    this.clear()
    g.player.reset()
    g.people.clear()
    g.social.hush()
    this.room = l
    this.roomStart = g.time
    this.opened = this.drawer = this.secret = this.sitting = false
    this.fire = true
    this.found.add(l.key)
    this.save()
    g.audio.cue('door')
    g.adjust()
    g.feet.eye.set(-0.35, 1.65, 4.43)
    g.feet.yaw = 0.123
    g.feet.pitch = -0.085
    g.hint = ''
    g.notify()
  }
  leave() {
    if (!this.room) return
    const l = this.room,
      g = this.g
    g.focus()
    this.clear()
    this.place(l)
    g.feet.yaw += Math.PI
    g.audio.cue('door')
    g.hint = ''
    g.notify()
  }
  stairs(x: number, z: number) {
    return x > 3.4 && z < 3.45
  }
  level(x: number, z: number) {
    return this.stairs(x, z) ? clamp((3.45 - z) / 6.1) * 3.2 : this.g.feet.eye.y > 4 && z < -1.25 ? 3.2 : 0
  }
  move(x: number, z: number) {
    const p = this.g.feet.eye
    if (this.sitting || Math.abs(x) > 5.1 || z < -5.38 || z > 5.4) return false
    if (this.stairs(x, z) && p.x <= 3.4 && z < 2.9 && (z > -2.61 || p.y < 4.45)) return false
    if (this.stairs(p.x, p.z) && x <= 3.4 && p.z < 2.9 && p.z > -2.61) return false
    if (p.y > 4.45 && x <= 3.4 && z > -1.27) return false
    if (p.y > 4.45 || this.stairs(x, z)) return true
    return !(
      (Math.abs(x + 0.45) < 2.02 && Math.abs(z + 1.93) < 0.94) ||
      (x < -3.5 && z < -0.78) ||
      (x < -3.46 && z > 1.83) ||
      z < -4.58 ||
      (x > 1.93 && x < 3.4 && z < -3.5)
    )
  }
  objects(): Detail[] {
    const r = this.room!,
      game = games[r.game!],
      found = this.treasures.has(r.key)
    return [
      { id: 'desk', p: V(-0.4, 1.3, -1.45), label: tableGames[puzzle(r.game!)][0] },
      { id: 'talk', p: V(-2.76, 1.38, -2.68), label: 'Talk to ' + game.host },
      { id: 'books', p: V(-4.48, 1.48, -2), label: 'Read the journal' },
      { id: 'drawer', p: V(-4.46, 0.88, 0.4), label: this.drawer ? 'Close drawer' : 'Open drawer' },
      { id: 'chair', p: V(-4.1, 0.72, 2.92), label: this.sitting ? 'Stand up' : 'Sit by the fire' },
      { id: 'fire', p: V(0.2, 1, -5.26), label: this.fire ? 'Dampen fire' : 'Light fireplace' },
      { id: 'gift', p: V(2.44, 0.61, -4.21), label: 'Unwrap parcel' },
      { id: 'loft', p: V(-0.9, 4.13, -4.7), label: found ? 'Play music box' : 'Collect music box' },
      {
        id: 'passage',
        p: V(-4.4, 4.47, -3.34),
        label: this.secret ? 'Take secret passage' : 'Slide bookcase',
      },
      { id: 'exit', p: V(0, 1.1, 5.84), label: 'Step outside' },
    ]
  }
  indoorPick(ray: Ray, fire: boolean) {
    let best: Detail | undefined,
      score = 10
    for (const o of this.objects()) {
      const d = ray.origin.distanceTo(o.p),
        miss = ray.distanceToPoint(o.p)
      if (d > 3.7 || miss > 1.12) continue
      const w = miss + d * 0.17
      if (w < score) {
        best = o
        score = w
      }
    }
    if (best && fire) this.interact(best.id)
    return best?.label || ''
  }
  interact(id: ObjectKey) {
    const g = this.g,
      r = this.room!
    if (!r) return
    g.audio.cue('wood')
    if (id === 'exit') return this.leave()
    if (id === 'desk') {
      this.playTable()
      return
    }
    if (id === 'chair') {
      this.sitting = !this.sitting
      if (this.sitting && this.fire && this.opened) this.stamp(3)
      g.focus()
      g.feet.eye.set(-3.31, this.sitting ? 1.04 : 1.65, 2.6)
      g.feet.yaw = -0.51
      g.feet.pitch = -0.03
    }
    if (id === 'drawer') {
      this.drawerAt = g.time
      this.drawer = !this.drawer
      this.line(
        this.drawer
          ? 'A brass key and a note. “Look behind the upstairs books.”'
          : 'The key turns with a click.',
      )
    }
    if (id === 'talk') {
      speak(g, r.game!)
      return
    }
    if (id === 'books') {
      g.audio.cue('paper')
      this.journal = this.drawer
      this.line(r.title + ' · ' + tableGames[puzzle(r.game!)][1])
    }
    if (id === 'gift') {
      this.opened = !this.opened
      g.audio.cue('chime')
      g.player.waveTo = g.time + 2
      this.line('A tiny painted ' + ['soldier', 'locomotive', 'rocking horse', 'snowman'][r.house! % 4] + '!')
    }
    if (id === 'fire') {
      this.fire = !this.fire
      g.audio.cue('clink')
    }
    if (id === 'loft') {
      this.treasures.add(r.key)
      this.save()
      this.line('Music boxes · ' + this.treasures.size + ' / ' + doors().length)
      g.audio.cue('phrase')
      if (this.treasures.size >= 3) this.stamp(5)
    }
    if (id === 'passage') {
      if (this.secret) return this.enter(doors()[(r.house! + 13) % doors().length])
      this.bookAt = g.time
      this.secret = true
      if (this.journal && this.drawer) this.stamp(4)
      if (!this.journal || !this.drawer)
        this.line('A passage to ' + doors()[(r.house! + 13) % doors().length].title)
      g.audio.cue('door')
    }
    g.notify()
  }
  line(text: string) {
    this.localLine = text
    this.lineAt = this.g.time
    this.g.notify()
  }
}
