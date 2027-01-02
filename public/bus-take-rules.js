// B2443: taking a city bus or a trolleybus: who may be taken, who sits in it (one number a person, as in a car: car-people-rules.js), who does what
// when, by the shared clock, and where each of them goes, so that nobody passes through the bus, its cab or another. Pure, for bus-take.js,
// the server's check and the tests. In the bus's own frame +x is its right side, where the doors are, and +z its back; metres, seconds.
import {shapes,bodyOf} from './transit-kinds-rules.js'
import {cabins} from './buswalk-rules.js'
import {parseId,start,timetable,trip,point} from './transit.js'
import {ownTime} from './transit-late.js'
import {draws,temper} from './car-people-rules.js'
import {smooth,along,lengthOf,wayTo,toWorld,toLocal,PACE} from './carjack-rules.js'
import {headingOf} from './facing.js'
import {hulls} from './thing-rules.js'

const clamp=u=>Math.max(0,Math.min(1,u)),mix=(a,b,u)=>a+(b-a)*u
export const SIZE=hulls.Bus.size,HALF=SIZE[0]/2,DOORS=shapes[1].doors[0],FLOOR=cabins[1].floor
// Only the city's own buses and trolleybuses of one section: no tram, train or coach with a ticket, no free ski bus, no mission's ride.
export const takeable=(r,k=0)=>!!r&&(r.mode===1||r.mode===2)&&!r.special&&!r.fare&&!r.free&&bodyOf(r,k)!=='long'
export const typeOf=r=>r.mode===2?'Troll':'Bus'
export const SLOW=3 // m/s: one stuck in the traffic, no faster
// Whether one on foot at q (in the bus's frame) is at the driver's door, where E held takes the bus.
export const atFront=q=>q.x>HALF-.1&&q.x<HALF+2&&Math.abs(q.z-DOORS[0]+.15)<1.25
export const HOLD=.55 // s E is held

// ---- The places. wait: outside the front door; by: in the aisle behind it; seat: the driver's; beside: between the cab and the door; step: in the doorway.
const Z=DOORS[0]
export const P={wait:{x:HALF+.55,z:Z},step:{x:.98,z:Z},by:{x:.3,z:Z+.38},seat:{x:cabins[1].cab.x,z:-5.25},beside:{x:.3,z:-5.3},out:{x:HALF+1.35,z:Z-.25}}
export const wayFrom=q=>{const d={half:HALF-.05,hinge:Z-.8-.62,length:1},way=wayTo(q,d,1,SIZE);way[way.length-1]={...P.wait};return way}
// When what happens, in seconds since E. mood: the driver's; shut: the doors are, so they have to be pushed open first.
// in: beside the driver · pull: up from the seat · up: on their feet · door: in the doorway · out: on the pavement · take: the bus is the player's.
export function times(mood,walk,shut=false){
  const opened=walk+(shut?.9:0),inside=opened+.75,grip=inside+.2,pull=grip+(mood==='holds'||mood==='fights'?1:.15),up=pull+.65,door=up+.7,out=door+.55
  return {walk,open:walk,opened,in:inside,grip,pull,up,door,out,take:out+.7,end:out+.7}
}
export const walkOf=way=>Math.max(.25,Math.min(1.7,lengthOf(way)/PACE))
const leg=(t,list)=>{ // [[second, place], …]: from one to the next
  let i=1;while(i<list.length-1&&t>list[i][0])i++
  const [a,p]=list[i-1],[b,q]=list[i],u=smooth(t,a,b);return {x:mix(p.x,q.x,u),z:mix(p.z,q.z,u),dx:q.x-p.x,dz:q.z-p.z,moves:t>a&&t<b&&(p.x!==q.x||p.z!==q.z)}
}
// Up the step: how high the feet are at x.
export const rise=x=>FLOOR*(1-smooth(x,HALF-.32,HALF+.12))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Who takes it, at second t: where, the way they look (a figure's turn in the bus's frame), how high, and how far each hold is.
export function taker(t,T,way){
  if(t<T.walk){const q=along(way,smooth(t,0,T.walk)),a=headingOf(q.dx,q.dz),face=Math.PI/2;return {x:q.x,z:q.z,y:0,a:face+wrap(a-face)*(1-smooth(t,T.walk-.2,T.walk)),walking:true,push:0,hold:0,sit:0}}
  const q=leg(t,[[T.opened,P.wait],[T.in,P.by],[T.out-.1,P.by],[T.out+.25,P.beside],[T.take,P.seat]])
  const toDriver=Math.PI/2*.45,a=q.moves?headingOf(q.dx,q.dz):t<T.opened?Math.PI/2:toDriver
  return {x:q.x,z:q.z,y:rise(q.x),a:t>T.out+.25?mix(headingOf(-1,0),0,smooth(t,T.out+.3,T.take)):a,walking:q.moves,push:smooth(t,T.open-.1,T.open+.1)*(1-smooth(t,T.opened-.1,T.opened+.1))*(T.opened>T.open?1:0),
    hold:smooth(t,T.grip-.15,T.grip)*(1-smooth(t,T.door-.1,T.door+.15)),sit:smooth(t,T.out+.35,T.take)}
}
// The driver on the way out.
export function driver(t,T){
  const q=leg(t,[[T.pull,P.seat],[T.up,P.beside],[T.door,P.step],[T.out,P.out]]),sit=1-smooth(t,T.pull,T.pull+.5)
  return {x:q.x,z:q.z,y:rise(q.x),sit,a:mix(0,headingOf(1,.2),smooth(t,T.pull+.1,T.up)),walking:t>T.pull+.3}
}

