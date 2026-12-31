// B1968: a lift that everybody shares, as pure rules for the server (server/lift.mjs), the page (lift.js) and the tests.
// Where the car is follows from one leg {from, to, start, shut} and the shared clock, so every page draws the same car
// without a message a frame. from and to are floors by their place in the list; start is when the doors began to close
// (from === to: when they began to open); shut is when they began to close with nobody about, else null. A leg always
// runs to its end and opens the doors there, whatever happens to those inside: nothing can stop it between floors.
// A lift is described once, in `lifts`: its floors with the height that sets how long a ride takes. A page gives the
// real heights itself (a roof is as high as its house).
import {level} from './office-rules.js'
import {malls} from './malls.js'
import {house as casino,L as hall} from './plugins/kasiino/plan.js'

export const lifts={
  // Toompuiestee 35 (office-core-rules.js has its place). key: the number key in the car.
  t35:{name:'Toompuiestee 35',floors:[{id:'0',y:0,key:0},{id:'3',y:level,key:3},{id:'K',y:29,key:4}]},
  // B1969: every shopping centre's, under its room's id (mall-lift-rules.js has its place): a floor each level. B2084: the casino's too.
  ...Object.fromEntries([...malls,casino].map(m=>[m.id,{name:m.name,floors:m.levels.map((l,i)=>({id:String(l.n),y:i*m.h,key:l.n}))}])),
  // B2234: the casino's to its VIP floor (plugins/kasiino/vip-lift.js); the sea is as far down as the ride takes long.
  'kasiino-vip':{name:'Süvameri',floors:[{id:'0',y:-25,key:0},{id:'2',y:hall.deck,key:2}]},
}
export const times={door:600,dwell:1400,idle:5000,start:1000,pace:4.6} // ms, and metres a second at the most
export const seats=6 // how many fit in
const clamp=v=>Math.max(0,Math.min(1,v))
const ease=v=>v*v*(3-2*v)
export const travel=(spec,a,b)=>a===b?0:Math.round(times.start+Math.abs(spec.floors[a].y-spec.floors[b].y)/times.pace*1000)
// When the doors stand open at the end of the leg.
export const opened=(spec,s)=>s.start+(s.from===s.to?times.door:2*times.door+travel(spec,s.from,s.to))
export const rideTime=(spec,a,b)=>2*times.door+travel(spec,a,b)
// {f: the share of the way from `from` to `to`, open: 0…1, moving, at: the floor whose doors it stands behind, or null,
// speed: 0…1 of the fastest}.
export function pose(spec,s,now){
  let e=now-s.start,f=1,open,moving=false,speed=0
  const way=travel(spec,s.from,s.to)
  if(s.from===s.to)open=clamp(e/times.door)
  else if(e<times.door){f=0;open=1-clamp(e/times.door)}
  else if((e-=times.door)<way){const u=e/way;f=ease(u);open=0;moving=true;speed=4*u*(1-u)}
  else open=clamp((e-way)/times.door)
  if(s.shut!=null&&now>=s.shut)open=Math.min(open,1-clamp((now-s.shut)/times.door))
  return {f,open,moving,speed,at:moving?null:f===0?s.from:s.to}
}
export const heightOf=(s,q,ys)=>ys[s.from]+(ys[s.to]-ys[s.from])*q.f
// The next floor: on in the way it goes, the nearest first; then the others. So no call waits for ever.
export function choose(at,way,calls){
  const rest=calls.filter(n=>n!==at)
  if(!rest.length)return null
  const near=list=>list.sort((a,b)=>Math.abs(a-at)-Math.abs(b-at))[0]
  const on=way?rest.filter(n=>Math.sign(n-at)===way):[]
  return near(on.length?on:rest)
}
// One lift as it is kept: on the server, or by a page that is alone. now: ms of the shared clock.
export function liftKeeper(spec){
  let s={from:0,to:0,start:-1e6,shut:-1e5},calls=[],way=0
  const shutAt=now=>s.shut!=null&&now>=s.shut
  // The doors open again from where they are.
  const reopen=now=>{const {open}=pose(spec,s,now);s={from:s.to,to:s.to,start:now-open*times.door,shut:null}}
  return {
    get state(){return {...s,calls:[...calls]}},
    // A button outside or inside. False when it changes nothing.
    call(n,now){
      if(!Number.isInteger(n)||n<0||n>=spec.floors.length)return false
      if(n===s.to){ // on its way there or there already
        if(!shutAt(now))return false
        reopen(now);return true
      }
      if(calls.includes(n))return false
      calls.push(n);return true
    },
    // The doors: open them again, when it stands.
    open(now){
      if(now<opened(spec,s)||!shutAt(now))return false
      reopen(now);return true
    },
    // inside: how many are in the car. True when the leg or the calls have changed.
    tick(now,inside=0){
      const since=now-opened(spec,s)
      if(since<0)return false
      const next=choose(s.to,way,calls)
      if(next!==null){
        if(since<times.dwell)return false
        const {open}=pose(spec,s,now)
        way=Math.sign(next-s.to)
        s={from:s.to,to:next,start:now-(1-open)*times.door,shut:null}
        calls=calls.filter(n=>n!==next);return true
      }
      way=0
      if(shutAt(now)){if(!inside)return false;reopen(now);return true} // nobody stands behind shut doors
      if(!inside&&s.shut==null&&since>=times.idle){s={...s,shut:now};return true}
      return false
    }
  }
}
export const valid=(spec,s)=>!!s&&[s.from,s.to].every(n=>Number.isInteger(n)&&!!spec.floors[n])&&Number.isFinite(s.start)&&(s.shut==null||Number.isFinite(s.shut))
