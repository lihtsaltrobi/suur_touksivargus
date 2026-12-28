// B1190 (M123): the traffic lights and junctions react, all of it on the shared clock so every player sees the same.
// The lights of B1192 (jams-rules.js) keep their 64 s two-phase cycle, but each cycle takes its green split from the
// hour's rush demand: the side roads feed the main roads in the morning rush and get the longer green then, the main
// roads carry the city home in the evening rush and get theirs. From 23:00 to 5:00 the lights flash amber: the main
// road has priority, the side road gives way. Walk heads at each crossing show the green walker while the road the
// crossing runs beside has its green; walkers wait at the kerb on red. A few drivers run a red that has just turned,
// a car turning left waits in the junction for a gap in the oncoming traffic, one turning right for the walkers on
// its crossing, and the traffic makes way for a car with its siren on. The player who drives through a red light in
// front of the police gets the speeding star. Pure, for signals.js, jams.js and the tests.

import {crimes} from './chase.js'
import {CYCLE,AMBER,CLEAR,SPLIT,RUSH,phaseOf} from './jams-rules.js'

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const hourOf=minutes=>((minutes/60)%24+24)%24

// ---- When the lights flash. From NIGHT[0] to NIGHT[1] o'clock (city time) the lights flash amber.
export const NIGHT=[23,5]
export function night(minutes){
  const h=hourOf(minutes)
  return h>=NIGHT[0]||h<NIGHT[1]
}
// The flashing lamp: on for half of every second, on the shared seconds.
export const flashOn=t=>((t%1)+1)%1<.5

// ---- The green split by the hour's demand. One rush window (jams-rules.js RUSH, with its half hour to fill and to
// empty), as 0..1.
function windowOf([a,b],minutes){
  const h=hourOf(minutes)
  return clamp((h-(a-.5))/.5)*clamp(((b+.5)-h)/.5)
}
export const morning=minutes=>windowOf(RUSH[0],minutes)
export const evening=minutes=>windowOf(RUSH[1],minutes)
// How much of a morning rush a crossing road of each class brings to the junction (a side street feeds less of it
// than an arterial), the weekend's share of a rush, and how far the rush moves the split.
export const FEED={main:1,arterial:1,street:.7},WEEKEND=.3
export const MORN=.18,EVE=.14,MIN_SPLIT=.35,MAX_SPLIT=.75
// The leading road's share of the cycle (its green, amber and all red) at an hour: B1192's split (main .6, arterial
// .55) at ordinary times, less in the morning rush as the side roads fill, more in the evening rush.
export function splitFor(minutes,lead='main',cross='street',weekend=false){
  const base=SPLIT[lead]??SPLIT.arterial,w=weekend?WEEKEND:1
  return clamp(base+EVE*evening(minutes)*w-MORN*morning(minutes)*(FEED[cross]??FEED.street)*w,MIN_SPLIT,MAX_SPLIT)
}
// The cycle a junction is in at the shared time t (seconds): its number k, when it began, how far into it.
export function cycleOf(t,offset=0,cycle=CYCLE){
  const k=Math.floor((t+offset)/cycle)
  return {k,start:k*cycle-offset,u:t+offset-k*cycle}
}
// The plan of the cycle a junction is in: chosen once per cycle from the city minutes when it began, so that a cycle
// never changes halfway and every player who has the shared clock gets the same. minutesAt(t): city minutes at t.
// was (B1982): the plan the same junction had last. It is this one still as long as it was chosen at the same city minutes for
// the same day; the clock is asked every time, so a plan from before a change of the clock never stands.
export function plan(t,offset,minutesAt,lead='main',cross='street',weekend=false,was=null){
  const k=Math.floor((t+offset)/CYCLE),start=k*CYCLE-offset,u=t+offset-k*CYCLE,m=minutesAt(start) // cycleOf()
  if(was&&was.k===k&&was.minutes===m&&was.weekend===weekend){was.u=u;return was}
  return {k,u,minutes:m,mode:night(m)?'flash':'normal',split:splitFor(m,lead,cross,weekend),weekend}
}
// What a phase shows in a cycle of the plan: 'green', 'amber', 'red', or 'flash' at night; with how long it has
// shown it (into) and how long it will (left), in seconds.
// out (B1982): the object to put it in, for whoever asks for many of them in every picture.
const told=(out,state,into,left)=>{out.state=state;out.into=into;out.left=left;return out}
export function timing(u,phase,pl,cycle=CYCLE,out={state:'',into:.5,left:.5}){
  if(pl.mode==='flash')return told(out,'flash',u,cycle-u)
  const first=pl.split*cycle,s=phase?u-first:u,len=phase?cycle-first:first,go=len-AMBER-CLEAR
  if(s>=0&&s<go)return told(out,'green',s,go-s)
  if(s>=go&&s<len-CLEAR)return told(out,'amber',s-go,len-CLEAR-s)
  // Red: from the end of its amber up to its next green.
  const into=s>=len-CLEAR?s-(len-CLEAR):phase?u+(cycle-(len-CLEAR+first)):u+CLEAR
  const left=phase?(s<0?-s:cycle-s):cycle-u
  return told(out,'red',into,left)
}
export const stateOf=(u,phase,pl)=>timing(u,phase,pl).state

