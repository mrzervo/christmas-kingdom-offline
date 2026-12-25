import { useState } from 'react'
import { Snowflake } from 'lucide-react'
import type { Game } from './game.ts'
import { chooseMotion, motionAPI, motionPreference } from './snowMotion.ts'
import { include, tr } from './i18n.ts'

include('Enable shake', '开启摇雪', '振って雪を降らす', '흔들기 켜기')
include('Tap for snow', '轻触下雪', 'タップで雪', '터치하여 눈 내리기')
include('Turn off Reduced motion to use phone shake.', '请先关闭减少动态效果。', '視差効果の軽減をオフにしてください。', '동작 줄이기를 끄고 사용하세요.')
include('Allow motion when asked. A gentle shake lifts snow. A firmer shake keeps it falling longer.',
  '请允许访问运动传感器。轻摇扬起雪花，用力摇动可让雪下得更久。',
  'モーションへのアクセスを許可してください。軽く振ると雪が舞い、強く振ると長く降ります。',
  '동작 접근을 허용하세요. 살짝 흔들면 눈이 흩날리고 세게 흔들면 더 오래 내려요.')
include('Motion unavailable. Use Map → Shake snow.', '无法使用运动感应。请选择地图 → 摇出雪花。', 'モーションが使えません。マップの「雪を降らす」を選んでください。', '동작을 사용할 수 없습니다. 지도에서 눈 흔들기를 선택하세요.')

export function MotionSwitch({g, compact=false}: {g:Game;compact?:boolean}) {
  const [error,setError] = useState(false)
  const [busy,setBusy] = useState(false)
  const device = motionAPI()
  const active = g.kingdom.motion
  async function change() {
    if (busy) return
    setBusy(true)
    const ok = await chooseMotion(g,!active)
    setError(!ok)
    setBusy(false)
  }
  if (compact) {
    if (!device?.requestPermission || active || g.reduced || motionPreference()==='off') return null
    if (error && g.ready !== 1) return null
    return <button className="snowPermission" type="button" disabled={busy}
      onClick={error ? ()=>g.kingdom.shake() : change}>
      <Snowflake aria-hidden="true"/>{tr(error?'Tap for snow':'Enable shake')}
    </button>
  }
  return <>
    {device && <label className="switch">
      <input type="checkbox" checked={active && !g.reduced} disabled={busy || g.reduced} onChange={change} />
      Shake phone to stir snow
    </label>}
    <p className="help" role="status">{tr(g.reduced ? 'Turn off Reduced motion to use phone shake.'
      : error || !device ? 'Motion unavailable. Use Map → Shake snow.'
      : 'Allow motion when asked. A gentle shake lifts snow. A firmer shake keeps it falling longer.')}</p>
  </>
}
