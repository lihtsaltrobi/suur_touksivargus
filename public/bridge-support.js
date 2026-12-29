// B1534: check the whole footprint against the same roads and railway clearance
// as the procedural piers. Check at pack time, and again against the loaded tile.
import {blocks,roadsUnder} from './piers.js'
import {bridges,nearest} from './grades.js'
import {terrain,deckAt} from './streets.js'

export function support(t,[x,z,u,v,width,,id],under){
  const half=Math.hypot(u-x,v-z),dx=(u-x)/half,dz=(v-z)/half
  const g=t.grades.find(g=>g.id===id&&(g.kind==='rail'||g.kind==='deck')&&nearest(g.line,x,z)?.d<g.half+2)
  if(!g)return
  const rail=g.kind==='rail'
  const top=rail?bridges([g])[0]?.y:deckAt(t,g,x,z)
  const base=terrain(t,x,z)-.35
  if(!Number.isFinite(top)||!Number.isFinite(base)||top-base<3)return
  if(!under.has(g))under.set(g,roadsUnder(t,g,{rails:!rail,measured:!rail}))
  if(blocks(under.get(g),x,z,dx,dz,width+.1,half+.08,top))return
  // solid: the same as a solid thing, for who walks or drives into it (props-rules.js pier()).
  return Object.assign((s,y,d,out,i)=>{
    out[i]=x+dx*s-dz*d
    out[i+1]=base+(top-.32-base)*y/5
    out[i+2]=z+dz*s+dx*d
  },{solid:[x,z,dx,dz,width,half*2,top-.32,base]})
}
