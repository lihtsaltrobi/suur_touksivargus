// B1442: the shops of central Tallinn from OpenStreetMap (shop=* and amenity=pharmacy) as places of the map, written to
// server/shops.json.gz: the five central districts, ground floor only, not the shops inside a mall, each with its
// door on the street side of its house (tools/shops.mjs doorFor, at the mapped entrance when there is one) and a
// made-up name. The real names stay here, only to keep a made-up name from matching one. The Overpass answer is cached
// in .test/shops/osm.json. Usage: node tools/pack-shops.mjs
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync,inflateRawSync} from 'node:zlib'
import {project,E,N} from '../public/projection.js'
import {within} from '../public/roadway.js'
import {inside,distance} from '../public/city.js'
import {frontageFor} from '../public/places.js'
import {shops as handMade} from '../public/shop-rules.js'
import {types} from '../public/shop-room-rules.js'
import {parse as parseLandmarks} from '../public/landmark-rules.js'
const landmarkJson=JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url)))
import {keyOf,onGround,districts,bounds,area,doorFor,spotOf,agrees,nameFor} from './shops.mjs'

const cache=new URL('../.test/shops/',import.meta.url),file=new URL('osm.json',cache)
async function osm(){
  if(existsSync(file))return JSON.parse(readFileSync(file,'utf8'))
  const {overpass}=await import('./stations.mjs')
  const json=await overpass('[out:json][timeout:180];area["name"="Tallinn"]["admin_level"="7"]->.t;(nwr[shop](area.t);nwr[amenity=pharmacy](area.t););out center tags;node[entrance](area.t);out;')
  mkdirSync(cache,{recursive:true});writeFileSync(file,JSON.stringify(json))
  return json
}
const json=await osm()
// The districts (server/areas.json.gz) as rings in game metres.
const areas=JSON.parse(gunzipSync(readFileSync(new URL('../server/areas.json.gz',import.meta.url))))
  .filter(([names])=>districts.includes(names[2])).map(([names,rings])=>({name:names[2],rings:rings.map(r=>{
    const out=[];for(let k=0;k<r.length;k+=2)out.push([r[k]-Math.round(E),Math.round(N)-r[k+1]]);return out})}))
const districtOf=(x,z)=>areas.find(a=>a.rings.filter(r=>within(r,x,z)).length%2===1)?.name
// The bundled houses and streets, tile by tile (server/cities.bin).
const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url)))
const bin=readFileSync(new URL('../server/cities.bin',import.meta.url)),tiles=new Map()
function tile(i,j){
  const key=i+','+j
  if(!tiles.has(key)){const e=index[key],t=e?JSON.parse(inflateRawSync(bin.subarray(e[0],e[0]+e[1]))):{blocks:[],ways:[]};tiles.set(key,{blocks:t.blocks.map(bounds),ways:t.ways})}
  return tiles.get(key)
}
function around(x,z){
  const I=Math.round(x/300),J=Math.round(z/300),blocks=[],ways=[]
  for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++){const t=tile(i,j);blocks.push(...t.blocks);ways.push(...t.ways)}
  return {blocks,ways}
}
const ok=new Set(['yes','main','shop','entrance','secondary'])
const entrances=json.elements.filter(e=>e.type==='node'&&e.tags?.entrance&&ok.has(e.tags.entrance)&&e.tags.access!=='private').map(e=>project([e.lon,e.lat]))
const real=new Set(json.elements.map(e=>e.tags?.name?.toLowerCase()).filter(Boolean))
// The places the game already has here: the registry's (their doors, which a new door keeps 3 m from) and the
// hand-made shops (shop-rules.js), which a mapped shop within 25 m duplicates.
const registry=JSON.parse(gunzipSync(readFileSync(new URL('../server/places.json.gz',import.meta.url)))).filter(q=>districtOf(q.x,q.z))

