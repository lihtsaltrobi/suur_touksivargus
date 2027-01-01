// B2388: how everything that drives by itself moves: a car has a place, a heading, turned wheels and a speed, and the place changes only by rolling.
// The rear wheels go where they point, the front ones where they are turned, no further than the lock lets them and no faster than a driver
// turns the wheel. A driver steers for a place ahead on the line he wants (pure pursuit); another lane, a way round something or
// the edge of the road for a siren is another line, never a push of the body. Only a blow (push) makes the tyres slide, till their grip has stopped it.
// Plain numbers in lists, no game state and nothing made while driving, so that it can go into the core as it is (tuum-phys). docs/driving.md.
import {vehicles,lockAngle} from './motion.js'
import {hulls} from './thing-rules.js'

// A body b: [x, z of its middle, yaw (0 faces -z, a growing one turns left), steer of the front wheels (rad, left above 0), speed along the nose
// (below 0 backwards), and what slides: vx, vz (m/s), spin (rad/s)].
export const X=0,Z=1,A=2,S=3,V=4,SX=5,SZ=6,W=7,SIZE=8
const G=9.81,clamp=(v,a,b)=>v<a?a:v>b?b:v
export const wrap=a=>a-Math.round(a/(2*Math.PI))*2*Math.PI
// What of a vehicle counts here. base: m between its axles, back: from its middle to the rear one (the driven way of it), lock: rad, rate: rad/s the wheels turn,
// up, brake: m/s², near: m from the rear axle to the nearest place it steers for, long, wide: half its body. An own wheelbase for what has no row in motion.js.
const make=(base,back,lock,rate,up,brake,long,wide)=>({base,back,lock,rate,up,brake,near:base*.8+.4,long:long/2,wide:wide/2,tight:base/Math.tan(lock)})
const specs=new Map()
export function specOf(type){
  let k=specs.get(type);if(k)return k
  const v=vehicles[type]||vehicles.Car,[wide,long]=(hulls[type]||hulls.Car).size,big=long>5.5
  specs.set(type,k=make(v.wheelbase,v.wheelbase/2,Math.max(lockAngle(v),big?.73:.6),big?.75:.95,big?2:3.4,big?5:7.5,long,wide))
  return k
}
// Buses of transit-kinds-rules.js shapes: their axles are said there. hitch, tail: of a second section, from the first one's middle back to the joint, and from there to its axle.
export function busSpec({length,sections,axles}){
  const key='bus'+length+sections;let k=specs.get(key);if(k)return k
  const a=axles[0],front=a[0][0],rear=a.slice(1).reduce((n,q)=>n+q[0],0)/(a.length-1)
  specs.set(key,k=make(rear-front,rear,.82,.7,1.6,5,length,2.54))
  if(sections>1){k.hitch=length/2+.2;k.tail=length/2+.2+axles[1][0][0]}
  return k
}
export function put(b,x,z,a,v=0){b[X]=x;b[Z]=z;b[A]=a;b[S]=0;b[V]=v;b[SX]=b[SZ]=b[W]=0;return b}
// How far its wheels have to be turned for the place x, z: the arc from the rear axle through it.
export function steerFor(b,k,x,z){
  const s=Math.sin(b[A]),c=Math.cos(b[A]),dx=x-b[X]-s*k.back,dz=z-b[Z]-c*k.back,left=-(dx*c-dz*s),on=-(dx*s+dz*c)
  if(on<=0)return left>0?k.lock:-k.lock
  return clamp(Math.atan(2*k.base*left/(dx*dx+dz*dz)),-k.lock,k.lock)
}
// m before the rear axle the place to steer for lies, at its speed.
export const sight=(k,v)=>k.near+.42*Math.abs(v)
// dt s further: the wheels towards steer, the speed towards v, and the body by them. hold: the grip of the road (1 a dry street).
let road=1 // the grip of the last roll(), for coast()
export function roll(b,k,dt,steer,v,hold=1){
  if(!(dt>0))return b
  const grip=.85*hold*G,turn=k.rate*dt;road=hold
  b[S]+=clamp(steer-b[S],-turn,turn)
  const was=b[V],slow=Math.min(k.brake,grip)*dt,fast=Math.min(k.up,grip)*dt
  let now=was>=0&&v>=was||was<=0&&v<=was?was+clamp(v-was,-fast,fast):was+clamp(v-was,-slow,slow)
  if(was*now<0)now=0
  b[V]=now
  const mean=(was+now)/2,on=mean*dt
  // The front tyres bend its way by no more than they hold: too fast for it, it runs wide.
  const most=mean*mean>.01?grip/(mean*mean):Infinity,bend=clamp(Math.tan(b[S])/k.base,-most,most)
  const a=b[A],by=bend*on,mid=a+by/2
  let x=b[X]+Math.sin(a)*k.back-Math.sin(mid)*on,z=b[Z]+Math.cos(a)*k.back-Math.cos(mid)*on
  b[A]=a+by;b[X]=x-Math.sin(b[A])*k.back;b[Z]=z-Math.cos(b[A])*k.back
  const sx=b[SX],sz=b[SZ],w=b[W]
  if(sx||sz||w){
    b[X]+=sx*dt;b[Z]+=sz*dt;b[A]+=w*dt
    const s=Math.sqrt(sx*sx+sz*sz),left=s>0?Math.max(0,1-grip*.8*dt/s):0
    b[SX]=sx*left;b[SZ]=sz*left;b[W]=Math.abs(w)<grip*.6*dt?0:w-Math.sign(w)*grip*.6*dt
  }
  return b
}
// The same for a picture in which nothing is asked of it: q (x, z) and the heading a carried dt s on along the arc its wheels are turned for. Answers the heading.
export function coast(b,k,q,a,dt){
  const v=b[V],most=v*v>.01?.85*road*G/(v*v):Infinity,on=v*dt,by=clamp(Math.tan(b[S])/k.base,-most,most)*on,mid=a+by/2,to=a+by
  q.x+=Math.sin(a)*k.back-Math.sin(mid)*on-Math.sin(to)*k.back+b[SX]*dt;q.z+=Math.cos(a)*k.back-Math.cos(mid)*on-Math.cos(to)*k.back+b[SZ]*dt
  return to+b[W]*dt
}
// Struck: what the blow gave it, over the ground. Along the nose it rolls on with it, across it slides.
export function push(b,vx,vz,w=0){
  const s=Math.sin(b[A]),c=Math.cos(b[A]),on=-(vx*s+vz*c)
  b[V]+=on;b[SX]+=vx+s*on;b[SZ]+=vz+c*on;b[W]+=w
}
export const sliding=b=>b[SX]!==0||b[SZ]!==0||b[W]!==0
// How far its rear axle has gone sideways between two pictures: m beyond what wheels can do on the way between them. For the checks.
export function slip(k,x,z,a,x1,z1,a1){
  const rx=x1+Math.sin(a1)*k.back-x-Math.sin(a)*k.back,rz=z1+Math.cos(a1)*k.back-z-Math.cos(a)*k.back,mid=a+wrap(a1-a)/2
  return Math.abs(rx*Math.cos(mid)-rz*Math.sin(mid))
}
// And how much more it has turned than its lock lets it on that way (rad).
export function spun(k,x,z,a,x1,z1,a1){
  const go=Math.hypot(x1+Math.sin(a1)*k.back-x-Math.sin(a)*k.back,z1+Math.cos(a1)*k.back-z-Math.cos(a)*k.back)
  return Math.max(0,Math.abs(wrap(a1-a))-go/k.tight)
}

