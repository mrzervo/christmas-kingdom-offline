import { createRoot } from 'react-dom/client'
import { PerspectiveCamera } from 'three'
import { registerStories } from './localStory.ts'
import { activate, getLanguage } from './i18n.ts'
import { blankCard } from './url.ts'
import { Game } from './game.ts'
import UI from './UI.tsx'
import '@fontsource/great-vibes/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/latin-700.css'
import './style.css'
import './guide.css'
import './santa.css'
import './kingdom.css'
import './adventure.css'
import './eveStories.css'
import './within.css'
import './stars.css'
import './treasures.css'
import './north.css'
import './winterWelcome.css'

const root = createRoot(document.getElementById('root')!)
const g = new Game('')
g.received = true
g.genericGreeting = true
g.testDrive.visible = false
g.wish = blankCard(getLanguage())
g.recordingRequested = !!g.wish.recording
activate(g.wish.lang!)
registerStories()
g.showLessons = true
g.recordingSrc = import.meta.env.KINGDOM_FIRST
g.starsSource = import.meta.env.KINGDOM_SECOND
g.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
g.quality = innerWidth > 760 ? 2 : 1
try {
  const gl = document.createElement('canvas').getContext('webgl2')
  g.webgl = !!gl
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
} catch {
  g.webgl = false
}
const camera = new PerspectiveCamera(65, innerWidth / innerHeight, 0.035, 230)
g.ready = 0.08
root.render(<UI g={g} c={camera} />)
function dispose() {
  root.unmount()
  g.audio.dispose()
}
if (import.meta.hot) import.meta.hot.dispose(dispose)
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) dispose()
})
