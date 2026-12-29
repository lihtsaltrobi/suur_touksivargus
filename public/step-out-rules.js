// B2136: a walker looks before it steps onto the road, and again as it goes over: whether a vehicle comes to where it will be. At
// the kerb it waits for a gap. After a while (at a zebra at once) it lets the cars see that it wants over (road-art.js rec.asks,
// spacing.js), and goes once those that come can stop. Out on the road it stops before the lane of one that cannot stop any more, and
// hurries out of a lane it is in already. Buses and trams keep to their timetable and a chase car does not wait: those it lets by.
// Pure rules, so node tests can check them; looked at every give-way-rules.js `every` s, only by those by the road or on it.
import {nearbyPeople} from './spacing.js'
// AHEAD: s before the road it looks; REACH: m it sees; MOST: s a way over a road takes at most (longer: it walks along the road);
// ASIDE (BROAD: a lorry or a bus), FRONT: m a body reaches past its middle line and its front, a person's shoulders and a little room with it;
// TAIL: m behind one that goes, SWING: m more behind one that turns, whose tail comes round after it.
// BESIDE: m it sees where no road is, for one that cuts a corner; SOON: s it looks along its way anywhere, SOONER: that it stops before.
export const AHEAD=1,REACH=40,BESIDE=8,SOON=1.6,SOONER=.7,MOST=14,ASIDE=1.4,BROAD=1.7,FRONT=.8,BACK=.35,TAIL=1.5,SWING=.9
// PATIENCE: s at the kerb before it asks; ASKED: s the cars get to see it; BLOCKED, STUCK: s it waits at the kerb and out on the
// road for one that stands across its way; HASTE: how much faster it hurries; HEAL: how it catches up with the shared clock.
export const PATIENCE=[4,5],ASKED=.5,BLOCKED=25,STUCK=8,HASTE=.6,HEAL=.15
// The gap before a car's front in which it can still stop, at v m/s: it sees the walker, brakes, and stands short of it.
const stops=v=>v*v/9+v*.5+1.6
// What came of the last look: s until the walker is in the lane of one that cannot stop, of one that can, until it touches one that
// stands there or goes slower ahead of it; within: it is in the lane of one coming now.
export const seen={hard:Infinity,soft:Infinity,block:Infinity,within:false}
const near=[]
// near: what is about it; hx, hz, pace: where it will be SOON s on, from here, and how fast it gets there; ux, uz, secs: to where its way leaves the road, and how long that takes it, if it is by one.
export function looks(near,x,y,z,hx,hz,pace,ux=0,uz=0,secs=0,over=pace){
  seen.hard=seen.soft=seen.block=Infinity;seen.within=false
  for(let i=0;i<near.length;i++){
    const p=near[i]
    if(!p.ride||p.a===undefined||Math.abs(p.y-y)>2.5)continue
    const v=p.v??p.pace??p.speed??0,fx=-Math.sin(p.a),fz=-Math.cos(p.a)
    meets(p,x,z,hx,hz,pace,secs?Math.min(SOON,secs):SOON,v,fx,fz)
    if(secs)meets(p,x,z,ux,uz,over,secs,v,fx,fz)
    if(p.bend?.on&&v>.3){
      const dx=p.bend.x2-p.x,dz=p.bend.z2-p.z,l=Math.sqrt(dx*dx+dz*dz)
      if(l>1){meets(p,x,z,hx,hz,pace,SOON,v,dx/l,dz/l);if(secs)meets(p,x,z,ux,uz,over,secs,v,dx/l,dz/l)}
    }
  }
  return seen
}
export const about=(obstacles,x,z)=>nearbyPeople(obstacles,x,z,REACH,near)
// Both go straight on at their pace: seen from the vehicle the walker goes in a line past its body, or through it.
function meets(p,x,z,ux,uz,pace,secs,v,fx,fz){
  const rx=x-p.x,rz=z-p.z,half=p.half??2.4,on=rx*fx+rz*fz,side=rx*-fz+rz*fx,von=pace*(ux*fx+uz*fz),vside=pace*(ux*-fz+uz*fx),rel=von-v,turns=!!p.bend?.on&&v>.3,w=(p.half||p.hard?BROAD:ASIDE)+(turns?.25:0)
  let from=0,to=secs
  if(Math.abs(vside)<.05){if(Math.abs(side)>=w)return}
  else{const a=(-w-side)/vside,b=(w-side)/vside;from=Math.max(from,Math.min(a,b));to=Math.min(to,Math.max(a,b))}
  if(from>=to)return
  const lane=from,lo=-half-(Math.abs(v)>.3?TAIL:BACK)-(turns?SWING:0),hi=half+(Math.abs(v)>.3?FRONT:BACK)
  if(Math.abs(rel)<.05){if(on<=lo||on>=hi)return}
  else{const a=(lo-on)/rel,b=(hi-on)/rel;from=Math.max(from,Math.min(a,b));to=Math.min(to,Math.max(a,b))}
  if(from>=to)return
  if(Math.abs(v)<=.3&&!p.claim){if(from<seen.block)seen.block=from;return}
  if(on<=lo){if(from<seen.hard)seen.hard=from;return} // it comes up behind a slower one
  if(lane===0&&on>half)seen.within=true
  if(p.flow&&!p.hard&&on+von*lane-half>stops(Math.abs(v))){if(lane<seen.soft)seen.soft=lane}
  else if(lane<seen.hard)seen.hard=lane
}
// What a walker does by what it saw. st: its own {wait, asks, haste, since, stuck, late, end}; at: 2 on the road, 1 by it, 0 elsewhere; right: at a
// zebra, where the cars give way to it; patience: s it waits before it asks.
export const fresh=()=>({wait:false,asks:false,haste:false,since:-1.5,stuck:-1.5,late:0,end:-1.5})
export function leave(st){st.wait=st.asks=st.haste=false;st.since=st.stuck=-1.5}
export function decide(st,time,at,right,patience,look=seen){
  if(at===1){
    if(st.since<0)st.since=time
    const waited=time-st.since,least=right?0:patience
    st.haste=false;st.asks=waited>=least
    st.wait=look.hard<Infinity||look.soft<Infinity&&waited<least+ASKED||look.block<Infinity&&waited<BLOCKED
    return st
  }
  st.since=-1.5;st.asks=at===2
  // Off the road, where one cuts its corner, it always stops: the car sees it there.
  st.haste=at===2&&look.within&&look.hard===0
  const stop=!(at===2&&look.within)&&look.hard<SOONER,behind=look.block<.4&&look.block>0
  if(!behind)st.stuck=-1.5;else if(st.stuck<0)st.stuck=time
  st.wait=stop||behind&&time-st.stuck<STUCK
  return st
}
// s the walker's clock goes slower (+) or faster (-) in dt s; late: how far behind the shared clock its waits have left it, made up
// for by walking a little faster, so that all players see it in one place again.
export function lag(st,dt,free){
  let d=0
  if(st.wait)d=dt
  else if(st.haste)d=-HASTE*dt
  else if(free&&st.late)d=st.late>0?-Math.min(st.late,HEAL*dt):Math.min(-st.late,HEAL*dt)
  st.late+=d
  return d
}
