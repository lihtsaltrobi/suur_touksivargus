// B1695: a traffic stop. A patrol car with a radar (speed-checks-rules.js hasRadar) that saw the player speed (speeding.js)
// leaves the traffic, follows with its blue lights on and signals to stop. The player who stops and stays by the vehicle
// gets an officer at the window and a fine the server takes (fines.js), and no star; one who does not is chased as ever
// (police-play.js). The steps are in the rules (next); the car and the officer are police-play.js's roadside: told to the
// players near like those of a chase, and going home like them, so neither stays behind.
import {sign,dispose} from './art.js'
import {faceToward,headingTo} from './facing.js'
import {stepNpc} from './npc-motion.js'
import {hulls} from './thing-rules.js'
import {crimes} from './chase.js'
import {approach} from './police.js'
import {driver} from './callout.js'
import {flash} from './patrol.js'
import {tell} from './wanted.js'
import {roadside,pullOver,stepOutAt,endRoadside,chaseFromRoadside} from './police-play.js'
import {begin,next,judge,behind,ahead,followPace,FOLLOW,words} from './speed-checks-rules.js'
import {fines,bindNet} from './fines.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,w,net,stats,town,distance,floor,down,deed,ask,onFrame,onPrompt,onSetup,testApi,seldom} from './game.js'
import {strictBy} from './fame-effects.js' // B2119
import {repute} from './repute.js'

