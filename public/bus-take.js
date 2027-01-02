// B2443: taking a bus of a line out of its driver's hands. bus-take-rules.js has who does what when; here it is played, by the pattern of
// carjack.js. At the front door of one that stands E gets on, as at the others, and E held takes it. The page of whoever does it holds the bus
// where it is (transit-halt.js) and writes bus:<line:departure> into the city's state; from then on every page shows the same by the shared clock: the driver (the one
// behind the glass) is pulled out, the riders leave by their doors, who waits steps back. Then the bus is a ride like any other, its departure is
// gone for everybody until its trip is over, and the one who would not get up gets out at the next halt.
import {dispose,figure,hinge} from './art.js'
import {personOf,codeOf,SEATS} from './car-people-rules.js'
import * as B from './bus-take-rules.js'
import {toLocal,toWorld} from './carjack-rules.js'
import {said} from './carjack-lines.js'
import {walkOff,spots} from './carjack.js'
import {seatPeople} from './car-shine.js'
import {busRide,paintOf} from './bus-ride-art.js'
import {handOver} from './transit-folk.js'
import {putOut,board} from './busride.js'
import {goners,holding} from './transit-late.js'
import {parseId,doorsOpen} from './transit.js'
import {lineAt} from './special-tram.js'
import {crimes} from './chase.js'
import {stepNpc} from './npc-motion.js'
import {startle} from './startle.js'
import {stops} from './props-rules.js'
import {inside} from './city.js'
import {sharedList} from './shared-list.js'
import {offer} from './pad-extras.js'
import {toast} from './hud.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import * as sound from './sound.js'
import {offend} from './police-play.js'
import {G,p,w,net,town,ui,acts,onFrame,onEvent,onKey,onPrompt,onSetup,ask,testApi,down,playerOf,seldom,distance} from './game.js'

const scenes=new Map(),listed=sharedList('bus:'),outs=new Set()
let own=null,press=null,stay=null // own: {id, v, scene} of this page's player; press: E going down at a front door; stay: who sits on in the bus they drive
const now=()=>net.now(),city=()=>!w.game&&p.room==='city',key=id=>'bus:'+id,rideKey=id=>'ride:bus:'+id
const liveOf=id=>town.transit.live.find(v=>v.id===id),isBus=type=>type==='Bus'||type==='Troll'
const ground=(x,z,y)=>town.height(x,z,y)+.08
const blocked=(x,z,y,r=.28)=>G.walls.some(b=>b.h>y+.32&&!(b.base>y+1.7)&&inside(b,x,z,r))||stops(G.props,inside,x,z,x,z,y)
const pose=v=>({x:+v.x.toFixed(2),z:+v.z.toFixed(2),a:+v.a.toFixed(3)})

