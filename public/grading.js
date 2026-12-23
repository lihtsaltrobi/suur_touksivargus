// B1305: a moderate colour grade over the view (grading-rules.js): the saturation and contrast go into the game
// canvas's CSS filter, after the sharpening (sharpen.js, B1317) and the exposure's brightness (exposure.js), and the tint is the #grade layer over the
// canvas in soft light, under the vignette and the HUD. Graded only in the city; the HUD is untouched.
import {grade,filter,ease} from './grading-rules.js'
import {filter as bright} from './exposure-rules.js'
import {exposed} from './exposure.js'
import {sharpening} from './sharpen.js'
import {daylightAt} from './clock.js'
import {onFrame,testApi,G,p,w,stats,canvas} from './game.js'

const layer=typeof document!=='undefined'?document.getElementById('grade'):null
const v={want:null,now:null,filter:'',tint:''}
onFrame(523,dt=>{
  if(!canvas)return
  v.want=grade({day:w.game?1:daylightAt(G.minutes),health:stats?.health??100,inside:!!p.room&&p.room!=='city'||G.indoor?.where==='room'})
  v.now=ease(v.now,v.want,dt)
  const f=[sharpening.filter,bright(exposed.shown),filter(v.now)].concat(G.slowLook||[]).filter(Boolean).join(' ') // B1317: sharpened first; B1171: slowmo.js last
  if(f!==v.filter){v.filter=f;canvas.style.filter=f}
  const t=v.now.tint?`rgb(${v.now.tint.rgb.map(Math.round).join(' ')} / ${v.now.tint.alpha.toFixed(3)})`:''
  if(layer&&t!==v.tint){v.tint=t;layer.style.background=t;layer.hidden=!t}
})
testApi({grading:v})
