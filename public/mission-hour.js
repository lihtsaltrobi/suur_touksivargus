// B2014: the hour of a mission. A mission or a step may say hour: 2.5 (half past two at night): on the screens of those who
// are in it the light, the lamps and the sky go by that hour, and the day runs there and back like a fast film. The city's own
// clock, its timetables and everybody else's screen stay as they are. B2111: `sky` of either does the same for the weather (a kind of
// weather-station-rules.js weathers).
import {ownSky} from './weather-rules.js'
import {G,w,p,onFrame,testApi} from './game.js'
import {now,def,inside} from './mission.js'
let at=null
export const hourOf=(d,i)=>d?.steps[i]?.hour??d?.hour??null
export const skyOf=(d,i)=>d?.steps[i]?.sky??d?.sky??null // B2394: as the hour, of the whole mission too
onFrame(311.5,dt=>{ // after main.js 310 has read the clock
  const real=G.clock=G.minutes,on=inside()&&!w.game,h=on?hourOf(def(),now.view.step):null
  ownSky.kind=on&&p.room==='city'?skyOf(def(),now.view.step):null
  if(h===null&&at===null)return
  const to=h===null?real:h*60
  if(at===null)at=real
  const left=(to-at+1440)%1440
  if(left>1430||left<=.6||p.room!=='city'||G.filming&&left>3)at=to
  else at=(at+Math.min(left,dt*Math.max(40,left*.7)))%1440
  G.minutes=at
  if(h===null&&at===to)at=null
})
testApi({missionHour:{get at(){return at}}})
