// Decode static data in the distributed player without running its scripts.
// Never load personal files or pull artwork from an external host.
import { readFileSync, writeFileSync, mkdirSync, existsSync, lstatSync } from 'node:fs'
import { dirname } from 'node:path'
import { createHash } from 'node:crypto'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const entries = Object.entries(JSON.parse(readFileSync('tools/assets.json', 'utf8')))
const available = new Map()
for (const name of ['village-1.js', 'village-2.js', 'village-3.js', 'Christmas_Kingdom_Offline.html']) {
  const input = readFileSync('../' + name, 'utf8')
  for (const [, encoded] of input.matchAll(/data:(?:image\/webp|audio\/mpeg);base64,([A-Za-z0-9+/=]+)/g)) {
    const bytes = Buffer.from(encoded, 'base64')
    available.set(sha(bytes), bytes)
  }
}
if (entries.length !== 338) throw Error('Incomplete game asset list')
let wrote = 0
for (const [path, hash] of entries) {
  if (!/^(src\/((painted|reels)\/)?[\w-]+\.webp|public\/carols\/(town|stars-instrumental)\.mp3)$/.test(path))
    throw Error('Unexpected media path')
  let base = ''
  for (const segment of path.split('/').slice(0, -1)) {
    base += segment + '/'
    if (existsSync(base.slice(0, -1)) && lstatSync(base.slice(0, -1)).isSymbolicLink())
      throw Error('Symlink in asset path')
  }
  const data = available.get(hash)
  if (!data) throw Error('Missing or changed original asset ' + path)
  if (existsSync(path)) {
    if (!lstatSync(path).isFile()) throw Error('Expected a regular file')
    if (sha(readFileSync(path)) !== hash) console.warn('Keeping edited asset', path)
    continue
  }
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, data, { flag: 'wx' })
  wrote++
}
console.log('Matched', entries.length, 'game assets. Extracted', wrote)
