// B1921: players near each other see the same traffic. Every page lays the same cars on the same routes from the shared
// clock, but how long a car has waited behind others, at a light or for a gap grew on each page by itself, so two
// screens drifted apart by whole streets. Now each car near two players has one page that decides for it, the leader:
// the player nearest to it (a driver before a walker), never a passenger. Its page runs the car as before and tells the
// others where along its own route the car is, how far to the side of its lane and how fast it goes; they put their own
// copy of the car there. A car rolling freely stays on the shared clock, so a row is needed only when it does something
// the last row did not foretell (stray). Pure, for shared-cars.js, server/msg/cars.mjs, road-art.js and the tests.

import {clean as cleanTalk} from './shared-talk-rules.js'

// REACH: metres round another player within which cars are told to them; LEAD: how far from its leader a car may be.
export const REACH=230,LEAD=230
// A driver counts as so many metres nearer than a walker; a new leader has to be so much nearer than the one there is.
export const WHEEL=40,EDGE=20
// Messages at most every BEAT ms; every car's row again after AGAIN s (for somebody who has just come near); a row
// is good for KEEP s; a player nobody has heard from for QUIET s (a hidden tab) leads nothing.
export const BEAT=100,AGAIN=2.5,KEEP=6,QUIET=5
// Most rows in one message, and what the server lets through: a burst of so many messages, then so many a second.
export const MOST=100,BURST=24,RATE=12
// Flags of a row: not on the road (between trips, off at this hour), blinking left, right.
export const HID=1,LEFT=2,RIGHT=4

const wrap=(v,n)=>{v%=n;return v<0?v+n:v}
// The shorter way round a route of `seconds` from phase u to phase v, in seconds.
export function between(u,v,seconds){
  const d=wrap(v-u,seconds)
  return d>seconds/2?d-seconds:d
}
// Where a car told {t,u,v} (s, s along its route, m/s) is on its route at a later time, pace the speed the route is laid for.
export const phaseAt=(row,time,seconds,pace=7)=>wrap(row.u+Math.max(0,time-row.t)*row.v/pace,seconds)

// ---- Who leads. a player's claim on a car: its distance, a driver's shorter. Nearest first, the lower id at a tie.
export const claim=(q,x,z)=>Math.hypot(q.x-x,q.z-z)-(q.ride?WHEEL:0)
export const beats=(a,ida,b,idb)=>a<b||a===b&&ida<idb
// Whether this page (me: its id, mine: its claim) leads a car. now: the leader others have told ({by, claim}, or null
// when none has or its word is too old); rivals: [{id, claim}] everybody else who could.
export function leads(me,mine,now,rivals){
  if(now&&now.by!==me)return mine<now.claim-EDGE
  for(const r of rivals)if(beats(r.claim+(now?EDGE:0),r.id,mine,me))return false
  return true
}
// Whether to take another page's word on a car: always when this one does not lead it, else only from a nearer player,
// each claim taken at the place that player has the car.
export const yields=(me,mine,by,theirs,leading)=>!leading||beats(theirs,by,mine,me)

// ---- When a row is due: the car is off what the last row foretold by more than a little, the more the further it is from
// the nearest one who hears it (d, m); its speed is another (a brake light, before the distance shows); it has stopped; its flags changed; or the last row is old.
export const slackFor=d=>Math.max(.2,Math.min(1.5,d/90))
export function due(last,now,seconds,pace,d){
  if(!last||now.f!==last.f||now.t-last.t>=AGAIN)return true
  if(now.f&HID)return false
  const slack=slackFor(d)
  return Math.abs(between(phaseAt(last,now.t,seconds,pace),now.u,seconds))*pace>slack||Math.abs(now.l-last.l)>slack*.7||
    Math.abs(now.v-last.v)>1.2*Math.max(1,slack*3)||now.v<.05&&last.v>=.05
}

