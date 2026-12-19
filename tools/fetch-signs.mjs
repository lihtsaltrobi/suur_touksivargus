// B977: the traffic signs of Estonia's streets from OpenStreetMap: every highway=stop and highway=give_way node and
// every node with a traffic_sign (server/signs.mjs kindsOf), and the car streets of the city tiles (server/cities.json)
// with a maxspeed or a parking ban (no stopping, no parking). © OpenStreetMap contributors, ODbL 1.0, via the Overpass API.
// node tools/fetch-signs.mjs [overpass.json] writes server/signs.json.gz: tiles, the sign nodes per 300 m tile as
// [x*10, z*10, kind]; roads, [km/h or 0, right ban, left ban, x*10, z*10, dx, dz...]; at, the roads by city tile.
// A named file that does not exist yet keeps the Overpass answer, so a rerun needs no new query.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {kindsOf,maxspeedOf,parkOf,packPoints} from '../server/signs.mjs'

const cars='^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$'
const query='[out:json][timeout:600];area["ISO3166-1"="EE"][admin_level=2]->.a;(node(area.a)[highway~"^(stop|give_way)$"];node(area.a)[traffic_sign];'+
  'way(area.a)[highway~"'+cars+'"][maxspeed];way(area.a)[highway~"'+cars+'"][~"^parking(:lane|:condition)?:(both|left|right)(:restriction)?$"~"no_stopping|no_parking"];);out tags geom;'
const saved=process.argv[2]
let elements
if(saved&&existsSync(saved))elements=JSON.parse(readFileSync(saved,'utf8')).elements
else{
  for(let wait=10;;wait*=2){
    try{
      const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'},signal:AbortSignal.timeout(700000)})
      if(r.ok){elements=(await r.json()).elements;break}
      console.warn(r.status)
    }catch(e){console.warn(e.message)}
    if(wait>160)throw Error('Overpass unavailable')
    await new Promise(r=>setTimeout(r,wait*1000))
  }
  if(saved)writeFileSync(saved,JSON.stringify({elements}))
}
const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url),'utf8'))
const cells=(a,b,c,d)=>{
  const keys=new Set()
  for(let i=Math.round((Math.min(a,c)-4)/300);i<=Math.round((Math.max(a,c)+4)/300);i++)
    for(let j=Math.round((Math.min(b,d)-4)/300);j<=Math.round((Math.max(b,d)+4)/300);j++)if(index[i+','+j])keys.add(i+','+j)
  return keys
}
// Drops the corners a line keeps within off m of (Douglas–Peucker): the streets match within 1.6 m.
function simplify(line,off=.4){
  if(line.length<3)return line
  const keep=new Uint8Array(line.length);keep[0]=keep[line.length-1]=1
  const stack=[[0,line.length-1]]
  while(stack.length){
    const [i,j]=stack.pop(),[a,b]=line[i],[c,d]=line[j],len=Math.hypot(c-a,d-b)||1
    let far=-1,at=-1
    for(let k=i+1;k<j;k++){const g=Math.abs((line[k][0]-a)*(d-b)-(line[k][1]-b)*(c-a))/len;if(g>far){far=g;at=k}}
    if(far>off){keep[at]=1;stack.push([i,at],[at,j])}
  }
  return line.filter((_,k)=>keep[k])
}
const points=[],roads=[],at={}
let nodes=0
for(const e of elements){
  const t=e.tags||{}
  if(e.type==='node'){
    const kinds=kindsOf(t)
    if(!kinds.length)continue
    nodes++
    const [x,z]=project([e.lon,e.lat])
    for(const k of kinds)points.push([x,z,k])
  }else if(e.geometry?.length>1){
    const kmh=maxspeedOf(t.maxspeed)||0,[r,l]=parkOf(t)
    if(!kmh&&!r&&!l)continue
    let line=e.geometry.map(p=>project([p.lon,p.lat]))
    if(t.oneway==='-1')line.reverse()
    line=simplify(line)
    const keys=new Set()
    for(let k=1;k<line.length;k++)for(const key of cells(...line[k-1],...line[k]))keys.add(key)
    if(!keys.size)continue
    const flat=[kmh,r,l];let x=0,z=0
    for(const [a,b] of line){const u=Math.round(a*10),v=Math.round(b*10);flat.push(u-x,v-z);x=u;z=v}
    roads.push(flat)
    for(const key of keys)(at[key]??=[]).push(roads.length-1)
  }
}
const tiles=packPoints(points)
const out={_about:'B977: traffic signs of Estonia per 300 m tile as [x*10, z*10, kind] (public/signs-rules.js SIGN) and the city streets with a maxspeed or a parking ban, © OpenStreetMap contributors, ODbL 1.0, via Overpass, '+new Date().toISOString().slice(0,10)+'. tools/fetch-signs.mjs makes it.',tiles,roads,at}
const gz=gzipSync(JSON.stringify(out),{level:9})
writeFileSync(new URL('../server/signs.json.gz',import.meta.url),gz)
console.log(nodes,'sign nodes',points.length,'signs',Object.keys(tiles).length,'tiles,',roads.length,'roads',roads.filter(r=>r[0]).length,'with a limit',roads.filter(r=>r[1]||r[2]).length,'with a ban,',gz.length,'bytes')
process.exit(0)
