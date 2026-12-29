// B1790: emergency vehicles on a call (callout-rules.js). send() lets a fire engine or an ambulance set out: the page
// that needs it picks where it comes from, out of the sight of every player near, and tells the room once ({call}: its
// way there and home, the start by the shared clock), so everybody sees the same vehicle at the same place without
// another word. The police's cars follow a moving player and so are driven frame by frame by the chased player's page
// (police-play.js): arrive() says where from, driver() keeps them on the streets. With no call out nothing runs here.
import {dispose,group} from './art.js'
import {flash} from './patrol.js'
import {ambulanceCar} from './van-art.js'
import {homeNear,fireEngine,takeOut,placeOut,stands,bringBack,bindSight} from './depots.js'
import {graphSteps,nearest,route,track} from './couriers-rules.js'
import {units,drivable,enter,offRoad,shorter,homeward,unseen,tripOf,paced,placeOf,phaseOf,pack,unpack,lineOf,work,TURN,VIEW} from './callout-rules.js'
import {headingOf,headingTo} from './facing.js'
import {approach} from './police.js'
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
// A car's way home from {x,z,a} at a calm pace: {at(seconds), seconds, bay} or null while the streets are not ready.
// yard: whether it is one of those that stand there.
export function away(kind,from,own=null,yard=true){
  const g=graph()
  if(!g)return null
  const home=homeNear(kind,from.x,from.z),bay=yard?freeBay(home,own,units.patrol):null
  const go=homeward(g,{from,home:home&&{...home,bays:bay?[bay]:[]}})
  if(!go)return null
  const trip=tripOf(go.line,11,{rest:true,half:units.patrol.half}),q={}
  if(go.bay&&bay)takeOut(bay)
  return {seconds:trip.seconds+TURN,bay:go.bay?bay:null,at(t){
    trip.at(t-TURN,q)
    if(t<TURN){const f=t/TURN;q.a=from.a+Math.atan2(Math.sin(q.a-from.a),Math.cos(q.a-from.a))*f*f*(3-2*f)}
    return q
  }}
}
// ---- Fire engines and ambulances: one line there, one home, by the clock.
const makers={
  fire(){const {g,lights}=fireEngine(outside);return {g,lit(on){const t=net.now()/1000;lights.forEach((l,k)=>{l.visible=on&&blink(t,k)})}}},
  ambulance(){const g=group(outside),car=ambulanceCar(g);return {g,lit:on=>flash(car,'Van',on?net.now()/1000:null)}},
}
function begin(kind,o,by){
  const come=unpack(o.p),back=o.b?unpack(o.b):null,u=units[kind]
  if(!come||!Number.isFinite(o.t)||!Number.isFinite(o.v)||calls.length>=most)return null
  const v=Math.max(4,Math.min(u.v*1.4,o.v)),c={kind,by,unit:u,x:o.x,z:o.z,t0:o.t/1000,stay:work[kind],bay:Array.isArray(o.h)?{x:o.h[0],z:o.h[1]}:null,home:null,
    come:tripOf(come,v,{rest:!!o.r,half:u.half}),back:back&&tripOf(back,11,{rest:true,half:u.half}),park:Array.isArray(o.h2)?{x:o.h2[0],z:o.h2[1]}:null,q:{},look:0}
  for(const b of [c.bay,c.park])if(b)takeOut(b)
  Object.assign(c,makers[kind]());c.g.rotation.order='YXZ';calls.push(c);coming();move(c,net.now()/1000,true)
  return c
}
const finite=(...n)=>n.every(Number.isFinite)
// A vehicle of this kind to {x,z}: the call, or null when it cannot set out now (ask again a moment later).
export function send(kind,target){
  if(calls.length>=most)return null
  const home=homeNear(kind,target.x,target.z),c=arrive(kind,target,{home,field:'straight'})
  if(!c)return null
  const u=units[kind],rest=c.from==='home',v=paced(c.line,u,u.time,rest),end=c.line.at(-1)
  const bay=freeBay(home,c.place,u),go=homeward(streets.g,{from:{x:end[0],z:end[1]},home:home&&{...home,bays:bay?[bay]:[]}}),r1=n=>Math.round(n*10)/10
  const park=go?.bay?bay:null
  const o={k:kind,x:r1(target.x),z:r1(target.z),t:Math.round(net.now()),v:r1(v),r:rest?1:0,p:pack(c.line,60),...go&&{b:pack(go.line,75)},...c.place&&{h:[c.place.x,c.place.z]},...park&&{h2:[park.x,park.z]}}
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
    const c=calls[i];c.phase=phaseOf(c,now);move(c,now);c.lit(c.phase!=='leave')
    c.g.visible=p.room==='city'&&!w.game
    if(c.phase==='leave'&&now-c.t0-c.come.seconds-c.stay>TURN&&mayGo(c,{...c.q,y:c.g.position.y},c.unit))end(c)
  }
})
// ---- A car that follows somebody: along the streets while they are far or behind houses, straight at them close by.
// step(goal, metres): moves q (a position) and answers the heading.
export function driver(q,line=null,a=0){
  let way=line?.length>1?track(line):null,d=0,goal=null,next=0
  const at={},clear=to=>!G.walls.some(b=>b.line?b.maxX>Math.min(q.x,to.x)-1&&b.minX<Math.max(q.x,to.x)+1&&b.maxZ>Math.min(q.z,to.z)-1&&b.minZ<Math.max(q.z,to.z)+1&&cuts(b,q,to):false)
  const cuts=(b,from,to)=>{const n=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z));for(let i=1;i<n;i++)if(b.h>from.y+1&&inside(b,from.x+(to.x-from.x)*i/n,from.z+(to.z-from.z)*i/n,.6))return true;return false}
  let open=false,looked=0
  return {
  // B2238: where it will be m metres on, off metres to the right of that (police-care.js looks there for people).
  ahead(to,m,off,out){
    let h
    if(!open&&way&&d<way.length-.5){way.at(Math.min(way.length,d+m),at);out.x=at.x;out.z=at.z;h=at.heading+Math.PI}
    else{h=headingTo(q,to);const n=Math.min(m,Math.hypot(to.x-q.x,to.z-q.z));out.x=q.x-Math.sin(h)*n;out.z=q.z-Math.cos(h)*n}
    out.x+=Math.cos(h)*off;out.z-=Math.sin(h)*off
  },
  step(to,metres,dt=.016){
    if(!(metres>0))return a
    const far=Math.hypot(to.x-q.x,to.z-q.z)
    if(G.elapsed>=looked){looked=G.elapsed+.25;open=far<26&&clear(to)}
    if(!open){
      goal??={x:to.x,z:to.z}
      if((!way||d>=way.length-.5||Math.hypot(goal.x-to.x,goal.z-to.z)>12)&&G.elapsed>=next){
        next=G.elapsed+1;goal={x:to.x,z:to.z}
        const g=graph(),s=g&&nearest(g,q.x,q.z,40),t=s&&nearest(g,to.x,to.z,80),legs=t&&route(g,s,t,1500),l=lineOf(legs)
        if(l.length>1){way=track([[q.x,q.z],...l]);d=0}else if(g)way=null
      }
      if(way&&d<way.length-.5){
        d=Math.min(way.length,d+metres);way.at(d,at)
        q.x=at.x;q.z=at.z
        const want=at.heading+Math.PI;a+=Math.atan2(Math.sin(want-a),Math.cos(want-a))*(1-Math.exp(-9*dt))
        return a
      }
    }else if(way){way=null;goal=null}
    const want=headingTo(q,to);approach(q,want,Math.min(far,metres),G.walls)
    a+=Math.atan2(Math.sin(want-a),Math.cos(want-a))*(1-Math.exp(-9*dt));return a
  }}
}
// The traffic waits behind them and makes room before one with its siren on. siren(o): a police car this page drives.
export const siren=(actor,on)=>{if(on)sirens.add(actor);else sirens.delete(actor)}
onSetup(()=>{bindSight((q,kind)=>unwatched(q,units[kind]||units.squad));town.movers.push(()=>{
  if(!calls.length&&!sirens.size)return []
  const list=[]
  for(const c of calls){
    const {x,y,z}=c.g.position,a=c.q.a
    list.push({x,y,z,a,ride:true,half:c.unit.half,v:c.q.v})
    if(c.phase==='come')list.push(...sirenClaims(x,y,z,a))
  }
  for(const o of sirens){if(!o.parent){sirens.delete(o);continue}const {x,y,z}=o.position,a=o.rotation.y;list.push({x,y,z,a,ride:true},...sirenClaims(x,y,z,a))}
  return list
})})
testApi({callout:{log,get live(){return calls.map(c=>({kind:c.kind,by:c.by,phase:c.phase,x:c.g.position.x,y:c.g.position.y,z:c.g.position.z,a:c.q.a,t0:c.t0,seconds:c.come.seconds,bay:c.bay}))},viewers,unwatched,send,graph}})
