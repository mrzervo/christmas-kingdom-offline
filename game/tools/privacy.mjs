// Run from game/. Read files only and never echo suspect values.
import { readFileSync, lstatSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const home = fileURLToPath(new URL('..',import.meta.url))
const blockedName=/(^|\/)(?:\.env[^/]*|\.npmrc|\.vercel|\.netrc|secrets?|credentials?|server|api|deployment|uploads?|cards?|snapshots?|private|.*\.(?:pem|p12|pfx|key|map|sqlite|db|log|har|bak))($|\/)/i
const signatures = [
  /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/,
  /(?:gh[pousr]_|github_pat_|vercel_blob_rw_|xox[baprs]-|sk-[a-zA-Z]+-)[a-zA-Z0-9_-]{16,}/,
  /(?:AKIA|ASIA)[A-Z0-9]{16}/,
  /https?:\/\/[^/\s"'<>]{1,120}@/,
  /(?:password|passphrase|api[_-]?key|auth[_-]?token|client[_-]?secret)\s*[:=]\s*["'][^"']{5,}/i,
  /(?:#v[12]\.|Bearer\s+)[a-zA-Z0-9_.-]{18,}/i,
  /(?:prj_|team_)[a-zA-Z0-9]{16,}/,
]
const hosted = [/\/api\/(?:visits|office|publish|card|send)\b/,/(?:BLOB|CRON|STUDIO|VERCEL|VITE)_[A-Z_]{3,}/,/\b(?:Vercel|VisitChoice|TrafficPanel|Creator|SendLink|Receive|Playtest|Office|Dispatch)\.(?:tsx|ts|js|jsx)\b/]
const issues = []
let count = 0
function scan(file) {
  const p=resolve(home,file)
  if (!p.startsWith(home)||blockedName.test(file)||lstatSync(p).isSymbolicLink()) {issues.push(file);return}
  const data=readFileSync(p,'utf8')
  const content=file.endsWith('.html')?data.split('<template id="credits">')[0].replaceAll(/data:[^;, ]{1,72};base64,[a-zA-Z0-9+/=]+/g,''):data
  const rules=file==='tools/privacy.mjs'?signatures:[...signatures,...hosted]
  if (rules.some(rule=>rule.test(content))) issues.push(file)
  count++
}
for(const file of ['package.json','package-lock.json','index.html','vite.config.ts','tsconfig.json'])scan(file)
for(const dir of ['src','tools']){
  for(const name of readdirSync(resolve(home,dir))){
    const path=dir+'/'+name
    if(dir==='src' && ['reels','painted','globe.webp'].includes(name))continue
    if(!/\.(tsx?|js|mjs|css|json)$/.test(path)){issues.push(path);continue}
    scan(path)
  }
}
if(process.argv.includes('--built'))scan('portable/Christmas_Kingdom_Offline.html')
if(issues.length){console.error('Review these paths before publishing',issues);process.exitCode=1}
else console.log('Checked',count,'game files for sensitive markers. Review changes and media manually too.')