const WALK=1.7,OUT=11,WAITED=9,ANYWHERE=45,PASS=8,FORGET=8
let stop=null,said=null,ended=null,nextStop=0
const blocks=[] // the officer, for the traffic to wait for
export const stopping=()=>!!stop
export const signalled=()=>!!stop?.s // the blue lights are on behind the player
export const mayStop=()=>!stop&&G.elapsed>=nextStop&&!(w.wanted>0)&&!p.chill&&p.room==='city'&&!w.game&&!down()&&!p.swimming
// A radar car measured kmh where limit holds. The signal comes once the player has passed it (a car coming the other way,
// or one the player drives up behind, must not turn across their way).
export function measured(car,kmh,limit){
  if(!mayStop()||!judge(kmh,limit))return false
  stop={car,kmh:Math.round(kmh),limit,s:null,at:G.elapsed,drive:null,car0:{x:p.x,z:p.z,a:p.a,type:p.ride},officer:null,line:0,paid:false};stops()
  return true
}
const usable=car=>!!car.actor.parent&&!car.stolen&&!car.crash
function signal(){
  const {car,kmh,limit}=stop
  pullOver(car);stop.s=begin();stop.drive=driver(car.actor.position,null,car.actor.rotation.y,car.type)
  sound.whistle(distance(car.actor.position));toast(words.signal(kmh,limit))
}
// The place the officer walks to: the driver's window (on the left), or a step from a player on foot.
function window_(){
  if(p.ride){const half=(hulls[p.ride]?.size[0]||1.9)/2+.55;return behind(p,-.35,-half)}
  const q=stop.officer.position,d=Math.hypot(q.x-p.x,q.z-p.z)||1
  return {x:p.x+(q.x-p.x)/d*1.4,z:p.z+(q.z-p.z)/d*1.4}
}
function say(text){
  if(said)dispose(said)
  said=stop?.officer?.parent?sign(stop.officer,text,0,2.35,0,Math.min(4.2,.17*text.length+.6),.42,'#ffffff','#1851a9',true):null
}
function drive(dt){
  const {car,s}=stop,q=car.actor.position,speed=p.ride?p.speed||0:0,gap=distance(q)
  let a=car.actor.rotation.y,step=0
  // Up behind the player, never across their way ahead; standing, to a place behind their vehicle.
  if(s.phase==='follow'?!(Math.abs(speed)>2&&ahead(p,q.x,q.z)&&gap<40):!stop.officer&&gap>FOLLOW.stop){
    const spot=behind(s.phase==='follow'?p:stop.car0,s.phase==='follow'?FOLLOW.gap:FOLLOW.stop),d=Math.hypot(spot.x-q.x,spot.z-q.z)
    step=Math.min(d,dt*(gap<FOLLOW.stop?Math.max(0,Math.abs(speed)-3):followPace(d,speed,s.t)))
  }
  a=stop.drive.step(s.phase==='follow'?p:stop.car0,step,dt,{before:s.phase==='follow'?FOLLOW.gap:FOLLOW.stop,on:s.phase==='follow'&&Math.abs(speed)>2?20:0})
  car.actor.rotation.y=a;q.y=floor(q.x,q.z,q.y)+.08;car.speed=Math.abs(stop.drive.v)
  flash(car.actor,car.type,G.elapsed)
  return gap
}
// The officer out of the car and over to the player; whether they are there.
function walk(dt,gap){
  const {car,s}=stop
  if(!stop.officer){
    if(s.phase!=='halt'||gap>(s.since>WAITED?ANYWHERE:OUT)||car.speed>1)return false
    const door=behind({x:car.actor.position.x,z:car.actor.position.z,a:car.actor.rotation.y},-.3,-1.7)
    stop.officer=stepOutAt(door.x,door.z)
  }
  const o=stop.officer,q=o.position,to=window_(),d=Math.hypot(to.x-q.x,to.z-q.z)
  if(d>.35){
    const a=headingTo(q,to);o.rotation.y=a
    approach(q,a,Math.min(d,dt*(d>6?WALK*1.6:WALK)),G.walls)
  }else faceToward(o,p.x,p.z)
  q.y=floor(q.x,q.z,q.y)+.1;stepNpc(o,G.elapsed)
  return d<=.6||s.since>20&&distance(q)<4
}
function finish(how){
  const {kmh,limit,car}=stop
  if(said){dispose(said);said=null}
  if(stop.s){
    if(how==='flee'){
      w.wanted=Math.max(w.wanted,10);w.crime=crimes.speeding;tell(crimes.speeding,'ticket');deed('crime',{crime:crimes.speeding})
      toast(words.flee)
    }
    if(how==='flee'||how==='chase')chaseFromRoadside();else endRoadside()
  }
  const done=ended={how,kmh,limit,car:car.id,at:G.elapsed,took:null}
  if(how==='fine')fines.pay('stop',kmh,limit,null,r=>{done.took=r.took;toast(r.warned?'Seekord ainult hoiatus. Sinust räägitakse jaoskonnas head':words.paid(r.took,kmh,limit))})
  stop=null;blocks.length=0;nextStop=G.elapsed+60*strictBy(repute()) // B2119
}
// Before police() (400), which then sees the chase, if it comes to one.
const stops=onFrame(398,dt=>{
  if(!stop)return seldom
  const {car}=stop
  if(!stop.s){
    if(!mayWait()||!usable(car)||car.pursuit||G.elapsed-stop.at>PASS||distance(car.actor.position)>150){stop=null;nextStop=G.elapsed+(p.chill?0:FORGET);return}
    if(ahead(p,car.actor.position.x,car.actor.position.z)&&Math.abs(p.speed||0)>2)return
    signal()
  }
  const o=stop.officer,hurt=!!o&&(!o.parent||!!o.userData.knock||!!o.userData.flinch)
  if(p.ride)Object.assign(stop.car0,{x:p.x,z:p.z,a:p.a,type:p.ride})
  const lost=!usable(car),gap=lost?0:drive(dt),there=!lost&&!hurt&&walk(dt,gap),phase=stop.s.phase
  // An officer somebody else knocked down ends it; the player's own blow makes stars by itself.
  const how=hurt&&!(w.wanted>0)?'over':next(stop.s,dt,{speed:p.ride?Math.hypot(p.speed||0,p.side||0):0,off:Math.hypot(p.x-stop.car0.x,p.z-stop.car0.z),gap,there,
    wanted:w.wanted>0,lost,dead:down(),water:!!p.swimming,game:!!w.game||p.chill,inside:p.room!=='city'})
  if(how)return finish(how)
  if(stop.officer){const q=stop.officer.position;blocks[0]=Object.assign(blocks[0]||{},{x:q.x,y:q.y,z:q.z})}
  if(stop.s.phase==='talk'){
    if(phase!=='talk'){say(words.hello(stop.kmh,stop.limit));sound.blip()}
    else if(!stop.line&&stop.s.since>3){stop.line=1;say(words.slip(judge(stop.kmh,stop.limit).fine))}
  }else if(said){dispose(said);said=null}
})
const mayWait=()=>!(w.wanted>0)&&!p.chill&&p.room==='city'&&!w.game&&!down()
// The line at the top while it lasts.
onFrame(309.5,()=>{if(!stop?.s)return seldom;if(!w.game)G.goal('stop',stop.s.phase==='follow'?words.goal(stop.kmh,stop.limit):words.wait)})
// Before getting out of the vehicle (80): the ticket at once, without the talk.
const accept=()=>{if(stop?.officer)finish('fine')}
onPrompt(28,()=>stop?.officer&&stop.s.phase!=='follow'&&distance(stop.officer.position)<14&&ask('E',words.take(judge(stop.kmh,stop.limit).fine),accept))
onSetup(()=>{bindNet(net,stats);town.movers.push(()=>blocks)})
testApi({trafficStop:{measured,accept,roadside,
  get now(){return stop&&{phase:stop.s?.phase||'seen',t:stop.s?.t,since:stop.s?.since,kmh:stop.kmh,limit:stop.limit,id:stop.car.id,x:stop.car.actor.position.x,y:stop.car.actor.position.y,z:stop.car.actor.position.z,a:stop.car.actor.rotation.y,speed:stop.car.speed,
    officer:stop.officer&&{x:stop.officer.position.x,z:stop.officer.position.z}}},
  get ended(){return ended},again(){nextStop=0}}})
