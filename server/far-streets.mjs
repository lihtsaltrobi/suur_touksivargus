// B1441: the car streets past a tile, for its traffic: with them a car finds a round to drive or goes on until it is
// out of sight, instead of turning back where the tile's own data ends. The streets are as the tiles they lie on draw
// them (smooth-rules.js, road-joins.js), so a car far from home still drives on the asphalt.
import {smoothWays,shared} from '../public/smooth-rules.js'
import {pushApart} from '../public/road-joins.js'
import {pack} from '../public/rounds.js'
import {thin} from '../public/lane-path.js'
import {spare,stretch} from './spare-road.mjs'

// B2448: a street of another tile without what the streets already there (had) lie along: another archive cuts the same road elsewhere. What
// is left begins exactly where the other ends, so the two are one road again.
const SAME={off:3,least:12,cross:25},SNAP=8
export function rest(w,had){
  const runs=spare(w.line,had,SAME);let all=0;for(let k=1;k<w.line.length;k++)all+=Math.hypot(w.line[k][0]-w.line[k-1][0],w.line[k][1]-w.line[k-1][1])
  if(runs.length===1&&runs[0][0]<.5&&runs[0][1]>all-.5)return [w]
  return runs.map(([from,to])=>{
    const v=stretch(w,from,to),line=v.line.map(p=>p.slice())
    for(const end of [0,1]){
      if(end?to>all-.5:from<.5)continue
      if(end)line.reverse()
      let best=SNAP,at=null;for(const o of had)for(const q of [o.line[0],o.line.at(-1)]){const d=Math.hypot(q[0]-line[0][0],q[1]-line[0][1]);if(d<best){best=d;at=q}}
      if(at){while(line.length>2&&Math.hypot(line[1][0]-at[0],line[1][1]-at[1])<SNAP)line.splice(1,1);line[0]=at.slice()}
      if(end)line.reverse()
    }
    return {...v,line}
  })
}
const sig=w=>w.line.length+'|'+w.line[0]+'|'+w.line.at(-1)
export function latest(size,make){
  const kept=new Map(),get=(i,j)=>{
    const key=i+','+j,found=kept.get(key)??make(i,j)
    kept.delete(key);kept.set(key,found)
    if(kept.size>size)kept.delete(kept.keys().next().value)
    found.catch(()=>kept.delete(key))
    return found
  }
  get.forget=(i,j)=>kept.delete(i+','+j)
  return get
}
// ways(i,j): the streets of one tile as the server sends them, read once for all that need them.
export function farStreets(ways,{tiles=2,more=3,few=500}={}){
  const read=latest(600,ways)
  // Car streets of the tiles around that come within 60 m: where a junction straddles the seam.
  async function reach(i,j,own){
    const x=i*300,z=j*300,have=new Set(own.map(sig)),out=[],had=own.filter(w=>w.width>=5)
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)if(u!==i||v!==j)for(const w of await read(u,v))
      if(w.width>=5&&!have.has(sig(w))&&w.line.some(([a,b])=>Math.abs(a-x)<210&&Math.abs(b-z)<210)){have.add(sig(w));const left=w.bridge||w.passage?[w]:rest(w,had);had.push(...left);for(const w of left)out.push({line:w.line,width:w.width,oneway:w.oneway,lanes:w.lanes,turns:w.turns,bus:w.bus,cycle:w.cycle,...w.limits&&{limits:w.limits},...w.rural&&{rural:w.rural,surface:w.surface,road:w.road},...w.sec&&{sec:w.sec,surface:w.surface,...w.sides&&{sides:w.sides}}})} // B977: limits; B2264: the country
    return out
  }
  const drawn=latest(400,async(i,j)=>{
    const own=await read(i,j)
    if(!own.some(w=>w.width>=5))return []
    const all=[...own,...await reach(i,j,own)],joined=pushApart(smoothWays(all)).ways,fixed=shared(all)
    return own.flatMap((w,k)=>w.width<5?[]:[{id:sig(w),way:{line:thin(joined[k].line,p=>fixed.has(p[0].toFixed(1)+','+p[1].toFixed(1))),width:w.width,oneway:w.oneway,lanes:w.lanes,turns:w.turns,cycle:w.cycle}}])
  })
  return {reach,
    // The streets within two tiles, or three where there are few, packed. near: those the tile has already.
    async beyond(i,j,near){
      const have=new Set(near.map(sig)),out=[];let points=0
      for(let r=1;r<=more&&(r<=tiles||points<few);r++){
        const ring=[]
        for(let u=i-r;u<=i+r;u++)for(let v=j-r;v<=j+r;v++)if(Math.max(Math.abs(u-i),Math.abs(v-j))===r)ring.push(drawn(u,v))
        for(const list of await Promise.all(ring))for(const {id,way} of list)if(!have.has(id)){have.add(id);out.push(pack(way));points+=way.line.length}
      }
      return out
    }}
}
