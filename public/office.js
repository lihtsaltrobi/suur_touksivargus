// B910: the stairwell of Toompuiestee 35. E at the main door or at the TREPIKODA door (street
// level or 3rd floor) lists the floors: Lokilind on street level, Industry62 on the 3rd floor,
// the flat's door and the street. Numbers are in office-rules.js, the art in office-art.js.
import {local} from './city.js'
import {door,stair,level,upstairs,stops,roofDoor} from './office-rules.js'
import {G,onPrompt,ask,testApi,p,w,ui,net,town,floor,distance} from './game.js'
import {releaseMouse} from './input.js'
import * as sound from './sound.js'

const entry=local(door.u-2.2,door.v),landing=local(stair.u,stair.v)
// B1510: the roof's height (office-lot.js), 0 until tile 0,0 is built; standing up there counts as the roof.
const roofTop=()=>town.current(0,0)?.officeTop||0,hatch=local(roofDoor.u,roofDoor.v)
const here=()=>upstairs(p.y)?3:p.y<1?0:roofTop()&&p.y>roofTop()-1?4:-1
export function go(to){
  const a=local(to.u,to.v),b=local(to.u+to.face[0],to.v+to.face[1])
  w.warp(a.x,a.z,Math.atan2(a.x-b.x,a.z-b.z))
  p.y=to.y||floor(a.x,a.z)+.05;G.vy=0;net.update();sound.blip()
}
function panel(){
  releaseMouse()
  const at=here()
  ui.choose('Toompuiestee 35 · trepikoda',at===3?'Industry62 kontor, 3. korrus. Kuhu lähed?':at===4?'Katusel. Kuhu lähed?':'Kuhu lähed?',
    stops(roofTop()).map(([label,to])=>[label,()=>{if(!w.game&&!p.ride&&!p.carry&&!p.seat)go(to)}]))
}
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.carry&&!p.seat
// After the salon chair (140), before the plugin doors (160) so the flat door next door still wins there.
onPrompt(145,()=>{
  if(!free())return false
  const at=here()
  if(at>=0&&at<4&&distance(landing)<1.8)return ask('E',at===3?'Trepikoda · 3. korrus':'Trepikoda · vali korrus',panel)
  if(at===0&&distance(entry)<1.6)return ask('E','Toompuiestee 35 · trepikoda',panel)
  if(at===4&&distance(hatch)<1.6)return ask('E','Trepikoda · alla',panel)
})
testApi({office:{go,stops,roofTop,hatch,landing,entry,level,set pitch(v){G.pitch=v}}})