// ---- At the door.
// The bus whose front door the player stands at: one at a stop, or one that is stuck.
function atDoor(){
  for(const v of town.transit.live)if(Math.abs(v.x-p.x)<9&&Math.abs(v.z-p.z)<9&&Math.abs(v.y-p.y)<1.5&&v.speed<B.SLOW&&v.state!=='end'&&B.takeable(v.r,v.dep)&&B.atFront(toLocal(v,p)))return v
  return null
}
const may=()=>city()&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!G.passenger&&!G.indoor&&!down()&&!G.rescue&&!own
// The prompt's own key goes no further than its action, so what is held is noted here; its keyup lets it go.
onKey(32.7,e=>{if(e.code==='KeyE'&&G.action?.takes&&!w.game&&!ui.modal)w.keys.add('KeyE')})
// Before boarding (60): at this one door there are two things to do. A tap gets on.
onPrompt(59,()=>{
  if(!may())return false
  const v=atDoor();if(!v)return false
  const on=v.wait>1
  ask('E',on?'Astu peale '+v.r.ref+' → '+v.r.to+' · hoia: võta '+(v.kind===2?'troll':'buss'):'Hoia: võta '+(v.kind===2?'troll':'buss'),()=>{press??={id:v.id,at:G.elapsed}})
  G.action.held=G.action.takes=true;return true
})
const holdingE=onFrame(212,()=>{
  if(!press)return seldom
  const v=liveOf(press.id)
  if(!v||!may()||atDoor()!==v)return void(press=null)
  if(G.elapsed-press.at>=B.HOLD){press=null;begin(v)}
  else if(!w.keys.has('KeyE')){press=null;if(v.wait>1)board(v)}
})
export function begin(v){
  if(own||!v||!B.takeable(v.r,v.dep)||!may())return
  const there=net.state[key(v.id)]
  if(there&&!B.stale(there,now()))return toast('Keegi jõudis ette')
  own={id:v.id,v,at:G.elapsed}
}
// It stands now: how it stands, which doors have room before them, and the word to all.
function start(v){
  const y=p.y,free=B.DOORS.map(z=>[B.HALF+.5,B.HALF+.95].every(x=>[-.3,0,.3].every(d=>{const q=toWorld(v,{x,z:z+d});return !blocked(q.x,q.z,y)})))
  if(!free[0])return drop('Esiukse ees pole ruumi')
  const o={id:v.id,at:Math.round(now()),by:net.id,...pose(v),doors:free.reduce((n,f,i)=>n+(f?1<<i:0),0),from:[+p.x.toFixed(2),+p.z.toFixed(2),+p.a.toFixed(3)],...!v.open&&{shut:true}}
  own.moved=p.moving;own.scene=scene(o,v);own.o=o
  net.change({[key(v.id)]:o},()=>{if(own?.o===o)own.ours=true;else net.change({[key(v.id)]:null},null,()=>{})},()=>{if(own?.o===o){own.scene.lost=true;drop('Keegi jõudis ette')}})
}
function drop(text){
  if(!own)return
  const {scene:s,id}=own;own=null
  if(text)toast(text)
  if(!s||s.taken)return
  s.back??=age(s)
  if(net.state[key(id)]?.by===net.id)net.change({[key(id)]:null},null,()=>{})
}
function take(s){
  const {o}=s,v=liveOf(o.id),id='bus:'+o.id,{kind}=s
  own.taking=true
  const ride={type:kind,id,x:o.x,z:o.z,a:o.a,wear:0,tyres:v?.tyres||0,color:paintOf[kind],owner:net.id,doors:true,...kind==='Troll'&&{charge:1,parked:0}}
  net.change({['ride:'+id]:ride,[key(o.id)]:{...o,taken:Math.round(now()),until:0}},()=>{
    gone();taken(s)
    p.ride=kind;G.rideId=id;Object.assign(p,{x:o.x,z:o.z,a:o.a,wear:0,tyres:ride.tyres,glass:0,lamps:0,speed:0,turbo:false,color:ride.color,cab:false,patrol:false,mupo:undefined,doors:true})
    if(kind==='Troll'){p.charge=1;p.power=1}
    own=null;stay={id,left:0,still:0,x:o.x,z:o.z,a:o.a,who:s.people.find(q=>q.at===null)}
    offend(crimes.bus,true)
    toast((kind==='Troll'?'Troll on sinu käes · aku peab 300 m':'Buss on sinu käes')+' · L uksed')
  },()=>{if(own)own.taking=false;if(++s.tries>3)drop('Bussi ei saanud võtta')})
}
G.busHeld=id=>own?.id===id&&!own.scene?.taken

