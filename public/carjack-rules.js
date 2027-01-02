// B2426: how somebody is taken out of their own car: who does what when, by the shared clock, and where each of them goes, so that nobody
// passes through the car, its doors or another. Pure, for carjack.js, the server's check and the tests.
// In the car's own frame +x is its right side and +z its back; metres, seconds, radians. d: its front door (acts.js doors).
import {headingOf} from './facing.js'
import {hulls} from './thing-rules.js'
import {peopleOf,temper} from './car-people-rules.js'

const clamp=u=>Math.max(0,Math.min(1,u)),mix=(a,b,u)=>a+(b-a)*u
export const smooth=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
export const toLocal=(car,q)=>{const dx=q.x-car.x,dz=q.z-car.z,c=Math.cos(car.a),s=Math.sin(car.a);return {x:dx*c-dz*s,z:dx*s+dz*c}}
export const toWorld=(car,{x,z})=>{const c=Math.cos(car.a),s=Math.sin(car.a);return {x:car.x+x*c+z*s,z:car.z-x*s+z*c}}

// ---- The doors. ROOM: half a person's width, as it has to fit past a door and past somebody else.
export const ROOM=.25,SWING=1.15
// The back door of a car with one, in the same words as the front one.
export const rearDoor=d=>({...d,hinge:d.hinge+d.length+.05,length:.8})
export const seatAt=d=>d.hinge+d.length*.62
// The places about a door, x for the right-hand side: stand: who opens it; mouth: in the doorway; out: on one's feet outside, past the leaf,
// `room` metres off the car: FAR, or as much less as another car or a wall leaves, TIGHT at least.
export const FAR=1.75,TIGHT=1.15
export function places(d,room=FAR){
  const z=seatAt(d)
  return {seat:{x:.42,z},stand:{x:d.half+.5,z:z+.8},mouth:{x:d.half+.4,z:z+.1},out:{x:d.half+room,z:z+.14}}
}
// The leaf of a door open by u (0-1): from its hinge to its edge.
export const leaf=(d,side,u=1)=>[{x:side*d.half,z:d.hinge},{x:side*(d.half+Math.sin(SWING*u)*d.length),z:d.hinge+Math.cos(SWING*u)*d.length}]

