// B1447: cycle paths and cycle lanes from OSM (tools/pack-cycle.mjs), laid onto the game's streets and paths.
// A path gets bike: [kind, red]; a street gets lanes: [right, left] along its own line, 0 none, 1 plain, 2 red,
// 3 a lane shared with cars, which only has the symbols.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

export const kinds={own:1,shared:2,split:3}
// What the tags of one way say: {path:[kind,red]} or {lanes:[right,left]} along its line, or null. home: whether
// lanes are red there unless the map says otherwise, as in Tallinn.
export function cycling(tags={},home=false){
  const h=tags.highway,tint=v=>v==='red'?true:v==='none'||v==='no'||v==='grey'||v==='black'?false:null
  if(h==='cycleway'||['path','footway','pedestrian','track'].includes(h)&&tags.bicycle==='designated'){
    const foot=h==='cycleway'?['designated','yes','permissive'].includes(tags.foot):tags.foot!=='no'
    const kind=tags.segregated==='yes'&&foot?kinds.split:foot||tags.segregated==='no'?kinds.shared:kinds.own
    const red=tint(tags['cycleway:surface:colour'])??tint(tags['surface:colour'])??(home&&kind!==kinds.shared)
    return {path:[kind,red?1:0]}
  }
  const round=/^(yes|true|1|-1)$/.test(tags.oneway||'')
  const of=side=>{
    const v=tags['cycleway:'+side]??tags['cycleway:both']??(round&&side==='left'?tags.cycleway==='opposite_lane'?'lane':null:tags.cycleway)
    if(v==='shared_lane')return 3
    if(v!=='lane'&&v!=='opposite_lane')return 0
    return tint(tags['cycleway:'+side+':surface:colour'])??tint(tags['cycleway:both:surface:colour'])??tint(tags['cycleway:surface:colour'])??home?2:1
  }
  const lanes=[of('right'),of('left')]
  return lanes[0]||lanes[1]?{lanes}:null
}
const file=new URL('./cycle.json.gz',import.meta.url)
const bundle=existsSync(file)?JSON.parse(gunzipSync(readFileSync(file))):{source:'',roads:[],tiles:{}}
export const source=bundle.source
const unpack=([path,a,b,...flat])=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([(x+=flat[i])/10,(z+=flat[i+1])/10]);return {path:!!path,a,b,line}}
const open=new Map(),at=key=>(bundle.tiles[key]||[]).map(i=>{if(!open.has(i))open.set(i,unpack(bundle.roads[i]));return open.get(i)})

// The cycle way that runs along a short piece: both come from OSM, so the same way lies within a metre or so.
function match([x,z,dx,dz],roads,path){
  let best=1.3,found=null
  for(const road of roads)if(road.path===path)for(let k=1;k<road.line.length;k++){
    const [a,b]=road.line[k-1],ux=road.line[k][0]-a,uz=road.line[k][1]-b,len=Math.hypot(ux,uz)
    if(!len)continue
    const cos=(ux*dx+uz*dz)/len,t=((x-a)*ux+(z-b)*uz)/len/len
    if(Math.abs(cos)<.97||t<-.02||t>1.02)continue
    const d=Math.abs((x-a)*uz-(z-b)*ux)/len
    if(d<best){best=d;found=[road,Math.sign(cos)]}
  }
  return found
}
// Marks the ways of a tile in place. Run it after direct() (oneway.mjs), which may turn a street's line round.
export function cycle(ways,roadsAt=at){
  for(const way of ways){
    if(way.line.length<2||way.width>3&&way.width<6)continue
    const path=way.width<=3,found=new Map();let total=0
    for(let k=1;k<way.line.length;k++){
      const [a,b]=way.line[k-1],[c,d]=way.line[k],len=Math.hypot(c-a,d-b);if(len<.3)continue
      const x=(a+c)/2,z=(b+d)/2,roads=roadsAt(Math.round(x/300)+','+Math.round(z/300));total+=len
      const hit=roads.length&&match([x,z,(c-a)/len,(d-b)/len],roads,path)
      if(hit)found.set(hit[0],(found.get(hit[0])||0)+len*hit[1])
    }
    const [road,run]=[...found].sort((p,q)=>Math.abs(q[1])-Math.abs(p[1]))[0]||[]
    if(!road||Math.abs(run)<total*.5)continue
    if(path){way.bike=[road.a,road.b];way.width=Math.max(way.width,road.a===kinds.own?2.2:2.9)}
    else{
      way.cycle=run<0?[road.b,road.a]:[road.a,road.b]
      // The mapped width is often that of the cars' lanes: up to a metre more, so that both fit.
      const painted=way.cycle.filter(c=>c===1||c===2).length,need=(way.oneway?way.lanes||1:2)*3+painted*1.74
      way.width=Math.max(way.width,Math.min(way.width+1,Math.floor(need)))
    }
  }
  return ways
}
