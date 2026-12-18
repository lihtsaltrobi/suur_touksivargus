// B1548: every mapped church of Estonia stands as a church (public/church.js) rather than a block as tall as its
// spire: server/churches.json.gz holds the outlines (tools/fetch-churches.mjs), public/church-plan.js makes the
// plan, and the tile carries it like a landmarks.json entry, so the OSM block and the LoD2 pieces under it give way.
// A hand-made landmarks.json entry wins, and Tallinn's old town keeps its own spires (oldtown.js).
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {churchFromFootprint,churchLook} from '../public/church-plan.js'
import {inOldTown} from '../public/oldtown-rules.js'
import {entry} from '../public/landmark-rules.js'

const {churches}=JSON.parse(gunzipSync(readFileSync(new URL('./churches.json.gz',import.meta.url))))
// Looks the map does not tell: Tartu Peetri kirik is red brick (artur, B1548).
const looks={'osm:way/30229210':{wall:'#9a4b3a',roofColour:'#4a4f52'}}
const box=line=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]}

// One church as a landmarks.json entry, or null when its outline makes no plan.
export function churchEntry(c){
  const church=churchFromFootprint(c.line,{h:c.h??(c.levels?c.levels*4:null)})
  if(!church)return null
  const e={name:c.name||'Kirik',kind:'kirik',h:church.nave[2],outline:c.line,church,...churchLook(c),...looks[c.id]}
  // The browser parses every landmark of a tile and gives up on the tile at one it cannot draw.
  try{entry(c.id,e);return e}catch{return null}
}
const byTile=new Map()
for(const c of churches){
  const b=box(c.line),key=Math.round((b[0]+b[2])/600)+','+Math.round((b[1]+b[3])/600)
  if(inOldTown((b[0]+b[2])/2,(b[1]+b[3])/2))continue
  ;(byTile.get(key)||byTile.set(key,[]).get(key)).push({...c,box:b})
}
const made=new Map()
// The church entries whose outline comes within 30 m of tile i,j (as landmark-rules.js near()), keyed by OSM id,
// without those a hand-made entry already draws (skip(church) is true).
export function churchesNear(i,j,skip=()=>false){
  const x=i*300,z=j*300,out={}
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const c of byTile.get(u+','+v)||[]){
    const [x0,z0,x1,z1]=c.box
    if(x1<x-180||x0>x+180||z1<z-180||z0>z+180)continue
    if(!made.has(c.id))made.set(c.id,skip(c)?null:churchEntry(c))
    const e=made.get(c.id)
    if(e)out[c.id]=e
  }
  return out
}
export const churchCount=churches.length
