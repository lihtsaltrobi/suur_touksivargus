// B1812: Estonia's cross-country ski trails and fitness trails (terviserajad) from OpenStreetMap: ways with
// piste:type=nordic, route=piste/fitness_trail relations and ways named "…terviserada". Each trail keeps its name (its
// own or its route's), whether it is lit and its line, simplified to about a metre. Trailheads: one per route (or
// named trail) at the start of its longest piece.
// node tools/fetch-trails.mjs [overpass.json] writes public/trails-data.js.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {project} from '../public/projection.js'

export const query='[out:json][timeout:180];area["ISO3166-1"="EE"][admin_level=2]->.ee;(relation["route"="piste"]["piste:type"="nordic"](area.ee);'+
  'way["piste:type"="nordic"](area.ee);relation["route"="fitness_trail"](area.ee);way["highway"]["name"~"[Tt]erviserada"](area.ee);'+
  'relation["name"~"[Tt]erviserada"](area.ee););out tags geom;'
// Douglas–Peucker in game metres, keeping the [lon,lat] points.
export function simplify(points,tolerance=1){
  if(points.length<3)return points
  const xy=points.map(project),keep=new Uint8Array(points.length);keep[0]=keep[points.length-1]=1
  const stack=[[0,points.length-1]]
  while(stack.length){
    const [a,b]=stack.pop(),[ax,az]=xy[a],[bx,bz]=xy[b],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)||1
    let far=-1,d=tolerance
    for(let i=a+1;i<b;i++){const e=Math.abs((xy[i][0]-ax)*dz-(xy[i][1]-az)*dx)/len;if(e>d){d=e;far=i}}
    if(far>0){keep[far]=1;stack.push([a,far],[far,b])}
  }
  return points.filter((_,i)=>keep[i])
}
const metres=line=>{let s=0;const p=line.map(project);for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s}
// A name without a bare length ("5 km") is the route's; a bare length gets the route's name in front.
const named=(own,route)=>{
  const bare=s=>!s||/^[\d.,\s]*km$/i.test(s.trim())
  if(!bare(own))return own.trim()
  if(route&&!bare(route))return route.trim()
  return 'Terviserada'
}
export function pack(json){
  const els=json.elements||[],routeOf=new Map(),routes=new Map()
  for(const r of els)if(r.type==='relation'){
    const name=r.tags?.name||'',lit=r.tags?.lit==='yes'
    routes.set(r.id,{name,lit,ways:[]})
    for(const m of r.members||[])if(m.type==='way'){
      if(!routeOf.has(m.ref))routeOf.set(m.ref,r.id)
      if(m.geometry?.length>1)routes.get(r.id).ways.push({id:m.ref,geometry:m.geometry,tags:{}})
    }
  }
  const trails=[],seen=new Set()
  const add=(id,tags,geometry,route)=>{
    if(seen.has(id)||!geometry||geometry.length<2)return
    seen.add(id)
    const line=simplify(geometry.map(({lon,lat})=>[+lon.toFixed(6),+lat.toFixed(6)]))
    if(metres(line)<40)return
    trails.push({name:named(tags?.name,route?.name),lit:tags?.lit==='yes'||!!route?.lit,line})
  }
  for(const e of els)if(e.type==='way')add(e.id,e.tags,e.geometry,routes.get(routeOf.get(e.id)))
  for(const r of routes.values())for(const wy of r.ways)add(wy.id,wy.tags,wy.geometry,r)
  // A trailhead per network: pieces whose ends lie within 40 m of each other are one network (union-find), named by
  // its most common name other than the plain "Terviserada"; the trailhead is the start of its longest piece.
  const parent=trails.map((_,i)=>i),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
  const ends=trails.map(t=>[project(t.line[0]),project(t.line.at(-1))])
  const cell=new Map(),key=([x,z])=>Math.floor(x/40)+','+Math.floor(z/40)
  ends.forEach((e,i)=>e.forEach(p=>{const k=key(p);if(!cell.has(k))cell.set(k,[]);cell.get(k).push([i,p])}))
  ends.forEach((e,i)=>e.forEach(([x,z])=>{
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const [j,[a,b]] of cell.get((Math.floor(x/40)+u)+','+(Math.floor(z/40)+v))||[])
      if(Math.hypot(a-x,b-z)<40)parent[find(i)]=find(j)
  }))
  const nets=new Map()
  trails.forEach((t,i)=>{const r=find(i);if(!nets.has(r))nets.set(r,[]);nets.get(r).push(t)})
  const heads=[]
  for(const list of nets.values()){
    const total=list.reduce((s,t)=>s+metres(t.line),0)
    if(total<400)continue // a stub is no trail to start from
    const count=new Map();for(const t of list)if(t.name!=='Terviserada')count.set(t.name,(count.get(t.name)||0)+metres(t.line))
    const name=[...count].sort((a,b)=>b[1]-a[1])[0]?.[0]||'Terviserada'
    const long=list.reduce((b,t)=>metres(t.line)>metres(b.line)?t:b)
    heads.push({name,lit:list.some(t=>t.lit),km:+(total/1000).toFixed(1),at:long.line[0]})
  }
  return {trails,heads}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const json=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):
    await (await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'}})).json()
  const {trails,heads}=pack(json),date=new Date().toISOString().slice(0,10)
  writeFileSync(new URL('../public/trails-data.js',import.meta.url),'export default '+JSON.stringify({source:'© OpenStreetMap contributors, ODbL 1.0, via the Overpass API',date,trails,heads}))
  console.log(trails.length,'trails,',heads.length,'trailheads')
}