// ---- Who rides in it. Four to ten, each of the same number, mood and door for everybody and every time.
export const LEAST=4,MOST_RIDERS=10
export const driverOf=id=>({seat:'driver',n:Math.floor(draws('bussijuht '+id)()*256)&~7,role:'busman'}) // in the company's dark blue
export const moodOf=id=>{const m=temper('buss'+id,{role:'driver',seat:'driver'});return m==='fights'?'holds':m}
export function riders(id){
  const draw=draws('reisijad '+id),n=LEAST+Math.floor(draw()*(MOST_RIDERS-LEAST+1)),list=[]
  for(let i=0;i<n;i++){const u=draw();list.push({i,n:Math.floor(draw()*256),mood:u<.45?'scared':u<.72?'angry':'calm'})}
  // One who films, one old who scolds, one who stays in the seat: three others of them.
  const kinds=['films','old','stays'],from=Math.floor(draw()*n);kinds.forEach((mood,k)=>{const q=list[(from+k*Math.max(1,Math.floor(n/3)))%n];q.mood=mood})
  const old=list.find(q=>q.mood==='old');if(old)old.n=old.n&~24|24 // grey hair
  return list
}
export const LASTS=.85
// Who gets out by which door and when: [{i, n, mood, door, z, dir: along the pavement to the front (-1) or the back, at, lasts}]. Who stays has at: null.
// The old one is the last at the door, so nobody has to go round them.
// open: the doors that have room before them.
export function exits(id,T,people=riders(id),open=[0,1,2]){
  const next=[T.out+1.3,T.up+.1,T.up+.45],out=[],go=people.filter(q=>q.mood!=='stays').sort((a,b)=>(a.mood==='old')-(b.mood==='old')||a.i-b.i)
  go.forEach((q,k)=>{const want=k%5===4?0:k%2?1:2,door=open.includes(want)?want:open[k%open.length],lasts=q.mood==='old'?1.7:LASTS,at=next[door];next[door]=at+lasts+.3;out.push({...q,door,z:DOORS[door],dir:k%4<2?1:-1,at,lasts})})
  for(const q of people)if(q.mood==='stays')out.push({...q,door:1,z:DOORS[1],dir:1,at:null,lasts:LASTS})
  return out
}
export const clearAt=list=>Math.max(...list.filter(q=>q.at!==null).map(q=>q.at+q.lasts))+.35
// Where one is on the way through their door, u 0-1.
export function exitAt(q,u){
  const k=clamp(u),x=mix(.35,HALF+.95,k);return {x,z:q.z+q.dir*.3*smooth(k,.6,1),y:rise(x),a:headingOf(1,0)}
}
export const HALTED={speed:.4,wait:1.2,off:25} // the one who stayed gets out when the bus has come so many metres and stands again so long

