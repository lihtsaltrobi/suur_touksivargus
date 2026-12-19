// B1159 (M091): grabbing and moving the loose things of the street by hand, kept free of the browser so it can be
// tested. F (the pad's □ next to one) grabs the nearest thing within reach: a light one (a cone, a box, a crate, a
// café chair, B1200) is carried before the chest, a heavy one (a wheelie bin) is dragged along the ground on a slower
// walk. F again lets go: it falls with the player's own speed. Fire while carrying throws it the way one aims, with
// gravity and a small bounce; the weight decides how far. One thing at a time, never from a vehicle or in a menu, and
// the key or click that closes a menu does nothing (door-rules.js calm). Where it came to rest goes into the room
// state (only on a change, at most MOST, the oldest out), so the others and those who come later see it moved.
import {things} from './thing-rules.js'
import {hands} from './breakables-rules.js'
export {calm,settled} from './door-rules.js'

const g=9.81
// Within reach metres of the player's feet, and no more than a step above or below.
export const reach=1.8,step=1.2
// carry: in the hands, up to carryKg. drag: along the ground, up to dragKg, only what stands free or on wheels.
export const carryKg=12,dragKg=40
const wheeled=new Set(['bin'])
export function classOf(kind){
  const q=things[kind]
  if(!q||!(q.kg>0))return null
  if(q.loose&&q.kg<=carryKg)return 'carry'
  if((q.loose||wheeled.has(kind))&&q.kg<=dragKg)return 'drag'
  return null
}
export const grabbable=kind=>!!classOf(kind)
// The share of the walking pace left with it in the hands: a box hardly matters, a wheelie bin halves it.
export function burden(kind){
  const c=classOf(kind),kg=things[kind]?.kg||0
  return c==='carry'?Math.max(.8,1-kg/80):c==='drag'?Math.max(.45,Math.min(.7,1-kg/60)):1
}
// Where it is held, a the way the player looks (0 is -z). Carried: before the chest (B1200 hands). Dragged: a metre
// ahead on the ground, tipped back on its wheels by tilt.
export const dragAhead=1.05,tilt=.32
export function holdAt(kind,p,a){
  if(classOf(kind)==='drag')return {x:p.x-Math.sin(a)*dragAhead,y:null,z:p.z-Math.cos(a)*dragAhead,tilt}
  return {...hands(p,a),tilt:0}
}
// Who may grab now: on foot, in the city, nothing in the hands yet, no menu, no other carry (a crate of rides.js).
export const free=s=>!!s&&!s.game&&s.room==='city'&&!s.ride&&!s.seat&&!s.carry&&!s.swimming&&!s.down&&!s.modal&&!s.holding
// The nearest grabbable thing within reach among list ({kind,x,y,z,was}); null if none.
export function nearest(list,p){
  let best=null,d0=reach
  for(const q of list){
    if(q.was||!grabbable(q.kind)||Math.abs((q.y??p.y)-p.y)>step)continue
    const d=Math.hypot(q.x-p.x,q.z-p.z)
    if(d<d0){d0=d;best=q}
  }
  return best
}
// A throw: v along the ground and u up, m/s. Light things fly far, a crate less; the aim's pitch (up positive,
// radians) lifts or flattens the arc. Only what is carried is thrown.
export function throwOf(kind,pitch=0){
  if(classOf(kind)!=='carry')return null
  const kg=things[kind].kg,s=Math.max(5,Math.min(9,9*Math.sqrt(3/kg)))
  const up=Math.max(-.2,Math.min(.8,pitch+.35))
  return {v:Math.round(s*Math.cos(up)*100)/100,u:Math.round(s*Math.sin(up)*100)/100}
}
// Letting go: it falls with the player's velocity (vx,vz m/s), no faster than a sprint, the way he was going.
export function dropOf(vx,vz,a){
  const s=Math.min(7,Math.hypot(vx||0,vz||0))
  return {v:Math.round(s*100)/100,u:0,a:s>.2?Math.atan2(-vx,-vz):a}
}
// How much of its speed a thing keeps when it meets the ground: a light plastic cone bounces, a crate hardly.
export const bounce=kind=>Math.max(.15,Math.min(.45,.5-(things[kind]?.kg||10)*.03))
// The flight from high metres above the ground at v along and u up: the fall, one hop and a short slide to rest.
export function arc({kind,v,u,high}){
  const e=bounce(kind),h=Math.max(0,high)
  const fall=(u+Math.sqrt(u*u+2*g*h))/g,hit=g*fall-u
  const u2=hit*e,hop=2*u2/g,v2=v*(.35+e)
  const slide=Math.min(.8,v2/(.6*g)),time=fall+hop+slide
  return {v,u,high:h,fall,u2,hop,v2,slide,time,far:v*fall+v2*hop+v2*slide/2}
}
// Where it is t seconds into the flight: go metres along, up metres above the ground, done when at rest.
export function arcAt(f,t,out={}){
  t=Math.max(0,Math.min(f.time,t))
  const air=Math.min(t,f.fall),second=Math.max(0,Math.min(f.hop,t-f.fall)),s=Math.max(0,Math.min(f.slide,t-f.fall-f.hop))
  out.go=f.v*air+f.v2*second+(f.slide>0?f.v2*s*(1-s/(2*f.slide)):0)
  out.up=t<f.fall?Math.max(0,f.high+f.u*t-g*t*t/2):Math.max(0,f.u2*second-g*second*second/2)
  out.done=t>=f.time
  return out
}
// What a thing in flight meets: a standing loose thing within .55 m knocks over, a passer-by within .7 m below head
// height takes a light knock and the thing drops there. at: {x,y,z} of the flying thing, y above the ground.
export const knockReach=.55,personReach=.7
export function meets(at,props,people){
  const person=at.up<1.8?people.find(o=>Math.hypot(o.x-at.x,o.z-at.z)<personReach):null
  const prop=at.up<1.2?props.find(q=>!q.was&&things[q.kind]?.loose&&Math.hypot(q.x-at.x,q.z-at.z)<knockReach):null
  return {person:person||null,prop:prop||null}
}
// The room state: where a moved thing came to rest. k the kind, x,z where it stood (as breakables-rules.js keyOf),
// X,Z where it lies now, a its turn, until when the city puts it back (thing-rules.js mended).
export const MOST=30
export const keyOf=(k,x,z)=>'moved:'+k+':'+Math.round(x)+':'+Math.round(z)
export function entry(k,x,z,X,Z,a,until){
  const r=n=>Math.round(n*100)/100
  return {k,x:r(x),z:r(z),X:r(X),Z:r(Z),a:r(a),until:Math.round(until)}
}
export function validMoved(key,o){
  return !!o&&typeof o==='object'&&typeof o.k==='string'&&Object.hasOwn(things,o.k)&&grabbable(o.k)&&key===keyOf(o.k,o.x,o.z)&&
    [o.x,o.z,o.X,o.Z,o.a,o.until].every(Number.isFinite)&&Math.hypot(o.X-o.x,o.Z-o.z)<400&&Math.abs(o.a)<=7&&o.until>0&&
    Object.keys(o).every(k=>['k','x','z','X','Z','a','until'].includes(k))
}
// The change that writes e: with the oldest moved one out when the state is full.
export function change(state,e){
  const key=keyOf(e.k,e.x,e.z),out={[key]:e}
  const old=Object.keys(state).filter(k=>k.startsWith('moved:')&&k!==key)
  if(old.length>=MOST)out[old.sort((a,b)=>(state[a].until||0)-(state[b].until||0))[0]]=null
  return out
}
