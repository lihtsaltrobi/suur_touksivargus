// B2067: the stairs of a town that are only a slope (or nothing at all) in the game: every highway=steps of OpenStreetMap
// under the open sky, held against what the game has there: measured flights with treads (grades.js lines with `steps`),
// Linnahall and Vabaduse väljak. The rise is taken from the ground the page would draw. Plain node, no browser; asks
// Overpass for the stairs once and keeps the answer, and Maa-amet for the ground.
//   node dev/slope-stairs.mjs [--box south,west,north,east] [--top 25] [--least 5] [--json out.json] [--osm .debug/steps.json]
// Default box: Tallinn. --least: steps fewer than this are only counted. The order is by how much stair there is to see
// (its rise and width), halved for every 1.5 km from Raekoja plats.
// © OpenStreetMap contributors, ODbL 1.0.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {project} from '../public/projection.js'
import {datum,terrain} from '../public/streets.js'
import {pageTile} from './page-tile.mjs'
import {closeCaches} from '../server/geo.mjs'
import * as linnahall from '../public/linnahall-rules.js'
import {look} from '../public/vabaduse-rules.js'

const {values:o}=parseArgs({options:{box:{type:'string',default:'59.35,24.55,59.50,24.93'},top:{type:'string',default:'25'},least:{type:'string',default:'5'},json:{type:'string'},
  osm:{type:'string',default:fileURLToPath(new URL('../.debug/steps.json',import.meta.url))}}})
mkdirSync(new URL('../.debug/',import.meta.url),{recursive:true})
if(!existsSync(o.osm)){
  const data=`[out:json][timeout:120];way[highway=steps](${o.box});out tags geom;`
  for(let wait=10;;wait*=2){
    const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data}),headers:{'User-Agent':'map-tool/1.0'},signal:AbortSignal.timeout(200000)}).catch(e=>({status:e.message}))
    if(r.ok){writeFileSync(o.osm,await r.text());break}
    console.warn('Overpass:',r.status);if(wait>160)throw Error('Overpass unavailable')
    await new Promise(r=>setTimeout(r,wait*1000))
  }
}
const [cx,cz]=[632,135] // Raekoja plats
const roofed=t=>t.tunnel&&t.tunnel!=='no'||+t.layer<0||t.indoor&&t.indoor!=='no'||t.covered==='yes'||/^(underground|indoor)/.test(t.location||'')||/^-/.test(t.level||'')||t.conveying&&t.conveying!=='no'
const all=JSON.parse(readFileSync(o.osm,'utf8')).elements.filter(e=>e.geometry?.length>1),counts={all:all.length,roofed:0,real:0,few:0,slope:0,flat:0,noground:0},byTile=new Map(),found=[]
for(const e of all){
  const tags=e.tags||{};if(roofed(tags)){counts.roofed++;continue}
  const line=e.geometry.map(p=>project([p.lon,p.lat])),mid=line[Math.floor(line.length/2)],m=line.length===2?[(line[0][0]+line[1][0])/2,(line[0][1]+line[1][1])/2]:mid
  const k=[Math.round(m[0]/300),Math.round(m[1]/300)].join();if(!byTile.has(k))byTile.set(k,[]);byTile.get(k).push({id:e.id,tags,line,m})
}
const near=(line,x,z)=>{let b=Infinity;for(let k=1;k<line.length;k++){const [p,q]=line[k-1],dx=line[k][0]-p,dz=line[k][1]-q,f=Math.max(0,Math.min(1,((x-p)*dx+(z-q)*dz)/(dx*dx+dz*dz||1)));b=Math.min(b,Math.hypot(x-p-dx*f,z-q-dz*f))}return b}
let done=0
for(const [k,list] of byTile){
  const t=await pageTile(...k.split(',').map(Number)).catch(()=>null)
  if(++done%50===0)console.warn(done+'/'+byTile.size)
  for(const s of list){
    if(!t){counts.noground++;continue}
    const [x,z]=s.m,len=s.line.reduce((a,p,i)=>i?a+Math.hypot(p[0]-s.line[i-1][0],p[1]-s.line[i-1][1]):0,0)
    if(t.grades.some(g=>g.steps&&near(g.line,x,z)<3)||look(x,z)||linnahall.partAt(...linnahall.local(x,z))){counts.real++;continue}
    const h=s.line.map(p=>terrain(t,...p)+datum),rise=Math.max(...h)-Math.min(...h),steps=+s.tags.step_count||0,width=parseFloat(s.tags.width)||0
    // Without a count: by the ground there, or by the length of the flight (30 cm a tread), whichever is less.
    const guess=steps||Math.max(1,Math.round(Math.min(rise/.15||0,len/.3)))
    if(guess<+o.least&&len<3){counts.few++;continue}
    counts[rise<.3?'flat':'slope']++
    found.push({x:Math.round(x),z:Math.round(z),steps:guess,counted:!!steps,length:+len.toFixed(1),rise:+rise.toFixed(1),width,name:s.tags.name||'',id:s.id,off:Math.round(Math.hypot(x-cx,z-cz)),
      weight:Math.max(rise,steps*.15)*Math.sqrt(Math.max(width,2))*2**(-Math.hypot(x-cx,z-cz)/1500)})
  }
}
found.sort((a,b)=>b.weight-a.weight)
console.log(counts)
for(const q of found.slice(0,+o.top))console.log(`${q.x},${q.z}`.padEnd(12),`${q.steps}${q.counted?'':'?'} steps, ${q.length} m, rise in the game ${q.rise} m${q.width?', '+q.width+' m wide':''}, ${q.off} m from Raekoja plats${q.name?', '+q.name:''}  way/${q.id}`)
if(o.json)writeFileSync(o.json,JSON.stringify({counts,found},null,1))
await closeCaches?.()
process.exit(0)
