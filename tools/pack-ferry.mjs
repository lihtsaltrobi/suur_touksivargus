// B1512: the island ferry lines from OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0): the mapped ferry
// ways of each line, joined end to end from the mainland harbour, into public/ferry-data.js.
// node tools/pack-ferry.mjs [overpass.json]   (without a file it asks the Overpass API)
import {readFileSync,writeFileSync} from 'node:fs'
import {project} from '../public/projection.js'

// Each line: the ways in order from the mainland end, and the game's [x, z] of the ferry terminal it starts from.
const lines={
  VK:{ways:[1507746583,1567536771,1507758090],from:[-70271,96300]}, // Virtsu — Kuivastu
  RH:{ways:[26206863],from:[-74927,59343]}, // Rohuküla — Heltermaa
  RS:{ways:[68552906],from:[-74817,59530]}, // Rohuküla — Sviby
  MK:{ways:[125127736],from:[-34749,134931]} // Munalaid — Kihnu
}
const ids=Object.values(lines).flatMap(l=>l.ways)
const query='[out:json][timeout:60];way(id:'+ids.join(',')+');out tags geom;'
const file=process.argv[2]
const osm=file?JSON.parse(readFileSync(file,'utf8')):await (await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'map-build/1.0'}})).json()
const ways=new Map(osm.elements.filter(e=>e.type==='way').map(e=>[e.id,e.geometry.map(({lon,lat})=>project([lon,lat]))]))
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const out={}
for(const [key,{ways:list,from}] of Object.entries(lines)){
  let line=[from]
  for(const id of list){
    const w=ways.get(id);if(!w)throw Error('way '+id+' missing')
    const end=line.at(-1),run=gap(w[0],end)<=gap(w.at(-1),end)?w:[...w].reverse()
    if(gap(run[0],end)>60)throw Error(key+': way '+id+' does not join, '+Math.round(gap(run[0],end))+' m')
    line=line.length===1?run:[...line,...run.slice(1)]
  }
  out[key]=line.map(([x,z])=>[Math.round(x),Math.round(z)]).filter((q,i,a)=>!i||gap(q,a[i-1])>1)
}
const text='// Made by tools/pack-ferry.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0), '+new Date().toISOString().slice(0,10)+'.\n'+
  '// B1512: the mapped way of each island ferry line, [x, z] in metres, from the mainland harbour to the island.\n'+
  'export const routes={\n'+Object.entries(out).map(([k,v])=>'  '+k+':'+JSON.stringify(v)).join(',\n')+'\n}\n'
writeFileSync(new URL('../public/ferry-data.js',import.meta.url),text)
for(const [k,v] of Object.entries(out))console.log(k,v.length+' points',Math.round(v.slice(1).reduce((s,q,i)=>s+gap(q,v[i]),0))+' m')
