// B950: one-way streets and lane counts from OSM (tools/pack-oneway.mjs), laid onto the game's streets.
// A one-way street's line is turned to run the way traffic drives. lanes counts the whole carriageway.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

// The direction (1 along the line, -1 against it, 0 both ways) and lane count in a way's OSM tags.
export function traffic(tags={}){
  const o=tags.oneway,round=/^(roundabout|circular)$/.test(tags.junction||'')
  const oneway=o==='-1'||o==='reverse'?-1:/^(yes|true|1)$/.test(o||'')||o===undefined&&(round||tags.highway==='motorway')?1:0
  return {oneway,lanes:Math.min(8,parseInt(tags.lanes)||0)}
}
const file=new URL('./oneway.json.gz',import.meta.url)
const bundle=existsSync(file)?JSON.parse(gunzipSync(readFileSync(file))):{source:'',roads:[],tiles:{}}
export const source=bundle.source
const lines=bundle.roads.map(([oneway,lanes,...flat])=>{
  const line=[];let x=0,z=0
  for(let i=0;i<flat.length;i+=2)line.push([(x+=flat[i])/10,(z+=flat[i+1])/10])
  return {oneway,lanes,line}
})
const at=key=>(bundle.tiles[key]||[]).map(i=>lines[i])

// How the road data runs beside a short piece of street: the sum of its length with (+) or against (-) the
// line, and the lanes. Both come from OSM, so the same street lies within a metre.
function match(piece,roads){
  const [x,z,dx,dz]=piece
  let best=1.3,found
  for(const road of roads)for(let k=1;k<road.line.length;k++){
    const [a,b]=road.line[k-1],ux=road.line[k][0]-a,uz=road.line[k][1]-b,len=Math.hypot(ux,uz)
    if(!len)continue
    const cos=(ux*dx+uz*dz)/len,t=((x-a)*ux+(z-b)*uz)/len/len
    if(Math.abs(cos)<.97||t<-.02||t>1.02)continue
    const d=Math.abs((x-a)*uz-(z-b)*ux)/len
    if(d<best){best=d;found={dir:road.oneway?Math.sign(cos):0,lanes:road.lanes}}
  }
  return found
}
export function direct(ways,roadsAt=at){
  for(const way of ways){
    if(way.width<5||way.line.length<2)continue
    let one=0,total=0;const lanes={}
    for(let k=1;k<way.line.length;k++){
      const [a,b]=way.line[k-1],[c,d]=way.line[k],len=Math.hypot(c-a,d-b)
      if(len<.3)continue
      const x=(a+c)/2,z=(b+d)/2,hit=match([x,z,(c-a)/len,(d-b)/len],roadsAt(Math.round(x/300)+','+Math.round(z/300)))
      total+=len
      if(!hit)continue
      one+=hit.dir*len;if(hit.lanes)lanes[hit.lanes]=(lanes[hit.lanes]||0)+len
    }
    if(Math.abs(one)>total*.6){way.oneway=true;if(one<0)way.line.reverse()}
    const n=Object.entries(lanes).sort((p,q)=>q[1]-p[1])[0]
    if(n&&n[1]>total*.4)way.lanes=+n[0]
  }
  return ways
}
