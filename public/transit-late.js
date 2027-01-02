// B2238: buses, trolleybuses, trams and coaches stop for people on the road. The timetable (transit.js) is a pure function of the
// shared clock, so all players see a vehicle at the same place; a stop is one small record per vehicle that everybody gets
// (server/msg/late.mjs), and from it alone follows where the vehicle is at any later time: its own clock slows down as it brakes,
// stands while somebody is before it, and catches up again with shorter waits and a little more speed. Pure, for the page, the
// server and the tests.
import {trip,start,timetable,wait,vehicleId} from './transit.js'

// BRAKE, HARD, GO: m/s²: it brakes for somebody ahead, brakes in an emergency, pulls away. CAP: s late at most; after it the
// vehicle rings its bell and goes. RESTED: s late below which it stops for people again after that. KEEP: s a stop lasts without
// further word. FAST: how much faster it drives while late; SHORT: s it waits at a stop then at the least, at most TWICE as fast.
// B2388: for a vehicle in its way it waits up to LONG s (a queue at the lights, a car across the lane), and behind one that drives it drives as fast as that
// one. A tram brakes on rails: RAILS of what tyres do.
export const BRAKE=2.4,HARD=4.5,GO=1.2,CAP=75,RESTED=40,KEEP=8,FAST=1.15,SHORT=4,TWICE=2,LONG=240,RAILS=.6
const grip=r=>r.mode===4?RAILS:1,capOf=s=>s.car?LONG:CAP
const EVEN=.1

// A record: {t: ms when it was made, lag: ms it was behind then, rate: how fast its own clock ran then, stop: whether it brakes
// from there, until: ms when it goes on, hard, to: the share of its own speed it slows to (none: to a stand), car: for a vehicle, past: [[stop, ms it came there], …]}.
// What follows from it: pieces of its own clock {x: s after t, own, rate, a}, one after another.
export function follow(r,k,s){
  const {arrive}=timetable(r),n=r.stops.length,base=s.t/1000-start(r,k),pieces=[]
  let x=0,own=base-s.lag/1000,rate=s.rate,capped=false,goes=0
  const go=(dx,a=0)=>{if(!(dx>0))return;pieces.push({x,own,rate,a});x+=dx;own+=rate*dx+a*dx*dx/2;rate+=a*dx},late=()=>base+x-own,speed=()=>trip(r,own)?.speed||0
  if(s.stop){
    const end=(s.until-s.t)/1000,v=speed(),to=s.to||0,by=v*Math.abs(rate-to),T=by>.05?by/(rate<to?GO:(s.hard?HARD:BRAKE)*grip(r)):0
    if(T){go(Math.min(T,end),(to-rate)/T);if(end>=T)rate=to}else rate=to
    if(rate===to){const left=Math.max(0,capOf(s)-late())/(1-to);capped=end-x>left;go(Math.min(end-x,left))}
    goes=s.t+x*1000
  }
  let i=0;while(i<n&&arrive[i]+wait(r,i)<=own+1e-9)i++ // the stop it stands at or is coming to
  while(i<=n&&late()>1e-6){
    if(i<n&&own>=arrive[i]-1e-9){
      const W=wait(r,i),end=arrive[i]+W,w=Math.max(1,Math.min(TWICE,W/SHORT))
      rate=w
      const all=(end-own)/w,need=w>1?late()/(w-1):Infinity
      if(need<=all){go(need);break}
      go(all);own=end;i++;continue
    }
    if(i>=n&&own>=arrive[n]-1e-9)break // at the end of the line it only leaves later
    const B=arrive[i],top=late()>EVEN?FAST:1
    if(rate!==top){
      const v=speed(),T=rate<top&&v>.3?(top-rate)*v/GO:0,a=T?(top-rate)/T:0
      if(!T)rate=top
      else{
        const full=rate*T+a*T*T/2
        if(own+full>=B){go((Math.sqrt(rate*rate+2*a*(B-own))-rate)/a);own=B;continue}
        go(T,a);rate=top
      }
    }
    const all=(B-own)/rate,need=(late()-.05)/(FAST-1)
    if(rate===FAST&&need>=0&&need+1<=all){go(need);go(1,1-FAST);break}
    go(all);own=B
  }
  // Even with the clock again, or as late as it stays (at the end of the line).
  rate=1;pieces.push({x,own,rate,a:0})
  return {...s,r,k,pieces,capped,goes,done:late()<=1e-3?s.t/1000+x:Infinity,own0:base-s.lag/1000}
}
const at=(e,t)=>{const x=t-e.t/1000,l=e.pieces;let i=l.length-1;while(i>0&&l[i].x>x)i--;return l[i]}
// Its own clock (s after its start) and how fast that runs, t s on the shared one.
export function ownAt(e,t){const q=at(e,t),d=t-e.t/1000-q.x;return q.own+q.rate*d+q.a*d*d/2}
export function rateAt(e,t){const q=at(e,t);return Math.max(0,q.rate+q.a*(t-e.t/1000-q.x))}
// When its own clock gets to `own`, in s of the shared one.
export function whenOwn(e,own){
  const l=e.pieces;let i=0;while(i<l.length-1&&l[i+1].own<own)i++
  const q=l[i],d=own-q.own,dx=Math.abs(q.a)<1e-9?q.rate?d/q.rate:0:(Math.sqrt(Math.max(0,q.rate*q.rate+2*q.a*d))-q.rate)/q.a
  return e.t/1000+q.x+dx
}
const came=(e,i)=>{const {arrive}=timetable(e.r),p=e.past?.find(q=>q[0]===i);return arrive[i]>e.own0?whenOwn(e,arrive[i]):p?p[1]/1000:e.t/1000-(e.own0-arrive[i])}

