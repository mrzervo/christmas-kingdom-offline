import type { LocalTrack } from './soundtrack.ts'
import { design, type Personal } from './memories.ts'
import { tr, validLanguage, type Language } from './i18n.ts'
import { winterTitle } from './winterBox.ts'
export const themes = {
  winter: winterTitle,
  carol: 'Carol of the Bells',
  wish: 'We Wish You a Merry Christmas',
  silent: 'Silent Night',
}
export type Song = keyof typeof themes
type Decoration = Partial<
  Record<'stock' | 'wax' | 'emblem' | 'inkTone' | 'hand' | 'trim' | 'sealStamp', number>
>
import type { Design } from './memories.ts'
export type Wish = Personal & {
  decor?: Decoration
  envelope?: Design
  days?: number
  session?: never
  instrumental?: boolean
  level?: number
  to: string
  msg: string
  from: string
  song: Song
  recording?: boolean
  starsTrack?: boolean
  custom?: boolean
  mp3?: LocalTrack
  lang?: Language
}
// The globe plays the music box. The adventure opens with the orchestral carol.
export function blankCard(lang?: Language): Wish {
  return { to: '', msg: '', from: '', lang, song: 'carol', recording: false, paper: 'keepsake' }
}
export const body =
  'If I could wrap up a moment for you, it would be this one. Snow on your sleeves, something warm in your hands, and the whole village lighting up just because you’re here.\n\nMerry Christmas, with love.'
// Test and authored scenes may supply explicit values. The browser entry point
// always opens a generic greeting and never passes an address into the game.
export function parse(search: string): Wish {
  const p = new URLSearchParams(search),
    track = p.get('song'),
    loc = p.get('lang')
  return {
    ...(track === 'starsTrack'
      ? { recording: true, starsTrack: true }
      : track === 'recording'
        ? { recording: true }
        : {}),
    ...(p.has('paper') ? { paper: design(p.get('paper')) } : {}),
    ...(validLanguage(loc) ? { lang: loc } : {}),
    to: p.get('to') || '',
    from: p.get('from') || '',
    msg: p.get('msg') || '',
    song: track === 'silent' || track === 'wish' || track === 'winter' ? track : 'carol',
  }
}
export function letter(w: Wish, holiday = false) {
  if (w.lang && w.lang !== 'en') {
    const lang = w.lang,
      n = w.to.trim() || tr('friend', lang)
    const opening =
      holiday && w.to.trim()
        ? n + '，' + tr('Merry Christmas!', lang)
        : { zh: '亲爱的' + n + '，', ko: n + ' 님께', ja: n + 'さんへ' }[lang]
    return (
      opening +
      '\n\n' +
      (w.msg.trim() ? w.msg : tr('Winter letter', lang).replace('¶', '\n\n')) +
      (w.from.trim() ? '\n\n' + w.from : '')
    )
  }
  const greeting =
    holiday && w.to.trim()
      ? 'Merry Christmas, ' + w.to.trim() + '!'
      : 'Dear ' + (w.to.trim() || 'friend') + ','
  return greeting + '\n\n' + (w.msg.trim() ? w.msg : body) + (w.from.trim() ? '\n\n' + w.from : '')
}
export const clusters = (s: string) =>
  typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), (it) => it.segment)
    : Array.from(s)
