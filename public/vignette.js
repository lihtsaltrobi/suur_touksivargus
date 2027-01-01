// B1313: the vignette layer follows the light and the speed (vignette-rules.js), easing over about a second, and
// is written to the page only when it changes.
import {strength} from './vignette-rules.js'
import {daylightAt} from './clock.js'
import {onFrame,testApi,G,p} from './game.js'
import {finishing} from './finish-rules.js'

const layer=typeof document!=='undefined'?document.getElementById('vignette'):null
export const v={now:NaN,shown:NaN}
onFrame(520,dt=>{
  if(!layer)return
  const want=strength({day:p.room==='city'&&G.indoor?.where!=='room'?daylightAt(G.minutes):1,speed:p.speed,ride:!!p.ride})
  v.now=Number.isFinite(v.now)?v.now+(want-v.now)*(1-Math.exp(-Math.max(0,dt))):want
  if(finishing()){if(!layer.hidden)layer.hidden=true;return} // B2431
  if(!(Math.abs(v.now-v.shown)<.004)){v.shown=v.now;layer.style.setProperty('--vignette',v.now.toFixed(3))}
},{turn:true})
testApi({vignette:v})
