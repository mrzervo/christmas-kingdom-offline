import { tr, include } from './i18n.ts'
import { games, ids } from './activities.ts'
import { lessons, wishFor } from './wishes.ts'
import { residents } from './neighbours.ts'
// Tie the short versions to the same translated instructions as the full lesson.
// The engine still uses the same game IDs, targets, timings and native event handlers.
const variants = ['zh', 'ja', 'ko'] as const
function useCopy(key: string, translate: (id: (typeof variants)[number]) => string) {
  if (!key) return
  include(key, translate('zh'), translate('ja'), translate('ko'))
}
export function registerStories() {
  for (const id of ids) {
    const a = games[id],
      l = lessons[id]
    useCopy(a.welcome, (lang) => tr(l.why, lang))
    useCopy(a.lesson, (lang) => l.steps.map((s) => tr(s, lang)).join(' '))
    useCopy(l.thanks, (lang) => tr('Lovely work!', lang) + ' ' + tr('Home candle lit', lang))
    if (tr(a.stamp, 'zh') === a.stamp) useCopy(a.stamp, (lang) => tr(a.title, lang) + ' ✓')
  }
  for (const n of Object.values(residents)) {
    useCopy(n.returning, (lang) => tr('Welcome back!', lang) + ' ' + tr(n.hello, lang))
    if (tr(n.where, 'ja') === n.where) useCopy(n.where, (lang) => tr(games[n.job].title, lang))
  }
  for (const id of ids) {
    const story = wishFor(id)
    useCopy(story.owner + ' asked me to thank you. Their window is glowing tonight!', (lang) =>
      tr(story.thanks, lang),
    )
    useCopy(
      'I heard you helped ' + story.owner + '! ' + lessons[id].why,
      (lang) => tr('Lovely work!', lang) + ' ' + tr(lessons[id].why, lang),
    )
  }
}