// The record after a word about vehicle k of line r at t ms: on: somebody is before it until `until` ms, else the road is clear.
// e: what follows from the last one, or null. null: nothing to change (it has been held to the cap lately, or it is on no trip).
export function next(r,k,e,{t,on,until=t,hard=0,to=0,car=0}){
  if(e&&t<e.t)t=e.t
  const held=!!e?.stop&&t<e.goes,s=e&&wire(e)
  if(!on)return held?{...s,until:t}:null
  if(held&&e.car===2&&car!==2)return null // B2443: car 2: somebody is taking it, which goes before whoever stands in its way, as long as it has waited before
  const other=held&&(Math.abs((e.to||0)-to)>.01||!car&&!!e.car||car===2&&e.car!==2) // it may go faster now, or has to go slower; or a person is there too
  if(held&&!other&&!(hard&&!e.hard))return e.capped?null:until>e.until?{...s,until}:null
  const own=e?ownAt(e,t/1000):t/1000-start(r,k),lag=t-(start(r,k)+own)*1000,worn=!!e?.capped&&lag>RESTED*1000&&!car
  if(worn||lag>=((car?LONG:CAP)-1)*1000||!trip(r,own)||own>=timetable(r).arrive[r.stops.length])return null
  const {arrive}=timetable(r),past=[]
  for(let i=r.stops.length-1;i>=0&&past.length<2;i--)if(arrive[i]<=own)past.push([i,Math.round(e?came(e,i)*1000:(start(r,k)+arrive[i])*1000)])
  return {t,lag:Math.max(0,Math.round(lag)),rate:Math.round((e?rateAt(e,t/1000):1)*1000)/1000,stop:1,until,hard:hard?1:0,...to&&{to},...car&&{car},past}
}
// The record alone, as it is sent.
export const wire=({t,lag,rate,stop,until,hard,past,to,car})=>({t,lag,rate,stop,until,hard,past,...to&&{to},...car&&{car}})

// ---- Which vehicles are late now, by id. Empty nearly always, so whoever asks for a vehicle on time pays nothing.
export const lates=new Map()
export const lateOf=(r,k)=>lates.size?lates.get(vehicleId(r,k)):undefined
// B2443: the departures somebody has driven off with (bus-take-rules.js), by id: they are on no trip any more, for nobody.
export const gones=new Set()
export const isGone=(r,k)=>gones.size>0&&gones.has(vehicleId(r,k))
export function goners(ids){if(gones.size||ids.length){gones.clear();for(const id of ids)gones.add(id)}}
// eased: s of the shared clock now, for a page that shows the vehicle: it goes over to the new place, it does not jump there.
export function put(r,k,s,eased){
  const id=vehicleId(r,k),old=lates.get(id),e=follow(r,k,s)
  if(eased!==undefined){
    const d=(old?shown(old,eased):eased-start(r,k))-ownAt(e,eased)
    if(Math.abs(d)>.004)Object.assign(e,{off:d,from:eased,ease:Math.min(6,Math.max(.6,Math.abs(d)/.4))})
  }
  lates.set(id,e);return e
}
const shown=(e,t)=>ownAt(e,t)+(e.off?e.off*Math.max(0,1-Math.max(0,t-e.from)/e.ease):0)
export function tidy(now){for(const [id,e] of lates)if(now>e.done+1||!trip(e.r,ownAt(e,now)))lates.delete(id)}
// s after its start by the vehicle's own clock.
export const ownTime=(r,k,now)=>{const e=lateOf(r,k);return e?shown(e,now):now-start(r,k)}
// trip() of departure k at server time now, late or not. stay: how long it stands at this stop, where that is not the timetable's.
export function tripAt(r,k,now){
  if(isGone(r,k))return null
  const e=lateOf(r,k)
  if(!e){const s=trip(r,now-start(r,k));if(s){s.stay=undefined;s.held=false}return s}
  const s=trip(r,shown(e,now));if(!s)return s
  s.speed*=rateAt(e,now);s.stay=undefined;s.held=!!e.stop&&now<e.goes/1000&&s.speed<.3
  if(s.state==='wait'){const {came:c,leaves}=stopTimes(r,k,s.next-1);s.stay=Math.max(0,leaves-c);s.wait=Math.max(.001,leaves-now)}
  return s
}
// Whether it still rolls towards somebody and could brake harder.
export const speedShare=(r,k,now)=>{const e=lateOf(r,k);return e?rateAt(e,now):1}
export const softly=(r,k,now)=>{const e=lateOf(r,k);return !!e&&!e.hard&&rateAt(e,now)>.05}
export const holding=(r,k,now)=>{const e=lateOf(r,k);return !!e?.stop&&now<e.goes/1000}
// When departure k comes to stop i and leaves it (server seconds); i may be the end of the line.
export function stopTimes(r,k,i){
  const {arrive}=timetable(r),e=lateOf(r,k),W=i<r.stops.length?wait(r,i):0
  if(!e){const c=start(r,k)+arrive[i];return {came:c,leaves:c+W}}
  const c=came(e,i);return {came:c,leaves:arrive[i]+W>e.own0?whenOwn(e,arrive[i]+W):c+W}
}
