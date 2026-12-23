// B1909: the bundled map round a point as public/atm-place-rules.js wants it, for tools/pack-atms.mjs, tools/atm-audit.mjs
// and the tests: what city.js would stand there, without a page. lod: with the LoD2 houses too (asks the server's sources
// and its disk cache, as a tile in the game does).
import {data} from '../server/geo.mjs'
import {dropped,mergeBlocks} from '../public/city.js'
import {marks} from '../public/landmark.js'
import {site,layout} from '../public/fuel-rules.js'
import {solid,inside} from '../public/shapes.js'
import {inOldTown,oldTile,unpack} from '../public/oldtown-rules.js'
import {waterbed} from '../public/sea.js'
import {frontageFor} from '../public/places.js'
import {worldOf,paved} from '../public/atm-world-rules.js'

const box=line=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);return {line,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}}
const middle=l=>{const b=box(l);return [(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2]}
const kept=new Map()
async function tileAt(i,j,lod){
  const key=i+','+j+','+lod
  if(kept.has(key))return kept.get(key)
  const t=JSON.parse(JSON.stringify(await data('tile',i,j)))
  Object.assign(t,{x:i*300,z:j*300,addresses:[],marks:marks(t),fuel:(t.fuel||[]).map(r=>site(r,t.ways))})
  let blocks=t.blocks||[]
  if(lod)blocks=mergeBlocks(blocks,await data('houses',i,j))||[]
  if(oldTile(i,j)){
    const {gunzipSync}=await import('node:zlib'),old=JSON.parse(gunzipSync(await data('oldtown',i,j))).map(unpack)
    if(old.length)blocks=[...blocks.filter(b=>!inOldTown(...middle(b.line))),...old.flatMap(h=>h.blocks.map(b=>({...b,h:9})))]
  }
  const streets=t.ways.filter(w=>w.width>=4&&!w.bridge&&!w.tunnel)
  const solids=blocks.filter(b=>!dropped(t,{h:9,...b},lod?streets:[])).map(b=>({holes:b.holes,h:b.h||9,...box(b.line)}))
  for(const e of t.marks)if(e.outline)solids.push({...box(e.outline),h:e.h||9})
  for(const f of t.fuel){
    const {pumps,shop,pylon}=layout(...f)
    for(const q of pumps)solids.push(solid(q.x,q.z,1.2,4.4,2,f[2]))
    solids.push(solid(pylon.x,pylon.z,1.9,.4,6,f[2]))
    if(shop)solids.push(solid(shop.x,shop.z,shop.l,shop.w,3.6,shop.a))
  }
  const out={t,solids}
  kept.set(key,out);if(kept.size>400)kept.delete(kept.keys().next().value)
  return out
}
// own: with the houses of the tile that holds x, z alone, which is all the tile itself knows when it is built.
export async function world(x,z,{lod=false,machines=[],own=false}={}){
  const tiles=[]
  for(let i=Math.round((x-90)/300);i<=Math.round((x+90)/300);i++)for(let j=Math.round((z-90)/300);j<=Math.round((z+90)/300);j++)if(!own||i===Math.round(x/300)&&j===Math.round(z/300))tiles.push(await tileAt(i,j,lod))
  const all=f=>tiles.flatMap(({t})=>t[f]||[]),solids=tiles.flatMap(q=>q.solids)
  const doors=all('places').filter(p=>Math.hypot(p.x-x,p.z-z)<120).map(p=>p.door?{x:p.door[0],z:p.door[1]}:frontageFor(p,solids,inside)).filter(Boolean)
  return worldOf(solids,{ways:all('ways'),rails:all('rails'),trams:all('trams'),stops:all('stops'),doors,machines,marks:all('marks'),lots:tiles.flatMap(({t})=>paved(t).lots),bays:tiles.flatMap(({t})=>paved(t).bays),
    wet:(u,v)=>tiles.some(({t})=>Math.abs(t.x-u)<=150&&Math.abs(t.z-v)<=150&&waterbed(t,u,v))})
}
