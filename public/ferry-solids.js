// B2421. Ship fittings transformed into the world's frame, also used by the walking test.
import {inside,solid} from './shapes.js'
import {layout,toWorld,toLocal,halfBeam,rise} from './ferry-rules.js'

// The same boxes as the shipwright uses. G.walls, like the city walls in rides.js,
// only includes obstacles at the player's level. Overhead slabs go to the camera.
export function shipSolids(s,sea,feet,tip,lids){
  const o=layout(s.size),deck=sea+s.deck,out=[],a=s.a+Math.PI/2,head=feet+1.9
  const box=(q,h)=>{
    const {x,z}=toWorld(s,q.u,q.v)
    const b=solid(x,z,q.l,q.w,h,a-(q.angle||0))
    b.ferry=s.id
    b.base=deck+q.y
    return b
  }
  for(const q of o.floors){
    const y=deck+q.y
    if(y-.3>head){
      if(lids){
        const b=box(q,y),r=(q.l+q.w)/2
        b.base=y-.3
        b.minX=b.x-r
        b.maxX=b.x+r
        b.minZ=b.z-r
        b.maxZ=b.z+r
        lids.push(b)
      }
      continue
    }
    // A vehicle can cross a slab. Only the walker support query uses its real height.
    const b=box(q,sea-.5)
    b.roofAt=(x,z)=>{
      if(q.y)return inside(b,x,z,.001)?y:-Infinity
      const {u,v}=toLocal(s,x,z)
      return Math.abs(v)<=halfBeam(o,u)?deck:-Infinity
    }
    out.push(b)
  }
  for(const q of o.walls){
    const top=deck+q.y+q.h
    if(deck+q.y>head||top<feet-1.2)continue
    // The ball pit is a low box without a lid: one wades in it.
    if(q.kind==='ballpit'){
      for(const k of [-1,1]){out.push(box({...q,u:q.u+k*(q.l/2-.11),l:.22},top));out.push(box({...q,v:q.v+k*(q.w/2-.11),w:.22},top))}
      continue
    }
    const b=box(q,top)
    if(q.kind==='cheek')b.roofAt=(x,z)=>deck+o.wall+(o.bow-o.wall)*(Math.abs(toLocal(s,x,z).u)-o.hinge+o.taper)/o.taper
    out.push(b)
  }
  for(const q of o.stairs){
    const top=deck+q.y+q.h
    if(deck+q.y>head||top+1.05<feet-1.2)continue
    const b=box(q,top)
    b.roofAt=(x,z)=>deck+rise(q,toLocal(s,x,z).u)
    out.push(b)
    for(const side of [-1,1]){
      const r=box({...q,v:q.v+side*(q.w/2-.05),w:.1},top+1.05)
      r.roofAt=(x,z)=>b.roofAt(x,z)+1.05
      out.push(r)
    }
  }
  for(const end of [0,1]){
    const k=end?1:-1,u=k*o.hinge
    if(s.ramps[end]<1){
      out.push(box({u:u+k*.1,v:0,l:.2,w:o.open,y:0},deck+o.bow))
      // The ramp rails point into the car deck when folded up.
      if(!s.ramps[end])for(const side of [-1,1])
        out.push(box({u:u-k*.54,v:side*(o.open/2-.06),l:1.08,w:.12,y:0},deck+o.bow))
      continue
    }
    const t=tip(s,end),r=box({u:u+k*o.ramp/2,v:0,l:o.ramp,w:o.open,y:0},sea-.5)
    r.roofAt=(x,z)=>deck+(t.y-deck)*Math.min(1,Math.max(0,k*(toLocal(s,x,z).u-u)/o.ramp))
    out.push(r)
    for(const side of [-1,1]){
      const b=box({u:u+k*o.ramp/2,v:side*(o.open/2-.06),l:o.ramp,w:.12,y:0},deck+1.08)
      b.roofAt=(x,z)=>r.roofAt(x,z)+1.08
      out.push(b)
    }
  }
  return out
}
