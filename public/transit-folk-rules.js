// B1638: people getting off and on buses, trolleybuses, trams, coaches, regional trains and the island ferries.
// At a stop the doors open, a few people step out and walk off along the pavement, and those who waited at the pole
// get in. Each stop of each departure has its own people, picked from the line, the departure and the stop, and every
// move follows from the shared clock, so all players see the same people. Pure rules; transit-folk.js draws them.
import {headingOf} from './facing.js'
import {point,timetable,wait,DOORS,laneSide} from './transit.js'
import {ownTime,stopTimes} from './transit-late.js'
import {trainSets,car,isTrain,opens} from './trainride-rules.js'
import {shapes,bodyOf} from './transit-kinds-rules.js'
import {lower,raise,layout,toWorld,lines as ferryLines} from './ferry-rules.js'
import {yards,quayPoint,quayFrame,bar,hours} from './ferry-harbour-rules.js'
import {OnKey} from './on-key.js'

export const pace=1.3,early=45 // m/s on foot; seconds before the vehicle comes that the first ones wait at the stop
const hash=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return ((n^n>>>16)>>>0)/4294967296}
const mix=(...a)=>{let h=2166136261;for(const x of a)h=Math.imul(h^(x|0),16777619);return h>>>0}
const lineOf=a=>{let l=0;for(let i=1;i<a.length;i++)l+=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);return l}
function at(pts,s){
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,e]=pts[i],l=Math.hypot(c-a,e-b)
    if(s<=l||i===pts.length-1){const k=l?Math.min(1,Math.max(0,s/l)):1;return {x:a+(c-a)*k,z:b+(e-b)*k,dx:c-a,dz:e-b,i,k,deck:pts[i-1][2]!=null?pts[i-1][2]+((pts[i][2]??0)-pts[i-1][2])*k:undefined}}
    s-=l
  }
}
// A walker on pts: s metres along (clamped), facing the way it goes (back=true: walking the path backwards).
function walker(id,seed,way,pts,s,back){
  const L=lineOf(pts),q=at(pts,back?L-s:s),dx=back?-q.dx:q.dx,dz=back?-q.dz:q.dz
  return {id,seed,way,x:q.x,z:q.z,a:headingOf(dx,dz),...(q.deck!=null?{deck:q.deck}:{})}
}
const still=(id,seed,way,[x,z],a)=>({id,seed,way,x,z,a,still:true})