// ---- What they do on the pavement: steps as in carjack-rules.js story(). kerb, away, off: off the road there, along it, and where they walk in the end.
export function story(mood,{at,car,kerb,away,off}){
  const s=toLocal(car,at),W=(x,z)=>toWorld(car,{x,z}),end=[{do:'phone',for:7},{do:'look',for:3},{go:off,pace:1.35,last:true}]
  if(mood==='scared')return [{go:kerb,pace:3},{go:away,pace:3.7,hands:1},{do:'look',for:3},...end]
  if(mood==='pleading')return [{do:'stumble',for:.55},{do:'plead',for:9,till:'gone'},{do:'despair',for:2.6},{go:kerb,pace:1.5},...end]
  if(mood==='angry')return [{go:W(s.x+.9,s.z),pace:1.6},{do:'fist',for:14,till:'gone'},{do:'fist',for:2.4},{go:kerb,pace:1.6},...end]
  if(mood==='holds')return [{do:'stumble',for:.55},{do:'fist',for:20,till:'gone'},{go:W(s.x,s.z-11),pace:4.4,chase:true},{do:'fist',for:3},{do:'despair',for:2},{go:kerb,pace:1.5},...end]
  if(mood==='films')return [{go:W(s.x+2.6,s.z),pace:1.7},{do:'film',for:40,till:'gone'},{do:'film',for:4},{do:'look',for:2},{go:off,pace:1.3,last:true}]
  if(mood==='old')return [{go:W(s.x+.8,s.z),pace:.9},{do:'scold',for:22,till:'gone'},{do:'scold',for:4},{go:kerb,pace:.8},{do:'look',for:5},{go:off,pace:.85,last:true}]
  return [{go:kerb,pace:1.5},{do:'look',for:25,till:'gone'},...end]
}
// Whoever waited at the stop: back from the bus first.
export const backOff=(car,at,clear)=>{
  const s=toLocal(car,at),x=Math.max(s.x+.5,HALF+2.6);let to=null
  for(const far of [x,x-.5,x-1]){const q=toWorld(car,{x:far,z:s.z});if(far>s.x&&clear(q)){to=q;break}}
  return [...to?[{go:to,pace:1.7,back:true}]:[],{do:'look',for:30,till:'gone'},{do:'look',for:8}]
}

// ---- The record in the city's state, bus:<line>:<departure>. Without `taken` somebody is at it; with it the departure is gone for everybody until its trip is over.
export const MOST=14,GRAB=14e3,REACH=26 // REACH: m from the player to where the timetable has the bus, and some for what either sees late
const finite=(...v)=>v.every(Number.isFinite)
export const validTake=(key,o)=>!!o&&typeof o==='object'&&typeof o.id==='string'&&key==='bus:'+o.id&&!!parseId(o.id)&&finite(o.at,o.x,o.z,o.a)&&Number.isSafeInteger(o.by)&&
  (o.shut===undefined||o.shut===true)&&(o.doors===undefined||Number.isInteger(o.doors)&&o.doors>0&&o.doors<8)&&
  (o.from===undefined||Array.isArray(o.from)&&o.from.length===3&&finite(...o.from))&&(o.taken===undefined||Number.isFinite(o.taken)&&o.taken>=o.at&&Number.isFinite(o.until))
export const stale=(o,now)=>!o.taken&&now-o.at>GRAB
// When its trip is over, ms of the shared clock: with what a vehicle may be late at the most.
export const over=(r,k)=>Math.round((start(r,k)+timetable(r).gone+300)*1000)
// The server's word on a change of the city's state by player p: '' or why not. line(i): the line of that index. What it says of `until` is the server's own.
export function judge(change,values,p,now,line){
  for(const [key,o] of Object.entries(change)){
    if(key.startsWith('ride:bus:')){
      // Such a ride comes from nowhere but a bus the same player has just taken.
      if(o&&!values[key]){const q=change['bus:'+key.slice(9)];if(!q?.taken||q.by!==p.id)return 'ride'}
      continue
    }
    if(!key.startsWith('bus:'))continue
    const was=values[key]
    if(o===null){if(was&&!(was.taken?now>was.until:was.by===p.id||stale(was,now)))return 'gone';continue}
    if(!validTake(key,o)||o.by!==p.id)return 'shape'
    if(was?.taken||was&&was.by!==p.id&&!stale(was,now))return 'had'
    const {index,k}=parseId(o.id),r=line(index),q=r&&takeable(r,k)&&trip(r,ownTime(r,k,now/1000))
    if(!q||q.state==='end')return 'trip'
    const at=point(r,q.d);if(Math.hypot(at.x-p.x,at.z-p.z)>REACH)return 'far'
    if(o.taken){if(!was||was.by!==p.id||!change['ride:bus:'+o.id])return 'order';o.until=over(r,k)}
  }
  return ''
}
// The records of trips that are over, for the server to drop on the way.
export const spent=(values,now)=>Object.keys(values).filter(k=>k.startsWith('bus:')&&values[k]&&(values[k].taken?now>values[k].until:now-values[k].at>60e3))
// The departures gone, {id: until s}, of a state.
export const goneOf=values=>Object.keys(values).filter(k=>k.startsWith('bus:')&&values[k]?.taken).map(k=>[values[k].id,values[k].until/1000])