// ---- Walkers. The crossings that run beside a road with green get the green walker, until WALK_END s before the
// green ends (nobody steps out then, those on it finish). Dark at night, when the lights flash.
export const WALK_END=5
const own={state:'',into:.5,left:.5}
export function walkOf(u,phase,pl){
  if(pl.mode==='flash')return 'off'
  const {state,left}=timing(u,phase,pl,CYCLE,own)
  return state==='green'&&left>WALK_END?'walk':'stop'
}
// A walk head stands on the kerbs of the crossing over an arm; it shows the walk of the other phase (the road the
// crossing runs beside).
export const headPhase=armPhase=>1-armPhase
// Which phase a walker going (dx, dz) walks beside: 0 along the leading road's axis.
export const besidePhase=(dx,dz,axis)=>Math.abs(dx*axis.dx+dz*axis.dz)>=Math.SQRT1_2?0:1
// Whether a point lies on the carriageway of a junction's roads (node x, z; roads as jams-rules.js stopLines).
export function onRoad(s,x,z,margin=0){
  const ox=x-s.x,oz=z-s.z
  for(const r of s.roads){
    const along=ox*r.dx+oz*r.dz
    if(along>=-margin&&along<=r.len&&Math.abs(ox*r.dz-oz*r.dx)<r.width/2+margin)return true
  }
  return false
}
// A walker at (x, z), at (nx, nz) a moment later: whether it must wait at the kerb. Only before stepping onto the
// carriageway, never once on it; on red for the phase it walks beside (and never at night, when it looks itself).
export function kerb(s,x,z,nx,nz,u,pl){
  if(onRoad(s,x,z)||!onRoad(s,nx,nz))return false
  const dx=nx-x,dz=nz-z,d=Math.hypot(dx,dz)
  if(d<1e-3)return false
  return walkOf(u,besidePhase(dx/d,dz/d,s.axis),pl)==='stop'
}
// A walker waits at most this long (a cycle and a bit), then crosses anyway.
export const KERB_MOST=70

// ---- Red light runners. A driver who runs red (drivers-rules.js runsRed(seed), about 3 %) runs one that has
// just turned: it keeps going if it reaches the line no later than RUN_WINDOW s into the red, else it stops as anyone.
export const RUN_WINDOW=1.5
// runsRed: the driver's; tm: timing() of the car's phase; dist: metres to the line; speed m/s.
export function runs(runsRed,tm,dist,speed){
  if(!runsRed||speed<3||dist<0)return false
  // The time until the red is RUN_WINDOW s old.
  const late=tm.state==='amber'?tm.left+RUN_WINDOW:tm.state==='red'&&tm.into<RUN_WINDOW?RUN_WINDOW-tm.into:-1
  return late>=0&&dist/speed<=late
}
// Who runs red: the shared driver personality (drivers-rules.js, B1189), the hottest 3 % of tempers.
export {runsRed} from './drivers-rules.js'
// The seed of a traffic car from its id (road-art.js: tile x, tile z, seed).
export const seedOf=id=>Number(String(id).split(',')[2])|0

