// B1637: passengers at Balti jaam. When a train comes to a stand, people step out of its doors onto the platform and
// walk off to the head concourse; before it leaves, others come from the concourse and get in. Pure rules: who walks
// where follows from the server clock and the timetable alone (trains-rules.js), so every player sees the same people.
import {headingOf} from './facing.js'
import {trains,cars,kinds} from './trains-rules.js'
import {frames,world,local,platforms,between} from './balta.js'

const f=frames.jaam
export const concourse=52 // station u where people come from and go to, under the concourse roof beyond the buffers
export const opens=3,closes=10 // seconds after the stand the doors open; seconds before leaving the last one is in
export const walk=1.25,lane=1.8,doorStep=.5
const hash=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return ((n^n>>>16)>>>0)/4294967296}
const seedOf=(id,car,door,k,way)=>{let h=way*977+car*131+door*31+k*7;for(const ch of id)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}

// The platform a door at station (u, v) opens onto: the nearer edge within reach, one that runs on to the concourse
// first. side: +1 when the platform lies at larger v. Null when no platform is there.
export function platformAt(u,v,only=0){
  let best=null
  for(const [u0,u1,v0,v1] of platforms){
    if(u<u0+.5||u>u1+4)continue
    const edges=between(Math.min(u,u1)-1,Math.min(u,u1)+1,v0,v1);if(!edges)continue
    const [near,far]=edges,side=(near+far)/2>v?1:-1,edge=side>0?near:far,gap=Math.abs(edge-v)
    if(gap>3.5||only&&side!==only)continue
    const score=gap+(u1<40?10:0)
    if(!best||score<best.score)best={score,side,edge,lane:edge+side*lane,u1}
  }
  return best
}
// The doors of a standing train: two to a car (B1815: where the car's own doors are), all on one side: the one most of them face a platform
// on (between two platforms that is the side that runs on to the concourse).
// B1982: a standing train's stay as they are, so they are worked out once a stand, not in every frame.
const known=new Map()
export function doors(train){
  if(!train.standing)return doorsOf(train)
  const {track,way,kind,d}=train,key=track+way+kind+':'+d
  let list=known.get(key)
  if(!list){if(known.size>40)known.clear();known.set(key,list=doorsOf(train))}
  return list
}
function doorsOf(train){
  const spots=cars(train).flatMap((c,i)=>kinds[train.kind].doors.map(x=>c.cab<0?-x:x).sort((a,b)=>a-b).map((off,j)=>{
    const [u,v]=local(f,c.x+Math.cos(c.a)*off,c.z-Math.sin(c.a)*off)
    return {car:i,door:j,u,v}
  }))
  const votes={'-1':0,'1':0}
  for(const d of spots){const deck=platformAt(d.u,d.v);if(deck)votes[deck.side]+=deck.u1<40?1:2}
  const side=votes[1]>votes[-1]?1:-1
  return spots.flatMap(d=>{const deck=platformAt(d.u,d.v,side);return deck?[{...d,...deck}]:[]})
}
// B1815: whether a train's doors stand open: from a moment before the first gets off until the last one is in.
export const opened=train=>train.standing&&train.since>opens-1&&train.leaves>closes-3
// The way from inside a door to the concourse, as station points.
// spread: metres off the lane, so a file of people does not walk in one another's footsteps.
export function path(d,spread=0){
  const l=d.lane+d.side*spread
  const pts=[[d.u,d.v+d.side*1],[d.u,d.edge+d.side*doorStep],[d.u,l],[Math.max(d.u,46),l],[concourse,l]]
  let length=0;for(let i=1;i<pts.length;i++)length+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])
  return {pts,length}
}
// How long path() is, without making it: this is asked for everyone at every door, most of whom are not on their way.
export function lengthOf(d,spread=0){
  const l=d.lane+d.side*spread,far=Math.max(d.u,46),step=d.edge+d.side*doorStep
  return Math.abs(step-(d.v+d.side*1))+Math.abs(l-step)+Math.abs(far-d.u)+Math.abs(concourse-far)
}
function at({pts},s){
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,e]=pts[i],l=Math.hypot(c-a,e-b)
    if(s<=l||i===pts.length-1){const k=l?Math.min(1,Math.max(0,s/l)):1;return {u:a+(c-a)*k,v:b+(e-b)*k,du:c-a,dv:e-b}}
    s-=l
  }
}
// B1982: everyone a standing train brings and takes, with when each sets off (start, seconds after the stand): worked out once a
// stand, not for some hundred people in every frame, most of whom are not on their way.
const groups=new Map()
function groupOf(train){
  const stay=train.since+train.leaves,list=doors(train) // B1875: some stand longer
  let g=groups.get(train.id)
  if(g&&g.doors===list&&Math.abs(g.stay-stay)<1e-3)return g.people
  if(groups.size>40)groups.clear()
  groups.set(train.id,g={doors:list,stay,people:[]})
  for(const d of list){
    for(const way of [0,1]){
      const count=(way?1:2)+Math.floor(hash(seedOf(train.id,d.car,d.door,9,way))*(way?3:4))
      for(let k=0;k<count;k++){
        const seed=seedOf(train.id,d.car,d.door,k,way),r=hash(seed),spread=(hash(seed+2)-.5)*1.1,length=lengthOf(d,spread),speed=walk+r*.35,takes=length/speed
        // Off: out of the door one after another once it opens. On: in at the door some time before departure.
        const start=way?stay-closes-hash(seed+1)*60-k*1.5-takes:opens+r*6+k*1.6
        g.people.push({id:`${train.id}:${d.car}:${d.door}:${way}:${k}`,seed,way,start,speed,length,d,spread,path:null})
      }
    }
  }
  return g.people
}
// Everyone getting off or on at this time: {id, seed, x, z, a (heading as for an actor), way 'off'|'on'}.
export function passengers(time){
  const out=[]
  for(const train of trains(time)){
    if(!train.standing)continue
    for(const o of groupOf(train)){
      const s=(train.since-o.start)*o.speed
      if(s<0||s>o.length)continue
      const {way}=o,q=at(o.path??=path(o.d,o.spread),way?o.length-s:s),[x,z]=world(f,q.u,q.v)
      const [dx,dz]=world({x:0,z:0,a:f.a},way?-q.du:q.du,way?-q.dv:q.dv)
      out.push({id:o.id,seed:o.seed,x,z,a:headingOf(dx,dz),way:way?'on':'off'})
    }
  }
  return out
}
