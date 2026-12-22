// B1812: Estonia's cross-country ski trails and fitness trails (terviserajad) from OpenStreetMap (tools/fetch-trails.mjs,
// trails.json): a 2.4 m track through the woods, snow in winter and gravel otherwise, and a board at each network's
// trailhead with its name and length (and a lamp sign where it is lit). In winter the trailhead lends skis (slopes.js),
// and skis glide on the whole network; ski-music.js plays the ski song there as on the slopes.
import data from './trails.json' with {type:'json'}
import {project} from './projection.js'
import {now as calendar} from './season.js'
import {along} from './ski.js'

export const width=2.4,reach=4.5
export const trails=data.trails.map(t=>({name:t.name,lit:t.lit,line:t.line.map(project)}))
export const heads=data.heads.map(h=>{const [x,z]=project(h.at);return {name:h.name,lit:h.lit,km:h.km,x,z}})
// Each trail by the 300 m tiles its pieces cross (with a margin), for drawing and for the quick test underfoot.
const byTile=new Map()
const tileKey=(i,j)=>i*65536+j
for(const t of trails){
  const seen=new Set()
  for(let k=1;k<t.line.length;k++){
    const [x,z]=t.line[k-1],[u,v]=t.line[k]
    for(let i=Math.round((Math.min(x,u)-10)/300);i<=Math.round((Math.max(x,u)+10)/300);i++)
      for(let j=Math.round((Math.min(z,v)-10)/300);j<=Math.round((Math.max(z,v)+10)/300);j++){
        const key=tileKey(i,j);if(seen.has(key))continue
        seen.add(key);if(!byTile.has(key))byTile.set(key,[]);byTile.get(key).push(t)
      }
  }
}
export const near=(x,z)=>byTile.get(tileKey(Math.round(x/300),Math.round(z/300)))||[]
// On a trail: within its width and a little more.
export const onTrail=(x,z,r=width/2+.8)=>near(x,z).some(t=>along(t.line,x,z).d<r)
export function nearestHead(x,z,r=reach){
  let best=null,d=r
  for(const h of heads){const e=Math.hypot(h.x-x,h.z-z);if(e<d){d=e;best=h}}
  return best
}
// The trails carry snow (and skis glide on them) in winter, by the season the game shows now (season.js).
export const snowy=()=>calendar.season==='winter'
export const km=h=>String(h.km).replace('.',',')+' km'
