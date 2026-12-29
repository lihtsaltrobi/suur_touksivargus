// B2161: the wait for a train on a platform can be skipped, as the ride itself can (busride.js). The shared timetable never
// moves for that: only the trains this page shows run ahead of it, by `lead` seconds, until none of them is in sight. Pure.
import {isTrain} from './trainride-rules.js'
import {start,trip,running,point} from './transit.js'
import {trainsFrom,journey} from './station-rules.js'
import {citySpan as span,cityTime} from './clock.js'

// OPEN: s after a train comes until its doors are open. LEFT: s it must still stand there for one to get on without a run,
// else it is the next one. SIGHT: m a train is seen from (buses.js builds them from 380 m).
export const OPEN=1.5,LEFT=12,SIGHT=450
// The train to wait for at a station: {r, i: the stop, at, leaves: s}: the next to leave, or with `to` the first of the way
// to that station (change: one changes on it), or with `line` the next of that line. null: none goes.
export function awaited(routes,from,now,to='',line=null){
  let t=now
  for(let n=0;n<4;n++){
    const way=to?journey(routes,from,to,t):trainsFrom(line?[line]:routes,from,t,1)
    if(!way?.length)return null
    const {r,i,at,leaves}=way[0]
    if(leaves-Math.max(now,at)>=LEFT)return {r,i,at,leaves,change:to&&way.length>1?r.names[way[0].j]:''}
    t=leaves+.01
  }
  return null
}
// Seconds to skip until it stands there with open doors; 0 when it does.
export const waitFor=(q,now)=>Math.max(0,q.at+OPEN-now)
// What is said of it: before the skip (the hint), and after it.
export const hint=q=>'Oota rongini · '+q.r.ref+' → '+q.r.to
// lead: s this page's trains run ahead of the clock on the screen, which the time told goes by (B2261).
export const said=(q,waited,to='',lead=0)=>(waited>=60?'Ootasid '+span(waited)+' · ':'')+q.r.ref+' → '+q.r.to+' on perroonil, väljub kell '+cityTime(q.leaves-lead)+(q.change&&q.change!==to?' · ümberistumine: '+q.change:'')
export const none=to=>to?'Siit ei lähe täna enam rongi, millega jaama '+to+' saaks':'Siit ei lähe täna enam ühtegi rongi'
// The stop of line r one gets on for, with {to, change} of the wait: the station itself, else where one changes; null: neither.
export function goalOn(r,next,aim){
  for(const name of aim?[aim.to,aim.change]:[]){const i=name?r.names?.indexOf(name)??-1:-1;if(i>=next)return i}
  return null
}
// Is no train within sight of (x,z) at that time? Then nobody sees them change places.
export function quiet(routes,x,z,now,sight=SIGHT){
  for(const r of routes)if(isTrain(r.mode))for(const k of running(r,now)){
    const s=trip(r,now-start(r,k)),q=s&&point(r,s.d);if(q&&Math.hypot(q.x-x,q.z-z)<sight)return false
  }
  return true
}