const found=[]
for(const e of json.elements){
  const t=e.tags||{},key=keyOf(t),p=e.center||e
  if(!key||!Number.isFinite(p.lat)||!onGround(t)||t.shop==='mall'||t.shop==='department_store')continue
  const [x,z]=project([p.lon,p.lat]),district=districtOf(x,z)
  if(!district||handMade.some(s=>Math.hypot(s.x-x,s.z-z)<25))continue
  const {blocks}=around(x,z)
  const host=blocks.find(b=>inside(b,x,z,0))||blocks.filter(b=>distance(b.line,x,z)<6).sort((a,b)=>distance(a.line,x,z)-distance(b.line,x,z))[0]
  if(host)found.push({e,t,key,x,z,district,host})
}
// A house with five or more shops in it is a mall or a market hall: its shops are inside, not on the street.
const per=new Map()
for(const q of found)per.set(q.host,(per.get(q.host)||0)+1)
const picked=[],doors=[],taken=new Set(),drop={mall:0,door:0,agree:0,near:0,cap:0,name:0},perTile=new Map(),cap=32
const doorsOf=new Map()
function registryDoors(x,z){
  const key=Math.round(x/300)+','+Math.round(z/300)
  if(!doorsOf.has(key)){
    const {blocks}=around(x,z)
    doorsOf.set(key,registry.filter(q=>Math.round(q.x/300)+','+Math.round(q.z/300)===key).map(q=>frontageFor(q,blocks,inside)).filter(Boolean))
  }
  return doorsOf.get(key)
}
// The mapped entrances first, then by id, so the same data gives the same shops.
for(const q of found.sort((a,b)=>a.e.id-b.e.id)){
  if(per.get(q.host)>=5||area(q.host.line)>6000){drop.mall++;continue}
  const {blocks,ways}=around(q.x,q.z)
  const near=entrances.filter(([u,v])=>Math.hypot(u-q.x,v-q.z)<15&&distance(q.host.line,u,v)<.8)
  const d=doorFor(q,q.host,blocks,ways,near.map(([u,v])=>[u,v]))
  if(!d){drop.door++;continue}
  const spot=spotOf(d)
  if(!agrees(spot,d,blocks)){drop.agree++;continue}
  if([...doors,...registryDoors(q.x,q.z)].some(o=>Math.hypot(o.x-d.x,o.z-d.z)<3)){drop.near++;continue}
  const tk=Math.round(spot.x/300)+','+Math.round(spot.z/300)
  if((perTile.get(tk)||0)>=cap){drop.cap++;continue}
  const id=-(q.e.id*4+{node:1,way:2,relation:3}[q.e.type]),named=nameFor(q.t,q.key,id,taken,real)
  if(!named){drop.name++;continue}
  if(!named.sign)taken.add(named.name)
  perTile.set(tk,(perTile.get(tk)||0)+1);doors.push(d)
  const address=[q.t['addr:street'],q.t['addr:housenumber']].filter(Boolean).join(' ')
  picked.push({id,x:spot.x,z:spot.z,kind:q.key==='apteek'?'apteek':'pood',shop:q.key,...named,type:types[q.key].type,
    address:(address?address+', ':'')+q.district.replace(' linnaosa',''),door:[+d.x.toFixed(2),+d.z.toFixed(2),+d.a.toFixed(4)],
    ...d.entrance&&{entrance:1}})
}
// The mall: the ground floor gallery of Kristiine keskus behind its walk-in entrance (server/landmarks.json "walkin"), the
// door in front of the entrance's glass porch (2.4 m deep, public/landmark.js). The layout follows the centre's public
// description (two shop floors, a grocery hall, entrances from the car park and the streets); its shops are made up.
{
  const id='osm:way/26866303',e=parseLandmarks(landmarkJson).find(q=>q.id===id||q.name==='Kristiine keskus'),d=e.entrances.find(q=>q.walkin)
  const out=2.4+1.1,door=[+(d.x+d.nx*out).toFixed(2),+(d.z+d.nz*out).toFixed(2),+Math.atan2(d.nx,d.nz).toFixed(4)]
  picked.push({id:-(26866303*4+2),x:+(d.x+d.nx*.3).toFixed(2),z:+(d.z+d.nz*.3).toFixed(2),kind:'pood',shop:'keskus',name:'Kristiine keskus',
    type:types.keskus.type,address:'Endla 45, Kristiine',door,fixed:1})
}
const out={source:'© OpenStreetMap contributors, ODbL 1.0, '+(json.osm3s?.timestamp_osm_base||'').slice(0,10),shops:picked}
writeFileSync(new URL('../server/shops.json.gz',import.meta.url),gzipSync(JSON.stringify(out)))
const by={};for(const q of picked)by[q.shop]=(by[q.shop]||0)+1
const dist={};for(const q of picked){const k=q.address.split(', ').at(-1);dist[k]=(dist[k]||0)+1}
console.log(json.elements.filter(e=>e.tags&&keyOf(e.tags)!==undefined&&(e.tags.shop||e.tags.amenity==='pharmacy')).length+' OSM shops in Tallinn, '+found.length+' of our kinds in the districts, '+picked.length+' packed')
console.log('dropped',drop);console.log(by);console.log(dist)
console.log('at a mapped entrance',picked.filter(q=>q.entrance).length)
