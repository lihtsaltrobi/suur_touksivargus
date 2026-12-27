// B1190: the player who drives a motor vehicle over a stop line at red, with police within 40 m who see it, gets the
// speeding star (signals-rules.js redTicket, as speeding.js). The lights are the shared ones of signals.js.
import {G,onFrame,testApi,p,w,town,net,deed,seldom} from './game.js'
import {vehicles} from './motion.js'
import {crimes} from './chase.js'
import {tell} from './wanted.js' // B1628: the server keeps the level too
import {witnessed} from './police.js'
import {watchers} from './police-play.js'
import {toast} from './hud.js'
import {crossed,redTicket,SEEN} from './signals-rules.js'
import {stateAt} from './signals.js'
import {minutesAt} from './jams.js'
import {weekday} from './piro-rules.js'
import {weekendDay} from './throng-rules.js'

let prev=null,last=-Infinity
// Stand-in police for the check (test hook officerAt), on top of the real watchers.
const extra=[]
// The last red light crossed by the player, and the last ticket, for the check.
export const red={crossed:null,ticket:null,count:0}
// B1953: what the lights of an arm show now ('red', 'amber', 'green'), '' at night while they flash.
export function shown(s,arm){
  const st=stateAt(s,net.now()/1000,arm.phase,minutesAt,weekendDay(weekday(net.now(),net.epoch)))
  return s.plan?.mode==='flash'?'':st.state
}
const motor=()=>p.room==='city'&&!w.game&&vehicles[p.ride]?.speed>20
export function look(a,b,time){
  const weekend=weekendDay(weekday(net.now(),net.epoch))
  for(const t of town.tiles.values())for(const s of t.signals||[]){
    if(Math.abs(s.x-b.x)>60||Math.abs(s.z-b.z)>60)continue
    for(const arm of s.arms){
      if(!arm.line||!crossed(a,b,arm.line))continue
      const state=stateAt(s,time,arm.phase,minutesAt,weekend).state
      red.crossed={x:s.x,z:s.z,name:s.name,phase:arm.phase,state,at:G.elapsed}
      if(state!=='red')continue
      const near=[...watchers(),...extra].filter(q=>Math.hypot(q.x-b.x,q.z-b.z)<=SEEN)
      const tk=redTicket({wanted:w.wanted,crime:w.crime,last},state,G.elapsed,near.length>0&&witnessed(p,near,G.walls,SEEN))
      if(!tk)continue
      last=tk.last;w.wanted=tk.wanted;w.crime=tk.crime;red.ticket={...tk};red.count++;tell(crimes.redLight,'ticket') // B1628
      deed('crime',{crime:crimes.redLight})
      toast('Politsei nägi punase tule eiramist')
    }
  }
}
// After the traffic has moved (town.update is 100).
onFrame(108,()=>{
  if(!motor()){prev=null;return seldom} // another ride or room wakes it
  const cur={x:p.x,z:p.z}
  // A warp is no drive through.
  if(prev&&Math.hypot(cur.x-prev.x,cur.z-prev.z)<15)look(prev,cur,net.now()/1000)
  prev=cur
},{turn:true})
testApi({signalsPlay:{red,officerAt(x,z){extra.length=0;if(x!=null)extra.push({x,y:p.y,z})},look}})
