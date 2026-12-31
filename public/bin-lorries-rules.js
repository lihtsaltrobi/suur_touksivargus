// B2112: the bin lorries of the street traffic: where along its own way one stops for the bins at the kerb, and what its two helpers do
// there, moment by moment. Pure: the place follows from the lorry's way and the helpers from how long it has stood, so every player
// sees the same. The lorry itself drives like any other car (road-art.js); the lift is waste-lorry-rules.js's.
import {toWorld} from './props-rules.js'
import {clamp} from './plain-math.js'
import {carry,cycle,dock} from './waste-lorry-rules.js'
import {LONG,ARM} from './waste-bin-rules.js'
import {hash,unit} from './jams-rules.js'
import {headingOf} from './facing.js'

// The rounds go from six in the morning to three in the afternoon, by the city's clock.
export const hours=[6,15],works=minutes=>{const h=((minutes/60)%24+24)%24;return h>=hours[0]&&h<hours[1]}
// Its way is cut into cells of CELL seconds; in each it stops once at most, at the first of TRIES places that has room.
export const CELL=17,TRIES=7,TAIL=4.4
// How far behind the lorry's middle the bins stand, and how far apart; over the kerb by OVER.
export const FIRST=7.3,NEXT=.95,OVER=.72
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
// way: {seconds, at(s) → {x, z, heading}, as the car tells it}; room(x, z, h) → metres from there to the right-hand kerb, or 0 where
// nobody has bins or there is no room for them. Gives {u: seconds along the way, x, z, a, kerb, bins:[{x,z,a}]} or null.
export function placeIn(way,cell,seed,room){
  const h=hash(seed+':'+cell),from=cell*CELL
  if(from+CELL>way.seconds)return null
  for(let k=0;k<TRIES;k++){
    const u=from+CELL*(.12+.76*((unit(h)+k*.382)%1)),q=way.at(u),x=q.x,z=q.z,b=q.heading,p=way.at(u-1.6).heading,n=way.at(u+1.2).heading
    if(Math.abs(angle(p,b))>.06||Math.abs(angle(b,n))>.06)continue
    const kerb=room(x,z,b);if(!kerb)continue
    const a=b+Math.PI,many=1+(unit(h+5)<.62?1:0),bins=Array.from({length:many},(_,i)=>({...toWorld(x,z,a,kerb+OVER,FIRST+i*NEXT),a:a+Math.PI/2}))
    return {u,x,z,a,kerb,bins}
  }
  return null
}
// ---- The brake: how fast it may still go, d metres before the place (2.2 m/s², gently to a stand).
export const pace=d=>d<=.12?0:Math.max(.35,Math.sqrt(2*2.2*Math.max(0,d-.1)))

// ---- The helpers. Each has one bin: down from the step, to the handle, the bin to the lift, up and over, back to the kerb, and up on
// the step again. v: the lorry as it stands {x,z,a}.
const WALK=1.75,PULL=1.25,LIFT=1700,HOP=.35
export const step=(v,k)=>toWorld(v.x,v.z,v.a,k?-.98:.98,4.6)
const hand=b=>({x:b.x-Math.sin(b.a)*(LONG+ARM),z:b.z-Math.cos(b.a)*(LONG+ARM)})
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function planOf(v,bins){
  const at={...toWorld(v.x,v.z,v.a,0,dock.back),a:v.a+Math.PI},jobs=[];let ready=0
  bins.forEach((b,k)=>{
    const off=toWorld(v.x,v.z,v.a,k?-1:1,5.35),h=hand(b),walk=far(off,h)/WALK,pull=far(b,at)/PULL,lift=(LIFT+cycle)/1000
    // The second waits on its step until the lift will be free for it.
    const start=Math.max(k*.8,ready-HOP-walk-pull),up=start+HOP+walk+pull;ready=up+lift+1.1
    jobs.push({b,off,h,start,walk,pull,up,down:up+lift,end:up+lift+pull+walk+HOP})
  })
  return {v,at,jobs,steps:[step(v,0),step(v,1)],end:Math.max(...jobs.map(j=>j.end))+.7}
}
const mix=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*(3-2*k)
// What helper k does t seconds after the lorry stood still, written into o: {x, z, a, up: 1 on the step … 0 on the ground, walks, holds:
// has a bin, bin:{x,z,a,y,tilt,out: emptied}}; and into l the lift: {y, fell: seconds since the rubbish fell, or -1}.
export function helper(plan,k,t,o,l){
  const {v,at}=plan,j=plan.jobs[k],s=plan.steps[k];o.bin??={};o.walks=0;o.holds=false
  if(!j){o.x=s.x;o.z=s.z;o.a=v.a;o.up=1;return o}
  const {b}=j,bin=o.bin;bin.x=b.x;bin.z=b.z;bin.a=b.a;bin.y=0;bin.tilt=0;bin.out=t>=j.up+LIFT/1000
  const place=(p,q,f)=>{o.x=mix(p.x,q.x,f);o.z=mix(p.z,q.z,f);if(far(p,q)>.05)o.a=headingOf(q.x-p.x,q.z-p.z)}
  let q=t-j.start;o.up=0
  if(q<0||t>=j.end){o.x=s.x;o.z=s.z;o.a=v.a;o.up=1;return o}
  if(q<HOP){place(s,j.off,q/HOP);o.up=1-q/HOP;o.a=v.a;return o}
  q-=HOP
  if(q<j.walk){place(j.off,j.h,q/j.walk);o.walks=WALK;return o}
  q-=j.walk
  // With the bin: the bin goes from its place to the lift, swinging round, the hand at its handle.
  const wheel=(f,back)=>{const e=ease(f);bin.x=mix(b.x,at.x,e);bin.z=mix(b.z,at.z,e);bin.a=b.a+angle(b.a,at.a)*ease(clamp(f*1.25,0,1));bin.tilt=.42*Math.min(1,f*8,(1-f)*8);const h=hand(bin);o.x=h.x;o.z=h.z;o.a=bin.a+Math.PI;o.walks=PULL*(back?1:.9);o.holds=true}
  if(q<j.pull){wheel(q/j.pull);return o}
  if(t<j.down){
    const ms=(t-j.up)*1000,y=ms<LIFT?ease(ms/LIFT):ms-LIFT<900?1:Math.max(0,1-(ms-LIFT-900)/1900),[up,back,tilt]=carry(y),c=toWorld(v.x,v.z,v.a,0,dock.back-back),h=hand(at)
    bin.x=c.x;bin.z=c.z;bin.a=at.a;bin.y=up;bin.tilt=-tilt;o.x=h.x;o.z=h.z;o.a=v.a
    l.y=y;l.fell=ms<LIFT?-1:(ms-LIFT)/1000;return o
  }
  q=t-j.down
  if(q<j.pull){wheel(1-q/j.pull,true);return o}
  q-=j.pull
  if(q<j.walk){place(j.h,j.off,q/j.walk);o.walks=WALK;return o}
  q-=j.walk;place(j.off,s,q/HOP);o.up=q/HOP;o.a=v.a;return o
}
