import { dictionary } from './lexicon.ts'
export const languages = { en: 'English', zh: '简体中文', ja: '日本語', ko: '한국어' }
export type Language = keyof typeof languages
export const validLanguage = (s?: string | null): s is Language => !!s && Object.hasOwn(languages, s)
export function getLanguage() {
  try {
    const id = localStorage.getItem('kingdom.language')
    if (validLanguage(id)) return id
  } catch {}
  return 'en' as const
}
let active: Language = 'en'
export const language = () => active
export function activate(id: Language, save = false) {
  active = id
  if (typeof document !== 'undefined') document.documentElement.lang = id === 'zh' ? 'zh-Hans' : id
  if (save)
    try {
      localStorage.setItem('kingdom.language', id)
    } catch {}
}
const catalogs = {
  zh: new Map<string, string>(),
  ja: new Map<string, string>(),
  ko: new Map<string, string>(),
}
export function include(key: string, zh: string, ja: string, ko: string) {
  catalogs.zh.set(key, zh)
  catalogs.ja.set(key, ja)
  catalogs.ko.set(key, ko)
}
for (const row of dictionary.trim().split('\n')) {
  if (!row.trim()) continue
  const [key, ...t] = row.trim().split('|')
  if (t.length !== 3 || t.some((x) => !x)) throw Error('Invalid language row ' + key)
  include(key, t[0], t[1], t[2])
}
export function tr(text: string, lang = active): string {
  if (lang === 'en' || !text || !/[a-z]/i.test(text)) return text
  const key = text.trim()
  const cat = catalogs[lang]
  const render = (word: string) => text.replace(key, () => word)
  const word = cat.get(key)
  if (word) return render(word)
  const greeting = /^There you are, (.+)!$/u.exec(key)
  if (greeting)
    return render(
      lang === 'ja'
        ? greeting[1] + '、来たね！'
        : lang === 'ko'
          ? greeting[1] + ', 왔구나!'
          : '你来啦，' + greeting[1] + '！',
    )
  const stop = /^Stop (\d+) of (\d+)$/.exec(key)
  if (stop)
    return render(
      (lang === 'zh' ? '站点' : lang === 'ja' ? 'スポット' : '정거장') + ' ' + stop[1] + ' / ' + stop[2],
    )
  if (key.startsWith('How to play ')) return render(tr('How to play', lang) + ' · ' + tr(key.slice(12), lang))
  if (key.startsWith('Flying with '))
    return render(tr('Reindeer flight', lang) + ' · ' + tr(key.slice(12), lang))
  if (key.includes(' · '))
    return render(
      key
        .split(' · ')
        .map((w) => tr(w, lang))
        .join(' · '),
    )
  if (key.includes(' — '))
    return render(
      key
        .split(' — ')
        .map((w) => tr(w, lang))
        .join(' — '),
    )
  const tagged =
    /^(Talk to|Meet|Find|Enter|Collect|Play|Visit|A passage to|Sealed for|A tiny painted|Lead the way,) (.+)$/u.exec(
      key,
    )
  if (tagged) return render(tr(tagged[1], lang) + ' ' + tr(tagged[2], lang))
  const quantified = /^([★✦✓] |\d+ (?:\/ \d+ )?)(.+)$/.exec(key)
  if (quantified) return render(quantified[1] + tr(quantified[2], lang))
  const last = /^(.+?) (\d+(?:\s*\/\s*\d+)?|[✓★]|\d+ m)$/.exec(key)
  if (last) return render(tr(last[1], lang) + ' ' + last[2])
  if (key.endsWith(' Cottage')) return render(key.slice(0, -8) + ' ' + tr('Cottage', lang))
  if (key.endsWith(' lit')) return render(tr(key.slice(0, -4), lang) + ' ' + tr('lit', lang))
  return text
}
// Translate only presentation strings on native elements. React retains
// ownership of DOM nodes, form values, event handlers and reconciliation.
export function localProps(type: unknown, props: any) {
  if (active === 'en' || typeof type !== 'string' || !props || props.translate === 'no' || type === 'bdi')
    return props
  const next = { ...props }
  const child = (v: unknown) => (typeof v === 'string' ? tr(v) : v)
  if ('children' in props)
    next.children = Array.isArray(props.children) ? props.children.map(child) : child(props.children)
  for (const k of ['title', 'aria-label', 'placeholder', 'alt'])
    if (typeof props[k] === 'string') next[k] = tr(props[k])
  return next
}
