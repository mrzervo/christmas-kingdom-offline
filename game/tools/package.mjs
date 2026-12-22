import { interfaceArt } from './interfaceArt.ts'
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
// Inline the I/O-free ES module and the local font, artwork and style assets.
// The same document can be opened on a drive or served from any static host.
const offline = process.argv.includes('--offline')
const output = offline ? 'dist-player' : 'dist'
const score = name => 'data:audio/mpeg;base64,' + readFileSync('public/carols/' + name + '.mp3').toString('base64')
const load = (p) => readFileSync(p, 'utf8')
let page = load(join(output, 'index.html')).replace('</title>', '</title><meta name="snow-wish" content="">')
const inline = (src) => load(join(output, src))
// The hosted game downloads art and audio on demand. Only the portable
// edition should carry all of these resources inside the initial script.
function standalone(src) {
  const resources = new Set()
  const source = inline(src)
  const media = new Set(source.match(/data:image\/webp;base64,[\w+/=]+/g))
  for (const dir of ['src/reels', 'src/painted']) {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (interfaceArt(path) && !media.has('data:image/webp;base64,' + readFileSync(path).toString('base64'))) {
        throw Error('Missing bundled artwork ' + path)
      }
    }
  }
  const program = source.replace(
    /new URL\("([\w.-]+\.(webp|mp3))",import\.meta\.url\)\.href/g,
    (_, filename, extension) => {
      resources.add(filename)
      const mime = extension === 'mp3' ? 'audio/mpeg' : 'image/webp'
      const data = readFileSync(join(output, 'assets', filename)).toString('base64')
      return JSON.stringify('data:' + mime + ';base64,' + data)
    },
  ).replaceAll('__NORTH_SCORE_A__', score('town')).replaceAll('__NORTH_SCORE_B__', score('stars-instrumental'))
  if (
    resources.size < 190 ||
    program.split('data:audio/mpeg;base64,').length !== 3 ||
    /\.(webp|mp3)",import\.meta\.url/.test(program)
  )
    throw Error('Incomplete bundle. Resources ' + resources.size + ', tracks ' + (program.split('data:audio/mpeg;base64,').length - 1))
  return program
}
page = page.replace(
  /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
  (_, src) =>
    '<script type="module" id="snow-program">' +
    standalone(src).replace(/<\/script/gi, '<\\/script') +
    '</script>',
)
page = page.replace(
  /<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/,
  (_, src) => '<style id="snow-style">' + inline(src) + '</style>',
)
if (
  /(?:src|href)="\.\/assets/.test(page) ||
  !page.includes('data:image/webp') ||
  !page.includes('data:font/')
)
  throw Error('An asset was not inlined')
const pkg = JSON.parse(load('package-lock.json')),
  notices = []
for (const [name, p] of Object.entries(pkg.packages)) {
  if (!name || p.dev) continue
  const path = [
    'LICENSE',
    'LICENSE.md',
    'LICENSE.txt',
    'LICENSE-MIT',
    'OFL.txt',
    'license',
    'license.md',
    'LICENSE-MIT.txt',
  ]
    .map((x) => join(name, x))
    .find(existsSync)
  notices.push(
    name.replace('node_modules/', '') +
      ' ' +
      p.version +
      ' — ' +
      p.license +
      '\n' +
      (path ? load(path) : p.resolved),
  )
}
notices.push('The original studio carols were composed for Christmas Kingdom. Instrument sounds use TimGM6mb by Tim Brechbill rendered with FluidSynth. The soundfont is not included. Wordless choir parts use synthesized formants.')
const text = notices.join('\n\n')
writeFileSync(join(output, 'NOTICE.txt'), text)
page = page.replace(
  /<\/body>(?=\s*<\/html>\s*$)/,
  () =>
    '<template id="credits">' + text.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</template></body>',
)
// Test the script after interpolation so even a stray HTML token fails the build.
const js = page.match(/<script type="module" id="snow-program">([\s\S]*?)<\/script>/)?.[1]
if (!js || page.indexOf('<template id="credits">') < page.indexOf('</script>')) {
  throw Error('Invalid standalone template')
}
execFileSync(process.execPath, ['--input-type=module', '--check'], { input: js, maxBuffer: 42000000 })
if (offline) {
  const policy = "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src data: blob:; worker-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'"
  page = page.replace('<meta name="snow-wish" content="">', '')
    .replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">')
  mkdirSync('portable', { recursive: true })
  writeFileSync('portable/Christmas_Kingdom_Offline.html', page)
  console.log('Self-contained offline player', Buffer.byteLength(page), 'bytes')
  process.exit(0)
}
