// B2009: the houses of the tiles round a tile that reach into it. A house is drawn, and is solid, in one tile only, that
// of its outline's first corner; the cars, posts, benches and lamps of the next tile knew nothing of it and stood inside.
// While a tile's cars and street things are being placed its solids hold these too (marked beyond: no look, never drawn),
// and they are gone again before the tile is used: its neighbour's own are what one walks into.
import {planning} from './underpass-rules.js'
import {late,finish} from './build-steps.js'
import {owner} from './landmark-rules.js'
import {openHouse,openSolids,box} from './parking-house-rules.js'

// over: the bundled map's houses that reach in (server/geo.mjs); houses: the Land Board's, where those that reach in are
// marked beyond, with their height in top (server/lod2.mjs). merge: city.js mergeBlocks; dropped: city.js dropped().
export const nextDoor=(t,merge,dropped)=>finish(besides(t,merge,dropped))
// B1982: a house at a time, for the tile build (city.js).
export function* besides(t,merge,dropped){
  const {over,houses}=t.sources||{},base=over||[]
  const list=[...(houses||[]).filter(b=>b.beyond&&b.top>0).map(b=>({line:b.line,h:b.top,holes:b.holes,step:b.step,beyond:true})),
    ...houses?.length&&base.length?merge(base,houses).filter(b=>base.includes(b)).map(b=>({...b,beyond:true})):base.map(b=>({...b,beyond:true}))]
  // A landmark is drawn by the tile of its middle. Linnahall has streets, steps and a square inside its outline.
  const marks=(t.marks||[]).filter(e=>e.model!=='linnahall'&&!e.church&&owner(e.middle).join()!==t.x+','+t.z).map(e=>({line:e.outline,h:e.h||9,mark:true}))
  if(!list.length&&!marks.length)return []
  if(late())yield
  const ways=[...t.ways,...t.reach||[]],streets=ways.filter(w=>w.passage===false),own=t.under
  const all=[...list,...marks],out=[]
  try{
    t.under=yield* planning(all,ways)
    for(const b of all){
      if(late())yield
      const ground=t.height(...b.line[0]),open=!b.mark&&openHouse(t,b)
      if(open&&!t.under.out.has(b.line)&&!dropped(t,b,streets,true)){out.push(...openSolids(b.line,ground,b.h,open,{beyond:true}));continue}
      if(!b.mark&&dropped(t,b,streets))continue
      const gaps=t.under.over.get(b.line)?.map(g=>({line:g.line,half:g.half-.12,street:true}))
      out.push({line:b.line,holes:b.holes,kind:'',h:ground+b.h,...box(b.line),...gaps&&{gaps},beyond:true})
    }
  }finally{t.under=own}
  return out
}
export const join=(t,list)=>{if(list.length)t.solids.push(...list)}
export function part(t){let n=0;for(const b of t.solids)if(!b.beyond)t.solids[n++]=b;t.solids.length=n}
