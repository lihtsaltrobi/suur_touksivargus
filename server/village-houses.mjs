// B2276: village houses the building model (LoD2) has too high. Its laser also measures the crowns over a roof: a farmhouse under old trees
// comes as a flat block of 9 to 16 metres with no eaves, or in steps of which one is a tower, and the page drew it as a block of flats in the
// middle of a village (the islands had 403 such homes of 18 700, now 119, most of them parts of manors, schools and churches). A house whose roof
// the model did see has eaves and stays as it is. In the open country, the villages and the small boroughs, on the islands and the mainland alike,
// a small house without them gets a height that fits its plan, as in house-guess.mjs, and a pitched roof; real blocks of flats are larger.
// Pure but for the place, and on the server, so that everybody sees the same.
import {ETAK} from './land.mjs'
import {plan} from '../public/housing-rules.js'
import {OPEN,VILLAGE,SMALL} from '../public/place-rules.js'

const most={[OPEN]:300,[VILLAGE]:300,[SMALL]:180} // square metres of the whole house
const LOW=8.5,TOWER=16,FLAT=4.2 // a low house's ridge; an outbuilding from here on is a water tower or a silo; under this a flat roof is one
const cm=v=>Math.round(v*100)/100
const ringArea=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)
const key=p=>p[0].toFixed(1)+','+p[1].toFixed(1)

// The outline round steps that lie against each other (the walls between two of them go), or null when it is not one plain ring.
export function around(lines){
  const edges=new Map()
  for(const l of lines){
    const turn=l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)<0?[...l].reverse():l
    for(let k=1;k<turn.length;k++){
      const a=key(turn[k-1]),b=key(turn[k]);if(a===b)continue
      if(edges.has(b+'|'+a))edges.delete(b+'|'+a);else edges.set(a+'|'+b,[turn[k-1],turn[k]])
    }
  }
  const from=new Map();for(const [k,e] of edges){const a=k.split('|')[0];if(from.has(a))return null;from.set(a,e)}
  const first=from.values().next().value;if(!first)return null
  const out=[first[0]];let e=first
  for(let n=0;n<from.size;n++){out.push(e[1]);if(key(e[1])===key(first[0]))return n===from.size-1&&out.length>4?[...out.slice(0,-1),out[0]]:null;e=from.get(key(e[1]));if(!e)return null}
  return null
}
// blocks: a tile's LoD2 houses; placeAt(x, z): the kind of place, or null in the big cities. The same list when nothing is to be mended.
export function believable(blocks,placeAt){
  const limit=b=>most[placeAt(...b.line[0])]||0,odd=b=>!b.eaves&&b.h>FLAT&&!b.holes?.length&&(b.etak===ETAK.HOME||b.etak===ETAK.OUT&&b.h<TOWER&&b.h>6)
  if(!blocks.some(b=>odd(b)&&limit(b)))return blocks
  const gone=new Set(),now=new Map()
  // A believable height stays and gets eaves; any other comes from how wide the house is, as for a house the model does not have.
  const low=(h,etak,line)=>{
    const {width}=plan(line),home=etak===ETAK.HOME,ok=home&&h>=3.8&&h<=LOW
    if(!ok)h=home?2.7+Math.min(3.8,width*.42):2.2+Math.min(3.4,width*.3)
    return {line,h:cm(h),eaves:cm(home?ok?Math.max(2,Math.min(h-1.2,h*.6)):2.7:2.2),etak}
  }
  for(const b of blocks)if(odd(b)&&!b.cover&&!b.step&&ringArea(b.line)<=limit(b))now.set(b,low(b.h,b.etak,b.line))
  // A house of steps: those that share a wall.
  const walls=new Map(),steps=blocks.filter(b=>b.step||b.cover)
  const edge=(b,fn)=>{for(let k=1;k<b.line.length;k++){const a=key(b.line[k-1]),c=key(b.line[k]);if(a!==c)fn(a<c?a+'|'+c:c+'|'+a)}}
  for(const b of steps)edge(b,k=>(walls.get(k)||walls.set(k,[]).get(k)).push(b))
  const seen=new Set()
  for(const b of steps)if(!seen.has(b)){
    const all=[b];seen.add(b);for(const q of all)edge(q,k=>{for(const o of walls.get(k))if(!seen.has(o)){seen.add(o);all.push(o)}})
    if(!all.some(odd)||all.some(q=>q.eaves||q.holes?.length||q.beyond)||all.reduce((s,q)=>s+ringArea(q.line),0)>limit(b)||all.some(q=>q.etak===ETAK.OUT&&q.h>=TOWER))continue
    const line=all.length>1?around(all.map(q=>q.line)):b.line;if(!line)continue
    for(const q of all)gone.add(q)
    now.set(b,low(Math.min(...all.map(q=>q.h)),all.some(q=>q.etak===ETAK.HOME)?ETAK.HOME:ETAK.OUT,line))
  }
  return blocks.flatMap(b=>now.has(b)?[now.get(b)]:gone.has(b)?[]:[b])
}