// ---- How a page brings its copy there: off metres along the route it still has to go (negative: it is too far on).
// 'ease' closes in, 'jump' puts it there at once, 'wait' leaves it to itself for now. unseen: neither place is in the
// picture; since: s this has been wanted; aboard: this player rides with the leader or has just got in, and must see
// what the driver sees; near: metres from this player to the nearer of the two places.
export const EASE=30,PATIENCE=8
export function approach(off,{unseen=false,since=0,aboard=false,near=99}={}){
  const far=Math.abs(off)
  if(far<=(aboard?3:EASE))return 'ease'
  if(unseen||aboard)return 'jump'
  return since>PATIENCE&&near>25?'jump':'wait'
}
// The metres to go this frame of the off still left: most of it in a third of a second, at most 9 m/s faster than the car
// goes (v, m/s) and never backwards, but for a creep of CREEP m/s that lets one that braked too late stand right.
export const CREEP=.4
export function close(off,v,dt){
  const d=off*(1-Math.exp(-6*dt))
  return Math.max(-(v+CREEP)*dt,Math.min(9*dt,d))
}

// ---- On the wire. {t, g: [[i, j, [seed, u, l, v, f, seed, …]], …]}: t the leader's time (ms), the cars by the 300 m tile
// their route starts in (their id is 'x,z,seed'), whole numbers: u in 1/100 s, l in cm, v in 1/10 m/s.
export const FIELDS=5
export function pack(t,rows){
  const tiles=new Map()
  for(const r of rows){
    const [x,z,seed]=r.id.split(','),key=x+','+z
    let g=tiles.get(key);if(!g)tiles.set(key,g=[Math.round(x/300),Math.round(z/300),[]])
    g[2].push(+seed,Math.round(r.u*100),Math.round(r.l*100),Math.round(r.v*10),r.f)
  }
  return {t:Math.round(t),g:[...tiles.values()]}
}
export function unpack(m){
  const out=[]
  for(const [i,j,n] of m.g)for(let k=0;k<n.length;k+=FIELDS)out.push({id:[i*300,j*300,n[k]].join(','),t:m.t/1000,u:n[k+1]/100,l:n[k+2]/100,v:n[k+3]/10,f:n[k+4]})
  return out
}

// What the server lets through, made anew so nothing else a page may have put there goes along: null for anything that is
// not such a message, or from someone whose place (x, z) has no such streets near.
const whole=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi
export function clean(m,x,z,now){
  if(!m||typeof m!=='object'||!Number.isFinite(m.t)||Math.abs(now-m.t)>10000||!Array.isArray(m.g)||!m.g.length&&m.h===undefined||m.g.length>40)return null
  const h=m.h===undefined?null:cleanTalk(m.h,x,z) // B2136: one who stands talking
  if(m.h!==undefined&&!h)return null
  const g=[];let rows=0
  for(const tile of m.g){
    if(!Array.isArray(tile)||tile.length!==3)return null
    const [i,j,n]=tile
    if(!whole(i,-3000,3000)||!whole(j,-3000,3000)||Math.hypot(i*300-x,j*300-z)>1500)return null
    if(!Array.isArray(n)||!n.length||n.length%FIELDS||(rows+=n.length/FIELDS)>MOST)return null
    for(let k=0;k<n.length;k+=FIELDS)
      if(!whole(n[k],0,9999)||!whole(n[k+1],0,1e6)||!whole(n[k+2],-900,900)||!whole(n[k+3],0,150)||!whole(n[k+4],0,7))return null
    g.push([i,j,[...n]])
  }
  return h?{t:Math.round(m.t),g,h}:{t:Math.round(m.t),g}
}
// Whether q hears p's cars: in the city, in p's vehicle or within REACH m and a little of the two.
export const hears=(p,q)=>q.room==='city'&&p.room==='city'&&(q.seat?.with===p.id||Math.hypot(q.x-p.x,q.z-p.z)<LEAD+REACH)
// The messages a connection may still send: s is its own state.
export function allow(s,now){
  s.left=Math.min(BURST,(s.left??BURST)+(now-(s.at??now))/1000*RATE);s.at=now
  if(s.left<1)return false
  s.left--;return true
}
