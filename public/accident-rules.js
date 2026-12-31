// B1193 (M126): the traffic reacts to an accident. A car of the traffic that a player's vehicle hits hard enough stops
// with its hazard lights on (smoking after a hard hit), its driver gets out, looks at the damage and shouts, and may
// call the police on the player who caused it. The traffic behind slows, queues and then goes round it (spacing.js
// detour), honking more often while it waits; passers-by stop to look and some take a photo. After 60–90 s, or once
// nobody is near, the driver gets back in and drives off slowly, and the car returns to the traffic out of view.
// Pure, for accident.js, the server's check and the tests.
import {validCourse} from './shoved-rules.js'
import {validFell} from './topple-rules.js'
import {maxWanted} from './chase.js'
import {crushSide} from './crush-rules.js'

// Speed into the car (m/s, physics.js lastHit.normal) from which a hit is an accident, and from which it is hard.
export const HIT=4,HARD=11
export const accident=normal=>normal>=HIT?{hard:normal>=HARD}:null
// A small stable hash of a traffic car's id ("tx,tz,seed"), the same on every client.
export function hash(s){
  let h=2166136261
  for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619)
  return h>>>0
}
// Seconds from the crash until it is cleared: 60 to 90, by the car.
export const clearTime=id=>60+hash(id)%31
// It is cleared early, but not before EARLY seconds, once no player is within AWAY metres.
export const EARLY=30,AWAY=150
export const clearing=(t,until,nearest)=>t>=until||t>=EARLY&&!(nearest<=AWAY)

// The driver's story in seconds since the crash: stunned in the seat, out at the door and round to the front, a look
// at the damage, shouting, a phone call to the police when one was made, then waiting by the kerb.
export const OUT=2.5,LOOK=5,SHOUT=9,CALL=14,CALLING=7,CALM=24
export function stage(t,called=false){
  if(t<OUT)return 'stunned'
  if(t<LOOK)return 'out'
  if(t<SHOUT)return 'look'
  if(t<CALL)return 'shout'
  if(called&&t<CALL+CALLING)return 'call'
  if(t<CALM)return 'shout'
  return 'wait'
}
// Hazard lights: on from 0.8 s, blinking at 1.5 Hz. Smoke after a hard hit, thinning out over a minute.
export const blink=t=>t>=.8&&(t*1.5)%1<.5
export const smoke=(hard,t)=>hard&&t>=0?Math.max(0,1-t/70):0

// B1783: the dents of the car: on the side the shove came from (the slide's way in its own frame), a hard hit two deep.
export function dents({from,x,z,hard}){
  if(!from)return null
  const dx=x-from[0],dz=z-from[1]
  if(Math.hypot(dx,dz)<.05)return null
  const out=[0,0,0,0];out[crushSide(dx,dz,from[2])]=hard?2:1;return out
}

// The driver calls the police on whoever caused it when that player is still within NEAR metres at CALL; two in three do.
export const NEAR=30
export const calls=(id,d)=>d<=NEAR&&hash(id)%3!==0
// The wanted level after the call: a star for a few seconds, or a little more on top of a chase.
export const report=wanted=>Math.min(maxWanted,wanted>0?wanted+4:8)

// Traffic passing within SLOW metres of a wreck slows down to look: 2 m/s beside it, the usual 7 at SLOW.
export const SLOW=30
export const passSpeed=d=>d>=SLOW?Infinity:2+5*Math.max(0,d)/SLOW
// Where a car of the traffic is from a wreck: ahead, the metres to the wreck along the car's heading (yaw is the
// actor's rotation.y, so it faces (-sin, -cos)); side, how far the wreck is off that line.
export function relative(car,yaw,wreck){
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),x=wreck.x-car.x,z=wreck.z-car.z
  return {ahead:x*fx+z*fz,side:Math.abs(x*fz-z*fx)}
}
// In the queue behind a wreck: in its lane, within QUEUE metres behind it and (nearly) standing.
export const QUEUE=45,LANE=2.6
export const queued=({ahead,side},speed)=>ahead>0&&ahead<=QUEUE&&side<LANE&&speed<1.5
// Past it: a car that was behind it in its lane now has it behind.
export const past=({ahead,side})=>ahead<-3&&side<8
// A car waiting behind a wreck honks every 3 to 6 s (by its seed) instead of every 11 s, and is heard from further off.
export const hornGap=seed=>3+Math.abs(seed|0)%4
export const HEAR=45

