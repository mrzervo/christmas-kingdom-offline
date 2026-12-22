import { language } from './i18n.ts'
import { isDirect, notes } from './hands.ts'
import { useEffect, useState, useRef, type CSSProperties } from 'react'
import {
  X,
  Bell,
  Hand,
  Check,
  Play,
  Music,
  Mail,
  Coffee,
  Gift,
  IceCreamBowl,
  TrainFront,
  Fish,
  Snowflake,
  Circle,
  PawPrint,
  TreePine,
  Cherry,
  Home,
  Cookie,
  HandHeart,
  Star,
  Focus,
  Heart,
  Package,
  Ribbon,
  TrainTrack,
  Fingerprint,
  Camera,
  Gem,
  Drum,
  Wind,
  MessageCircle,
  Pointer,
  type LucideIcon,
} from 'lucide-react'
import type { Game } from './game.ts'
import { games, hosts, type Task } from './activities.ts'
import { lessons, wishes, parts, wishFor, nextPart, type WishStory } from './wishes.ts'
import { residents as neighbours, staff, friendship, errand, type Resident } from './neighbours.ts'
import { acceptLesson, begin, closeGame, speak, teach, type Round } from './challenges.ts'
const pics = import.meta.glob('./painted/*.webp', { eager: true, import: 'default' }) as Record<
  string,
  string
>
const portrait = (key: string) => (
  <span className={'a-face ' + (key.startsWith('person') ? 'tall' : '')}>
    <img alt="" src={pics['./painted/' + key + '.webp']} />
  </span>
)
const residentPortrait = (g: Game, key: Resident) =>
  portrait(g.webgl && !(key in staff) ? 'neighbour-' + key : neighbours[key].portrait)
const accent = (w: WishStory) => ({ '--wish': w.color }) as CSSProperties
function Progress({ g, w }: { g: Game; w: WishStory }) {
  const done = parts(g.passport, w)
  return (
    <span className="wish-progress" style={accent(w)} aria-label={done + ' of 4 acts complete'}>
      {w.tasks.map((t) => (
        <i key={t} className={g.passport.data.wins[t] ? 'lit' : ''} />
      ))}
      <span>{done}/4</span>
    </span>
  )
}
type Mode =
  | 'send'
  | 'flick'
  | 'beat'
  | 'find'
  | 'trace'
  | 'echo'
  | 'pour'
  | 'throttle'
  | 'swipe'
  | 'match'
  | 'roll'
  | 'keys'
  | 'slalom'
  | 'drop'