// ---- A bus being taken, on every page.
const age=s=>(now()-s.o.at)/1000
function scene(o,v=liveOf(o.id)){
  const at=parseId(o.id),r=lineAt(town.transit.network.routes,at.index);if(!r)return null
  const mood=B.moodOf(o.id),way=B.wayFrom(toLocal(o,{x:o.from?.[0]??o.x,z:o.from?.[1]??o.z})),T=B.times(mood,B.walkOf(way),!!o.shut),doors=[0,1,2].filter(i=>(o.doors??7)>>i&1)
  const s={o,r,kind:B.typeOf(r),T,way,mood,y:v?.y??town.height(o.x,o.z),tries:0,driver:{...B.driverOf(o.id),mood},people:B.exits(o.id,T,undefined,doors)}
  s.clear=B.clearAt(s.people);scenes.set(o.id,s);waking();return s
}
function say(q,kind,loud=false){if(q.fig&&distance(q.fig.position)<45){clearBubbles(q);bubble(q.fig,said(kind,q.n),2.8,q,false,false,loud)}}
function body(s,q){const look=personOf(q.n,q.role==='busman'),f=figure(town.root,look.look,look.profile);f.position.set(s.o.x,s.y,s.o.z);return f}
function put(s,f,at){const q=toWorld(s.o,at);f.position.set(q.x,(at.y>.02?s.y:ground(q.x,q.z,s.y)-.02)+at.y,q.z);f.rotation.y=s.o.a+at.a}
const SIZE=B.SIZE,names={busman:'Bussijuht'}
const words={scared:'ridersOut',angry:'ridersCross',films:'films',old:'scolds',stays:'stayed',calm:'ridersOut'}
const driverWords={scared:'busScared',angry:'busAngry',pleading:'busPlead',holds:'busGrip'}
function walks(s,q,dir){
  const f=q.fig,at={x:f.position.x,z:f.position.z},car={x:s.o.x,z:s.o.z,a:s.o.a},driver=q.role==='busman'
  const steps=q.steps?.(at)||B.story(q.mood,{at,car,...spots(s.o,at,1,dir)})
  q.free=true;f.rotation.x=0
  const m=walkOff(f,{id:s.o.id,ride:rideKey(s.o.id),car,size:SIZE,q,steps,name:names[q.role]||'Reisija',lines:driver?[said('busAngry',q.n),said('busCall',q.n)]:[said('ridersCross',q.n),said('waits',q.n)],
    says:(did,m)=>driver?did.do==='phone'?'busCall':did.do==='fist'&&m.gone?'busAngry':null:did.do==='scold'?'scolds':null})
  return m
}
function play(s){
  const {o,T}=s,t=age(s),clock=now()/1000,rec=net.state[key(o.id)],v=liveOf(o.id)
  if(rec?.taken&&rec.at===o.at&&!s.taken)taken(s)
  if(!s.taken){
    if(rec&&rec.at!==o.at&&rec.by!==net.id)return close_(s)
    if(rec?.at===o.at)s.seen=true
    if(s.seen&&!rec&&t>1)s.back??=t
    if(t>T.take+3.5)s.back??=t // whoever began it is gone
    if(rec&&o.by!==net.id&&B.stale(rec,now())&&clock>(s.tidy||0)){s.tidy=clock+3;net.change({[key(o.id)]:null},null,()=>{})}
  }
  if(v){v.opened=s.back===undefined&&t>=T.open+.1;if(v.parts[0])seatPeople(v.parts[0],codeOf(s.driver.n,t<T.pull||s.back!==undefined?SEATS.driver:0))}
  if(s.back!==undefined&&!s.taken){if(t>s.back+.2){if(v)v.opened=false;for(const q of [s.driver,...s.people])if(q.fig&&!q.free)walks(s,q,1);scenes.delete(o.id);clearBubbles(s)}return}
  // Who waits there, and who had just got out, when the first ones run.
  if(!s.around&&t>T.open){s.around=true;round(s)}
  const d=s.driver
  if(!d.free){
    if(s.mood==='holds'&&t>T.in&&!d.told){d.told=true;if(distance(s.o)<45&&v?.parts[0])s.word=bubble(v.parts[0],said('busGrip',d.n),1.8,s,false,false,true)}
    if(t>=T.pull){
      if(!d.fig){d.fig=body(s,d);say(d,driverWords[s.mood],true)}
      const at=B.driver(Math.min(t,T.out),T);put(s,d.fig,{...at,y:at.y-.5*at.sit});stepNpc(d.fig,clock)
      const j=d.fig.userData.joints
      if(at.sit>.01)for(const i of [0,1]){j.legs[i].rotation.x=1.45*at.sit;j.shins[i].rotation.x=-1.3*at.sit}
      if(t>T.up-.2)for(const i of [0,1])j.arms[i].rotation.set(.9,0,(i?1:-1)*.55)
      if(t>=T.out){sound.thud(distance(s.o)<40?1:0);walks(s,d,-1)}
    }
  }
  let inside=false
  for(const q of s.people){
    if(q.free||q.at===null)continue
    const u=(t-q.at)/q.lasts;if(u<1)inside=true
    if(u<=0)continue
    if(!q.fig){q.fig=body(s,q);if(q.i%3===0||q.mood==='old')say(q,words[q.mood])}
    put(s,q.fig,B.exitAt(q,u));stepNpc(q.fig,clock)
    if(u>=1)walks(s,q,q.dir)
  }
  if(!inside&&t>s.clear-.4&&!s.sat){s.sat=true;const me=s.o.by===net.id?G.actors.get('me'):G.actors.get(s.o.by);if(me&&distance(s.o)<45)bubble(me,said('stays',s.people.find(q=>q.at===null).n),3,s,false,false,true)}
  if(s.taken&&t>s.clear+3.4)close_(s)
}
function close_(s){
  const v=liveOf(s.o.id);if(v)v.opened=false
  for(const q of [s.driver,...s.people])if(q.fig&&!q.free){dispose(q.fig);q.fig=null}
  if(scenes.get(s.o.id)===s)scenes.delete(s.o.id)
}
function round(s){
  const car=s.o
  for(const {actor:f,on} of handOver(s.o.id)){
    const l=toLocal(car,f.position)
    if(Math.abs(l.x)<B.HALF+.1&&Math.abs(l.z)<SIZE[1]/2+.1){f.removeFromParent();continue}
    const q={fig:f,n:Math.abs(Math.round(f.position.x*7+f.position.z*13))%256,mood:'calm',steps:at=>on?[...B.backOff(car,at,o=>!blocked(o.x,o.z,s.y)),...B.story('calm',{at,car,...spots(car,at,1,l.z>0?1:-1)}).slice(-1)]:B.story('calm',{at,car,...spots(car,at,1,l.z>0?1:-1)}).slice(-1)}
    walks(s,q,1);if(on&&q.n%3===0)say(q,'waits')
  }
  const v=G.passenger
  if(v?.id===s.o.id){const q=toWorld(car,{x:B.HALF+1.5,z:B.DOORS[1]+(net.id%2?1.3:-1.3)});putOut(v,q,'Keegi võttis bussi üle · astusid välja')}
}
function taken(s){
  if(s.taken)return
  s.taken=true;s.back=undefined
  const v=liveOf(s.o.id);if(v)v.opened=true
  acts.theft(s.o.by,G.elapsed);startle(s.o.x,s.o.z,'fight',s.o.by===net.id)
}
// The departures that are gone, as the state has them now.
let from=null
function gone(){if(net.state!==from){from=net.state;goners(B.goneOf(net.state).map(([id])=>id))}}

