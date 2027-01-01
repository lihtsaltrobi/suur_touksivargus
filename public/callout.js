// B1790: emergency vehicles on a call (callout-rules.js). send() lets a fire engine or an ambulance set out: the page
// that needs it picks where it comes from, out of the sight of every player near, and tells the room once ({call}: its
// way there and home, the start by the shared clock), so everybody sees the same vehicle at the same place without
// another word. The police's cars follow a moving player and so are driven frame by frame by the chased player's page
// (police-play.js): arrive() says where from, driver() keeps them on the streets. With no call out nothing runs here.
import {dispose,group} from './art.js'
import {flash} from './patrol.js'
import {ambulanceCar} from './van-art.js'
import {homeNear,fireEngine,takeOut,placeOut,stands,bringBack,bindSight} from './depots.js'
import {graphSteps,nearest,route} from './couriers-rules.js'
import {units,drivable,enter,offRoad,shorter,homeward,unseen,paced,placeOf,phaseOf,elapsed,round,pack,unpack,lineOf,work,TURN,VIEW} from './callout-rules.js'
import {headingOf} from './facing.js'
import {chauffeur} from './chauffeur.js'
import {drivenTrip,wayOf} from './vehicle-trip.js'
import {wheel,look,ACROSS} from './traffic-drive.js'
import {about,touches,deeper,within,put} from './drive-rules.js'
import {nearbyPeople} from './spacing.js'
import * as sound from './sound.js'
import {inside} from './shapes.js'
import {sirenClaims} from './signals-rules.js'
import {flash as blink} from './rescue-rules.js'
import {G,onFrame,onEvent,onSetup,testApi,p,w,net,town,outside,camera,floor,seldom} from './game.js'

const calls=[],log=[],sirens=new Set(),most=8
let serial=0
export const live=()=>calls
// ---- The streets round the player, made in a few frames when a call wants them and kept until the tiles change.
const streets={key:'',g:null,steps:null}
export function graph(){
  const tiles=[...town.tiles.values()].filter(t=>t.built),key=tiles.map(t=>t.x+','+t.z+':'+t.built).join('|')
  if(key!==streets.key&&!streets.steps){streets.key=key;streets.steps=graphSteps(tiles.flatMap(t=>t.ways.filter(drivable)))}
  for(const until=performance.now()+2;streets.steps&&performance.now()<until;){
    const {done,value}=streets.steps.next()
    if(done){streets.g=value;streets.steps=null}
  }
  return streets.steps?null:streets.g
}
// ---- What everybody near sees now.
export function viewers(){
  const list=[]
  if(p.room==='city'&&!w.game){
    const c=camera.position,e=camera.matrixWorld.elements,half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)+.12
    list.push({x:p.x,y:p.y,z:p.z,a:headingOf(-e[8],-e[10]),half,eye:{x:c.x,y:c.y,z:c.z}})
  }
  for(const q of w.others)if((q.room??'city')==='city'&&Number.isFinite(q.x)&&Math.hypot(q.x-p.x,q.z-p.z)<900)list.push({x:q.x,y:q.y||0,z:q.z,a:q.a||0})
  return list
}
const solids=()=>[].concat(...[...town.tiles.values()].map(t=>t.solids))
// Whether a vehicle or an officer at {x,y,z,a} can go now: nobody sees it, and it is not just behind somebody's back.
export function unwatched(q,unit=units.patrol){
  const list=viewers(),hidden=unseen(list,q,unit,solids(),Math.max(VIEW,G.bino?VIEW*3:0))
  return !!hidden&&(hidden==='far'||!list.some(v=>Math.hypot(v.x-q.x,v.z-q.z)<(hidden==='back'?40:12)))
}
// Whether l, taken along from look to look, may go: unwatched at two looks in a row, .3 s apart, so not in the one frame
// a camera swings past.
export function mayGo(l,q,unit){
  if(G.elapsed<(l.look||0))return false
  l.look=G.elapsed+.3;l.missed=unwatched(q,unit)?(l.missed||0)+1:0
  return l.missed>1
}
const note=(kind,o,target,home)=>{
  const [x,z]=o.line[0];log.push({kind,from:o.from,hidden:o.hidden,side:o.side,x,z,home:home&&Math.hypot(home.x-target.x,home.z-target.z),player:Math.hypot(x-p.x,z-p.z),at:net.now(),length:o.length})
  if(log.length>60)log.shift()
}
// ---- Where a unit comes from now: enter()'s answer, or null (the streets are not ready, or everywhere somebody looks).
export function arrive(kind,target,{unit=units[kind],home=null,ok=null,field=false}={}){
  const g=graph()
  if(!g)return null
  const walls=solids(),near=walls.filter(b=>!b.base&&(b.line?b.maxX>target.x-90&&b.minX<target.x+90&&b.maxZ>target.z-90&&b.minZ<target.z+90:Math.hypot(b.x-target.x,b.z-target.z)<90))
  const free=(x,z)=>!town.water(x,z)&&!near.some(b=>b.h>floor(x,z)+.4&&inside(b,x,z,.3))
  const place=home&&{...home,bays:home.bays.filter(b=>stands(b)&&(!ok||ok(b.x,b.z)))}
  const o={unit,target,home:place,viewers:viewers(),walls,at:(x,z)=>floor(x,z),free,ok}
  let c=enter(g,o)
  if(!c&&field){const s=offRoad({...o,free:field==='straight'?free:null,ok:(x,z)=>!town.water(x,z)&&(!ok||ok(x,z))});if(s)c={line:field==='straight'?shorter([[s.x,s.z],[target.x,target.z]],unit.stop):[[s.x,s.z]],from:'field',side:true,hidden:s.hidden,length:0}}
  if(!c)return null
  if(c.from==='home')c.place=place.bays[c.bay]
  note(kind,c,target,home)
  return c
}

