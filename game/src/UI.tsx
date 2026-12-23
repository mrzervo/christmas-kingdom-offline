import { LetterLink, useOpeningSound } from './WinterWelcome.tsx'
import { GlobeTouch, GlassBar, Viewfinder } from './GlassUI.tsx'
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react'
import {
  Languages,
  Snowflake,
  Footprints,
  Map as MapIcon,
  Mail,
  Volume2,
  VolumeX,
  Settings2,
  X,
  Scan,
  ChevronDown,
  Eye,
  Move,
  DoorOpen,
} from 'lucide-react'
import type { PerspectiveCamera } from 'three'
import { type Game } from './game.ts'

import { themes } from './url.ts'
import { chooseTheme, themeKey, type TrackChoice } from './soundtrack.ts'
import { language, languages, activate, tr, type Language } from './i18n.ts'
import Greeting from './Greeting.tsx'
import { Explorer, useCinema, ScreenButton, Preferences, autoScreen, openKingdom } from './Wayfinding.tsx'
import { Guide, Attraction } from './Guide.tsx'
import { FollowSanta, Rejoin } from './FollowSanta.tsx'
import { Overview, Souvenir, MotionSwitch, Effects } from './KingdomUI.tsx'
import { Adventure } from './Adventure.tsx'
import Stage from './Stage.tsx'
function Sleigh() {
  return (
    <svg
      viewBox="0 0 32 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.65"
      aria-hidden="true"
    >
      <path d="M3 19q-2 3 2 3h21q6 0 4-4t-4-.5m-18-2L6 22m16-6 2 6M4 7h4q4 0 5 6l1-1h7l3-5q2-3 4-1t-2 3l-1 5q-1 3-4 3H10q-3 0-4-4L4 7Zm9 0h7v5h-7zM16.5 7v5M21 1v3m-1.5-1.5h3M8 1v3M6.5 2.5h3" />
    </svg>
  )
}
function Dedication({ name }: { name: string }) {
  const recipient = <bdi>{name.trim() || tr('a friend')}</bdi>
  switch (language()) {
    case 'ja':
      return <>{recipient}へ贈るクリスマスの願い</>
    case 'ko':
      return <>{recipient} 님께 전하는 크리스마스 소원</>
    case 'zh':
      return <>送给{recipient}的圣诞祝福</>
    default:
      return <>A Christmas wish for {recipient}</>
  }
}