// The doors of departure k of line r standing at stop i: [{x, z} inside the doorway, out: unit vector to the kerb or
// platform]. pole: the stop's pole {x, z} if one is drawn near, so people go to it and come from it.
// B1730: worked out once for a stop of a line and shared, so nobody writes into it.
const doorsOf=new OnKey()
// B1821: k: the departure, as a line may have vehicles of two bodies (transit-kinds-rules.js bodyOf).
export function doorsAt(r,i,k=0){
  const body=bodyOf(r,k)
  let kept=doorsOf.get(r)
  if(!kept||kept.lanes!==r.lanes)doorsOf.set(r,kept={lanes:r.lanes,at:{}})
  return (kept.at[body]??=[])[i]??=doorsMade(r,i,body)
}
function doorsMade(r,i,body){
  const d=r.stops[i]
  if(isTrain(r.mode)){
    const set=trainSets[r.mode],side=r.sides?.[i]??1,list=[]
    for(let c=0;c<set.n;c++){
      const mid=d-set.L/2-c*(set.L+.4)
      for(const [n,z] of car(set,c).doors.entries()){if(!opens(r,i,c*2+n))continue;const q=point(r,mid-z,side*1.3),o=point(r,mid-z,side*2.6);list.push({x:q.x,z:q.z,ox:o.x,oz:o.z,dx:q.dx,dz:q.dz,side})}
    }
    return list
  }
  const b=shapes[body]||shapes[1],lane=laneSide(r,d,b.side),list=[]
  for(let c=0;c<b.sections;c++){
    const mid=d-b.length/2-c*(b.length+.4)
    for(const z of b.doors[c]){const q=point(r,mid-z,lane+1.3),o=point(r,mid-z,lane+2.6);list.push({x:q.x,z:q.z,ox:o.x,oz:o.z,dx:q.dx,dz:q.dz,side:1})}
  }
  return list
}
// Everyone at stop i of departure k of line r at server time now. pole: {x, z} of the stop's pole or null.
export function atStop(r,k,i,now,pole=null){
  const {arrive}=timetable(r)
  if(!(i>=0&&i<r.stops.length))return []
  // B2238: until it is here they wait by its own clock, which stands while it is held on the way; from then on by everybody's.
  const own=ownTime(r,k,now)-arrive[i],{came,leaves}=stopTimes(r,k,i),stay=Math.min(wait(r,i),leaves-came),since=own<0?own:now-came
  if(since<-early||since>stay+40)return []
  const doors=doorsAt(r,i,k),out=[],train=isTrain(r.mode)
  if(!doors.length)return out
  // The first and the last stop: everyone gets off at the end, nobody at the start.
  const first=i===0,last=i===r.stops.length-1,base=mix(r.index??0,k,i)
  const offs=first?0:last?3+Math.floor(hash(base)*4):Math.floor(hash(base+1)*(train?6:4))
  const ons=last?0:Math.floor(hash(base+2)*(train?6:4))
  for(let n=0;n<offs;n++){
    const seed=mix(base,n,1),r1=hash(seed),door=doors[Math.floor(hash(seed+3)*doors.length)]
    const t0=since-DOORS-.3-n*1.1-r1*.6
    if(t0<0)continue
    // Out of the door, onto the pavement or platform, to the pole or a few metres along, and on away.
    const sx=door.ox-door.x,sz=door.oz-door.z,sl=Math.hypot(sx,sz)||1,ux=sx/sl,uz=sz/sl,along=(hash(seed+4)<.5?-1:1)
    const kerb=[door.ox+ux*(train?2.5:1.2)+door.dx*along*.8,door.oz+uz*(train?2.5:1.2)+door.dz*along*.8]
    const far=r.doors?.[i]?1+r1*.8:9+r1*8 // B1840: not past the end of a short platform
    const away=[kerb[0]+door.dx*along*far+ux*(train?3:.5),kerb[1]+door.dz*along*far+uz*(train?3:.5)]
    const pts=[[door.x,door.z],[door.ox,door.oz],kerb,away],s=t0*(pace+r1*.3)
    if(s>lineOf(pts))continue
    out.push(walker(`${r.index}:${k}:${i}:off:${n}`,seed,'off',pts,s,false))
  }
  // Those getting on wait near the pole (or beside the stop), then walk in as soon as the doors open; the last is in
  // a second before they shut.
  const open=stay-2*DOORS-1
  for(let n=0;n<ons;n++){
    const seed=mix(base,n,2),r1=hash(seed),r2=hash(seed+5),door=doors[Math.floor(hash(seed+3)*doors.length)]
    const sx=door.ox-door.x,sz=door.oz-door.z,sl=Math.hypot(sx,sz)||1,ux=sx/sl,uz=sz/sl
    const near=pole&&Math.hypot(pole.x-door.ox,pole.z-door.oz)<18
    const spot=near?[pole.x+ux*(.8+r1*1.4)+door.dx*(r2-.5)*3,pole.z+uz*(.8+r1*1.4)+door.dz*(r2-.5)*3]
      :[door.ox+ux*(1.5+r1*1.5)+door.dx*(r2-.5)*4,door.oz+uz*(1.5+r1*1.5)+door.dz*(r2-.5)*4]
    const pts=[spot,[door.ox,door.oz],[door.x,door.z]],L=lineOf(pts)
    const go=DOORS+.2+n*Math.min(1.1,open/Math.max(1,ons)*.5),speed=Math.max(pace,L/Math.max(.8,stay-DOORS-.6-go))
    const s=(since-go)*speed
    if(since<-early*(.35+.65*r2))continue // they turn up one by one
    if(s>L)continue
    const face=headingOf(door.x-spot[0],door.z-spot[1])
    out.push(s<=0?still(`${r.index}:${k}:${i}:on:${n}`,seed,'on',spot,face):walker(`${r.index}:${k}:${i}:on:${n}`,seed,'on',pts,s,false))
  }
  return out
}
// The stops of a vehicle worth asking about: the one it left, the one it is at and the one it is coming to.
export function stopsOf(s){
  if(!s)return []
  const i=s.state==='wait'?s.next-1:s.next
  return [i-1,i,i+1].filter(j=>j>=0)
}

