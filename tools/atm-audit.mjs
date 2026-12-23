// B1909: every cash machine of server/atms.json against the rules of public/atm-place-rules.js, where the packed place and
// where a tile would put it. OFFLINE=1 node tools/atm-audit.mjs, or node tools/atm-audit.mjs --lod with the LoD2 houses
// the game draws when it is online (fetches each municipality's houses once into the file ELEVATION_DB names).
import {readFileSync} from 'node:fs'
import {banks} from '../public/bank-rules.js'
import {around,broken,settle} from '../public/atm-place-rules.js'
import {world} from './atm-world.mjs'

const lod=process.argv.includes('--lod')
if(lod&&process.env.ELEVATION_DB){const {useElevationCache}=await import('../server/geo.mjs');useElevationCache(process.env.ELEVATION_DB)}
const list=JSON.parse(readFileSync(new URL('../server/atms.json',import.meta.url))).atms.map(([x,z,deg,bank,free])=>({x,z,a:deg*Math.PI/180,bank,free:!!free}))
const count={packed:{},settled:{}},gone=[],moved=[]
let packed=0,settled=0,free=0
for(const q of list){
  const w=await world(q.x,q.z,{lod,machines:[...list.filter(o=>o!==q&&Math.hypot(o.x-q.x,o.z-q.z)<200),...banks]})
  const was=broken(around(w,q.x,q.z,30),q)
  if(was.length)packed++
  for(const k of was)count.packed[k]=(count.packed[k]||0)+1
  const p=settle(w,q)
  if(!p){gone.push([Math.round(q.x),Math.round(q.z),was.join('+')]);continue}
  if(p.free)free++
  const now=broken(around(w,p.x,p.z,30),p)
  if(now.length)settled++
  for(const k of now)count.settled[k]=(count.settled[k]||0)+1
  moved.push(Math.hypot(p.x-q.x,p.z-q.z))
}
moved.sort((a,b)=>a-b)
console.log(list.length,'machines',lod?'with LoD2 houses':'on the bundled map')
console.log('packed places that break a rule',packed,count.packed)
console.log('places in a tile that break a rule',settled,count.settled,'not put up',gone.length,JSON.stringify(gone))
console.log('free of a wall',free,'moved by the tile, metres: median',moved[moved.length>>1].toFixed(2),'90%',moved[moved.length*.9|0].toFixed(2),'most',moved.at(-1).toFixed(2))
process.exit()
