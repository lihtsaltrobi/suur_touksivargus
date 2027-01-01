// B2136: a walker looks before it steps onto the road, and again as it goes over: whether a vehicle comes to where it will be. At
// the kerb it waits for a gap. After a while (at a zebra at once) it lets the cars see that it wants over (road-art.js rec.asks,
// spacing.js), and goes once those that come can stop. Out on the road it stops before the lane of one that cannot stop any more, and
// hurries out of a lane it is in already. Buses and trams keep to their timetable and a chase car does not wait: those it lets by.
// Pure rules, so node tests can check them; looked at every give-way-rules.js `every` s, only by those by the road or on it.
import {nearbyPeople} from './spacing.js'
import {slide} from './give-way-rules.js'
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
export const fresh=()=>({wait:false,asks:false,haste:false,back:false,side:0,soon:false,since:-1.5,stuck:-1.5,late:0,end:-1.5})
export function leave(st){st.wait=st.asks=st.haste=st.back=false;st.since=st.stuck=-1.5}
export function decide(st,time,at,right,patience,look=seen){
  st.back=false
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
// B2385: what its next steps come to, along the way it will really go: at a corner neither goes straight on. A cyclist turned back at the kerb into
// the side of a car, a lorry's nose came round over the pavement onto whoever waited there, and one on the road ran from a car that turned away
// into its path. Where it will be if it goes, waits, hurries or steps back or aside, NEXT s in STEPS steps, against the bodies of the vehicles on theirs; if what it
// means to do brings them together, it does what does not, or what does last.
export const NEXT=1.6
const STEPS=8,GO=0,WAIT=1,HURRY=2,BACKWARD=3,RATES=[1,0,1+HASTE,-.8],RIGHT=4,LEFT=5,HOME=6,ROAD=[WAIT,HURRY,BACKWARD,GO,RIGHT,LEFT],KERB=[WAIT,RIGHT,LEFT,BACKWARD,GO,HURRY],HELD=[WAIT,RIGHT,LEFT,BACKWARD],ASIDES=1.2,FAR=16,CLOSE=8,SKIN=.45,UNSURE=.05,SLOW=.55
const ways=new Float64Array(7*(STEPS+1)*2),known=[false,false,false,false,false,false,false],from={x:.5,z:.5,ox:.5,oz:.5,hx:.5,hz:.5},spot={x:.5,z:.5,heading:.5,gone:false}
function walks(k,path,u){
  if(known[k])return
  known[k]=true
  const {ox,oz}=from
  if(k>=RIGHT){
    // Aside from where it stands, or back from there.
    const to=k===RIGHT?ASIDES:k===LEFT?-ASIDES:0,dx=-from.hz*to-ox,dz=from.hx*to-oz,far=Math.sqrt(dx*dx+dz*dz)||1
    for(let i=0;i<=STEPS;i++){const g=Math.min(1,slide*NEXT*i/STEPS/far),o=2*(k*(STEPS+1)+i);ways[o]=from.x+dx*g;ways[o+1]=from.z+dz*g}
    return
  }
  for(let i=0;i<=STEPS;i++){path.spot(u+RATES[k]*NEXT*i/STEPS,spot);const o=2*(k*(STEPS+1)+i);ways[o]=spot.x+ox;ways[o+1]=spot.z+oz}
}
// s until doing k brings it to a body's side; Infinity: not in that time.
function touch(near,k,x,y,z){
  let first=STEPS+1
  for(let n=0;n<near.length;n++){
    const p=near[n]
    if(!p.ride||p.a===undefined||p.claim||!(p.flow||p.hard)||Math.abs(p.x-x)>FAR||Math.abs(p.z-z)>FAR||Math.abs(p.y-y)>2.5)continue
    const v=Math.max(0,p.v??p.pace??p.speed??0)
    if(v<=.3)continue // that is seen.block
    const half=(p.half??2.4)+SKIN,w=(p.half||p.hard?1.3:1)+SKIN,b=p.bend?.on?p.bend:null,fx=-Math.sin(p.a),fz=-Math.cos(p.a)
    let l1=0,l2=0,ux=fx,uz=fz,vx=fx,vz=fz
    if(b){
      ux=b.x1-p.x;uz=b.z1-p.z;l1=Math.sqrt(ux*ux+uz*uz)||1;ux/=l1;uz/=l1
      vx=b.x2-b.x1;vz=b.z2-b.z1;l2=Math.sqrt(vx*vx+vz*vz)||1;vx/=l2;vz/=l2
    }
    // At the end of the bend as far as its way is seen it turns on, half as much again.
    let ex=vx+(vx-ux)/2,ez=vz+(vz-uz)/2
    if(!b){ex=fx;ez=fz}
    for(let i=0;i<first;i++){
      // In and after a bend it goes slower than it means to (traffic.js sampler): anywhere between SLOW of that way and all of it.
      const far=v*NEXT*i/STEPS,s=far*(1+SLOW)/2,more=far*(1-SLOW)/2+UNSURE*i
      let cx=p.x+fx*s,cz=p.z+fz*s,hx=fx,hz=fz
      if(b){
        if(s<l1){cx=p.x+ux*s;cz=p.z+uz*s}else{cx=b.x1+vx*(s-l1);cz=b.z1+vz*(s-l1)}
        // It turns as it goes: from where it heads now to where its way goes at the end.
        const f=Math.min(1,s/(l1+l2));hx=fx+(ex-fx)*f;hz=fz+(ez-fz)*f;const l=Math.sqrt(hx*hx+hz*hz)||1;hx/=l;hz/=l
      }
      const o=2*(k*(STEPS+1)+i),rx=ways[o]-cx,rz=ways[o+1]-cz
      if(Math.abs(rx*hx+rz*hz)<half+more&&Math.abs(rz*hx-rx*hz)<w){
        first=i;break
      }
    }
  }
  return first>STEPS?Infinity:first*NEXT/STEPS
}
// path: its way (traffic.js sampler), u: where on it it is, ox, oz: how far beside it it goes, hx, hz: where it heads; at: 2 on the road, 1 held at the
// kerb (signals.js), 0 elsewhere; fits(m): whether there is room m metres to the right of its way. Answers how far aside it should go, 0: nowhere.
export function evade(st,near,x,y,z,path,u,ox,oz,hx,hz,at,fits){
  const was=st.side;st.side=0
  let some=false;st.soon=false
  for(let n=0;n<near.length&&!some;n++){const p=near[n];some=!!p.ride&&p.a!==undefined&&(p.flow||p.hard)&&Math.abs(p.x-x)<FAR&&Math.abs(p.z-z)<FAR}
  if(!some)return 0
  // Looked at again at once while something moves close by.
  for(let n=0;n<near.length&&!st.soon;n++){const p=near[n];st.soon=!!p.ride&&(p.v??p.pace??0)>.3&&Math.abs(p.x-x)<CLOSE&&Math.abs(p.z-z)<CLOSE}
  known.fill(false);from.x=x;from.z=z;from.ox=ox;from.oz=oz;from.hx=hx;from.hz=hz
  let k=st.wait||at===1?WAIT:st.haste?HURRY:GO
  // Aside till it can come back.
  if(was){walks(HOME,path,u);if(touch(near,HOME,x,y,z)<Infinity)k=was>0?RIGHT:LEFT}
  walks(k,path,u)
  let best=touch(near,k,x,y,z)
  if(best<Infinity){
    const order=at===2?ROAD:at===1?HELD:KERB
    for(let i=0;i<order.length&&best<Infinity;i++){
      const o=order[i];if(known[o]||o>=RIGHT&&!fits(o===RIGHT?ASIDES:-ASIDES))continue
      walks(o,path,u);const t=touch(near,o,x,y,z);if(t>best){best=t;k=o}
    }
  }
  // The one held at the kerb goes the moment it is let go (signals.js), unless that brings it into somebody's way.
  let stays=k===WAIT
  if(at===1&&stays){if(!known[GO])walks(GO,path,u);stays=touch(near,GO,x,y,z)<Infinity}
  st.wait=stays||k>=RIGHT;st.haste=k===HURRY;st.back=k===BACKWARD
  return st.side=k===RIGHT?ASIDES:k===LEFT?-ASIDES:0
}
// s the walker's clock goes slower (+) or faster (-) in dt s; late: how far behind the shared clock its waits have left it, made up
// for by walking a little faster, so that all players see it in one place again.
export function lag(st,dt,free){
  let d=0
  if(st.back)d=1.8*dt
  else if(st.wait)d=dt
  else if(st.haste)d=-HASTE*dt
  else if(free&&st.late)d=st.late>0?-Math.min(st.late,HEAL*dt):Math.min(-st.late,HEAL*dt)
  st.late+=d
  return d
}