// ---- Ferries. Foot passengers come out of the casing's door onto the car deck, walk along its side, out over the ramp and inland by the
// harbour's green path; the new ones wait by the quay's edge and walk aboard before the ramp comes up. deck: 1 on the deck, 0 on the quay
// (the ramp between).
export function atBerth(s,t){
  if(s.doing!=='kai')return []
  const y=yards.find(y=>y.berth.line===s.line&&y.berth.end===s.at),q=ferryLines[s.line],o=layout(s.size),since=q.dock-s.leaves
  const at=(u,v,deck)=>{const p=quayPoint(y,u,y.foot*v);return [p.x,p.z,deck]}
  // B2387: on board by the ship's own lines, for she does not lie quite square to her quay; near the ramp far enough out for a car to pass.
  const e=s.at?1:-1,on=(u,v,deck,out=0)=>{const p=toWorld(s,e*(s.length/2+1+u),e*y.foot*v);if(out){const q=quayFrame(y,p.x,p.z);return at(q.u,Math.max(out,y.foot*q.v),deck)}return [p.x,p.z,deck]}
  const base=mix(s.line,s.k,Math.round(s.departs)),out=[]
  // Along the casing, in between the bulwarks at the end, over the ramp and by the bar.
  // Between the cars and the casing there is a body's width.
  const side=o.casing.v0-.33,mid=Math.min(3.3,o.open/2-1.1),deck=r=>[on(-s.length*.36,side-r*.35,1),on(-o.taper-1,side-r*.35,1),on(-1,mid-r*.4,1,2.8),on(7,mid-r*.4,0,2.9),at(bar.u+1,3.4-r*.5,0)]
  for(let n=0;n<10;n++){
    const seed=mix(base,n,1),r1=hash(seed)
    const hold=y.hold[n],way=y.walk.map(([x,z],i)=>i<y.walk.length-1?[x+(r1-.5)*.8,z+(r1-.5)*.8,0]:[x,z,0]),pts=[...deck(r1*.8),...hold?[[...hold,0]]:[],...way],v=pace+r1*.25
    const t0=since-lower-1-n*1.6-r1,id=`f${s.line}:${s.k}:${Math.round(s.departs)}:off:${n}`;let s1=t0*v
    if(hold){
      const to=lineOf([...deck(r1*.8),[...hold,0]]),go=since-hours(q).mine-5-n*.9
      if(s1>to){if(go<=0){out.push({...still(id,seed,'off',hold,y.berth.a+(r1-.5)),deck:0});continue}s1=to+go*v}
    }
    if(t0<0||s1>lineOf(pts))continue
    out.push(walker(id,seed,'off',pts,s1,false))
  }
  // B2387: who goes aboard comes out of the terminal when the ferry is in and waits by the quay's edge; who has to cross the cars' way comes when the last
  // car is aboard, and walks straight on. Nobody is there all at once.
  const door=y.walk.at(-1),from=y.walk.slice(0,-1).reverse(),gap=at(bar.u+1,3.4,0),q0=quayFrame(y,...y.walk[0]),k=Math.min(1,Math.max(0,(24-bar.u-1)/(q0.u-bar.u-1||1)))
  const turn=[gap[0]+(y.walk[0][0]-gap[0])*k,gap[1]+(y.walk[0][1]-gap[1])*k]
  for(let n=0;n<y.wait.length;n++){
    const seed=mix(base,n,2),r1=hash(seed),spot=y.wait[n],id=`f${s.line}:${s.k}:${Math.round(s.departs)}:on:${n}`
    const come=[[...door,0],...from.map(([x,z])=>[x+(r1-.5)*.8,z+(r1-.5)*.8,0]),...y.crosses?[]:[[...turn,0]],[...spot,0]],there=(since-(y.crosses?hours(q).mine+5:1)-n*1.7-r1)*pace
    if(there<0)continue
    if(there<lineOf(come)){out.push(walker(id,seed,'on',come,there,false));continue}
    const pts=[[...spot,0],...deck(r1*.8).reverse()],len=lineOf(pts),arrive=q.dock-raise-3-n*2-r1*8,go=Math.max(arrive-len/pace,hours(q).open+n)
    // They walk aboard after the others are off.
    const t=since-go
    if(t>len/pace)continue
    if(t<=0)out.push({...still(id,seed,'on',spot,y.berth.a+(r1-.5)),deck:0})
    else out.push(walker(id,seed,'on',pts,t*pace,false))
  }
  return out
}
