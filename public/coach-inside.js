// B1408: the inside of the coach you ride. It takes the place of the shell while the camera is in the cabin, tells the
// next stop on its screens, and its machine pours free coffee: walk to the counter half way along, look at it, E.
import {G,onFrame,onPrompt,ask,testApi,w,p,town,stats,seldom} from './game.js'
import {furnish,paintScreen,spout} from './coach-cabin.js'
import {until} from './coach-rules.js'
import {upcoming,at} from './busride-rules.js'
import {daylightAt,citySpan as span,cityTime} from './clock.js'
import {dispose} from './art.js'
import {give} from './snack.js'
import {toast} from './hud.js'
import * as sound from './sound.js'

export const brew=3.2 // seconds for a cup
let room=null,pouring=null,built=0
const riding=()=>G.passenger?.kind===8&&!w.game?G.passenger:null
function leave(){if(room){room.shell.visible=true;dispose(room.made.g);room=null}pouring=null}
function tell(v){
  const now=town.transit.clock(),last=v.r.stops.length-1,s=until(v.r,v.dep,last,now),here=at(v)>=0
  room.made.tell({next:v.r.names[here?at(v):upcoming(v)]||v.r.to,wait:here,end:v.r.to+' '+span(s),arrive:'kohal '+cityTime(now+s),share:Math.round(v.d/v.r.length*200)/200,clock:cityTime(now)})
}
// After the cameras of the seat (505) and the aisle (506), which say whether you look from inside.
onFrame(507,dt=>{
  const v=riding()
  if(room&&room.v!==v)leave()
  if(!v)return seldom // getting in wakes it
  if(!room){
    if(!G.cabin)return
    const t=performance.now(),body=v.parts[0]
    room={v,shell:body.userData.shell,made:furnish(body,v.r.ref,paintScreen),told:0};built=performance.now()-t
  }
  room.shell.visible=!G.cabin;room.made.g.visible=!!G.cabin
  room.made.day(daylightAt(G.minutes))
  if((room.told-=dt)<=0){room.told=.5;tell(v)}
  if(!pouring)return
  pouring.t+=dt;room.made.pour(Math.max(0,Math.min(1,(pouring.t-.5)/(brew-.8))),pouring.t)
  if(pouring.t<brew)return
  pouring=null;room.made.pour(null)
  if(!atBar())return toast('Kohv jäi masinasse')
  give('buss:kohv');toast('Kohv käes · F lonks')
})
// Standing by the machine and turned to it (the counter is on the right).
export const reach=(s,o=spout)=>!!s&&Math.abs(s.z-o.z+.4)<.85&&-Math.sin(s.a)>.35
const atBar=()=>riding()&&reach(p.stand)
// Before "sit" (49), as there are seats across the aisle.
onPrompt(47,()=>{
  if(!room||!atBar()||p.carry)return
  if(!pouring&&stats.snack)return
  if(pouring)ask('E','Kohv jookseb…',()=>{})
  else ask('E','Võta kohv · tasuta',()=>{pouring={t:0};sound.pour(brew)})
  // Straight away, without the menu of the ride (actions.js).
  return G.action.sole=true
})
testApi({coachbar:{
  get room(){return room&&{triangles:room.made.size(),built,inside:room.made.g.visible,shell:room.shell.visible}},
  get pouring(){return pouring?.t??null},spout
}})