// ---- The hooks. 99: before the timetable's vehicles move (100), so that the bus of the line goes as the one that is driven comes.
onFrame(99,()=>{if(city())gone()})
const waking=onFrame(110,()=>{
  const list=listed(net.state)
  if(!city()){for(const s of [...scenes.values()])close_(s);return seldom}
  for(const o of list)if(o.by!==net.id&&!scenes.has(o.id)&&!o.taken&&now()-o.at<B.GRAB&&Math.hypot(o.x-p.x,o.z-p.z)<300)scene(o)
  for(const s of [...scenes.values()])play(s)
  for(const s of outs)leave(s)
  if(!scenes.size&&!outs.size&&!list.length)return seldom
})
// 221: where the player is meanwhile, after the walking (220) has had its say.
const walking=onFrame(221,()=>{
  if(!own)return
  const {v,scene:s}=own
  if(!city()||!net.online||down()||G.push||p.seat||G.rescue)return drop('Jäi pooleli')
  if(!s){
    if(liveOf(own.id)!==v||G.elapsed-own.at>4)return drop('Buss sõitis minema')
    if(v.speed<.05&&holding(v.r,v.dep,town.transit.clock())&&G.elapsed-own.at>.1)start(v)
    return
  }
  const t=age(s)
  if(p.moving&&!own.moved&&t<s.T.pull)return drop('Jätsid bussi sinnapaika')
  own.moved=own.moved&&p.moving
  if(s.back!==undefined||s.lost)return void(own=null)
  const at=B.taker(Math.min(t,s.T.end),s.T,s.way),q=toWorld(s.o,at)
  if(at.x>B.HALF+.2&&blocked(q.x,q.z,p.y,.2))return drop('Uksele ei pääse ligi')
  p.x=q.x;p.z=q.z;if(at.y>.02)p.y=s.y+at.y
  p.a=Math.atan2(Math.sin(s.o.a+at.a),Math.cos(s.o.a+at.a));p.moving=at.walking;p.speed=0
  if(at.push>.5&&!s.pushed){s.pushed=true;sound.thud(2)}
  if(t>=s.T.take&&own.ours&&!own.taking)take(s)
})
// 472.6: their arms: at the doors, at the driver's collar.
onFrame(472.6,()=>{
  if(!scenes.size)return seldom
  for(const s of scenes.values()){
    if(s.taken||s.back!==undefined)continue
    const mine=s.o.by===net.id,o=G.actors.get(mine?'me':s.o.by),j=o?.body?.userData.joints,t=age(s)
    if(!j||o.act||playerOf(mine?'me':s.o.by)?.ride||t>s.T.end+.3)continue
    const q=B.taker(t,s.T,s.way),k=Math.max(q.push,q.hold)
    if(k>0)for(const i of [0,1]){j.arms[i].rotation.x=(q.push?1.5:1.1)*k;j.forearms[i].rotation.x=.3*k}
    if(q.hold>0){const jerk=s.mood==='holds'&&t<s.T.pull?.12*Math.sin(t*14):0;j.body.rotation.x=(.16+jerk)*q.hold;hinge(j.body)}
  }
})
onPrompt(28,()=>own?true:false)