// ---- The one who takes it.
// A car that drives is stopped first: how far on and in how long; who is pulled out of one that went faster than FALL goes down.
export const FALL=4.5
export const halt=speed=>{const v=Math.max(0,Math.min(9,Math.abs(speed)||0));return {way:+(v*v/12).toFixed(2),time:+(v/6).toFixed(2)}}
// The way on foot from `from` to the door on that side, round the ends of the car.
export function wayTo(from,d,side,[wide,long]){
  const to=places(d).stand,x=side*(wide/2+.45),end=long/2+.4,out=[{x:from.x,z:from.z}],last={x:side*to.x,z:to.z}
  if(side*from.x<wide/2+.25){
    const e=Math.abs(from.z)>long/2-.1?Math.sign(from.z):Math.abs(-end-from.z)+Math.abs(-end-to.z)<Math.abs(end-from.z)+Math.abs(end-to.z)?-1:1
    if(side*from.x<-wide/2){if(Math.abs(from.z)<end)out.push({x:-x,z:e*end});out.push({x,z:e*end})}
    else out.push({x,z:Math.abs(from.z)<end?e*end:from.z})
  }
  out.push(last);return out
}
export const lengthOf=way=>way.slice(1).reduce((n,q,i)=>n+Math.hypot(q.x-way[i].x,q.z-way[i].z),0)
export function along(way,u){
  let left=lengthOf(way)*clamp(u)
  for(let i=1;i<way.length;i++){
    const a=way[i-1],b=way[i],l=Math.hypot(b.x-a.x,b.z-a.z)
    if(left<=l||i===way.length-1){const k=l?Math.min(1,left/l):1;return {x:mix(a.x,b.x,k),z:mix(a.z,b.z,k),dx:b.x-a.x,dz:b.z-a.z}}
    left-=l
  }
}
export const PACE=4.4 // m/s to the door
// B2453: seconds with the hand on the handle before it opens, and that the door takes: shorter, one standing beside it saw no more than a jump.
export const HAND=.2,OPEN=.42
// When what happens, in seconds since E. mood: of the one at that door, null when nobody is left in front; over: whether they sit on the far side and are pulled across.
// open, opened: the door · grip: hands on them · pull, out: from the seat onto their feet · take: the car is the player's · shove: they push back instead.
export function times(mood,walk,over=false){
  if(!mood){const open=walk+HAND,opened=open+OPEN;return {walk,tug:0,open,opened,grip:opened,out:opened,take:opened+.05,end:opened+.05}} // nobody at that door
  const tug=mood==='holds'?1.1:0,open=walk+tug+HAND,opened=open+OPEN,grip=opened+.04
  if(mood==='fights')return {walk,tug,open,opened,grip,shove:grip+.28,out:grip+1.15,end:grip+1.2}
  const pull=grip+(mood==='holds'?.75:.14),out=pull+.68+(over?.3:0)
  return {walk,tug,open,opened,grip,pull,out,take:out+.06,end:out+.06}
}
// The one who takes it at second t: where, which way they look (a figure's turn in the car's frame), and how far each hold is.
export function taker(t,T,way,side){
  const on=along(way,smooth(t,0,T.walk)),walking=t<T.walk-.02,face=side*Math.PI/2
  let {x,z}=on,a=walking&&Math.hypot(on.dx,on.dz)>.05?headingOf(on.dx,on.dz):face
  a=face+wrap(a-face)*(1-smooth(t,T.walk-.22,T.walk))
  // The door open, they turn from its handle to the seat and who is in it.
  a+=wrap(headingOf(-side,-.75)-face)*smooth(t,T.open+.1,T.opened+.1)
  const act=T.pull??T.shove,pull=T.pull?smooth(t,T.pull-.12,T.pull+.1)*(1-smooth(t,T.out-.1,T.out+.05)):0,grip=act?smooth(t,T.grip-.1,T.grip)*(1-smooth(t,act+.1,act+.3)):0
  // Pushed back: off the door, and onto the back foot.
  const back=T.shove?smooth(t,T.shove,T.shove+.3):0
  x+=side*.9*back;z+=.35*back
  return {x,z,a,walking,reach:smooth(t,T.walk-.1,T.walk+.05)*(1-smooth(t,T.opened,T.grip+.05)),jerk:T.tug&&t>T.walk&&t<T.walk+T.tug?Math.sin((t-T.walk)/T.tug*Math.PI*4):0,
    hold:Math.max(pull,grip),pull,reel:back&&back*(1-smooth(t,T.shove+.3,T.shove+.8))}
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// How far the player's door is open at second t: a crack at each tug while it is held shut.
export const doorNow=(t,T)=>T.tug&&t<T.open?.07*Math.max(0,taker(t,T,[{x:0,z:0},{x:0,z:0}],1).jerk):smooth(t,T.open,T.opened)

// ---- Who gets out.
// Where a person is on the way out through a door, u 0-1: in the seat, in the doorway, on their feet past its leaf. over: from the other side.
// sit: 1 as one sits, 0 upright; y: how far over the road their feet are (a lorry's cab is high).
export function exitAt(u,d,side,over=false,room=FAR){
  const q=places(d,room),k=clamp(u),far=over?.3:0,slide=over?smooth(k,0,far):1,a=smooth(k,far,far+(1-far)*.5),b=smooth(k,far+(1-far)*.4,1),high=Math.max(0,d.sill-.42)
  return {x:side*(mix(mix(-q.seat.x,q.seat.x,slide),q.mouth.x,a)+(q.out.x-q.mouth.x)*b),z:mix(mix(q.seat.z,q.mouth.z,a),q.out.z,b),sit:1-smooth(k,far+(1-far)*.3,far+(1-far)*.75),y:high*(1-smooth(k,far+(1-far)*.35,far+(1-far)*.8))}
}
// Who gets out by which door and when, for the record o {id, type, side, ...} and its times T: [{seat, n, role, mood, side, door, over, at, lasts,
// pulled}]. The one at the player's door is pulled; the driver behind a pulled passenger gets out by their own door; who sits behind the player
// waits until the player is in.
export const LASTS=.7
const seatSide={driver:-1,front:1,left:-1,right:1}
export const inside=o=>peopleOf(o).filter(q=>!(o.out&&q.seat==='driver'))
export function exits(o,d,T,people=inside(o)){
  const near=people.find(q=>!['left','right'].includes(q.seat)&&seatSide[q.seat]===o.side)||people.find(q=>q.seat==='driver')
  const begin=T.pull??(T.shove?T.shove+.3:T.opened)
  let wait=0
  return people.map(q=>{
    const pulled=q===near,own=pulled?o.side:seatSide[q.seat],rear=q.seat==='left'||q.seat==='right',mood=temper(o.id,q)
    const at=pulled?begin:rear&&own===o.side?(T.take?T.take+.5:T.end+1.5):begin+.2+.18*wait++
    return {...q,mood,side:own,door:rear?'rear':'front',d:rear?rearDoor(d):d,over:pulled&&seatSide[q.seat]!==o.side,at,lasts:pulled&&T.pull?T.out-T.pull:LASTS,pulled,room:o.room?.[own>0?1:0]??FAR}
  })
}
// The mood that counts at the player's door.
export const moodAt=(o,people=inside(o))=>{
  const q=people.find(q=>!['left','right'].includes(q.seat)&&seatSide[q.seat]===o.side)||people.find(q=>q.seat==='driver')
  return q?{mood:o.calm&&temper(o.id,q)==='fights'?'holds':temper(o.id,q),over:seatSide[q.seat]!==o.side,who:q}:null
}

// ---- What they do once they stand on the road: a list of steps, each {do, for} seconds or {go:{x,z}, pace} metres a second, in the world.
// kerb: where they are off the road; away: along the street from there; off: where they walk in the end. Until the car has gone: till:'gone', at most for.
export function story(mood,{at,turn,car,size,kerb,away,off,first}){
  const s=toLocal(car,at),side=Math.sign(s.x)||1,W=q=>toWorld(car,q),[wide,long]=size
  const end=[{do:'phone',for:7},{do:'look',for:3},{go:off,pace:1.35,last:true}]
  if(mood==='scared')return [{do:'stumble',for:.55},{go:W({x:s.x+side*.9,z:s.z}),pace:1,back:true,hands:1},{do:'hands',for:.6},{go:kerb,pace:3.6},{go:away,pace:3.6},...end]
  if(mood==='pleading')return [{do:'stumble',for:.55},{do:'plead',for:6,till:'gone'},{do:'despair',for:2.6},{go:kerb,pace:1.5},...end]
  // Angry, and whoever held on to the wheel or came off worse in a fight.
  // by: a place beside the car, in its own frame, as it may settle a little in the player's hands.
  const beside=(x,z)=>({by:{x,z},go:W({x,z}),stays:true})
  return [{do:'stumble',for:.45},{do:'fist',for:first?3.4:5,till:'gone'},
    ...first?[{...beside(side*Math.max(Math.abs(s.x),wide/2+.42),long/2-.45),pace:2.4},{...beside(side*(wide/2+.42),long/2-.45),pace:2},{do:'thump',for:1.5,stays:true},{do:'fist',for:20,till:'gone',stays:true},{go:W({x:s.x,z:-8}),pace:4.6,chase:true},{do:'fist',for:3.2}]:[{do:'fist',for:1.5}],
    {go:kerb,pace:1.7},...end]
}
// Does the way from a to b (in the car's frame) go through its body, `room` metres wider than it is?
export function crosses(a,b,[wide,long],room=ROOM){
  const X=wide/2+room,Z=long/2+room;let from=0,to=1
  for(const [p,d,r] of [[a.x,b.x-a.x,X],[a.z,b.z-a.z,Z]]){
    if(Math.abs(d)<1e-9){if(Math.abs(p)>=r)return false;continue}
    const u=(-r-p)/d,v=(r-p)/d;from=Math.max(from,Math.min(u,v));to=Math.min(to,Math.max(u,v))
  }
  return to-from>1e-6
}
// Where to step next from a towards b round the body: b itself when nothing is in between, else the corner it is shortest by.
export function round(a,b,size){
  if(!crosses(a,b,size))return b
  const [wide,long]=size,X=wide/2+ROOM+.12,Z=long/2+ROOM+.12,corners=[[-X,-Z],[X,-Z],[X,Z],[-X,Z]].map(([x,z])=>({x,z})),far=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
  // Close up against it: a step away from it first.
  const dx=wide/2+ROOM-Math.abs(a.x),dz=long/2+ROOM-Math.abs(a.z)
  if(dx>0&&dz>0)return dx<dz?{x:Math.sign(a.x||1)*X,z:a.z}:{x:a.x,z:Math.sign(a.z||1)*Z}
  let best=null,least=Infinity
  for(const c of corners){
    if(crosses(a,c,size))continue
    let d=far(a,c)+far(c,b);if(crosses(c,b,size)){d=Infinity;for(const e of corners)if(e!==c&&!crosses(c,e,size)&&!crosses(e,b,size))d=Math.min(d,far(a,c)+far(c,e)+far(e,b))}
    if(d<least&&far(a,c)>.03){least=d;best=c}
  }
  return best||b
}
// One step of a person m {x, z, a, i, since, steps} by dt seconds. env: car {x,z,a} while it stands there, size, gone: whether it has driven off,
// free(x,z): nobody and nothing stands there. Answers what they do now: {do, speed, done}.
export const TURN=9
export function act(m,dt,env){
  m.since+=dt
  let s=m.steps[m.i]
  while(s&&(env.gone&&(s.till==='gone'||s.stays)||s.do&&m.since>=s.for)&&m.i<m.steps.length-1){m.i++;m.since=0;s=m.steps[m.i]}
  if(!s)return {do:'look',speed:0,done:true}
  if(!s.go)return {do:s.do,speed:0,age:m.since,done:m.i===m.steps.length-1&&m.since>=s.for}
  const goal=s.by&&env.car?toWorld(env.car,s.by):s.go
  let to=goal
  if(env.car&&!env.gone&&!s.inside){
    const a=toLocal(env.car,m),b=toLocal(env.car,to),n=round(a,b,env.size);if(n!==b)to=toWorld(env.car,n)
  }
  const dx=to.x-m.x,dz=to.z-m.z,left=Math.hypot(dx,dz),run=Math.min(left,s.pace*dt)
  if(left<.06&&to===goal||m.since>(s.most??25)){
    if(m.i===m.steps.length-1)return {do:'look',speed:0,done:true}
    m.i++;m.since=0;return {do:'go',speed:0,hands:s.hands}
  }
  const want=s.back?headingOf(-dx,-dz):headingOf(dx,dz);m.a+=Math.max(-TURN*dt,Math.min(TURN*dt,wrap(want-m.a)))
  // Somebody in the way: a step to the side round them, else a moment's wait.
  for(const turn of [0,.7,-.7,1.3,-1.3,1.75,-1.75]){
    const c=Math.cos(turn),n=Math.sin(turn),x=m.x+(dx*c-dz*n)/left*run,z=m.z+(dx*n+dz*c)/left*run
    if(turn&&env.car&&!env.gone&&crosses(toLocal(env.car,{x,z}),toLocal(env.car,{x,z:z+1e-4}),env.size,ROOM-.03))continue
    if(env.free(x,z,m)){
      m.x=x;m.z=z;m.stuck=0
      // To and fro before something is no way on either.
      const k=m.mark;if(!k||k.i!==m.i||Math.hypot(x-k.x,z-k.z)>.3)m.mark={i:m.i,x,z,at:m.since};else if(m.since-k.at>Math.max(1.5,.6/s.pace))break
      return {do:'go',speed:s.pace,hands:s.hands,back:s.back}
    }
  }
  // Shut in by a wall or a car: what comes next, after a moment.
  const idle=m.mark?.i===m.i&&m.since-m.mark.at>Math.max(1.5,.6/s.pace);m.stuck=idle?9:(m.stuck||0)+dt
  if(m.stuck>1.5&&m.i<m.steps.length-1){const at=m.i++;m.since=m.stuck=0;if(m.steps[at].stays)while(m.steps[m.i].stays&&m.steps[m.i].do!=='fist')m.i++}
  return {do:s.hands?'hands':'look',speed:0,done:m.stuck>1.5}
}

// ---- The record in the city's state, jack:<the car's id>, from E until the car is the player's (then it is a ride: and everybody hears that it
// is stolen) or it is broken off. fight: when the driver stood up to them (ms of the clock): then the car stands there empty.
export const MOST=12,LONG=90e3,GRAB=12e3
const finite=(...v)=>v.every(Number.isFinite)
export function validJack(key,o){
  return !!o&&typeof o==='object'&&typeof o.id==='string'&&o.id.length<=64&&key==='jack:'+o.id&&typeof o.type==='string'&&Object.hasOwn(hulls,o.type)&&
    finite(o.x,o.z,o.a,o.at,o.v)&&o.v>=0&&o.v<20&&Number.isSafeInteger(o.by)&&(o.side===1||o.side===-1)&&Array.isArray(o.from)&&o.from.length===3&&finite(...o.from)&&Math.hypot(o.from[0]-o.x,o.from[1]-o.z)<12&&
    (o.color===undefined||Number.isInteger(o.color)&&o.color>=0&&o.color<=0xffffff)&&['taxi','police','mupo','calm','out'].every(k=>o[k]===undefined||o[k]===true)&&(o.room===undefined||Array.isArray(o.room)&&o.room.length===2&&o.room.every(r=>r>=TIGHT&&r<=FAR))&&(o.fight===undefined||Number.isFinite(o.fight)&&o.fight>=o.at&&o.fight-o.at<3600e3)
}
// Left behind by somebody who is gone.
export const stale=(o,now)=>now-(o.fight??o.at)>(o.fight?LONG:GRAB)

// ---- The fight: who got out to it and how it goes, on the page of the one who began it. hits: blows until they lie; wind: seconds from one blow to the
// next; tires: then they have had enough, or when the player is off: far metres.
export const fight={hits:3,wind:[1.25,.5],near:1.25,pace:2.3,tires:22,far:11,damage:8}