// Passers-by within LOOKERS metres in the first WATCH seconds stop and look for 6 to 14 s; one in four walks on, one in
// three takes a phone photo.
export const LOOKERS=26,WATCH=40
export function onlooker(id,d,t){
  if(!(d<=LOOKERS)||!(t>=0)||t>WATCH)return null
  const h=hash('look'+id)
  if(h%4===0)return null
  return {look:6+(h>>>3)%9,photo:(h>>>7)%3===0}
}

// What the driver says. Most of these are voiced already (lines.js, jostle-rules.js).
export const lines={
  look:['Oh ei, mu auto!','No vaata nüüd seda!'],
  blame:['Sina! Sa sõitsid mulle just otsa!','Vaata ette!','Kuhu sa tormad?'],
  shout:['Hei!','Ettevaatust!','No vaata nüüd seda!'],
  call:['Halloo, politsei? Siin on avarii.','Politsei! Appi!']
}
export const line=(id,kind,n=0)=>lines[kind][(hash(id)+n)%lines[kind].length]

// The way out once it is cleared: along the nearest street line within REACH metres, in the direction the car faces,
// keeping `keep` metres to the right of it. lines: [[x,z],…] polylines. Returns a unit direction or null off the streets.
export const REACH=12
export function follow(lines,x,z,fx,fz,keep=0){
  let best=REACH,out=null
  for(const line of lines)for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
    if(len<.1)continue
    const ux=dx/len,uz=dz/len,f=Math.max(0,Math.min(len,(x-ax)*ux+(z-az)*uz)),px=ax+ux*f,pz=az+uz*f
    const d=Math.hypot(x-px,z-pz)
    if(d>=best)continue
    best=d
    const s=ux*fx+uz*fz<0?-1:1,tx=ux*s,tz=uz*s
    // Six metres on along the line, `keep` to its right ((-dz, dx) of the heading, as in traffic.js).
    const gx=px+tx*6-tz*keep-x,gz=pz+tz*6+tx*keep-z,g=Math.hypot(gx,gz)||1
    out={dx:gx/g,dz:gz/g}
  }
  return out
}
// The signed metres to the right of the nearest street line, for follow()'s keep.
export function offset(lines,x,z,fx,fz){
  let best=REACH,keep=0
  for(const line of lines)for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
    if(len<.1)continue
    const ux=dx/len,uz=dz/len,f=Math.max(0,Math.min(len,(x-ax)*ux+(z-az)*uz)),px=ax+ux*f,pz=az+uz*f,d=Math.hypot(x-px,z-pz)
    if(d>=best)continue
    best=d
    const s=ux*fx+uz*fz<0?-1:1
    keep=(x-px)*-uz*s+(z-pz)*ux*s
  }
  return keep
}
// How the drive-off goes: up to LEAVE m/s, gaining a metre a second each second.
export const LEAVE=4.5
export const leaveSpeed=(speed,dt,blocked)=>blocked?0:Math.min(LEAVE,speed+dt)

// The shared record of an accident (room state crash:<id>), as the server checks it.
const finite=(...v)=>v.every(Number.isFinite)
export function validCrash(key,o){
  return !!o&&typeof o==='object'&&typeof o.id==='string'&&o.id.length<=64&&key==='crash:'+o.id&&typeof o.type==='string'&&o.type.length<=24&&
    finite(o.x,o.z,o.a,o.at,o.until)&&o.until>o.at&&o.until-o.at<=120000&&typeof o.hard==='boolean'&&
    (o.by===undefined||Number.isSafeInteger(o.by))&&(o.color===undefined||Number.isInteger(o.color)&&o.color>=0&&o.color<=0xffffff)&&
    (o.called===undefined||Number.isFinite(o.called))&&
    // B1147: shoved, it slid from where it was hit (from: x, z, a; not far) in slide seconds since shoved.
    (o.from===undefined||Array.isArray(o.from)&&o.from.length===3&&finite(...o.from)&&Math.hypot(o.from[0]-o.x,o.from[1]-o.z)<=20)&&
    (o.slide===undefined||Number.isFinite(o.slide)&&o.slide>=0&&o.slide<=3)&&(o.shoved===undefined||Number.isFinite(o.shoved))&&(o.way===undefined||validCourse(o.way))&& // B1996: way, its legs from wall to wall
    // B2329: how it was struck (m/s over the ground and rad/s), and its whole tumble.
    (o.v===undefined||Array.isArray(o.v)&&o.v.length===3&&finite(...o.v)&&o.v.every(n=>Math.abs(n)<40))&&(o.fell===undefined||validFell(o.fell,o))
}
// At most this many accidents stand in the city at once.
export const MOST=12