// ---- At its wheel: the doors, and the one who stayed.
const driving=()=>isBus(p.ride)&&city()&&!G.passenger&&!p.seat
function doors(on=!p.doors){
  if(!!p.doors===on)return
  if(on&&Math.abs(p.speed||0)>1)return toast('Uksed avanevad, kui buss seisab')
  p.doors=on||undefined;sound.thud(1)
}
onKey(49,e=>{if(e.code==='KeyL'&&!e.repeat&&driving()&&!ui.modal){doors();return true}})
offer('KeyL',()=>driving()&&(p.doors?'Uksed kinni':'Uksed lahti'),null,true)
onFrame(222,dt=>{
  if(!driving()){if(stay&&!own){if(!p.ride||G.rideId!==stay.id)getsOut(stay)}return seldom}
  const s=scenes.get(G.rideId.slice(4)),left=s?s.clear-age(s):0
  if(left>0)acts.wait(G.elapsed+Math.min(4,left)) // it stands until the last one is out
  if(p.doors&&Math.abs(p.speed||0)>1.5)doors(false)
  if(stay?.id===G.rideId&&!(left>0)){
    const d=Math.hypot(p.x-stay.x,p.z-stay.z);stay.x=p.x;stay.z=p.z;stay.a=p.a;if(d<8)stay.left+=d
    stay.still=Math.abs(p.speed||0)<B.HALTED.speed?stay.still+dt:0
    if(stay.left>B.HALTED.off&&stay.still>B.HALTED.wait)getsOut(stay)
  }
})
function getsOut(q){
  stay=null;if(!Number.isFinite(q.a)||!q.who)return
  const o={id:q.id.slice(4),x:+q.x.toFixed(2),z:+q.z.toFixed(2),a:+q.a.toFixed(3)}
  if(blockedAt(o))return // no room at that door: they ride on, and nobody hears of them again
  if(p.ride&&G.rideId===q.id){p.doors=true;acts.wait(G.elapsed+1.6)}
  net.emit({busout:o});stayed(o)
}
const blockedAt=o=>[B.HALF+.5,B.HALF+.95].some(x=>{const q=toWorld(o,{x,z:B.DOORS[1]});return blocked(q.x,q.z,town.height(q.x,q.z))})
function stayed(o){
  const who=B.riders(o.id).find(q=>q.mood==='stays'),s={o,y:town.height(o.x,o.z),at:now()/1000+.35,q:{...who,z:B.DOORS[1],dir:1}}
  outs.add(s);waking()
}
function leave(s){
  const u=(now()/1000-s.at)/B.LASTS,{q}=s;if(u<0)return
  if(!q.fig){q.fig=body(s,q);say(q,'stayed')}
  put(s,q.fig,B.exitAt(q,u));stepNpc(q.fig,now()/1000)
  if(u>=1){outs.delete(s);walks(s,q,1)}
}
onEvent(132,(e,by)=>{
  const o=e.busout
  if(!o||by===net.id||!city()||typeof o.id!=='string'||!parseId(o.id)||![o.x,o.z,o.a].every(Number.isFinite)||Math.hypot(o.x-p.x,o.z-p.z)>200||outs.size>4)return
  const q=playerOf(by);if(q&&Math.hypot(q.x-o.x,q.z-o.z)<30)stayed(o)
})
// 473: the doors of those that are driven, the player's own too; they stand open while somebody gets in or out.
onFrame(473,()=>{
  let any=false
  for(const [id,o] of G.actors){const q=playerOf(id);if(isBus(q?.ride)){any=true;busRide(o,q.doors||!!o.act)}}
  if(!any)return seldom
})
// The traffic waits for those who are about to get out.
const movers=[]
onSetup(()=>town.movers.push(()=>{
  movers.length=0
  for(const s of scenes.values())if(s.back===undefined)for(const z of B.DOORS){const at=toWorld(s.o,{x:B.HALF+1,z});movers.push({x:at.x,y:s.y,z:at.z,a:0,v:0})}
  return movers
}))
testApi({busTake:{begin:id=>begin(liveOf(id)),atDoor,scenes,outs,people:id=>({driver:B.driverOf(id),mood:B.moodOf(id),riders:B.riders(id)}),get own(){return own},get stay(){return stay},doors,rules:B}})