// The place in the yard a vehicle may come back to: its own, or one that nobody sees go empty now.
const freeBay=(home,own,unit)=>own||(home?.bays||[]).find(b=>placeOut(b)||unwatched({...b,y:floor(b.x,b.z)},unit))||null
// A car's way home from {x,z,a}: {line, bay} or null while the streets are not ready. B2388: its driver (driver() below) drives it.
// yard: whether it is one of those that stand there.
export function away(kind,from,own=null,yard=true){
  const g=graph()
  if(!g)return null
  const home=homeNear(kind,from.x,from.z),bay=yard?freeBay(home,own,units.patrol):null
  const go=homeward(g,{from,home:home&&{...home,bays:bay?[bay]:[]}})
  if(!go)return null
  if(go.bay&&bay)takeOut(bay)
  return {line:go.line,bay:go.bay?bay:null}
}
// ---- Fire engines and ambulances: one line there, one home, by the clock.
const makers={
  fire(){const {g,lights}=fireEngine(outside);return {g,lit(on){const t=net.now()/1000;lights.forEach((l,k)=>{l.visible=on&&blink(t,k)})}}},
  ambulance(){const g=group(outside),car=ambulanceCar(g);return {g,lit:on=>flash(car,'Van',on?net.now()/1000:null)}},
}
function begin(kind,o,by){
  const come=unpack(o.p),back=o.b?unpack(o.b):null,u=units[kind]
  if(!come||!Number.isFinite(o.t)||!Number.isFinite(o.v)||calls.length>=most)return null
  const v=Math.max(4,Math.min(u.v*1.4,o.v)),c={kind,by,unit:u,v,id:o.t,stops:[],x:o.x,z:o.z,t0:o.t/1000,stay:work[kind],bay:Array.isArray(o.h)?{x:o.h[0],z:o.h[1]}:null,home:null,
    come:drivenTrip(come,v,{type:u.type,rest:!!o.r,from:o.r&&finite(o.a)?{x:come[0][0],z:come[0][1],a:o.a}:null}),back:null,park:Array.isArray(o.h2)?{x:o.h2[0],z:o.h2[1]}:null,q:{},look:0}
  for(const b of [c.bay,c.park])if(b)takeOut(b)
  if(back)c.back=drivenTrip(back,11,{type:u.type,rest:true,from:c.come.at(c.come.seconds)})
  Object.assign(c,makers[kind]());c.g.rotation.order='YXZ';calls.push(c);coming();move(c,net.now()/1000,true)
  return c
}
const finite=(...n)=>n.every(Number.isFinite)
// Whether somebody is where it would set out: in a yard just there, on the move some way on too.
function taken(line,rest){
  const way=wayOf(line),q={}
  for(let m=0;m<=(rest?0:15);m+=5){
    way.on(Math.min(m,way.length),q);nearbyPeople(town.about.obstacles||[],q.x,q.z,rest?3:6,others)
    if(others.some(o=>o.ride&&!o.claim&&!(Math.abs((o.y??0)-floor(q.x,q.z))>3)))return true
  }
  return false
}
// A vehicle of this kind to {x,z}: the call, or null when it cannot set out now (ask again a moment later).
export function send(kind,target){
  if(calls.length>=most)return null
  const home=homeNear(kind,target.x,target.z),c=arrive(kind,target,{home,field:'straight'})
  if(!c)return null
  if(taken(c.line,c.from==='home'))return null
  const u=units[kind],rest=c.from==='home',v=paced(c.line,u,u.time,rest),end=c.line.at(-1)
  const bay=freeBay(home,c.place,u),go=homeward(streets.g,{from:{x:end[0],z:end[1]},home:home&&{...home,bays:bay?[bay]:[]}}),r1=n=>Math.round(n*10)/10
  const park=go?.bay?bay:null
  const o={k:kind,x:r1(target.x),z:r1(target.z),t:Math.round(net.now()),v:r1(v),r:rest?1:0,p:pack(c.line,60),...go&&{b:pack(go.line,75)},...c.place&&{h:[c.place.x,c.place.z],a:Math.round(c.place.a*1000)/1000},...park&&{h2:[park.x,park.z]}}
  net.emit({call:o})
  return begin(kind,o,net.id)
}
onEvent(165,(e,by)=>{
  const o=e.call
  if(!o||typeof o!=='object'||w.game||!Object.hasOwn(makers,o.k)||!finite(o.x,o.z,o.t,o.v)||Math.abs(o.t-net.now())>20000)return
  if([o.h,o.h2].some(h=>h!==undefined&&!(Array.isArray(h)&&finite(h[0],h[1]))))return
  // Two pages that sent one to the same fire at once: the one of the lower number stays, on both.
  const same=calls.find(c=>c.kind===o.k&&c.kind==='fire'&&Math.hypot(c.x-o.x,c.z-o.z)<6&&phaseOf(c,net.now()/1000)!=='leave')
  if(same){if(same.by<=by)return;end(same)}
  begin(o.k,o,by)
})
// ---- B2388: what stands in its way: the page that sent it looks a few times a second where it will be in the next moments. It brakes, waits, and where
// that does not help drives round it, all told to the others in a word each: {callstop} and {callway}.
const LOOK=.2,PATIENCE=1.6,seen={},others=[]
// Everybody within r m of x, z but itself.
function around(c,x,z,r){
  nearbyPeople(town.about.obstacles||[],x,z,r,others)
  for(let i=others.length;i--;)if(others[i].call===c)others.splice(i,1)
}
const gauge=c=>c.w??=wheel(c.unit.type)
const idOf=c=>c.by+':'+Math.round(c.id)
function blocked(c,now,trip,s){
  if(trip.length-c.q.d<5)return 0 // it is there
  const w=gauge(c),{x,z,a}=c.q,k=w.k;put(w.b,x,z,a)
  // Who drives slowly before it is where it will be then, not where it is now: it once drove into a lorry that crept along in a queue.
  const on=c.q.full*2,who=after=>look(others,w,-2,c.g.position.y,true,false,on,after)
  around(c,x-Math.sin(a)*on*.5,z-Math.cos(a)*on*.5,16+on*.5);who(0)
  if(!about.n)return 0
  // Who is close beside it may be passed closely, but not driven into: only who is in it already does not keep it from getting out.
  const but=within(x,z,a,k.long+.1,k.wide+.1)
  for(let t=.2;t<1.1+c.q.full/3.4;t+=.2){trip.at(s+t,seen);if(trip.length-seen.d<1)break;who(t);if(touches(seen.x-Math.sin(seen.a)*.7,seen.z-Math.cos(seen.a)*.7,seen.a,k.long+.7,k.wide+.15,but)||but&&deeper(seen.x,seen.z,seen.a,k.long+.1,k.wide+.1,but,.1))return Math.max(.1,t)}
  return 0
}
const clear=(c,trip)=>{
  const k=gauge(c).k,but=within(c.q.x,c.q.z,c.q.a,k.long+.1,k.wide+.1)
  for(let t=.2;t<14&&t<trip.seconds;t+=.25){trip.at(t,seen);if(touches(seen.x,seen.z,seen.a,k.long+.1,k.wide+.15,but)||but&&deeper(seen.x,seen.z,seen.a,k.long+.1,k.wide+.1,but,.1))return false}
  return true
}
function mind(c,now){
  if(c.by!==net.id||now<(c.eye||0))return
  c.eye=now+LOOK
  const home=c.phase==='leave',trip=home?c.back:c.come;if(!trip||c.phase==='work')return
  const s=elapsed(c,now)-(home?c.come.seconds+c.stay:0),last=c.stops.at(-1),stands=last&&!last.go
  if(s>=trip.seconds)return
  const on=blocked(c,now,trip,s),braking=stands&&now<last.at+last.over,say=o=>{net.emit({callstop:{i:idOf(c),t:Math.round(now*1000),...o}});c.stops.push({at:now,...o})}
  // Who is before it may brake harder than it reckoned: then it does too.
  if(braking){if(on&&on<c.rate*(last.at+last.over-now)/2)say({go:0,over:Math.round(Math.max(.1,on/c.rate*1.8)*100)/100})}
  else if(!stands&&on)say({go:0,over:Math.round(Math.max(.25,Math.min(on,c.q.v/4.5))*100)/100})
  else if(stands&&!on)say({go:1,over:1.5})
  else if(stands&&now-last.at-last.over>PATIENCE&&now>(c.tried||0)){
    c.tried=now+1.2;around(c,c.q.x,c.q.z,16);look(others,gauge(c),-2,c.g.position.y,ACROSS);const way=wayOf(trip.line),d=c.q.d,at=d+gauge(c).k.long+2.5
    for(const back of [0,3,6])for(const off of [-2.6,2.6,-3.4,3.4]){
      const p=pack(round(way,Math.min(d,way.length-1),at,off),60),from={x:Math.round(c.q.x*100)/100,z:Math.round(c.q.z*100)/100,a:Math.round(c.q.a*1000)/1000},line=unpack(p)
      if(!line)continue
      const t=drivenTrip(line,home?11:c.v,{type:c.unit.type,rest:true,from,back});if(!clear(c,t))continue
      const o={i:idOf(c),t:Math.round(now*1000),h:home?1:0,p,f:[from.x,from.z,from.a],b:back};net.emit({callway:o});another(c,o,t);return
    }
    if(c.phase==='come')sound.horn(Math.hypot(c.q.x-p.x,c.q.z-p.z),c.q)
  }
}
function another(c,o,trip=null){
  const line=unpack(o.p);if(!line||!finite(o.t,...o.f))return
  const t=trip||drivenTrip(line,o.h?11:c.v,{type:c.unit.type,rest:true,from:{x:o.f[0],z:o.f[1],a:o.f[2]},back:Math.max(0,Math.min(7,o.b||0))})
  c.stops.length=0
  if(o.h){c.back=t;c.t0=o.t/1000-c.come.seconds-c.stay}
  else{c.come=t;c.t0=o.t/1000;if(c.back)c.back=drivenTrip(c.back.line,11,{type:c.unit.type,rest:true,from:t.at(t.seconds)})}
}
onEvent(165.5,(e,by)=>{
  const o=e.callstop||e.callway
  if(!o||typeof o!=='object'||w.game)return
  const c=calls.find(c=>c.by===by&&idOf(c)===o.i);if(!c||!finite(o.t)||Math.abs(o.t-net.now())>20000)return
  if(e.callway)Array.isArray(o.f)&&o.f.length===3&&another(c,o)
  else if(finite(o.over)&&(o.go===0||o.go===1)&&c.stops.length<60)c.stops.push({at:o.t/1000,go:o.go,over:Math.max(.05,Math.min(5,o.over))})
})
function end(c){
  dispose(c.g);calls.splice(calls.indexOf(c),1)
  for(const b of [c.bay,c.park])if(b)bringBack(b)
}
function move(c,now,first=false){
  placeOf(c,now,c.q)
  const {x,z,a}=c.q,y=floor(x,z,first?undefined:c.g.position.y),h=c.unit.half*.65
  c.g.position.set(x,y+.05,z)
  const s=Math.sin(a),k=Math.cos(a)
  c.g.rotation.set(Math.max(-.2,Math.min(.2,Math.atan2(floor(x-s*h,z-k*h,y)-floor(x+s*h,z+k*h,y),h*2))),a,0)
}
const coming=onFrame(506.4,()=>{
  if(!calls.length)return seldom
  const now=net.now()/1000
  for(let i=calls.length;i--;){
    const c=calls[i];c.phase=phaseOf(c,now);move(c,now);mind(c,now);c.lit(c.phase!=='leave')
    c.g.visible=p.room==='city'&&!w.game
    if(c.phase==='leave'&&elapsed(c,now)-c.come.seconds-c.stay>TURN&&mayGo(c,{...c.q,y:c.g.position.y},c.unit))end(c)
  }
})
// ---- A car that follows somebody: along the streets while they are far or behind houses, straight at them close by. B2388: it is
// driven (chauffeur.js): it steers, brakes, goes round what stands there and turns round like a car.
// step(goal, metres, dt): no faster than that many metres in dt s; moves q (a position) and answers the heading.
export function driver(q,line=null,a=0,type='Car'){
  const c=chauffeur(q,a,type);let goal=null,next=0,open=false,looked=0
  if(line?.length>1)c.follow(line)
  const clear=to=>!G.walls.some(b=>b.line?b.maxX>Math.min(q.x,to.x)-1&&b.minX<Math.max(q.x,to.x)+1&&b.maxZ>Math.min(q.z,to.z)-1&&b.minZ<Math.max(q.z,to.z)+1&&cuts(b,q,to):false)
  const cuts=(b,from,to)=>{const n=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z));for(let i=1;i<n;i++)if(b.h>from.y+1&&inside(b,from.x+(to.x-from.x)*i/n,from.z+(to.z-from.z)*i/n,.6))return true;return false}
  // Straight to it, and some way on where it drives away.
  const straight=(to,on)=>{const d=Math.hypot(to.x-q.x,to.z-q.z)||1;c.follow([[q.x,q.z],[to.x,to.z],...on>0?[[to.x+(to.x-q.x)/d*on,to.z+(to.z-q.z)/d*on]]:[]])}
  return {
  c,get v(){return c.v},get off(){return c.off},get left(){return c.left},
  // B2238: where it will be m metres on, off metres to the right of that (police-care.js looks there for people).
  ahead(to,m,off,out){c.ahead(m,off,out)},
  // aside: m to the right of its line it wants to be; before: m it stays from the goal; on: m the goal is out of its reach ahead (it drives away).
  step(to,metres,dt=.016,{aside=0,before=0,on=0}={}){
    if(!(metres>0))return c.stop(dt)
    const far=Math.hypot(to.x-q.x,to.z-q.z)
    if(G.elapsed>=looked){looked=G.elapsed+.25;const was=open;open=far<26&&clear(to);if(open){goal=null;straight(to,on)}else if(was)goal=null}
    if(!open&&G.elapsed>=next&&(!c.has||c.left<2||goal&&Math.hypot(goal.x-to.x,goal.z-to.z)>12||!goal)){
      const g=graph();next=G.elapsed+(g?1:.1)
      if(g&&(goal||!c.has||c.left<2)){
        const s=nearest(g,q.x,q.z,40),t=s&&nearest(g,to.x,to.z,80),legs=t&&route(g,s,t,1500),l=lineOf(legs)
        if(l.length>1)c.follow(Math.hypot(l[0][0]-q.x,l[0][1]-q.z)>4?[[q.x,q.z],...l]:l);else straight(to,on)
      }else if(!c.has)straight(to,on)
      goal={x:to.x,z:to.z}
    }
    return c.go(metres/dt,dt,aside,open?before:0)
  },
  // Along the line it has, to its end.
  along:(speed,dt)=>c.go(speed,dt),stop:dt=>c.stop(dt)}
}
// The traffic waits behind them and makes room before one with its siren on. siren(o): a police car this page drives.
export const siren=(actor,on)=>{if(on)sirens.add(actor);else sirens.delete(actor)}
onSetup(()=>{bindSight((q,kind)=>unwatched(q,units[kind]||units.squad));town.movers.push(()=>{
  if(!calls.length&&!sirens.size)return []
  const list=[]
  for(const c of calls){
    const {x,y,z}=c.g.position,a=c.q.a
    list.push({x,y,z,a,ride:true,half:c.unit.half,v:c.q.v,call:c})
    if(c.phase==='come')list.push(...sirenClaims(x,y,z,a))
  }
  for(const o of sirens){if(!o.parent){sirens.delete(o);continue}const {x,y,z}=o.position,a=o.rotation.y;list.push({x,y,z,a,ride:true},...sirenClaims(x,y,z,a))}
  return list
})})
testApi({callout:{log,get live(){return calls.map(c=>({kind:c.kind,by:c.by,phase:c.phase,x:c.g.position.x,y:c.g.position.y,z:c.g.position.z,a:c.q.a,v:c.q.v,stops:c.stops.length,t0:c.t0,seconds:c.come.seconds,bay:c.bay}))},viewers,unwatched,send,graph}})
