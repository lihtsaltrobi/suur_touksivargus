// B2238: whom a bus, trolleybus, tram or coach stops for: who is on the road or the rails it is about to drive over. Pure, for
// transit-halt.js and the tests; how it stops and catches up again is in transit-late.js.
import {point} from './transit.js'
import {BRAKE} from './transit-late.js'

// SIDE: m from the middle of its way within which its body meets a person, BODY: another vehicle's middle; SLOW: s until it brakes
// (a look every fifth of a second, a moment on the way to the others); SPACE: m it stands short of them; FAR: m it looks at most.
export const SIDE=1.68,BODY=2.2,SLOW=.45,SPACE=2.5,FAR=34,STEP=2
// How far ahead somebody has to be seen for it to stop before them, at v m/s.
export const need=(v,a=BRAKE)=>v*v/2/a+v*SLOW+SPACE
export const looks=v=>Math.min(FAR,need(v)+1)
// The way ahead of its front at d, `side` metres to the right of the line: every STEP metres a place, kept in one list.
const way={n:0,x:new Float64Array(FAR/STEP+2),z:new Float64Array(FAR/STEP+2)}
export function lay(r,d,side,far){
  way.n=Math.min(way.x.length,Math.ceil(far/STEP)+1)
  for(let i=0;i<way.n;i++){const q=point(r,d+i*STEP,side);way.x[i]=q.x;way.z[i]=q.z}
}
// The same for any way: put(m, out) sets out.x, out.z to the place m metres on.
const at={x:0,z:0}
export function layBy(put,far){
  way.n=Math.min(way.x.length,Math.ceil(far/STEP)+1)
  for(let i=0;i<way.n;i++){put(i*STEP,at);way.x[i]=at.x;way.z[i]=at.z}
}
// B2388: a vehicle in the way: m from the front to the nearest of its body (x, z its middle, a its yaw, half its length), Infinity beside the way. WIDE: m from the
// middle of the way within which the middle line of another body is met: more for a BROAD one (a lorry, another bus), and for one ASLANT of it: its corners.
export const WIDE=2.05,BROAD=2.35,ASLANT=.35
export function vehicleAhead(x,z,a,half=2.4,wide=WIDE){
  const s=Math.sin(a)*(half-.6),c=Math.cos(a)*(half-.6);let best=Infinity
  for(let k=-1;k<=1;k++){const m=ahead(x+s*k,z+c*k,wide);if(m<best)best=m}
  return best===Infinity?best:Math.max(0,best-.6)
}
// The share of its timetable's speed a bus may drive at, which goes v m/s now at the share `now` of it, with a vehicle m metres before it that drives on at u m/s:
// 1 when it need not brake. In tenths: a word is sent for each change.
export const BACKOFF=2
export function share(m,v,u,now,a=BRAKE){
  const free=m-BACKOFF-v*SLOW
  if(u>=v&&free>-1||free>0&&Math.sqrt(u*u+2*a*.8*free)>=v)return 1
  const full=v/Math.max(.05,now);if(u<.6||m<1||full<.5)return 0
  return Math.max(0,Math.min(.9,Math.floor(u*.95/full*10)/10))
}
// The same once it is held: standing, it goes on when there is room again; rolling, it takes the speed of the one before it.
export function onward(m,v,u,now,a=BRAKE){
  if(m===Infinity)return 1
  if(v>=.3){
    // Close behind one as fast as itself it stays so, or it would be faster and slower by turns.
    const to=share(m,v,u,now,a),even=Math.round(u/(v/Math.max(.05,now))*10)/10
    return to===1&&m<6+v*1.5&&even<1?Math.max(.1,even):to
  }
  return m>(u>.8?BACKOFF+.2:BACKOFF+2)?u>.8?Math.max(.3,Math.min(1,Math.round(u/.8)/10)):1:0
}
// Metres from the front to who stands at x, z on that way, Infinity for one beside it; a little behind the front counts: 0.
export function ahead(x,z,w=SIDE){
  for(let i=1;i<way.n;i++){
    const a=way.x[i-1],b=way.z[i-1],dx=way.x[i]-a,dz=way.z[i]-b,l=Math.sqrt(dx*dx+dz*dz)
    if(l<.01)break // the end of the line
    const u=((x-a)*dx+(z-b)*dz)/l,o=((x-a)*dz-(z-b)*dx)/l
    if(o<=w&&o>=-w&&u>=(i===1?-.3:0)&&u<=l)return Math.max(0,(i-1)*STEP+u)
  }
  return Infinity
}
// Whether p is a person on foot: neither a vehicle or a stop line of the traffic's list nor a player who rides, sits or flies.
export const onFoot=p=>!p.ride&&p.stop===undefined&&!p.claim&&!p.seat&&!p.heli&&!p.boat&&!p.glide&&!p.bus&&!p.tx
// Another vehicle in its way: whether to brake for one m ahead going v2 the same way.
export const closing=(m,v,v2)=>m<SPACE+v*SLOW+Math.max(0,v*v-v2*v2)/2/BRAKE
export const urgent=(m,v)=>m<v*v/2/BRAKE+v*.2+.4
