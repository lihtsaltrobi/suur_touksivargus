// B908: pure helpers comparing a station area's game footprints and places with OSM.
// Footprints are rings [[x,z],...] in game metres; the first and last point may repeat.
// Shared by tools/check-stations.mjs (the report) and tools/pack-stations.mjs (server/stations.json.gz).
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {project} from '../public/projection.js'
import {storeys,small,corners} from '../public/storeys.js'
const cache=new URL('../.test/stations/',import.meta.url)

export function area(line){
  let s=0
  for(let i=0;i<line.length;i++){const [x,z]=line[i],[u,v]=line[(i+1)%line.length];s+=x*v-u*z}
  return Math.abs(s)/2
}
// Area-weighted centroid, falling back to the vertex mean for slivers.
export function centroid(line){
  let a=0,cx=0,cz=0
  for(let i=0;i<line.length;i++){
    const [x,z]=line[i],[u,v]=line[(i+1)%line.length],c=x*v-u*z
    a+=c;cx+=(x+u)*c;cz+=(z+v)*c
  }
  if(Math.abs(a)<1e-6)return [line.reduce((s,p)=>s+p[0],0)/line.length,line.reduce((s,p)=>s+p[1],0)/line.length]
  return [cx/(3*a),cz/(3*a)]
}
export function within(line,x,z){
  let hit=false
  for(let i=0,j=line.length-1;i<line.length;j=i++){
    const [a,b]=line[i],[c,d]=line[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}
const box=line=>{
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(const [x,z] of line){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  return {x0,x1,z0,z1}
}
// Two footprints are the same building when either centroid lies in the other,
// or a centroid lies within 3 m of the other's (redrawn outlines drift).
export function same(a,b){
  const [ax,az]=a.c||centroid(a.line),[bx,bz]=b.c||centroid(b.line)
  return within(b.line,ax,az)||within(a.line,bx,bz)||Math.hypot(ax-bx,az-bz)<3
}
// Match game footprints against OSM ones near (x,z): counts, areas, missing and phantom lists.
export function compare(game,osm,{x,z},r=500){
  // Candidates reach 30 m further so a footprint straddling the circle still finds its match.
  const near=(list,d)=>list.map(b=>({...b,c:centroid(b.line),a:area(b.line),bb:box(b.line)}))
    .filter(b=>Math.hypot(b.c[0]-x,b.c[1]-z)<=d&&b.a>=4)
  const inR=b=>Math.hypot(b.c[0]-x,b.c[1]-z)<=r
  const GG=near(game,r+30),OO=near(osm,r+30),G=GG.filter(inR),O=OO.filter(inR)
  const hit=(a,b)=>a.bb.x0<b.bb.x1+3&&a.bb.x1>b.bb.x0-3&&a.bb.z0<b.bb.z1+3&&a.bb.z1>b.bb.z0-3&&same(a,b)
  const missing=O.filter(o=>!GG.some(g=>hit(g,o)))
  const phantom=G.filter(g=>!OO.some(o=>hit(g,o)))
  const sum=l=>Math.round(l.reduce((s,b)=>s+b.a,0))
  return {game:G.length,osm:O.length,gameArea:sum(G),osmArea:sum(O),
    missing:missing.length,missingArea:sum(missing),phantom:phantom.length,phantomArea:sum(phantom),
    coverage:O.length?Math.round(100*(O.length-missing.length)/O.length):100,
    missingList:missing,phantomList:phantom}
}
// The kind a mapped POI shows in the game, or null for ones the station check ignores.
export function poiKind(tags={}){
  const {amenity,shop,building,office,tourism}=tags
  if(amenity==='school'||amenity==='kindergarten'||amenity==='college')return 'kool'
  if(amenity==='place_of_worship'||building==='church'||building==='chapel')return 'kirik'
  if(amenity==='post_office'||(amenity==='parcel_locker'&&tags.name))return 'post'
  if(amenity==='library')return 'raamatukogu'
  if(['cafe','restaurant','fast_food','pub','bar'].includes(amenity))return 'toitlustus'
  if(amenity==='pharmacy'||shop==='chemist')return 'apteek'
  if(amenity==='townhall'||office==='government')return 'vald'
  if(amenity==='bank')return 'pank'
  if(['museum','hotel','guest_house','hostel'].includes(tourism))return tourism==='museum'?'muuseum':'majutus'
  if(shop&&shop!=='vacant'&&shop!=='no')return 'pood'
  return null
}
// OSM POIs that have no game place of a compatible kind within r metres.
export function unmatched(pois,places,r=40){
  const same=(a,b)=>a&&b&&a.toLowerCase()===b.toLowerCase()
  return pois.filter(q=>!places.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<r&&(p.kind===q.kind||same(p.name,q.name))))
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
export async function overpass(query){
  // B1431: through the same mirrors as the server (B1399), since overpass-api.de often answers 502.
  const {overpassHosts}=await import('../server/geo.mjs')
  for(let attempt=0;attempt<6;attempt++){
    const r=await fetch(overpassHosts[attempt%overpassHosts.length],{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'}}).catch(()=>null)
    const json=r?.ok&&await r.json().catch(()=>null)
    if(json?.elements?.length)return json
    await sleep(5000*(attempt+1))
  }
  throw Error('Overpass unavailable')
}
// Buildings and the POIs of the station check within 650 m of a point.
export async function osmAround(name,lon,lat){
  mkdirSync(cache,{recursive:true})
  const file=new URL(name.normalize('NFD').replace(/[^A-Za-z]/g,'')+'.json',cache)
  if(existsSync(file))return JSON.parse(readFileSync(file,'utf8'))
  const a='(around:650,'+lat+','+lon+')'
  const query='[out:json][timeout:90];(way[building]'+a+';relation[building]'+a+';way[railway=platform]'+a+';way[public_transport=platform][train=yes]'+a+';);out geom;'+
    '(nwr[shop]'+a+';nwr[amenity~"^(school|kindergarten|college|place_of_worship|post_office|library|cafe|restaurant|fast_food|pub|bar|pharmacy|townhall|bank)$"]'+a+
    ';nwr[tourism~"^(museum|hotel|guest_house|hostel)$"]'+a+';nwr[railway~"^(station|halt)$"]'+a+';);out center tags;'
  const json=await overpass(query)
  writeFileSync(file,JSON.stringify(json))
  await sleep(1500)
  return json
}
// Outer rings of a building way or multipolygon, joined end to end, in game metres.
export function rings(e){
  if(e.type==='way')return e.geometry?.length>=4?[e.geometry.map(p=>project([p.lon,p.lat]))]:[]
  const parts=(e.members||[]).filter(m=>m.type==='way'&&m.role!=='inner'&&m.geometry?.length>1).map(m=>m.geometry.map(p=>[p.lon,p.lat]))
  const out=[]
  while(parts.length){
    let line=parts.shift()
    for(let k=0;k<parts.length&&String(line[0])!==String(line.at(-1));){
      const p=parts[k],end=String(line.at(-1))
      if(String(p[0])===end){line=line.concat(p.slice(1));parts.splice(k,1);k=0}
      else if(String(p.at(-1))===end){line=line.concat(p.slice(0,-1).reverse());parts.splice(k,1);k=0}
      else k++
    }
    if(line.length>=4&&String(line[0])===String(line.at(-1)))out.push(line.map(project))
  }
  return out
}
export function osmBuildings(json){
  return json.elements.filter(e=>e.tags?.building&&!['no','roof'].includes(e.tags.building)&&(e.geometry||e.members))
    .flatMap(e=>rings(e).map(line=>({line,id:e.type+'/'+e.id,tags:e.tags})))
}
export function osmPois(json){
  return json.elements.filter(e=>e.tags&&poiKind(e.tags)).map(e=>{
    const p=e.center||e,[x,z]=project([p.lon,p.lat])
    return {x,z,kind:poiKind(e.tags),name:e.tags.name||'',id:e.type+'/'+e.id}
  })
}
const length=l=>l.slice(1).reduce((s,p,k)=>s+Math.hypot(p[0]-l[k][0],p[1]-l[k][1]),0)
const gap=(line,x,z)=>Math.min(...line.slice(1).map(([u,v],k)=>{
  const [a,b]=line[k],dx=u-a,dz=v-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(a+f*dx-x,b+f*dz-z)
}))
// Length of the mapped platform nearest the stop's track point (within 60 m, 20 m or longer),
// 0 when none is mapped there.
// A closed platform area counts half its perimeter.
export function platformLength(json,{x,z,a}){
  const tx=x-3.6*Math.sin(a),tz=z-3.6*Math.cos(a)
  const decks=json.elements.filter(e=>e.type==='way'&&e.geometry&&(e.tags?.railway==='platform'||e.tags?.public_transport==='platform'))
    .map(e=>e.geometry.map(p=>project([p.lon,p.lat]))).filter(l=>l.length>1&&gap(l,tx,tz)<60&&length(l)>=20)
  if(!decks.length)return 0
  const l=decks.sort((p,q)=>gap(p,tx,tz)-gap(q,tx,tz))[0],closed=String(l[0])===String(l.at(-1))
  return Math.round(closed?length(l)/2:length(l))
}
// The station house: the footprint holding the mapped station point, else one tagged or named
// as a station within 150 m of the stop.
export function stationHouse(json,stop){
  const houses=osmBuildings(json).filter(b=>{const [u,v]=centroid(b.line);return Math.hypot(u-stop.x,v-stop.z)<150})
  const points=json.elements.filter(e=>/^(station|halt)$/.test(e.tags?.railway)&&e.type==='node').map(e=>project([e.lon,e.lat]))
  return houses.find(b=>points.some(([u,v])=>within(b.line,u,v)))||
    // B1431: a station house sold off keeps its old name only in old_addr:housename or old_name (Jõgeva, Jaama 3a).
    houses.find(b=>b.tags.building==='train_station'||/^(station|halt)$/.test(b.tags.railway)||[b.tags.name,b.tags.old_name,b.tags['old_addr:housename']].some(n=>/jaam\b/i.test(n||'')))||null
}
// B1431: [x,z,h] for each bundled block within r of the stop whose OSM tags now give another height by the small
// building rule of public/storeys.js (centroid to one decimal; server/geo.mjs sets h on the block holding it).
export function heightFixes(game,osm,{x,z},r=650){
  const out=[]
  for(const o of osm){
    if(!small.test(o.tags.building))continue
    const c=centroid(o.line),h=storeys(o.tags)
    if(Math.hypot(c[0]-x,c[1]-z)>r)continue
    const g=game.find(b=>Math.abs(b.h-h)>.5&&same({line:b.line},{line:o.line,c}))
    if(g){const [u,v]=corners(g.line);out.push([Math.round(u*10)/10,Math.round(v*10)/10,h])}
  }
  return out
}
const types={pood:'Kauplus',kool:'Õppeasutus',kirik:'Pühakoda',post:'Postkontor',raamatukogu:'Raamatukogu',toitlustus:'Söögikoht',apteek:'Apteek',vald:'Omavalitsus',pank:'Pank',majutus:'Majutus',muuseum:'Muuseum'}
// Named OSM POIs as game places, one per kind and name within 80 m, skipping those the
// Maa-amet registry already has.
export function stationPlaces(json,registry=[]){
  const out=[]
  for(const e of json.elements){
    const kind=e.tags&&poiKind(e.tags),p=e.center||e
    if(!kind||!e.tags.name||!Number.isFinite(p.lat))continue
    const [x,z]=project([p.lon,p.lat]).map(Math.round),t=e.tags
    // Negative ids keep OSM places apart from the registry's positive poi_id.
    const q={id:-(e.id*4+{node:1,way:2,relation:3}[e.type]),x,z,kind,name:t.name,type:t.amenity==='kindergarten'?'Lasteaed':types[kind],
      address:[t['addr:street']||t['addr:place'],t['addr:housenumber']].filter(Boolean).join(' ')||undefined,
      site:/^https?:\/\//i.test(t.website||'')?t.website:undefined,credit:'© OpenStreetMap contributors'}
    if(out.some(o=>o.kind===q.kind&&o.name===q.name&&Math.hypot(o.x-x,o.z-z)<80))continue
    if(unmatched([q],registry).length)out.push(q)
  }
  return out
}
