// B1996: a car that was shoved, and one player's car driven into by another's. Pure rules for rides.js, accident.js,
// ramming.js and the server (server/msg/hits.mjs, server/rides.mjs, server/state.mjs).
//
// A shoved car slides on its locked tyres (collide-rules.js rest()). It used to stop dead at the first wall; now the wall
// throws it back as it does a driven one (wall-hit-rules.js), and it slides on from there. The whole way is worked out at the
// hit and goes into the shared state as its legs, so every page plays the very same slide and nothing is sent meanwhile.
import {vehicles} from './motion.js'
import {hulls} from './thing-rules.js'
import {normalAt} from './crash.js'
import {body,collide,rest,farthest,longest} from './collide-rules.js'
import {rebound,touching} from './wall-hit-rules.js'

// ---- The way of a shoved car.
// At most so many legs: two or three walls of a yard; the last one just ends where the next wall stands.
export const legsMost=5
const r3=v=>Math.round(v*1000)/1000
// From x,z,a with the velocity o {vx,vz,w}, among walls (only those that stand high enough; inside(b,x,z,r) is shapes.js's).
// Answers the legs [[x,z,a, dx,dz,turn, time, cut]]: from x,z,a on by dx,dz,turn in time seconds, slowing evenly, of which it
// does the share cut of the time before a wall ends the leg.
export function course(type,x,z,a,o,walls,inside){
  const size=hulls[type]?.size||hulls.Car.size,{r,length}=vehicles[type]||vehicles.Car,ends=length>2?[length,length/2,0,-length/2,-length]:[length,0,-length]
  const round=farthest+length+r+1,near=walls.filter(b=>b.line?b.minX<x+round&&b.maxX>x-round&&b.minZ<z+round&&b.maxZ>z-round:Math.hypot(b.x-x,b.z-z)<round+Math.hypot(b.w,b.d)/2)
  const legs=[];let v={vx:o.vx,vz:o.vz,w:o.w},left=longest+1
  for(let k=0;k<legsMost*2&&legs.length<legsMost;k++){
    const go=rest(v,size),time=Math.max(.15,go.time),n=Math.max(1,Math.ceil((go.far+Math.abs(go.turn)*length)/.1))
    let met=null,done=0
    step:for(let i=1;i<=n;i++){
      const e=i/n,e0=done
      for(const s of ends){
        const at=a+go.turn*e,u=x+go.dx*e-Math.sin(at)*s,q=z+go.dz*e-Math.cos(at)*s,was=a+go.turn*e0,u0=x+go.dx*e0-Math.sin(was)*s,q0=z+go.dz*e0-Math.cos(was)*s
        for(const b of near)if(inside(b,u,q,r)&&!inside(b,u0,q0,r)){met={b,u:u0,q:q0};break step}
      }
      done=e
    }
    const f=met?1-Math.sqrt(1-done):1,cut=Math.min(f,left/time)
    if(done>0||!met&&!legs.length)legs.push([x,z,a,go.dx,go.dz,go.turn,time,cut].map(r3))
    x+=go.dx*done;z+=go.dz*done;a+=go.turn*done;left-=time*cut
    if(!met||left<.05)break
    const n1=normalAt(met.b,met.u,met.q),[cx,cz]=touching(met.b,met.u,met.q,n1,r),fade=1-f
    const back=rebound(type,x,z,v.vx*fade,v.vz*fade,v.w*fade,cx,cz,n1[0],n1[1])
    v={vx:back.vx,vz:back.vz,w:back.w}
    if(Math.hypot(v.vx,v.vz)<.25&&Math.abs(v.w)<.15)break
  }
  return legs.length?legs:[[r3(x),r3(z),r3(a),0,0,0,.15,1]]
}
// Where it is so many seconds after the hit, into out {x,z,a,vx,vz,w,done}; vx,vz,w for a second hit (physics.js drive()).
export function along(legs,seconds,out={}){
  let s=Math.max(0,seconds),i=0
  while(i<legs.length-1&&s>=legs[i][6]*legs[i][7]){s-=legs[i][6]*legs[i][7];i++}
  const [x,z,a,dx,dz,turn,time,cut]=legs[i],f=Math.min(cut,s/time),e=1-(1-f)**2,done=i===legs.length-1&&s>=time*cut,k=done?0:2*(1-f)/time
  out.x=x+dx*e;out.z=z+dz*e;out.a=a+turn*e;out.vx=dx*k;out.vz=dz*k;out.w=turn*k;out.done=done
  return out
}
export const lasts=legs=>legs.reduce((s,l)=>s+l[6]*l[7],0)
const end={}
// As the server checks a way: short legs of plain numbers, each beginning where the one before ended.
export function validCourse(legs){
  if(!Array.isArray(legs)||!legs.length||legs.length>legsMost)return false
  for(const [i,l] of legs.entries()){
    if(!Array.isArray(l)||l.length!==8||!l.every(Number.isFinite)||Math.hypot(l[3],l[4])>farthest+.1||Math.abs(l[5])>20||!(l[6]>0&&l[6]<=longest+.1)||!(l[7]>=0&&l[7]<=1))return false
    if(i){along(legs.slice(0,i),99,end);if(Math.hypot(end.x-l[0],end.z-l[1])>.1)return false}
  }
  return lasts(legs)<=longest+1.5
}
// The slide on a parked car's entry (state ride:<id>): at, when it was hit (shared clock, ms), and the way. The entry's own
// x,z,a are where it ends.
export function validSlid(s,o){
  if(!s||typeof s!=='object'||!Number.isFinite(s.at)||!validCourse(s.way)||Object.keys(s).length!==2)return false
  along(s.way,99,end)
  return !o||Math.hypot(end.x-o.x,end.z-o.z)<=farthest+1 // written while it slides, x and z are on the way there
}

