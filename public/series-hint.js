// B2394: who comes to a region that has a story (series-rules.js) hears of it once, quietly: by ferry, boat or plane, a while after their feet
// or wheels are on its ground. Nothing is said to somebody who has begun it or is busy with something else.
import {series,inArea} from './series-rules.js'
import {toast} from './hud.js'
import {mine} from './perks.js'
import {running} from './mission.js'
import {G,p,w,net,ui,down,onFrame,testApi,seldom} from './game.js'
import {loading} from './loading.js'

const KEY='touks-series-told',WAIT=6000
let told=[],at=0,who=''
try{told=JSON.parse(localStorage.getItem(KEY))||[]}catch{}
if(!Array.isArray(told))told=[]
const keep=id=>{told.push(id);try{localStorage.setItem(KEY,JSON.stringify(told))}catch{}}
const settled=()=>p.room==='city'&&!w.game&&!ui.modal&&!loading()&&!down()&&!running()&&!p.swimming&&!p.glide&&!G.heli&&!G.boat&&!G.wheel&&!p.bus&&!(p.stars>0)&&Math.abs(p.speed||0)<20
onFrame(493.88,()=>{
  let id='';for(const k in series)if(series[k].missions.length&&!told.includes(k)&&inArea(series[k],p.x,p.z))id=k
  const t=performance.now()
  if(!id||id!==who||!settled()||!net.online){who=id;at=t;return seldom}
  if(t-at<WAIT)return seldom
  keep(id);who='';const s=series[id]
  if(!s.missions.some(m=>mine.book.done[m]||mine.book.kept[m]!==undefined))toast(s.hint)
  return seldom
})
testApi({seriesTold:()=>[...told]})
