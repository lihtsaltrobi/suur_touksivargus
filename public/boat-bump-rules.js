// B2357: a boat against a boat. They share the blow by their weight (collide-rules.js, as cars do): a rubber boat is thrown off a fishing boat,
// which hardly feels it. One that lies moored gives on its ropes and comes back to its berth, so every page has it in the same place in the end and
// nothing is sent. Of two that players sail each page moves its own; the server works out the blow for the one who was hit (judgeBoats). Pure: the
// page (boat-bump.js), the server (server/msg/hits.mjs) and the tests ask here.
import {boats,afloat} from './boat-rules.js'
import {collide} from './collide-rules.js'
import {ram} from './shoved-rules.js'

export const bump={bounce:.25,rub:.12, // wood and rubber fenders on a wet hull
  side:1.3,spin:1.6,     // 1/s: how soon the water stops what slides sideways and what turns
  yields:.7,            // m/s: one that only drifts gives way to the ropes, so the moored one comes home on every page
  rope:{pull:.5,calm:.9,long:2.4}} // a moored one: 1/s² back to its berth, 1/s how soon it is calm, metres its ropes let it go
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
// A hull from above is a long pill: its middle line and half its beam round it.
const line=(t,x,z,a)=>{const {length,beam}=boats[t],h=(length-beam)/2,s=Math.sin(a)*h,c=Math.cos(a)*h;return [x-s,z-c,x+s,z+c]}
function nearest(px,pz,[ax,az,bx,bz]){const dx=bx-ax,dz=bz-az,k=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1),0,1);return [ax+dx*k,az+dz*k]}
// Where the hulls of a and b ({type,x,z,a}) touch: {cx,cz, nx,nz: from b towards a, depth}, or null.
export function touch(a,b){
  const ra=boats[a.type].beam/2,rb=boats[b.type].beam/2,far=(boats[a.type].length+boats[b.type].length)/2
  if(Math.abs(a.x-b.x)>far||Math.abs(a.z-b.z)>far)return null
  const A=line(a.type,a.x,a.z,a.a),B=line(b.type,b.x,b.z,b.a)
  let best=Infinity,p=null,q=null
  const see=(u,v)=>{const d=Math.hypot(u[0]-v[0],u[1]-v[1]);if(d<best){best=d;p=u;q=v}}
  for(const i of [0,2]){const u=[A[i],A[i+1]];see(u,nearest(...u,B));const v=[B[i],B[i+1]];see(nearest(...v,A),v)}
  const turn=(ax,az,bx,bz,cx,cz)=>Math.sign((bx-ax)*(cz-az)-(bz-az)*(cx-ax))
  const crossed=turn(...A,B[0],B[1])!==turn(...A,B[2],B[3])&&turn(...B,A[0],A[1])!==turn(...B,A[2],A[3])
  if(!crossed&&best>=ra+rb)return null
  let nx,nz,depth
  // One right through the other (a lost picture): out along the line from the middle line of b to the middle of a.
  if(crossed||best<1e-3){const on=nearest(a.x,a.z,B),d=Math.hypot(a.x-on[0],a.z-on[1]);[nx,nz]=d>.01?[(a.x-on[0])/d,(a.z-on[1])/d]:[Math.cos(b.a),-Math.sin(b.a)];q=on;depth=ra+rb}
  else{nx=(p[0]-q[0])/best;nz=(p[1]-q[1])/best;depth=ra+rb-best}
  return {cx:q[0]+nx*rb,cz:q[1]+nz*rb,nx,nz,depth}
}
export const body=({type,x,z,a},vx=0,vz=0,w=0)=>{const {kg,length,beam}=boats[type];return {type,kg,x,z,a,vx,vz,w,inertia:kg*(length*length+beam*beam)/12}}
// The velocity of one that is sailed {a, speed, slip, shove}.
export const velocity=b=>{const s=Math.sin(b.a),c=Math.cos(b.a),v=b.shove;return [-s*b.speed+c*(b.slip||0)+(v?.x||0),-c*b.speed-s*(b.slip||0)+(v?.z||0),v?.w||0]}
export const meet=(A,B,c)=>collide(A,B,c.cx,c.cz,c.nx,c.nz,bump.bounce,bump.rub)
// What the blow leaves it: along its keel it goes on by itself, the rest (shove) the water takes, by and by.
export function thrown(b,vx,vz,w){
  const s=Math.sin(b.a),c=Math.cos(b.a),on=-s*vx-c*vz,side=c*vx-s*vz,top=boats[b.type].speed*1.1
  b.speed=clamp(on,-top,top);b.slip=0;b.shove={x:c*side,z:-s*side,w:clamp(w,-1.5,1.5)}
}
export function drifts(b,dt,water){
  const v=b.shove;if(!v)return
  const x=b.x+v.x*dt,z=b.z+v.z*dt,a=b.a+v.w*dt
  if(afloat(b.type,x,z,a,water)){b.x=x;b.z=z;b.a=a}else if(afloat(b.type,x,z,b.a,water)){b.x=x;b.z=z;v.w=0}else{v.x*=-.3;v.z*=-.3;v.w*=-.3}
  const k=Math.exp(-bump.side*dt);v.x*=k;v.z*=k;v.w*=Math.exp(-bump.spin*dt)
  if(Math.abs(v.x)+Math.abs(v.z)<.02&&Math.abs(v.w)<.01)b.shove=null
}
// One moored at `at` {type,x,z,a}, off its berth by s {x,z,a,vx,vz,w}: a step back towards it. False once it lies still there. What keeps it from the land
// and the quay holds it: then `held` is true, and whoever pushes it on meets a wall.
export const sway=()=>({x:0,z:0,a:0,vx:0,vz:0,w:0,held:false})
export function swing(s,at,dt,water){
  const {pull,calm,long}=bump.rope
  for(let left=Math.min(dt,.2);left>1e-6;){
    const h=Math.min(left,1/60);left-=h
    const off=Math.hypot(s.x,s.z),taut=off>long?4*(off-long):0,k=off>1e-6?pull+taut*pull/off*4:pull,c=Math.exp(-(calm+(taut?3:0))*h)
    s.vx=(s.vx-s.x*k*h)*c;s.vz=(s.vz-s.z*k*h)*c;s.w=(s.w-s.a*pull*h)*c
    place(s,at,s.x+s.vx*h,s.z+s.vz*h,s.a+s.w*h,water)
  }
  return Math.hypot(s.x,s.z)+Math.abs(s.a)>.015||Math.hypot(s.vx,s.vz)+Math.abs(s.w)>.015
}
function place(s,at,x,z,a,water){
  // Where it lies by itself it may lie: only going farther in, or off at the end of its ropes, is stopped.
  const ok=(x,z,a)=>Math.hypot(x,z)<bump.rope.long+1&&afloat(at.type,at.x+x,at.z+z,at.a+a,water)||x*x+z*z<=s.x*s.x+s.z*s.z+1e-9&&Math.abs(a)<=Math.abs(s.a)+1e-9
  s.held=!ok(x,z,a)
  if(!s.held){s.x=x;s.z=z;s.a=a}else{s.vx=s.vz=s.w=0}
}
// Out of each other: how much of the depth each gives, by weight; all of it a when it only drifts (slow). b: one that swings on its ropes (s, at), or
// null for what another page moves.
export function apart(a,kgA,c,b,water,slow=false){
  let share=b?b.s.held||slow?1:b.kg/(kgA+b.kg):.5;const x=a.x+c.nx*c.depth*share,z=a.z+c.nz*c.depth*share
  if(afloat(a.type,x,z,a.a,water)){a.x=x;a.z=z}else share=0
  const out=c.depth*share
  if(b&&share<1){const d=c.depth-out;place(b.s,b.at,b.s.x-c.nx*d,b.s.z-c.nz*d,b.s.a,water)}
}