function Drawer({ g }: { g: Game }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  const close = () => g.drawer('')
  function song(choice: TrackChoice) {
    const next = chooseTheme(g.wish, choice)
    g.wish = next
    if (next.recording) g.muted = false
    if (!next.recording && g.mode === 'globe') g.globeTheme = next.song
    g.sound()
    void g.recording(!!next.recording, !!next.recording)
    g.audio.setSong(g.sceneSong)
    g.notify()
  }
  return (
    <dialog
      className="drawer"
      ref={ref}
      aria-label="Sound and accessibility"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current && e.clientX < ref.current.getBoundingClientRect().left) close()
      }}
    >
      <div className="flex items-center justify-between">
        <span className="eyebrow">Your visit</span>
        <button className="circle" onClick={close} aria-label="Close drawer">
          <X />
        </button>
      </div>
      <h2>Sound &amp; motion</h2>
      <LanguageMenu g={g} />
      {g.mode === 'globe' && g.globeTheme === 'winter' && !g.audio.playingRecord && (
        <p className="globeTrack">{tr('Snow globe')} · {tr('Little Worlds — A Winter Night')}</p>
      )}
      <label>
        Theme song
        <div className="select">
          <select
            value={themeKey(g.wish, g.recordingRequested)}
            onChange={(e) => song(e.currentTarget.value as TrackChoice)}
          >
            <option value="recording">Light Up the Town</option>
            <option value="starsTrack">A Wish Beyond the Stars · Instrumental</option>
            {Object.entries(themes).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
          <ChevronDown />
        </div>
      </label>
      <Preferences g={g} />
      <label className="switch">
        Show sled gloves and boots
        <input
          type="checkbox"
          checked={g.rideHands}
          onChange={(e) => {
            g.rideHands = e.currentTarget.checked
            g.notify()
          }}
        />
      </label>
      <label className="switch">
        {tr('Play studio recording')}
        <input
          type="checkbox"
          checked={g.recordingRequested}
          onChange={async (e) => {
            const on = e.currentTarget.checked
            if (on) {
              g.muted = false
              g.sound()
            }
            await g.recording(on)
            g.notify()
          }}
        />
      </label>
      <p className="help">
        {g.recordFailed
          ? 'Recording unavailable on this device. The orchestra will keep playing.'
          : g.recordingRequested
            ? 'The recording follows you through the kingdom. Turn it off to hear the orchestra.'
            : g.wish.custom && g.wish.mp3
              ? 'Turn this on to play your MP3.'
              : g.sessionTitle ||
                (g.wish.starsTrack ? 'A Wish Beyond the Stars · Instrumental' : 'Light Up the Town')}
      </p>
      {['Music', 'Ambience', 'Effects'].map((s, i) => (
        <label className="slider" key={s}>
          {s}
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(g.mix[i] * 100)}
            onChange={(e) => {
              g.mix[i] = Number(e.target.value) * 0.01
              g.adjust()
              g.notify()
            }}
          />
        </label>
      ))}
      <label className="switch">
        Mute all sound
        <input
          type="checkbox"
          checked={g.muted}
          onChange={() => {
            g.muted = !g.muted
            g.sound()
            if (!g.muted && g.mode !== 'globe' && g.recordingRequested && !g.audio.playingRecord)
              void g.recording(true)
            g.notify()
          }}
        />
      </label>
      <label className="switch">
        Dialogue chimes
        <input
          type="checkbox"
          checked={g.santa.dialogue.sound}
          onChange={() => {
            g.santa.dialogue.sound = !g.santa.dialogue.sound
            g.notify()
          }}
        />
      </label>
      <label className="switch">
        Reduced motion
        <input
          type="checkbox"
          checked={g.reduced}
          onChange={() => {
            g.reduced = !g.reduced
            g.notify()
          }}
        />
      </label>
      <label className="switch">
        Limit to 30 FPS
        <input
          type="checkbox"
          checked={g.low}
          onChange={() => {
            g.low = !g.low
            g.notify()
          }}
        />
      </label>
      <MotionSwitch g={g} />
      <h3>Inside the globe</h3>
      <p className="help">
        Drag to turn the globe. Swipe it back and forth to stir the snow. Use two fingers or the mouse wheel
        to zoom. Drag upward for a bird’s-eye view. Double-tap to focus. Tap Outfit to visit the tailor.
      </p>
      <h3>Finding your way</h3>
      <p className="help">
        Choose Map, then Explore map. Follow the golden trail to a game, a neighbour or a door. Tap the star
        counter to choose your next challenge or ask Santa to light the tree. The guided tours need no stars.
      </p>
      <p className="help">
        On Santa’s tour, drag to look around. Take over to play, then choose Resume tour. Tap the skip button
        to reach the next stop. Characters greet you with musical notes. Switch off Dialogue chimes to keep
        their words on screen in silence.
      </p>
      <p className="help">
        Tap View to follow your character, orbit or take a selfie. Pinch to zoom. On a keyboard, press V to
        switch the camera, + or − to zoom and 0 to centre. During games the camera follows the activity.
      </p>
      <p className="help">
        If a snowball comes your way, tap Duck or step aside. Tap Throw back to start a rally. Three hits make
        a friend. On a keyboard use C to duck and B to throw. Walk away any time.
      </p>
      <p className="help">
        Move with WASD, the arrow keys or the thumbstick. Drag to look around. Tap an object or aim and press
        E. Tap snow to throw a snowball. Escape releases your mouse.
      </p>
      <p className="help">
        Open Christmas Passport and choose Wishes to help a neighbour. Tap a villager or a speech bubble to
        chat. Talk lists people nearby. In a game, the bubble pauses play for a chat with the host. The
        question mark opens instructions. Try the ice chimes, ring the bell or warm up at the cocoa stall.
        Find the striped lever beneath the spruce to light the star.
      </p>
      <p className="privacy">
        {g.webgl ? '3D village' : 'Illustrated village · WebGL is unavailable'}
        {g.fps ? ' · ' + Math.round(g.fps) + ' FPS' : ''}
      </p>
      <button className="primary full" onClick={close}>
        Done
      </button>
    </dialog>
  )
}
function Stick({ g }: { g: Game }) {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.getBoundingClientRect()
    const stick = g.feet.stick
      .set((e.clientX - box.left - box.width / 2) / 36, (e.clientY - box.top - box.height / 2) / 36)
      .clampLength(0, 1)
    const knob = e.currentTarget.firstChild as HTMLElement
    knob.style.transform = 'translate(' + stick.x * 34 + 'px,' + stick.y * 34 + 'px)'
  }
  return (
    <div
      className="stick"
      aria-label="Walk"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={move}
      onLostPointerCapture={(e) => {
        g.feet.stick.set(0, 0)
        ;(e.currentTarget.firstChild as HTMLElement).style.transform = ''
      }}
    >
      <div>
        <Move />
      </div>
    </div>
  )
}
function Loading({ g }: { g: Game }) {
  if (g.retryLoad)
    return (
      <div className="loading">
        <Snowflake size={36} />
        <p>Some village pictures could not load.</p>
        <button className="primary" onClick={g.retryLoad}>
          Try again
        </button>
        {!g.reading && (
          <button className="secondary" onClick={() => g.greet(false)}>
            View greeting
          </button>
        )}
      </div>
    )
  return (
    <div className="loading">
      <Snowflake size={36} />
      <div
        data-loading="garland"
        role="progressbar"
        aria-label="Lighting the village"
        aria-valuenow={Math.round(100 * g.ready)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {Array.from({ length: 15 }, (_, i) => (
          <i
            key={i}
            className={i / 15 < g.ready ? 'on' : ''}
            style={{ transform: 'translateY(' + Math.sin((i / 14) * Math.PI) * 19 + 'px)' }}
          />
        ))}
      </div>
      <small>Lighting the village</small>
    </div>
  )
}
export default function UI({ g, c }: { g: Game; c: PerspectiveCamera }) {
  useSyncExternalStore(g.subscribe, g.snapshot)
  const quietTour = useCinema(g)
  const globe = g.mode === 'globe',
    ride = g.mode === 'tour',
    walk = g.mode === 'walk' && !g.visit.active
  const [tip, tell] = useState(''),
    [locked, lock] = useState(false)
  useEffect(() => {
    const update = () => lock(!!document.pointerLockElement)
    document.addEventListener('pointerlockchange', update)
    return () => document.removeEventListener('pointerlockchange', update)
  }, [])
  useEffect(() => {
    if (!walk || g.santa.saved) {
      tell('')
      return
    }
    tell(
      matchMedia('(pointer:coarse), (max-width:700px)').matches
        ? 'Use the stick to walk · Drag to look'
        : 'WASD to walk · Drag to look · Click to interact',
    )
    const id = setTimeout(() => tell(''), 6600)
    return () => clearTimeout(id)
  }, [walk])
  const pointer = async () => {
    try {
      await document.querySelector<HTMLCanvasElement>('.stage canvas')!.requestPointerLock()
    } catch {
      tell('Mouse lock unavailable · Drag to look')
      setTimeout(() => tell(''), 3600)
    }
  }
  const waiting = useOpeningSound(g)
  const muteLabel = waiting || g.muted ? 'Turn sound on' : 'Mute sound'
  return (
    <main
      onClickCapture={(e) => {
        if (
          g.panel === 'map' &&
          (e.target as Element).closest(
            '.tourChoice,.trailButton,.goPair button,.place,.stops button,.atlasGlobe button,.districts button',
          )
        )
          autoScreen(g)
      }}
      className={[
        quietTour ? 'quietTour' : '',
        g.explore.framing ? 'skyWatch' : '',
        g.mode === 'tour' && !g.reading && g.trip >= 162.8 ? 'treeMoment' : '',
        g.explore.returning ? 'reframing' : '',
        g.explore.room ? 'indoors' : '',
        globe ? 'home' : ride ? 'riding' : 'walking',
        g.reduced ? 'reduced' : '',
        g.reading ? 'reading' : '',
      ].join(' ')}
    >
      <Stage g={g} c={c} />
      {g.ready < 1 && !(g.retryLoad && g.reading && !g.finalRead) ? (
        <Loading g={g} />
      ) : (
        <>
          <div className={'hud ' + (g.round ? 'inGame' : '')}>
            {!g.reading && !g.round && <Effects g={g} />}
            {globe && g.kingdom.ending && !g.reading && <Souvenir g={g} />}
            {!g.reading && (
              <div className="topLeft">
                {!globe && (
                  <button
                    className="circle"
                    onClick={() => g.home()}
                    title="Back to the globe"
                    aria-label="Back to the globe"
                  >
                    <DoorOpen />
                  </button>
                )}
                {!globe && (
                  <button className="pill village" aria-label="Village map" onClick={() => g.drawer('map')}>
                    <MapIcon />
                    Map
                  </button>
                )}
                {globe && <LanguageMenu g={g} compact />}
              </div>
            )}
            <div className="topRight">
              <ScreenButton g={g} />
              {!g.reading && (
                <button className="pill view" onClick={() => g.greet(false)} aria-label="View greeting">
                  <Mail />
                  <span>View greeting</span>
                </button>
              )}
              <button
                className="circle globeSpeaker"
                title={muteLabel}
                aria-label={muteLabel}
                onClick={() => {
                  g.muted = waiting || (globe && g.audio.stats.state === 'suspended') ? false : !g.muted
                  g.sound()
                  if (!g.muted && g.mode !== 'globe' && g.recordingRequested && !g.audio.playingRecord)
                    void g.recording(true)
                  g.notify()
                }}
              >
                {waiting || g.muted ? <VolumeX /> : <Volume2 />}
              </button>
              <button
                className="circle"
                title="Sound and accessibility"
                aria-label="Sound and accessibility"
                onClick={() => g.drawer('settings')}
              >
                <Settings2 />
              </button>
            </div>
            {!g.reading &&
              (globe ? (
                <>
                  <GlobeTouch g={g} />
                  <div className="mast">
                    <div className="dedication">
                      <i />
                      <span className="kingdomKicker">The Christmas Kingdom Adventure</span>
                      <i />
                    </div>
                    <h1>
                      Symphony <em>of</em> Lights
                    </h1>
                    <p>
                      {g.wish.to.trim() ? (
                        <Dedication name={g.wish.to} />
                      ) : g.kingdom.ending ? (
                        'Your gift made it home'
                      ) : (
                        'A Christmas wish for you'
                      )}
                    </p>
                  </div>
                  <div className="invitation">
                    <div className="choices">
                      <button className="primary" onClick={() => openKingdom(g, 'kingdom')}>
                        <Sleigh />
                        Tour with Santa
                      </button>
                      <button className="secondary" aria-label="Village map" onClick={() => g.drawer('map')}>
                        <MapIcon />
                        Map
                      </button>
                    </div>
                    <button className="quiet" onClick={() => openKingdom(g, 'walk')}>
                      <Footprints />
                      Explore on foot
                    </button>
                    <LetterLink place={g.kingdom.ending ? 'finale' : 'globe'} />
                  </div>
                </>
              ) : g.kingdom.overview ? (
                <Overview g={g} />
              ) : ride ? (
                <FollowSanta g={g} />
              ) : g.visit.active ? (
                <>{g.free && <Attraction g={g} />}</>
              ) : (
                <>
                  {!g.player.view && <div className={'aim ' + (g.hint ? 'gold' : '')} />}
                  <Stick g={g} />
                  <div className="centerHint">
                    {g.hint ? (
                      <button className="pill" onClick={() => g.fx.pick(c, 0, 0, true, true)}>
                        {g.hint}
                      </button>
                    ) : tip && !g.explore.room ? (
                      <p>{tip}</p>
                    ) : null}
                  </div>
                  {!locked && 'requestPointerLock' in document.documentElement && (
                    <button
                      aria-label="Lock mouse"
                      title="Lock mouse"
                      className="circle lock"
                      onClick={pointer}
                    >
                      <Scan />
                    </button>
                  )}
                </>
              ))}
          </div>
          {!g.reading && globe && !g.panel && <GlassBar g={g} waiting={waiting} />}
          {!globe && <Viewfinder g={g} />}
          <Adventure g={g} />
          <Explorer g={g} />
          {!g.reading && !g.round && !g.lesson && !g.book && !g.chat && g.santa.saved && !ride && (
            <Rejoin g={g} />
          )}
          {!g.reading && !g.round && !g.lesson && !g.book && !g.chat && !ride && g.visit.message && (
            <div role="status" className="rideNote">
              {g.visit.message}
            </div>
          )}
          {g.reading && <Greeting g={g} />}
          {g.panel === 'map' ? <Guide g={g} /> : g.panel && <Drawer g={g} />}
        </>
      )}
    </main>
  )
}
function LanguageMenu({
  g,
  compact,
  change,
}: {
  g: Game
  compact?: boolean
  change?: (id: Language) => void
}) {
  const menu = (
    <select
      aria-label="Language"
      value={language()}
      onChange={(ev) => {
        const id = ev.currentTarget.value as Language
        activate(id, true)
        g.wish.lang = id
        change?.(id)
        g.notify()
      }}
    >
      {Object.entries(languages).map(([id, name]) => (
        <option key={id} value={id} lang={id}>
          {name}
        </option>
      ))}
    </select>
  )
  return compact ? (
    <label className="circle langButton" title="Language">
      <Languages />
      {menu}
    </label>
  ) : (
    <label>
      Language
      <div className="select">
        {menu}
        <ChevronDown />
      </div>
    </label>
  )
}