const demos: Record<Task, [Mode, LucideIcon, LucideIcon, string]> = {
  post: ['send', Mail, Mail, 'Match the symbol'],
  factory: ['send', Drum, Package, 'Fit the pieces'],
  belt: ['send', Gift, Ribbon, 'Sort by ribbon'],
  train: ['throttle', TrainFront, TrainTrack, 'Brake in the green zone'],
  alpine: ['beat', TrainTrack, Wind, 'Whistle in the centre'],
  bridge: ['beat', Bell, Music, 'Ring on the beat'],
  caves: ['echo', Gem, Gem, 'Watch, then repeat'],
  forest: ['echo', PawPrint, PawPrint, 'Remember the trail'],
  stable: ['roll', Heart, HandHeart, 'Brush back and forth'],
  bakery: ['roll', Cookie, Cherry, 'Roll across the dough'],
  cocoa: ['pour', Coffee, IceCreamBowl, 'Hold, then release'],
  dome: ['trace', Star, Star, 'Trace the lights'],
  skate: ['trace', Snowflake, Snowflake, 'Follow the path'],
  duel: ['flick', Snowflake, Focus, 'Drag, aim and release'],
  carousel: ['flick', Circle, Focus, 'Lead the peg'],
  midway: ['find', Circle, Circle, 'Tap gold'],
  wheel: ['find', Gift, Drum, 'Find the toy'],
  cable: ['find', Gift, Hand, 'Find the mitten'],
  chimes: ['keys', Music, Music, 'Tap the golden chime'],
  sled: ['slalom', Snowflake, TreePine, 'Drag between flags'],
  lake: ['swipe', Fish, Fish, 'Swipe up to cast'],
  sky: ['drop', Gift, Home, 'Aim at the chimney'],
  tree: ['send', Heart, TreePine, 'Match the branch'],
  cottage: ['match', Camera, Heart, 'Tap matching pairs'],
}
// Demonstrate the very objects that appear in the scene.
function ObjectLesson({ id }: { id: Task }) {
  const src = (name: string) => pics['./painted/' + name + '.webp']
  const words = {
    factory: 'Fit the two pieces together',
    tree: 'Match the symbol on the hook',
    stable: 'Feed your chosen reindeer',
    chimes: 'Tap as the ice turns gold',
  }
  return (
    <div className={'coach-demo object-lesson show-' + id}>
      <div className="demo-motion" aria-hidden="true">
        <svg viewBox="0 0 260 86" fill="none">
          {id === 'chimes' ? (
            notes.map((note, i) => (
              <g key={note}>
                <image
                  href={src('chime' + i)}
                  x={12 + 38 * i}
                  y={6}
                  width="80"
                  height={75 - i * 6}
                  preserveAspectRatio="xMidYMid meet"
                />
                {i === 2 && (
                  <rect
                    className="lesson-strike"
                    x="121"
                    y="16"
                    width="14"
                    height="48"
                    rx="7"
                    fill="#ffc348"
                    stroke="#fff5c4"
                  />
                )}
              </g>
            ))
          ) : (
            <>
              <path
                d={id === 'factory' ? 'M49 50Q105 3 195 28' : 'M44 54Q113 27 193 42'}
                stroke="#ffdf95"
                strokeWidth="1.6"
                strokeDasharray="2 5"
                strokeLinecap="round"
              />
              {id === 'factory' && <image href={src('hand-base0')} x="152" y="17" width="86" height="86" />}
              {id === 'stable' && <image href={src('chestnut')} x="145" y="-10" width="105" height="105" />}
              {id === 'tree' && (
                <>
                  <path d="M193 5v21" stroke="#ffda94" strokeWidth="1.8" />
                  <circle cx="193" cy="42" r="20" stroke="#ffda94" strokeWidth="2" fill="#153f37" />
                  <path fill="#fff5c5" d="M193 31l10 11-10 11-10-11Z" />
                </>
              )}
              <g className="lesson-piece">
                {id === 'factory' && <image href={src('hand-top0')} x="-43" y="-43" width="86" height="86" />}
                {id === 'stable' && (
                  <image
                    href={src('hand-carrot')}
                    x="-34"
                    y="-34"
                    width="68"
                    height="68"
                    transform="rotate(59)"
                  />
                )}
                {id === 'tree' && (
                  <>
                    <image href={src('hand-bauble0')} x="-32" y="-32" width="64" height="64" />
                    <path fill="#fff7cc" d="M0-11l10 11-10 11-10-11Z" />
                  </>
                )}
              </g>
            </>
          )}
          <g className="lesson-finger">
            <circle r="11" fill="#173238" fillOpacity=".68" stroke="#fff4cf" />
            <Pointer width={20} height={20} x={-5} y={-4} fill="#422023" color="white" />
          </g>
        </svg>
      </div>
      <span className="demo-label">
        {language() === 'en' ? words[id as keyof typeof words] : games[id].tip}
      </span>
    </div>
  )
}
function Example({ id }: { id: Task }) {
  if (isDirect(id)) return <ObjectLesson id={id} />
  const [mode, One, Two, label] = demos[id]
  const key = mode === 'beat' || mode === 'throttle'
  const props = mode === 'match' || mode === 'echo' || mode === 'find'
  const slide = ['send', 'swipe', 'flick', 'drop', 'roll'].includes(mode)
  return (
    <div className={'coach-demo demo-' + mode}>
      <div className="demo-motion" aria-hidden="true">
        <svg viewBox="0 0 260 86" fill="none">
          {slide && (
            <path
              className="demo-path"
              stroke="#e8c785"
              strokeWidth="2"
              strokeDasharray="2 6"
              strokeLinecap="round"
              d={
                mode === 'flick'
                  ? 'M53 59Q130 -19 207 38'
                  : mode === 'swipe'
                    ? 'M130 67V15'
                    : mode === 'drop'
                      ? 'M53 24Q154 2 207 58'
                      : 'M53 43H207'
              }
            />
          )}
          {key && (
            <>
              <rect x="34" y="34" width="192" height="16" rx="8" fill="#071729" stroke="#e6c187" />
              <rect x={mode === 'throttle' ? 163 : 104} y="34" width="52" height="16" rx="8" fill="#29be8b" />
            </>
          )}
          {mode === 'trace' && (
            <>
              <path
                d="M48 58Q88 53 130 19Q171 54 212 58"
                stroke="#9ed7f3"
                strokeWidth="3"
                strokeDasharray="4 4"
              />
              {[48, 130, 212].map((x, i) => (
                <circle
                  key={x}
                  cx={x}
                  cy={i === 1 ? 19 : 58}
                  r="10"
                  fill={i === 0 ? '#ffcd6d' : '#28536c'}
                  stroke="#fff"
                />
              ))}
            </>
          )}
          {mode === 'pour' && (
            <>
              <path
                d="M89 14V66Q89 75 98 75H153Q163 75 163 66V14M164 25H176Q200 43 164 59"
                stroke="#ffefcd"
                strokeWidth="4"
              />
              <rect x="94" y="19" width="64" height="52" rx="4" className="demo-cocoa" fill="#bc6038" />
              <path d="M82 29H171" stroke="#fff2a5" strokeWidth="5" strokeLinecap="round" />
            </>
          )}
          {mode === 'keys' &&
            [0, 1, 2, 3, 4].map((i) => (
              <rect
                className={'demo-key d' + i}
                key={i}
                x={41 + 37 * i}
                y={9 + 3 * i}
                width="30"
                height={65 - 6 * i}
                rx="9"
                stroke="#d4ffff"
                fill="#3684a5"
              />
            ))}
          {mode === 'slalom' && (
            <>
              <path
                d="M65 77Q101 52 172 38L136 6"
                stroke="#d7f5ff"
                strokeWidth="6"
                strokeLinecap="round"
                opacity=".45"
              />
              {[48, 102, 142, 198].map((x, i) => (
                <path
                  key={i}
                  d={'M' + x + ' ' + (i > 1 ? 44 : 70) + 'v-29l16 6 -16 6'}
                  fill="#ed4255"
                  stroke="#ffdda2"
                  strokeWidth="2"
                />
              ))}
            </>
          )}
        </svg>
        {props &&
          [0, 1, 2].map((i) => {
            const Icon = mode === 'match' ? (i === 1 ? One : Two) : i === 1 ? Two : One
            return (
              <span key={i} className={'demo-slot slot' + i}>
                <Icon />
              </span>
            )
          })}
        {(slide || key) && (
          <>
            {slide && mode !== 'roll' && (
              <span className="demo-goal">
                <Two />
              </span>
            )}
            <span className="demo-carry">
              <One />
            </span>
          </>
        )}
        <i className="demo-touch">
          <Pointer />
        </i>
      </div>
      <span className="demo-label">{language() === 'en' ? label : games[id].tip}</span>
    </div>
  )
}
export function HowTo({ g }: { g: Game }) {
  const id = g.lesson!,
    a = games[id],
    w = wishFor(id),
    l = lessons[id],
    same = g.round?.id === id && !g.round.done,
    active = same && g.round!.t > 0
  const close = () => {
    g.lesson = null
    if (same && !active) closeGame(g)
    g.notify()
  }
  return (
    <section
      className="a-veil lesson-veil"
      role="dialog"
      aria-modal="true"
      aria-label={'How to play ' + a.title}
    >
      <div className={'lesson-card' + (g.reduced ? ' gentle' : '')} style={accent(w)}>
        <header>
          {portrait(hosts[a.host])}
          <div>
            <small>How to play · {a.host}</small>
            <h2>{a.title}</h2>
          </div>
          <button className="a-icon" aria-label="Close instructions" onClick={close}>
            <X />
          </button>
        </header>
        <div className="lesson-main">
          <div className="lesson-who">
            <small>{w.owner}’s wish</small>
            <Progress w={w} g={g} />
          </div>
          <p>{l.why}</p>
          <Example id={id} />
          <ol>
            {l.steps.map((s, i) => (
              <li key={s}>
                <b>{i + 1}</b>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <footer>
          <button className="a-prime" onClick={() => acceptLesson(g)}>
            <Play />
            {active ? 'Keep playing' : same ? 'Start playing' : 'Play this game'}
          </button>
          {g.santa.saved && (
            <button
              className="a-option"
              onClick={() => {
                closeGame(g)
                g.santa.resume()
              }}
            >
              Resume tour
            </button>
          )}
        </footer>
      </div>
    </section>
  )
}
export function WishList({ g }: { g: Game }) {
  const [current, show] = useState(wishes.findIndex((w) => parts(g.passport, w) < 4))
  const done = wishes.filter((w) => parts(g.passport, w) === 4).length
  return (
    <section className="wish-index">
      <h3>{done === 6 ? 'All six homes are glowing' : done + ' of 6 wishes granted'}</h3>
      <p>Each game lights a candle. Win all four in any order to light up a home.</p>
      {wishes.map((w, i) => {
        const open = i === current,
          complete = parts(g.passport, w) === 4
        return (
          <article key={w.owner} style={accent(w)}>
            <button className="wish-title" onClick={() => show(open ? -1 : i)} aria-expanded={open}>
              <span>
                <small>From {w.owner}</small>
                <b>{w.name}</b>
              </span>
              <Progress w={w} g={g} />
            </button>
            {open && (
              <div className="wish-contents">
                <p>{complete ? w.thanks : w.letter}</p>
                {w.tasks.map((id) => (
                  <button
                    key={id}
                    onClick={() => {
                      g.book = false
                      teach(g, id)
                    }}
                  >
                    {g.passport.data.wins[id] ? <Check /> : <Play />}
                    <span>{games[id].title}</span>
                  </button>
                ))}
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}
export function Gratitude({ r }: { r: Round }) {
  const { id, g } = r,
    w = wishFor(id),
    complete = parts(g.passport, w) === 4
  return (
    <section className="letter-thanks" style={accent(w)}>
      <div className="lesson-who">
        <small>{complete ? 'Home illuminated' : w.owner + '’s candles'}</small>
        <Progress w={w} g={g} />
      </div>
      <p>{complete ? w.thanks : lessons[id].thanks}</p>
      <i>With love, {w.owner}</i>
    </section>
  )
}
export function NeighbourChat({ g }: { g: Game }) {
  const key = g.chat!.local!,
    { n, complete, story, id } = errand(g, key)
  const [reply, respond] = useState(false)
  const again = g.passport.data.met[key] > 1
  const leave = () => {
    g.chat = null
    g.notify()
  }
  const done = !!g.passport.data.wins[n.job]
  const text = reply
    ? key in staff || key === 'moss' || key === 'ellis'
      ? n.reply
      : complete
        ? 'I’ll be watching for the fireworks. See you in the square!'
        : done
          ? story.letter
          : n.reply
    : key in staff
      ? again
        ? n.returning
        : n.hello
      : complete
        ? n.name === story.owner
          ? story.thanks
          : story.owner + ' asked me to thank you. Their window is glowing tonight!'
        : done
          ? n.name === story.owner
            ? lessons[n.job].thanks
            : 'I heard you helped ' + story.owner + '! ' + lessons[id].why
          : again
            ? n.returning
            : n.hello
  return (
    <section className="a-veil talk" role="dialog" aria-label={'Talk to ' + n.name}>
      <div className="a-note villager" style={accent(story)}>
        <header>
          {residentPortrait(g, key)}
          <div>
            <small>
              {n.where} · {friendship(g.passport.data.met[key])}
            </small>
            <h2>{n.name}</h2>
          </div>
          <button className="a-icon" onClick={leave} aria-label="End conversation">
            <X />
          </button>
        </header>
        <p aria-live="polite">{text}</p>
        {!reply && (
          <button
            className="a-option"
            onClick={() => {
              g.people.greet(g, key)
              respond(true)
            }}
          >
            <Heart />
            {key === 'moss' || key === 'ellis'
              ? n.action
              : complete
                ? 'Wave goodbye'
                : done
                  ? 'Read the wish'
                  : n.action}
          </button>
        )}
        {g.social.canPlay(g, key) && (
          <button
            className="a-option"
            onClick={() => {
              leave()
              g.social.act(g, key, true)
            }}
          >
            <Snowflake />
            Start a snowball rally
          </button>
        )}
        <button className="a-prime" onClick={() => teach(g, id)}>
          <Play />
          {complete ? 'Play again' : games[id].title}
        </button>
        <button className="a-option" onClick={leave}>
          {reply ? 'See you soon' : 'Keep exploring'}
        </button>
      </div>
    </section>
  )
}
export function contacts(g: Game, id: Task) {
  g.focus()
  const contacts = g.people.closeBy(g)
  g.chat = { id, hint: false, contacts }
  g.notify()
}
export function TalkList({ g }: { g: Game }) {
  const { contacts: people = [], id } = g.chat!
  const host = games[id].host
  const close = () => {
    g.chat = null
    g.notify()
  }
  return (
    <section
      className="a-veil talk"
      role="dialog"
      aria-modal="true"
      aria-label="Village conversations"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="a-note chat-list">
        <header>
          <MessageCircle />
          <div>
            <small>Christmas Kingdom</small>
            <h2>Who’s nearby?</h2>
          </div>
          <button className="a-icon" onClick={close} aria-label="Close conversations">
            <X />
          </button>
        </header>
        <div className="chat-scroll">
          {people.map((key) => (
            <button
              className="chat-row"
              key={key}
              aria-label={'Talk to ' + neighbours[key].name}
              onClick={() => {
                g.chat = null
                g.people.meet(g, key)
                g.notify()
              }}
            >
              {residentPortrait(g, key)}
              <span>
                <b>{neighbours[key].name}</b>
                <small>{neighbours[key].where}</small>
              </span>
              <MessageCircle />
            </button>
          ))}
          {[id, ...(host !== 'Santa' ? ['tree' as const] : [])].map((job) => (
            <button
              key={job}
              className="chat-row"
              aria-label={'Talk to ' + games[job].host}
              onClick={() => speak(g, job)}
            >
              {portrait(hosts[games[job].host])}
              <span>
                <b>{games[job].host}</b>
                <small>{games[job].title}</small>
              </span>
              <MessageCircle />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
export function Nearby({ g }: { g: Game }) {
  const pins = useRef<HTMLDivElement>(null),
    lock = useRef<number | null>(null)
  const [shown, set] = useState<Resident[]>([])
  useEffect(() => {
    let frame = 0,
      signature = ''
    const host = pins.current!,
      clear = () => {
        lock.current = null
      }
    function follow() {
      frame = requestAnimationFrame(follow)
      if (lock.current !== null) return
      const width = host.clientWidth,
        height = host.clientHeight
      const low = height <= 540 && width > height
      const occupied: { x: number; y: number; width: number; height: number }[] = []
      // Keep moving conversation markers beside the optional testing tab.
      const tab = g.testDrive.visible && g.people.markers.length
        ? host.closest('main')?.querySelector('.ptTrigger')?.getBoundingClientRect()
        : undefined
      const chosen: Resident[] = []
      for (const pin of g.people.markers) {
        const leading = chosen.length === 0,
          voice = g.social.speaker === pin.key
        const w = voice ? Math.min(width * 0.65, 227) : leading ? 127 : 46,
          h = voice ? 93 : 46
        let x = Math.min(width - w / 2 - 6, Math.max(w / 2 + 6, pin.x * width))
        const freePlay = g.free && g.visit.active
        const top =
          (freePlay ? (low ? 130 : 182) : low ? 65 : g.santa.saved || x > width - 135 ? 122 : 76) + h
        const bottom =
          height - (low ? (g.visit.active ? 139 : 81) : freePlay ? 238 : g.visit.active ? 160 : 132)
        const y = Math.max(top, Math.min(bottom, pin.y * height))
        if (tab && y + 8 > tab.top && y - h < tab.bottom + 8) {
          x = Math.min(width - w / 2 - 6, Math.max(x, tab.right + w / 2 + 7))
        }
        if (
          !leading &&
          occupied.some(
            (other) =>
              Math.abs(x - other.x) < (w + other.width) / 2 + 8 &&
              y - h < other.y + 10 &&
              other.y - other.height < y + 10,
          )
        )
          continue
        occupied.push({ x, y, width: w, height: h })
        chosen.push(pin.key)
        if (chosen.length === 3) break
      }
      const next = chosen.join(',')
      if (signature !== next) {
        signature = next
        set(chosen)
      }
      // The DOM is stable between frames. Move it without a React commit.
      for (let i = 0; i < occupied.length; i++) {
        const node = host.children[i] as HTMLElement | undefined
        if (!node) continue
        node.style.left = occupied[i].x + 'px'
        node.style.top = occupied[i].y + 'px'
        node.style.visibility = 'visible'
      }
    }
    window.addEventListener('blur', clear)
    frame = requestAnimationFrame(follow)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('blur', clear)
    }
  }, [g])
  const s = g.social
  return (
    <>
      <div ref={pins} className="chat-pins">
        {shown.map((who, i) => {
          const words = who === s.speaker ? s.phrase : ''
          const name = neighbours[who].name
          return (
            <button
              key={who}
              className={'talkpin' + (words ? ' speaking' : i ? ' compact' : '')}
              aria-label={'Talk to ' + name}
              onPointerDown={(e) => {
                if (e.isPrimary) {
                  lock.current = e.pointerId
                  e.currentTarget.setPointerCapture(e.pointerId)
                }
              }}
              onLostPointerCapture={(e) => {
                if (lock.current === e.pointerId) lock.current = null
              }}
              onPointerCancel={() => {
                lock.current = null
              }}
              onClick={() => g.people.meet(g, who)}
            >
              <span>
                <MessageCircle />
                {!i || words ? name : null}
              </span>
              {words && <small>{words}</small>}
            </button>
          )
        })}
      </div>
      {s.opponent && (
        <>
          {g.time - s.splat < 1.55 && <div key={s.splat} className="splat" />}
          <div className="rally">
            <small>
              {neighbours[s.opponent].name} · {s.volley} / 3
            </small>
            <button onClick={() => (s.waiting ? s.returnBall(g) : s.duck(g))}>
              <Snowflake />
              {s.waiting ? 'Throw back' : s.volley === 3 ? 'Won!' : 'Duck'}
            </button>
            <button
              aria-label="Leave snowball game"
              onClick={() => {
                s.hush()
                g.notify()
              }}
            >
              <X />
            </button>
          </div>
        </>
      )}
    </>
  )
}
export function MetList({ g }: { g: Game }) {
  const seen = Object.keys(g.passport.data.met).filter((key) => key in neighbours) as Resident[]
  return (
    <div className="local-list">
      <h3>Around the village</h3>
      <p>
        {seen.length} of {Object.keys(neighbours).length} met. Explore on foot and tap a name to say hello.
      </p>
      {seen.map((id) => (
        <div className="a-row" key={id}>
          {residentPortrait(g, id)}
          <span>
            <b>{neighbours[id].name}</b>
            <small>
              {friendship(g.passport.data.met[id])} · {neighbours[id].where}
            </small>
          </span>
        </div>
      ))}
    </div>
  )
}
