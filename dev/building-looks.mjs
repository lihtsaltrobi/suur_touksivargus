// B1786, B1793: which buildings that are no homes wear a home's look (a flats' type with balconies, or a general style
// with painted balconies or flower boxes), before and after a change, and whether any other house changed its look.
// No browser: the houses of Tallinn's and Tartu's tiles as city.js draws them (merged with the LoD2 houses when their
// file is given, which is what the game shows), each asked for its type (housing.js) and general style (facades.js).
//   node dev/building-looks.mjs [--before ROOT] [--lod2 hooned_lod2-Tallinn-citygml.zip] [--lod2db elevation.sqlite] [--top 20]
// --before: another checkout (default: only this one is counted). --lod2db: a server's disk cache, for Tartu.
import {readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {DatabaseSync} from 'node:sqlite'
import {data,E,N,inverse} from '../server/geo.mjs'
import {indexZip} from '../server/land.mjs'
import {mergeBlocks} from '../public/city.js'
import {inside} from '../public/shapes.js'
import {publicKind} from '../public/housing-rules.js'
import {kindIn} from '../public/building-kind-rules.js'
import {within} from '../public/roadway.js'

const here=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const {values:args}=parseArgs({options:{before:{type:'string'},lod2:{type:'string'},lod2db:{type:'string'},top:{type:'string',default:'20'}}})
const load=async root=>{
  const at=p=>import(pathToFileURL(resolve(root,p)).href)
  const [housing,{architecture}]=await Promise.all([at('public/housing.js'),at('public/facades.js')])
  return {houses:housing.houses,withUse:housing.withUse||((t,a)=>a),architecture,ms:0}
}
const after=await load(here),before=args.before&&await load(resolve(args.before))
const lod2=args.lod2?await indexZip(readFileSync(args.lod2),E,N):new Map()
let cached=()=>null
if(args.lod2db){
  const db=new DatabaseSync(args.lod2db,{readOnly:true}),table=['lod2_v4','lod2_v3','lod2_v2','lod2_v1'].find(n=>db.prepare('SELECT 1 FROM sqlite_master WHERE name=?').get(n))
  const rows=table?new Map(db.prepare('SELECT tile, blocks FROM '+table).all().map(r=>[r.tile.split('|').at(-1),r.blocks])):new Map()
  cached=key=>rows.has(key)?JSON.parse(rows.get(key)):null
}
// The towns: tiles from the middle out.
const towns={Tallinn:{i:[-38,45],j:[-28,34]},Tartu:{i:[378,402],j:[371,395]}}
const balconies=new Set(['khrushchovka','panel9','functionalist']),styles=new Set([1,5,8,9,13])
const homely=l=>l.type?balconies.has(l.type):styles.has(l.style)
const name=l=>l.type||'style '+l.style+(l.shop?' shop':'')
const size=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)

for(const [town,{i:[i0,i1],j:[j0,j1]}] of Object.entries(towns)){
  const count={houses:0,nonHomes:0,before:0,after:0,changed:0},wrong=[],left=[],moves=new Map(),kinds={}
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
    const tile=await data('tile',i,j)
    const top=town==='Tallinn'?lod2.get(i+','+j):cached(i+','+j)
    const blocks=mergeBlocks(tile.blocks,top||null)||[]
    if(!blocks.length)continue
    const base={x:i*300,z:j*300,areas:tile.areas||[],housing:tile.housing,kinds:tile.kinds,sources:{houses:top||[]}}
    const addresses=(tile.labels||[]).filter(r=>r.length===6)
    // The pieces of one LoD2 house together, as city.js steps().
    const groups=new Map()
    for(const b of blocks){const key=b.step?'s'+b.step:b;groups.has(key)?groups.get(key).push(b):groups.set(key,[b])}
    const bounds=line=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);return {line,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}}
    const list=[...groups.values()].map(parts=>{
      const boxes=parts.map(b=>({...bounds(b.line),holes:b.holes}))
      return {parts,address:addresses.find(([u,v])=>boxes.some(b=>inside(b,u,v,0)))}
    })
    const looksOf=side=>{
      const t0=performance.now(),of=side.houses(base)
      const out=list.map(({parts,address})=>{
        const whole=parts[0].step?{line:parts[0].line,h:Math.max(...parts.map(b=>b.h)),address:side.withUse(base,address,parts.map(b=>b.line))}:undefined
        const b=parts[0],own=whole?address:side.withUse(base,address,[b.line]),house=of(b,own,whole)
        return house?{type:house.type}:side.architecture(b.line,whole?.h??b.h,whole?whole.address:own)
      })
      side.ms+=performance.now()-t0
      return out
    }
    const now=looksOf(after),was=before?looksOf(before):now
    list.forEach(({parts,address},k)=>{
      count.houses++
      const lines=parts.map(b=>b.line),use=kindIn(tile.kinds,base.x,base.z,lines,within),tag=address?.[4]||'',non=publicKind(tag,use)
      const a=name(was[k]),b=name(now[k]),h=Math.max(...parts.map(p=>p.h))
      if(non){
        count.nonHomes++;if(homely(was[k]))count.before++
        if(homely(now[k])){count.after++;left.push({m2:Math.round(lines.reduce((s,l)=>s+size(l),0)),h:Math.round(h),look:b,tag:tag||'-',use:use?.kind||'-',street:[address?.[2],address?.[3]].filter(Boolean).join(' '),at:lines[0][0].map(Math.round).join(',')})}
      }
      if(a!==b){
        count.changed++
        if(!non)wrong.push(a+' > '+b+' '+tag+' '+lines[0][0].map(Math.round))
        const key=(use?.kind||tag)+': '+(homely(was[k])?'home look':'other')+' > '+b;moves.set(key,(moves.get(key)||0)+1)
      }
    })
  }
  console.log('\n'+town,JSON.stringify(count),wrong.length?'HOMES CHANGED '+wrong.length+': '+wrong.slice(0,5).join('; '):'no other house changed')
  if(before)console.log([...moves].sort((a,b)=>b[1]-a[1]).slice(0,24).map(([k,n])=>'  '+n+'  '+k).join('\n'))
  console.log('the biggest left:');console.table(left.sort((a,b)=>b.m2-a.m2).slice(0,+args.top))
}
if(before)console.log('types and styles of all these houses: before',Math.round(before.ms),'ms, after',Math.round(after.ms),'ms')
process.exit(0)
