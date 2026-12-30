// Estonian downhill ski slopes and their lifts from OpenStreetMap, plus the Maa- ja Ruumiamet
// elevation grids of the tiles around them, fetched once at build time.
// node tools/fetch-slopes.mjs [overpass.json] writes public/slopes-data.js and server/slopes.json.gz.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project,E,N} from '../public/projection.js'
import {heights} from '../server/land.mjs'

// Each area by its place name (no operator brands), with a south,west,north,east box.
const areas=[
  ['Nõmme','59.386,24.664,59.392,24.676'],
  ['Viimsi','59.515,24.836,59.521,24.846'],
  ['Väike Munamägi','58.034,26.504,58.042,26.518'],
  ['Kuutsemägi','58.022,26.316,58.033,26.334'],
  ['Kütioru','57.782,27.146,57.788,27.162']
]
const lifts='chair_lift|t-bar|j-bar|platter|drag_lift|rope_tow|magic_carpet'
const query='[out:json][timeout:90];('+areas.map(([,b])=>'way["piste:type"="downhill"]('+b+');way[aerialway~"^('+lifts+')$"]('+b+');').join('')+');out tags geom;'
const date=new Date().toISOString().slice(0,10)
const json=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):
  await (await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'}})).json()
const inside=(b,{lat,lon})=>{const [s,w,n,e]=b.split(',').map(Number);return lat>=s&&lat<=n&&lon>=w&&lon<=e}
const coords=g=>g.map(({lon,lat})=>[+lon.toFixed(7),+lat.toFixed(7)])
const out={source:'© OpenStreetMap contributors, ODbL 1.0, via the Overpass API',date,query,areas:[]}
for(const [name,b] of areas){
  const ways=json.elements.filter(e=>e.type==='way'&&e.geometry&&inside(b,e.geometry[Math.floor(e.geometry.length/2)])&&e.tags.sport!=='water_ski'&&e.tags.area!=='yes')
  out.areas.push({name,
    pistes:ways.filter(e=>e.tags['piste:type']==='downhill').map(e=>({id:e.id,name:e.tags.name||'',level:e.tags['piste:difficulty']||'',line:coords(e.geometry)})),
    lifts:ways.filter(e=>e.tags.aerialway).map(e=>({id:e.id,kind:e.tags.aerialway,line:coords(e.geometry)}))})
}
writeFileSync(new URL('../public/slopes-data.js',import.meta.url),'export default '+JSON.stringify(out)+'\n')
// Every tile a piste or lift touches and the ring around it, so the hill stands offline too.
const keys=new Set()
for(const a of out.areas)for(const {line} of [...a.pistes,...a.lifts])for(const p of line){
  const [x,z]=project(p),i=Math.round(x/300),j=Math.round(z/300)
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)keys.add((i+u)+','+(j+v))
}
const get=async url=>{
  const r=await fetch(url,{headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'},signal:AbortSignal.timeout(30000)})
  if(!r.ok)throw Error('upstream '+r.status)
  return r
}
const grids={}
for(const key of [...keys].sort()){
  const [i,j]=key.split(',').map(Number),x=i*300,z=j*300
  grids[key]=await heights([E+x-150,N-z-150,E+x+150,N-z+150],get)
}
const dem={source:'Maa- ja Ruumiamet elevation model (WCS dtm), retrieved '+date,grids}
writeFileSync(new URL('../server/slopes.json.gz',import.meta.url),gzipSync(JSON.stringify(dem)))
console.log(out.areas.map(a=>a.name+' '+a.pistes.length+' pistes '+a.lifts.length+' lifts').join('\n'),'\n'+keys.size+' tiles')