// ---- One player drives into another's car.
// The page of the one who drove into it tells what it met: how the other car stood on its screen and where they touched. The
// server works out the blow itself from the two players' own snapshots and tells it to the other driver, whose page adds it
// to his car's motion: his page alone moves his car, before and after, so nobody fights over where it is.
export const ram={
  gap:500,      // ms between two blows of the same two cars; the first to tell counts, whoever it was
  most:12,      // m/s one blow can push the other car at most, over what takes away the speed it came with itself
  budget:30,    // m/s of blows one player can give another one within window ...
  all:45,       // ... and a player can be given by all together; over that his car stands like a wall
  window:20000, // ms
  least:.5,     // m/s they close in with: less is a touch
  lag:.6,       // s the other car may have been elsewhere on the screen of the one who drove into it
  high:1.6      // m one may be above the other
}
const finite=(...v)=>v.every(Number.isFinite),closed=type=>typeof type==='string'&&Object.hasOwn(vehicles,type)&&!!vehicles[type].mass
// May a's car shove q's at all (both pages and the server ask the same)?
export const open=(a,q)=>!!a&&!!q&&closed(a.ride)&&closed(q.ride)&&!a.chill&&!q.chill&&!q.away&&!a.seat&&!q.seat
// How fast a player really went lately (m/s), from two accepted snapshots {x,z,t}: a page may name any speed.
export const believed=(speed,mark,p,now)=>{
  if(!mark||now-mark.t<150||now-mark.t>2500)return Math.sign(speed)*Math.min(Math.abs(speed),8)
  const went=Math.hypot(p.x-mark.x,p.z-mark.z)/((now-mark.t)/1000)
  return Math.sign(speed)*Math.min(Math.abs(speed),went*1.3+4)
}
// a, q: the players' snapshots {ride,x,y,z,a,speed}; told: what a's page met, {x,z,a: q's car as it stood there, cx,cz: where
// they touched, nx,nz: the normal there, from q towards a}. When that cannot be, {why}; else {dx,dz,dw: the change of q's
// velocity and yaw rate, blow: as a wall hit that dents the same, cx,cz,nx,nz, back: [vx,vz] the change of a's}.
export function judge(a,q,told){
  if(!told||!finite(told.x,told.z,told.a,told.cx,told.cz,told.nx,told.nz))return {why:'shape'}
  if(!open(a,q))return {why:'closed'}
  if(Math.abs((a.y||0)-(q.y||0))>ram.high)return {why:'height'}
  const l=Math.hypot(told.nx,told.nz);if(l<.9||l>1.1)return {why:'shape'}
  const nx=told.nx/l,nz=told.nz/l,half=t=>Math.hypot(...hulls[t].size)/2
  if(Math.hypot(told.x-q.x,told.z-q.z)>3+Math.abs(q.speed||0)*ram.lag)return {why:'elsewhere'}
  if(Math.hypot(told.cx-a.x,told.cz-a.z)>half(a.ride)+1.5||Math.hypot(told.cx-told.x,told.cz-told.z)>half(q.ride)+1)return {why:'touch'}
  if((a.x-told.cx)*nx+(a.z-told.cz)*nz<0)return {why:'side'} // the normal looks towards the one who came
  const A=body(a.ride,{x:a.x,z:a.z,a:a.a,speed:a.speed||0}),B=body(q.ride,{x:told.x,z:told.z,a:told.a,speed:q.speed||0})
  const hit=collide(A,B,told.cx,told.cz,nx,nz)
  if(hit.closing<ram.least)return {why:'slow'}
  const dx=hit.b.vx-B.vx,dz=hit.b.vz-B.vz,k=Math.min(1,(ram.most+Math.abs(q.speed||0))/Math.max(.01,Math.hypot(dx,dz)))
  return {dx:r3(dx*k),dz:r3(dz*k),dw:r3((hit.b.w-B.w)*k),blow:r3(hit.b.blow*k),cx:r3(told.cx),cz:r3(told.cz),nx:r3(nx),nz:r3(nz),back:[r3(hit.a.vx-A.vx),r3(hit.a.vz-A.vz)]}
}
// Who was given how much, and when: {may(by,id,now), give(by,id,dv,now)}. may: 'ok', 'soon' (the same blow told twice, or
// the two still on each other) or 'enough'. Used by the server; it forgets by itself.
export function ledger(){
  let list=[]
  const fresh=now=>{if(list.length&&list[0].at<now-ram.window)list=list.filter(o=>o.at>=now-ram.window);return list}
  return {
    may(by,id,now){
      let mine=0,all=0
      for(const o of fresh(now)){
        if(now-o.at<ram.gap&&(o.by===by&&o.id===id||o.by===id&&o.id===by))return 'soon'
        if(o.id===id){all+=o.dv;if(o.by===by)mine+=o.dv}
      }
      return mine>=ram.budget||all>=ram.all?'enough':'ok'
    },
    give(by,id,dv,now){fresh(now).push({by,id,dv,at:now})},
    get size(){return list.length}
  }
}
// The other car's snapshots show the blow only after a round trip, and the one who gave it would drive into the picture of a
// car that is no longer there. So it is drawn (and met) ahead by just the part of its way they do not show yet: how far the
// blow took it until now, less how far until lag seconds ago. Let go of by the end, should it have gone otherwise (a wall).
// Metres along the blow's speed dv (m/s), age s after it.
export const foresight={hold:.5,gone:1.2}
export function foreseen(age,dv,lag=.2,skid=6.5){
  if(age<=0||age>=foresight.gone)return 0
  const way=t=>{t=Math.min(Math.max(0,t),dv/skid);return dv*t-skid*t*t/2},f=Math.min(1,Math.max(0,(age-foresight.hold)/(foresight.gone-foresight.hold)))
  return (way(age)-way(age-lag))*(1-f*f*(3-2*f))
}