// ---- What stands about a car, and how far it gets before it touches it: bodies as boxes [x, z, sin, cos of the yaw, half long, half wide].
const BOX=6,most=48
// hit: which of them room() came to, -1 none.
export const about={n:0,hit:-1,b:new Float64Array(most*BOX)}
export function box(x,z,a,long,wide){
  if(about.n>=most)return
  const o=about.n++*BOX,l=about.b;l[o]=x;l[o+1]=z;l[o+2]=Math.sin(a);l[o+3]=Math.cos(a);l[o+4]=long;l[o+5]=wide
}
// Whether a body there, half long and half wide, is in one of them; those of `but` (bits) are let be, but for somebody on foot (a box of MAN) as long
// as he is `less` m further off than he was asked to be.
export const MAN=.55
export function touches(x,z,a,long,wide,but=0,less=Infinity){
  const s=Math.sin(a),c=Math.cos(a),l=about.b
  for(let i=0;i<about.n;i++){
    const o=i*BOX,dx=l[o]-x,dz=l[o+1]-z,far=long+l[o+4]+wide+l[o+5]
    if(dx>far||dx<-far||dz>far||dz<-far)continue
    let p=l[o+4],q=l[o+5]
    if(i<31&&but>>i&1){if(p!==MAN||less>=MAN)continue;p-=less;q-=less}
    const u=l[o+2],v=l[o+3],cos=Math.abs(s*u+c*v),sin=Math.abs(s*v-c*u)
    if(Math.abs(dx*s+dz*c)>long+p*cos+q*sin||Math.abs(dx*c-dz*s)>wide+p*sin+q*cos||Math.abs(dx*u+dz*v)>p+long*cos+wide*sin||Math.abs(dx*v-dz*u)>q+long*sin+wide*cos)continue
    return i+1
  }
  return 0
}
// Those it is in already: they do not stop it from getting out again.
export function within(x,z,a,long,wide){
  let bits=0
  for(;;){const i=touches(x,z,a,long,wide,bits);if(!i||i>31)return bits;bits|=1<<i-1;sunk[i-1]=depth(i-1,x,z,a,long,wide)}
}
// But not to go further into them either: the first of `but` a body there is DEEPER m deeper in than when within() was asked last, 0 for none. Who was let be
// for good because it touched was driven through.
const DEEPER=.04,sunk=new Float64Array(most)
function depth(i,x,z,a,long,wide){
  const s=Math.sin(a),c=Math.cos(a),l=about.b,o=i*BOX,dx=l[o]-x,dz=l[o+1]-z,p=l[o+4],q=l[o+5],u=l[o+2],v=l[o+3],cos=Math.abs(s*u+c*v),sin=Math.abs(s*v-c*u)
  return Math.min(long+p*cos+q*sin-Math.abs(dx*s+dz*c),wide+p*sin+q*cos-Math.abs(dx*c-dz*s),p+long*cos+wide*sin-Math.abs(dx*u+dz*v),q+long*sin+wide*cos-Math.abs(dx*v-dz*u))
}
// air: m of the asked size that is no body: that much of it may be used up.
export function deeper(x,z,a,long,wide,but,air=0){
  for(let i=0;but>>i;i++)if(but>>i&1&&about.b[i*BOX+4]!==MAN&&depth(i,x,z,a,long,wide)>Math.max(sunk[i],air)+DEEPER)return i+1
  return 0
}
// Whether it can go m straight back.
export function free(b,k,m,air=.04){
  const s=Math.sin(b[A])*m,c=Math.cos(b[A])*m,long=k.long+air,wide=k.wide+air,but=within(b[X],b[Z],b[A],long,wide)
  return !touches(b[X]+s,b[Z]+c,b[A],long,wide,but)&&!(but&&deeper(b[X]+s,b[Z]+c,b[A],long,wide,but,air))
}
// LESS: m nearer than asked for it may pass somebody it stands too near already.
const LESS=.2,try_=new Float64Array(SIZE),aim={x:0,z:0}
// The metres b can drive for the line before it touches anything, reach at the most. line(m, out): the place m metres on from its middle's place on
// the line. after: m it first goes straight back (Infinity as answer 0 when it cannot).
export function room(b,k,line,reach,after=0,air=.2){
  const t=try_;t.set(b);t[V]=1.5;t[SX]=t[SZ]=t[W]=0
  const long=k.long+air*.5,wide=k.wide+air,but=within(t[X],t[Z],t[A],long,wide),STEP=.35
  if(after>0){
    for(let m=0;m<after;m+=STEP){t[X]+=Math.sin(t[A])*STEP;t[Z]+=Math.cos(t[A])*STEP;if(touches(t[X],t[Z],t[A],long,wide,but)||but&&deeper(t[X],t[Z],t[A],long,wide,but,air))return 0}
    t[S]=0
  }
  let run=-after
  about.hit=-1
  for(let m=0;m<reach;m+=STEP){
    const s=sight(k,1.5);line(run-k.back+s,aim)
    const was=steerFor(t,k,aim.x,aim.z),x=t[X],z=t[Z];t[V]=1.5
    roll(t,k,STEP/1.5,was,1.5)
    run+=STEP*Math.max(.3,Math.cos(Math.min(1.2,Math.abs(t[S]))))
    const met=touches(t[X],t[Z],t[A],long,wide,but,air>-.1?LESS:Infinity)||(but?deeper(t[X],t[Z],t[A],long,wide,but,air):0);if(met){about.hit=met-1;return m}
  }
  return reach
}