// ---- Turning in the junction. The turn since the car came into the junction, from its yaw then and now (radians,
// a growing yaw turns left).
export const TURN=.35
export function turnOf(yaw0,yaw){
  const d=Math.atan2(Math.sin(yaw-yaw0),Math.cos(yaw-yaw0))
  return d>TURN?'left':d<-TURN?'right':'straight'
}
// A car turning left goes once the oncoming traffic leaves a gap of GAP s; on amber or red it clears the junction,
// and after LEFT_MOST s of waiting it goes anyway. gaps: seconds until each oncoming car reaches the junction.
export const GAP=4,LEFT_MOST=15
export function leftGo(gaps,state,waited=0){
  if(state!=='green'&&state!=='flash')return true
  if(waited>=LEFT_MOST)return true
  return gaps.every(g=>g>=GAP)
}
// The seconds until a car at (x, z), going yaw at speed, reaches the node (x0, z0); Infinity when it goes away
// from it or stands. A car faces -z at yaw 0.
export function arrival(x,z,yaw,speed,x0,z0){
  if(speed<1)return Infinity
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),along=(x0-x)*fx+(z0-z)*fz
  return along<0?Infinity:along/speed
}
// Whether a car at yaw0 sees one at yaw as oncoming.
export const oncoming=(yaw0,yaw)=>Math.cos(yaw-yaw0)<-.8
// A car turning right waits while a walker is on the road just in front of it: within RIGHT_AHEAD m ahead and
// RIGHT_SIDE m to either side. RIGHT_MOST s at most.
export const RIGHT_AHEAD=9,RIGHT_SIDE=3.5,RIGHT_MOST=10
export function rightYield(x,z,yaw,walkers){
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw)
  for(const q of walkers){
    const ox=q.x-x,oz=q.z-z,along=ox*fx+oz*fz
    if(along>0&&along<RIGHT_AHEAD&&Math.abs(ox*fz-oz*fx)<RIGHT_SIDE)return true
  }
  return false
}

// ---- Night: the side road gives way. Its stop line holds while a car on the main road comes within GIVE m of the
// node at more than 1.5 m/s, towards it.
export const GIVE=35
export function giveWay(s,cars){
  for(const c of cars){
    if(c.speed<1.5)continue
    const ox=c.x-s.x,oz=c.z-s.z,d=Math.hypot(ox,oz)
    if(d>GIVE||d<1||phaseOf({dx:ox/d,dz:oz/d},s.axis)!==0)continue
    if(arrival(c.x,c.z,c.yaw,c.speed,s.x,s.z)<Infinity)return true
  }
  return false
}

// ---- Sirens. A police car on a chase claims SIREN m of road ahead of it, as a bus does (transit-yield.js): the
// traffic in it pulls aside, crossing traffic waits before it. It goes through red itself.
export const SIREN=30
export function sirenClaims(x,y,z,yaw){
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),out=[]
  for(let s=4;s<SIREN;s+=3)out.push({x:x+fx*s,y,z:z+fz*s,a:yaw,ride:true,hard:true,claim:true,half:1.3})
  return out
}
export const sirenBoxes=pieces=>pieces.map(q=>({x:q.x,z:q.z,a:q.a,hl:1.5,hw:1.27}))

// ---- The player's red light. Whether going from a to b crosses a stop line (jams-rules.js stopLines line) the way
// in, within its lanes.
export function crossed(a,b,line){
  const before=(a.x-line.x)*line.hx+(a.z-line.z)*line.hz,after=(b.x-line.x)*line.hx+(b.z-line.z)*line.hz
  if(!(before<0&&after>=0))return false
  const f=before/(before-after),x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f
  const side=(x-line.x)*-line.hz+(z-line.z)*line.hx
  return side>=line.lo&&side<=line.hi
}
// Police within SEEN m who see it; one red light star in COOLDOWN s at most, as speeding (speeding-rules.js ticket).
export const SEEN=40,COOLDOWN=30,RED=crimes.redLight
export function redTicket(s,state,now,seen){
  if(state!=='red'||!seen||now-(s.last??-Infinity)<COOLDOWN)return null
  return {wanted:Math.max(s.wanted,10),crime:s.wanted>0?s.crime:RED,last:now}
}