// ---- One player's boat against another's: what the server lets through.
export const sails=(a,q)=>!!a&&!!q&&Object.hasOwn(boats,a.boat||'')&&Object.hasOwn(boats,q.boat||'')&&!a.chill&&!q.chill&&!q.away&&!a.seat&&!q.seat&&!(a.sub?.d>1.5)&&!(q.sub?.d>1.5)
// How one really went lately, from its two snapshots: [vx,vz] m/s, no faster than such a boat goes.
export function went(mark,p,now){
  const t=mark?(now-mark.t)/1000:0;if(!(t>.1&&t<2.5))return [0,0]
  const vx=(p.x-mark.x)/t,vz=(p.z-mark.z)/t,v=Math.hypot(vx,vz),top=boats[p.boat].speed*1.2,k=v>top?top/v:1
  return [vx*k,vz*k]
}
const finite=(...v)=>v.every(Number.isFinite),r3=v=>Math.round(v*1000)/1000
// a, q: the players' snapshots {boat,x,y,z,a}, va, vq: went() of each; told: {x,z,a: q's boat as it lay there on a's page}. {why} or {boat, dx,dz,dw: the
// change of q's velocity, blow}.
export function judgeBoats(a,q,va,vq,told){
  if(!told||!finite(told.x,told.z,told.a))return {why:'shape'}
  if(!sails(a,q))return {why:'closed'}
  if(Math.abs((a.y||0)-(q.y||0))>ram.high*2)return {why:'height'}
  if(Math.hypot(told.x-q.x,told.z-q.z)>4+Math.hypot(...vq)*ram.lag)return {why:'elsewhere'}
  // a came on since it told: it met q within a boat's length of where it is.
  const A={type:a.boat,x:a.x,z:a.z,a:a.a},B={type:q.boat,x:told.x,z:told.z,a:told.a}
  let c=null;for(let s=0;s<=1&&!c;s+=.1)for(const k of [s,-s])c||=touch({...A,x:A.x+va[0]*k*.4,z:A.z+va[1]*k*.4},B)
  c||=touch({...A,x:A.x+(B.x-A.x)*.12,z:A.z+(B.z-A.z)*.12},B) // the two have bounced apart already
  if(!c)return {why:'touch'}
  const Q=body(B,...vq),hit=meet(body(A,...va),Q,c)
  if(hit.closing<ram.least)return {why:'slow'}
  const dx=hit.b.vx-Q.vx,dz=hit.b.vz-Q.vz,k=Math.min(1,ram.most/Math.max(.01,Math.hypot(dx,dz)))
  return {boat:true,dx:r3(dx*k),dz:r3(dz*k),dw:r3(hit.b.w*k),blow:r3(hit.b.blow*k)}
}
