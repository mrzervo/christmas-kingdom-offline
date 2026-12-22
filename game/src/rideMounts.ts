import { Euler, type Object3D } from 'three'
import { railRadius, trackPoint, poseAt } from './excursions.ts'
import { railPoint, hill } from './kingdom.ts'
import { V, smooth, tau } from './layout.ts'
import type { Game } from './game.ts'

// Both the rolling stock and the riders use the transform of the actual car.
// A metre along a bench is different from a metre along curved track.
export function railFrame(g: Game, alpine: boolean, index: number) {
  const a = alpine ? g.kingdom.rail - 0.103 * index : g.visit.train - (index * 3.147) / railRadius
  const base = alpine ? railPoint(a, 0, 0.11) : trackPoint(a, railRadius, 0.207)
  const pitch = alpine ? 0.114 * Math.sin(a * 3) : 0
  const yaw = a + Math.PI / 2
  const rotation = new Euler(pitch, yaw, 0, 'YXZ')
  return {
    base,
    yaw,
    pitch,
    rotation,
    point: (x: number, y: number, z: number) => V(x, y, z).applyEuler(rotation).add(base),
    mount: (car: Object3D) => {
      car.position.copy(base)
      car.rotation.copy(rotation)
    },
  }
}
export function onAlpine(g: Game) {
  return g.kingdom.selected && g.kingdom.id === 'alpine'
}
export function railShot(g: Game) {
  if (g.visit.active === 'train') return g.visit.view === 1 ? 1 : 0
  if (!onAlpine(g)) return 0
  const { phase: u, cinematic } = g.kingdom.state
  if (!g.kingdom.auto || !cinematic || g.reduced) return g.visit.view === 1 ? 1 : 0
  return smooth((u - 2.3) / 1.7) * smooth((6 - u) / 1.09)
}
// Keep the conversation in the roster from other seats, but don't place
// a speech bubble on the roof when the driver is hidden inside the cab.
export function cabHidden(g: Game) {
  return (g.visit.active === 'train' || onAlpine(g)) && (g.player.visible || g.visit.view !== 0)
}
export const cabDeck = 1.975
export const benchTop = 1.2185
export function cableFrame(g: Game) {
  const k = g.kingdom
  const z = k.id === 'cable' && k.selected ? 6 - k.gondola * 15 : -1.5 + 7.5 * Math.cos(g.time * 0.22)
  const base = V(-2.78, hill(z) + 3.36, z)
  return { base, seat: base.clone().add(V(0.49, -0.565, 2.24)) }
}
export function lookoutFrame(g: Game) {
  const a = g.kingdom.wheel
  return V(6.5 * Math.sin(a), 8.35 - 6.5 * Math.cos(a), 1.29)
}
export function ponyFrame(g: Game) {
  const k = g.kingdom,
    i = (k.state.score + 1) % 6
  const angle = k.pony + (i * tau) / 6
  const y = 0.62 + 0.19 * Math.sin(k.state.phase * 3 + i)
  return { angle, saddle: V(-0.2, y + 1.09, 2.93).applyAxisAngle(V(0, 1, 0), angle) }
}
export function secondSled(g: Game) {
  const z = -9 + g.kingdom.sled * 16 + 3.47
  return V(2.49, hill(z) + 0.16, z)
}
export function sleighPoint(g: Game, x: number, y: number, z: number) {
  const pose = poseAt(g)
  return V(x, y, z)
    .applyEuler(new Euler(0.028 * Math.sin(g.time * 3.6), 0, pose.bank, 'XYZ'))
    .applyEuler(new Euler(pose.pitch, pose.yaw, 0, 'YXZ'))
    .add(pose.position)
}
