// B1909: server/atms.json from tools/extract-atms.py output: the cash machines of Estonia where the map has them, each
// with one of the game's three made-up banks (the extract has no real name to begin with) and a place at a wall or on the
// pavement (public/atm-place-rules.js), worked out on the bundled map.
// OFFLINE=1 node tools/pack-atms.mjs atms-osm.json 2026-12-17
// Then ELEVATION_DB=lod.sqlite node tools/pack-atms.mjs --lod: moves those few that would find no place between the LoD2
// houses the game draws when it is online to one that does with both (fetches every municipality's houses once).
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {project} from '../public/projection.js'
import {banks} from '../public/bank-rules.js'
import {find,settle} from '../public/atm-place-rules.js'
import {inPolygon} from './pack-fuel.mjs'

export const SIDE=15,BRANCH=25
// One machine for those standing side by side (a wall of them, or the bank's own point and its machine's), and none
// where one of the three branches stands already. A machine's own point counts before a bank's.
export function merged(list,branches=banks){
  const out=[]
  for(const q of [...list].sort((a,b)=>(a.kind==='bank')-(b.kind==='bank')||a.x-b.x||a.z-b.z))
    if(!branches.some(b=>Math.hypot(b.x-q.x,b.z-q.z)<BRANCH)&&!out.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<SIDE))out.push(q)
  return out.sort((a,b)=>a.x-b.x||a.z-b.z)
}
// The bank of each: a machine keeps the one it had in the last file. A new one, from west to east, gets the bank with the
// fewest machines among the four nearest that have one, then the one whose nearest is furthest, so a town has all three
// and they stay even over the country.
export function shareOut(list,old=[],branches=banks){
  const done=branches.map(b=>({x:b.x,z:b.z,bank:b.id})),d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  for(const q of list){const was=old.find(o=>d(o,q)<SIDE);if(was){q.bank=was.bank;done.push(q)}}
  for(const q of list){
    if(q.bank)continue
    const near=[...done].sort((a,b)=>d(a,q)-d(b,q)),four=near.slice(0,4)
    const score=b=>[four.filter(o=>o.bank===b.id).length,done.filter(o=>o.bank===b.id).length,-d(near.find(o=>o.bank===b.id)||{x:1e6,z:1e6},q)]
    q.bank=branches.map(b=>({id:b.id,s:score(b)})).sort((a,b)=>a.s[0]-b.s[0]||a.s[1]-b.s[1]||a.s[2]-b.s[2])[0].id
    done.push(q)
  }
  return list
}
// Places [x, z] this file finds good but the game does not, for a building only the page knows (hand-made, live from
// OpenStreetMap, or the next tile's), and where the machine goes instead [x, z, degrees, 1 when free]. From a count in
// the game over every tile with a machine (t.cashLost, public/street-atms.js).
const byHand=[
  [-4955.43,1642.91,-4953.9,1627.21,98.75,1],
  [182.8,-168.67,197.14,-172.11,123.2], // Balti jaam
  [3419.9,1567.48,3425.8,1594.39,15.49],
  [3445.51,1864.2,3445.51,1888.83,0],
  [97124.54,74594.16,97129.87,74607.12,109.66],
  [194453.07,-1038.91,194462.58,-1035.82,68.57,1],
]
const isMain=import.meta.url===pathToFileURL(process.argv[1]).href
if(isMain&&process.argv[2]==='--lod'){
  const {world}=await import('./atm-world.mjs'),out=new URL('../server/atms.json',import.meta.url),file=JSON.parse(readFileSync(out))
  if(process.env.ELEVATION_DB){const {useElevationCache}=await import('../server/geo.mjs');useElevationCache(process.env.ELEVATION_DB)}
  const spots=()=>file.atms.map(([x,z,deg,bank,free])=>({x,z,a:deg*Math.PI/180,bank,free:!!free})),r2=v=>Math.round(v*100)/100,left=[]
  let n=0
  const swap=()=>{for(const [x,z,...to] of byHand){const row=file.atms.find(q=>Math.hypot(q[0]-x,q[1]-z)<1);if(row){const free=to[3];row.splice(0,row.length,...to.slice(0,3),row[3],...free?[1]:[]);console.log(x,z,'by hand')}}}
  swap()
  for(const [i,q] of spots().entries()){
    const at={machines:[...spots().filter((o,k)=>k!==i&&Math.hypot(o.x-q.x,o.z-q.z)<200),...banks]},live=await world(q.x,q.z,{...at,lod:true})
    // Every world a tile may meet: online and not, each with its own houses alone too.
    const bundled=await world(q.x,q.z,at),all=[live,bundled,await world(q.x,q.z,{...at,lod:true,own:true}),await world(q.x,q.z,{...at,own:true})]
    const fits=p=>all.every(w=>settle(w,p))
    if(fits(q))continue
    const p=[{...bundled,houses:[...bundled.houses,...live.houses]},live].map(w=>find(w,q.x,q.z)).find(p=>p&&fits(p))
    if(!p){left.push([Math.round(q.x),Math.round(q.z)]);continue}
    file.atms[i]=[r2(p.x),r2(p.z),Math.round(p.a*18000/Math.PI)/100,q.bank,...p.free?[1]:[]];n++
    console.log(q.x,q.z,'->',file.atms[i].join(' '))
  }
  swap()
  writeFileSync(out,JSON.stringify(file).replace(/\],\[/g,'],\n[')+'\n')
  console.log(n,'moved for the LoD2 houses,',left.length,'left',JSON.stringify(left));process.exit()
}
if(isMain){
  const {world}=await import('./atm-world.mjs')
  const [src,date]=process.argv.slice(2),out=new URL('../server/atms.json',import.meta.url)
  const unpack=flat=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]]);return line}
  const land=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url)))).land.map(unpack)
  const raw=JSON.parse(readFileSync(src)).map(([kind,lon,lat])=>{const [x,z]=project([lon,lat]);return {kind,x,z}})
  const home=raw.filter(q=>land.some(l=>inPolygon(l,q.x,q.z))),list=merged(home)
  const placed=[],none=[]
  for(const q of list){
    const p=find(await world(q.x,q.z,{machines:[...placed,...banks]}),q.x,q.z)
    if(p)placed.push({...p,from:Math.hypot(p.x-q.x,p.z-q.z)});else none.push(q)
  }
  const old=JSON.parse(readFileSync(out)).atms.map(([x,z,,bank])=>({x,z,bank}))
  shareOut(placed,old)
  const r2=v=>Math.round(v*100)/100
  writeFileSync(out,JSON.stringify({source:'OpenStreetMap, Geofabrik Estonia extract',license:'ODbL 1.0',credit:'© OpenStreetMap contributors',retrieved:date,
    area:'amenity=atm, and amenity=bank with atm=yes, in Estonia inside the county outlines (tools/extract-atms.py), one for those within '+SIDE+' m of each other, each moved to the nearest good place at a wall or on the pavement (tools/pack-atms.mjs)',
    note:'[x,z in game metres,the way it looks in degrees (0 is +z, 90 is +x),bank id (public/bank-rules.js),1 when it stands free of any wall]. No real name, brand or operator is kept.',
    atms:placed.map(q=>[r2(q.x),r2(q.z),Math.round(q.a*18000/Math.PI)/100,q.bank,...q.free?[1]:[]])}).replace(/\],\[/g,'],\n[')+'\n')
  const far=placed.map(q=>q.from).sort((a,b)=>a-b)
  console.log(raw.length,'mapped',home.length,'in Estonia',list.length,'after merging',placed.length,'placed',placed.filter(q=>q.free).length,'free of a wall',none.length,'without a place',none.map(q=>[Math.round(q.x),Math.round(q.z)]))
  console.log('moved, metres: median',far[far.length>>1].toFixed(1),'90%',far[far.length*.9|0].toFixed(1),'most',far.at(-1).toFixed(1),Object.fromEntries(banks.map(b=>[b.id,placed.filter(q=>q.bank===b.id).length])))
  process.exit()
}
