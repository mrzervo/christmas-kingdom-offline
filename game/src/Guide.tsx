import { deliverByHand } from './challenges.ts'
import { TrailMap } from './Wayfinding.tsx'
import { useEffect, useRef, useState } from 'react'
import {
  Bell,
  Camera,
  CandyCane,
  Cloud,
  Coffee,
  DoorOpen,
  Gauge,
  Gift,
  Music2,
  TrainFront,
  TreePine,
  Wind,
  X,
  Sparkles,
} from 'lucide-react'
import type { Game } from './game.ts'
import { ribbons, ribbonColors } from './eve.ts'
import { PassportLink } from './Adventure.tsx'
import { toys, paints } from './excursions.ts'
import { Directory, Outing } from './KingdomUI.tsx'
import mapURL from './painted/villageMap.webp'

export function SleighIcon() {
  return (
    <svg
      viewBox="0 0 32 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      aria-hidden="true"
    >
      <path d="M3 19q-2 3 2 3h21q6 0 4-4t-4-.5m-18-2L6 22m16-6 2 6M4 7h4q4 0 5 6l4 0q5 0 6-5c3-5 7-1 3 2l-3 6H9q-4 0-4-5ZM12 2v5m-2.5-2.5h5" />
    </svg>
  )
}
const activities = [
  ['factory', 'Santa’s factory', 'Choose a toy, colour it and wrap it', Gift],
  ['train', 'Snowbell Express', 'Ride the railway and blow the whistle', TrainFront],
  ['sky', 'Reindeer flight', 'Deliver presents from Santa’s sleigh', SleighIcon],
] as const
const stops = [
  ['tree', 'Grand tree', TreePine],
  ['cocoa', 'Hot cocoa', Coffee],
  ['chimes', 'Ice chimes', Music2],
  ['bridge', 'Bridge bell', Bell],
] as const
export function Guide({ g }: { g: Game }) {
  const [explore, toggle] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  const close = () => g.drawer('')
  return (
    <dialog
      className="atlas"
      aria-label="Village map"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      {explore ? (
        <>
          <button className="circle shut" aria-label="Close map" onClick={close}>
            <X />
          </button>
          <TrailMap g={g} back={() => toggle(false)} />
        </>
      ) : (
        <div className="atlasBody">
          <button className="circle shut" aria-label="Close map" onClick={close}>
            <X />
          </button>
          <div className="atlasArt">
            <h2>Kingdom map</h2>
            <button
              className="openChart"
              onClick={() => {
                toggle(true)
                ref.current!.scrollTop = 0
              }}
            >
              <Sparkles />
              Explore map · Games, doors & friends
            </button>
            <button
              className="shortcut"
              onClick={() =>
                ref.current
                  ?.querySelector('.districts')
                  ?.scrollIntoView({ behavior: g.reduced ? 'instant' : 'smooth' })
              }
            >
              Browse all activities ↓
            </button>
            <div className="atlasGlobe">
              <img src={mapURL} alt="Snowbell railway around the Christmas village" />
              {activities.map(([id, title, , Icon]) => {
                const [left, top] = { factory: [64, 65], train: [34, 82], sky: [46, 33] }[id]
                return (
                  <button
                    key={id}
                    aria-label={'Visit ' + title}
                    style={{ left: left + '%', top: top + '%' }}
                    onClick={() => g.visit.go(id)}
                  >
                    <Icon />
                  </button>
                )
              })}
              {g.mode !== 'globe' && (
                <i
                  title="You are here"
                  style={{ left: 50 + g.feet.eye.x * 0.89 + '%', top: 50 + g.feet.eye.z * 0.89 + '%' }}
                />
              )}
            </div>
          </div>
          <div className="atlasStops">
            <PassportLink g={g} />
            {activities.map(([id, title, desc, Icon]) => (
              <button className="place" key={id} onClick={() => g.visit.go(id)}>
                <span>
                  <Icon />
                </span>
                <span>
                  {title}
                  <small>{desc}</small>
                </span>
              </button>
            ))}
            <div className="stops">
              {stops.map(([id, title, Icon]) => (
                <button key={id} onClick={() => g.visit.go(id)}>
                  <Icon />
                  {title}
                </button>
              ))}
            </div>
            <button
              className="tourChoice"
              onClick={() =>
                g.santa.saved ? g.santa.resume() : g.mode === 'tour' ? g.drawer('') : g.visit.go('kingdom')
              }
            >
              <Sparkles />
              {g.santa.saved
                ? 'Resume tour'
                : g.mode === 'tour'
                  ? 'Back to Santa'
                  : 'Tour with Santa · 6m 31s'}
            </button>
            <Directory g={g} />
          </div>
        </div>
      )}
    </dialog>
  )
}
const labels = ['Ruby red', 'Pine green', 'Winter blue', 'Marigold']
export function Attraction({ g }: { g: Game }) {
  const v = g.visit,
    train = v.active === 'train'
  const exit = () => v.go('exit')
  if (v.active === 'outing') return <Outing g={g} />
  if (v.active === 'factory')
    return (
      <>
        <div className="workBench">
          <div className="workHead">
            <b>
              <CandyCane /> Santa’s factory
            </b>
            {v.wrapped && (
              <button aria-label="Deliver by sleigh" className="air" onClick={() => v.go('sky')}>
                <SleighIcon /> Deliver
              </button>
            )}
            <button onClick={exit} aria-label="Leave factory">
              Leave <DoorOpen />
            </button>
          </div>
          <div className="packageActions">
            <button className="conveyor" aria-label="Ride the wrapping line" onClick={() => v.go('belt')}>
              <Gift />
              Ride the line
            </button>
            <button
              type="button"
              className="ribbonPick"
              aria-label={'Change ribbon. ' + ribbons[g.eve.ribbon] + ' ribbon selected'}
              disabled={v.busy}
              onClick={() => {
                g.eve.ribbon = (g.eve.ribbon + 1) % ribbons.length
                v.choose(v.toy, v.paint)
              }}
            >
              <i
                style={{ backgroundColor: '#' + ribbonColors[g.eve.ribbon].toString(16).padStart(6, '0') }}
              />
              {ribbons[g.eve.ribbon]} ribbon <span aria-hidden="true">↻</span>
            </button>
          </div>
          <div className="toyChoices">
            {toys.map((name, i) => (
              <button
                key={name}
                disabled={v.busy}
                aria-pressed={v.toy === i}
                onClick={() => v.choose(i, v.paint)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="wrapRow">
            <div className="paints">
              {paints.map((color, i) => (
                <button
                  key={i}
                  aria-label={labels[i]}
                  aria-pressed={v.paint === i}
                  disabled={v.busy}
                  onClick={() => v.choose(v.toy, i)}
                >
                  <i style={{ background: '#' + color.toString(16).padStart(6, '0') }} />
                </button>
              ))}
            </div>
            <button
              className="primary"
              disabled={v.busy}
              onClick={() => (v.wrapped ? v.go('tree') : v.pack())}
            >
              {v.busy ? 'Wrapping…' : v.wrapped ? 'See by tree' : 'Wrap & send'}
            </button>
          </div>
        </div>
      </>
    )
  return (
    <>
      {train && (
        <button className="railTransfer pill" onClick={() => v.go('alpine')}>
          <TrainFront />
          Alpine line
        </button>
      )}
      <div className="rideBar">
        <button className="rideAction" onClick={() => (train ? v.soundHorn() : deliverByHand(g))}>
          {train ? <Wind /> : <Gift />}
          {train ? 'Whistle' : 'Deliver' + (v.deliveries ? ' · ' + v.deliveries : '')}
        </button>
        <button
          aria-pressed={train ? v.fast : v.high}
          onClick={() => {
            if (train) v.fast = !v.fast
            else v.high = !v.high
            g.notify()
          }}
        >
          {train ? <Gauge /> : <Cloud />}
          {train ? 'Express' : v.high ? 'Fly lower' : 'Fly higher'}
        </button>
        <button aria-label="Change view" onClick={() => v.changeView()}>
          <Camera />
          View
        </button>
        <button onClick={exit}>
          <DoorOpen />
          {train ? 'Step off' : 'Land'}
        </button>
      </div>
    </>
  )
}
