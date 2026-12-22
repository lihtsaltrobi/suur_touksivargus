// B1888: how the ski lifts are strung and move. Pure, for slopes.js (the ride), ski-hills.js (what a tile draws),
// ski-crowd.js (the chairs and bars that move) and the tests. The way up is the lift's line on the map, where the
// riders are; the way down hangs two radii to its right, and the pylons stand between the two. The cable's height comes
// from ski-lifts.json (tools/ski-lifts.mjs: [metres up the line, ground, cable] at the stations and the pylons), so it is
// the same for everyone and does not wait for the tiles.
import data from './ski-lifts.json' with {type:'json'}
import {areas,liftAt,along,liftSpeed} from './ski.js'

export const kindOf=q=>q.kind==='chair_lift'?'chair':q.kind==='magic_carpet'?'carpet':q.kind==='t-bar'?'tbar':'plate'
// radius: half the distance between the two cables; every: metres between two chairs or bars; pylons: metres between
// two pylons; up: the cable over the ground at a pylon; low: at a station; clear: the least on the way; seat: the seat
// under the cable; calm: m/s with nobody of the players on it.
export const types={
  chair:{radius:2.2,every:15,pylons:42,up:7.6,low:3.3,clear:5.4,seat:2.75,calm:2.6},
  tbar:{radius:1.3,every:14,pylons:36,up:4.5,low:3.4,clear:3.9,calm:3},
  plate:{radius:1.3,every:13,pylons:36,up:4.4,low:3.4,clear:3.9,calm:3},
  carpet:{every:1.1,calm:1.2},
}
export const typeOf=q=>types[kindOf(q)]
export const nodesOf=q=>data[q.id]
// The cable's height d metres up the line: straight from pylon to pylon with a little sag.
export function cable(q,d){
  const n=nodesOf(q);let i=1
  while(i<n.length-1&&n[i][0]<d)i++
  const [a,,p]=n[i-1],[b,,r]=n[i],f=Math.max(0,Math.min(1,(d-a)/(b-a)))
  return p+(r-p)*f-sag(b-a)*4*f*(1-f)
}
export const sag=span=>span<15?0:Math.min(.7,span*span*.00035)
// A place `side` metres to the right of the line, d metres up it: {x,z,a} heading up.
export function beside(q,d,side){
  const p=liftAt(q.line,d)
  return {x:p.x+Math.cos(p.a)*side,z:p.z-Math.sin(p.a)*side,a:p.a}
}
// Once round: up the line, round the top wheel, down, round the bottom wheel. s metres from the start of the way up.
export const loop=q=>2*q.length+2*Math.PI*typeOf(q).radius
export function onLoop(q,s,out={}){
  const L=q.length,r=typeOf(q).radius,turn=Math.PI*r,all=2*L+2*turn;s=((s%all)+all)%all
  let d,side,ahead=0,a=0,up=false
  if(s<L){d=s;side=0;up=true}
  else if(s<L+turn){const t=(s-L)/r;d=L;side=r-r*Math.cos(t);ahead=r*Math.sin(t);a=-t}
  else if(s<2*L+turn){d=2*L+turn-s;side=2*r;a=-Math.PI}
  else{const t=(s-2*L-turn)/r;d=0;side=r+r*Math.cos(t);ahead=-r*Math.sin(t);a=-Math.PI-t}
  const p=liftAt(q.line,d),c=Math.cos(p.a),n=Math.sin(p.a)
  out.x=p.x+c*side-n*ahead;out.z=p.z-n*side-c*ahead;out.a=p.a+a;out.y=cable(q,d);out.d=d;out.up=up
  return out
}
export const countOf=q=>Math.round(loop(q)/typeOf(q).every)
// Whoever sits on a chair: their feet are half a metre under the seat (slopes.js pose), just over the snow at the stations.
export const feet=.5
export const chairY=(q,d)=>cable(q,d)-types.chair.seat-feet
// A lift gets going and slows down at its ends, a player's ride too: m/s d metres up the line.
export const speedAt=(q,d)=>Math.min(liftSpeed(q),2.5+d*.8,2.5+Math.max(0,q.length-d)*.9)
// Seconds to the top from d metres up.
export function timeLeft(q,d){let t=0;for(;d<q.length&&t<90;t+=.1)d+=speedAt(q,d)*.1;return t}
// Which lift someone on skis at x, y, z, heading a, at that speed is being taken up by: {q, d} or null.
export function riding(area,{x,y,z,a,speed=0},ground){
  if(!(speed>1))return null
  for(const q of area.lifts){
    const {d,at}=along(q.line,x,z)
    if(d>.6||Math.cos(liftAt(q.line,at).a-a)<.97)continue
    if(Math.abs(y-(kindOf(q)==='chair'?chairY(q,at):ground(x,z)))<.9)return {q,d:at}
  }
  return null
}
// The pylons of a lift, without its two stations: {d, y: the ground, top: the cable}.
export const pylons=q=>nodesOf(q).slice(1,-1).map(([d,y,top])=>({d,y,top}))
export const allLifts=areas.flatMap(area=>area.lifts.map(q=>({area,q})))
