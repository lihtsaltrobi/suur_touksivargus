// B1751: finds the places where a carriageway runs into a house of the bundled map with no mapped passage, and says what
// public/underpass-rules.js does with each. Plain node, no browser, no network.
// node dev/road-walls.mjs [--box i0,j0,i1,j1] [--all (the whole bundle)] [--json out.json] [--top 20]
//   [--tags under.jsonl (tools/extract-under.py: the street's tags in the list)] [--lod2 (Tallinn's houses as the game
//   draws them, from the Land Board, needs the network)]
import {createReadStream,writeFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {data,archiveTiles,ruralTiles,project} from '../server/geo.mjs'
import {survey,candidate,clearance,planOf,mapped} from '../public/underpass-rules.js'
import {onRoad} from '../public/roadway.js'
import {mergeBlocks} from '../public/city.js'

const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv[i+1]},all=argv.includes('--all')
const [i0,j0,i1,j1]=opt('box','-60,-40,60,40').split(',').map(Number),top=+opt('top',20),lod2=argv.includes('--lod2')
const inTallinn=(x,z)=>Math.abs(x)<=11000&&Math.abs(z)<=11000

// The tags of the extract's roads, by the 40 m cell of their points.
const tagged=new Map()
if(opt('tags'))for await(const row of createInterface({input:createReadStream(opt('tags'))})){
  const [points,highway,name,tags]=JSON.parse(row),q={highway,name,...tags}
  for(const p of points){const [x,z]=project(p),k=Math.floor(x/40)+','+Math.floor(z/40);if(!tagged.has(k))tagged.set(k,[]);tagged.get(k).push([x,z,q])}
}
function tagsOf(way){
  const votes=new Map()
  for(const [x,z] of way.line)for(const [u,v,q] of tagged.get(Math.floor(x/40)+','+Math.floor(z/40))||[])
    if(Math.hypot(u-x,v-z)<1.4&&(q.name||'')===(way.name||''))votes.set(q,(votes.get(q)||0)+1)
  return [...votes].sort((a,b)=>b[1]-a[1])[0]?.[0]||null
}
const tiles=[]
if(all)for await(const t of archiveTiles(ruralTiles()))tiles.push(t)
else for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)tiles.push([i,j])
const found=[],sum={},walls={Tallinn:[0,0],elsewhere:[0,0]},raised=new Set(),seen=new Set()
let ms=0,worst=0,houses=0,dropped=0
const add=(place,k,n=1)=>{(sum[place]??={})[k]=(sum[place][k]||0)+n}
for(const [i,j,t] of tiles){
  const raw=t||await data('tile',i,j).catch(()=>null)
  if(!raw?.ways?.length)continue
  let blocks=raw.blocks||[]
  if(lod2)blocks=mergeBlocks(blocks,await data('houses',i,j).catch(()=>null)||null)||[]
  if(!blocks.length)continue
  houses+=blocks.length
  const t0=performance.now(),{over,out}=planOf(blocks,raw.ways);ms+=performance.now()-t0;worst=Math.max(worst,performance.now()-t0)
  const place=([x,z])=>inTallinn(x,z)?'Tallinn':'elsewhere'
  for(const l of over.keys())add(place(l[0]),'houses raised')
  for(const l of out)add(place(l[0]),'houses left out (too low)')
  // What the road took away until now (B951) and what it still takes.
  const streets=raw.ways.filter(w=>w.passage===false)
  for(const b of blocks)if(b.h>0&&b.h<35&&streets.length&&onRoad(b,streets)){add(place(b.line[0]),'houses dropped by B951 before');if(!over.has(b.line))add(place(b.line[0]),'houses dropped now');else raised.add(b.line)}
  for(const r of survey(blocks,raw.ways)){
    const m=r.line[Math.floor(r.line.length/2)],a=r.line[0],c=r.line.at(-1),x=(a[0]+c[0])/2,z=(a[1]+c[1])/2,id=x.toFixed(0)+','+z.toFixed(0)+r.kind
    if(seen.has(id))continue
    seen.add(id)
    const p=place(m);add(p,'stretches')
    if(r.kind!=='touch'){
      // Houses the road stops at: all that stood, and what is left of them.
      if(!r.houses.every(b=>b.h<35&&onRoad(b,streets)))walls[p][0]++
      if(r.kind==='ends'&&!r.houses.every(b=>!over.has(b.line)&&b.h<35&&onRoad(b,streets)))walls[p][1]++
    }
    add(p,(mapped(r.way)?'mapped ':'')+r.kind)
    found.push({x:+x.toFixed(1),z:+z.toFixed(1),place:p,name:r.way.name||'',width:r.way.width,kind:r.kind,length:+r.length.toFixed(1),h:Math.max(...r.houses.map(b=>b.h),0),
      high:Math.min(...r.houses.map(b=>clearance(b,mapped(r.way)))),passage:mapped(r.way),tags:tagsOf(r.way)})
  }
}
console.log(tiles.length+' tiles, '+houses+' houses, the rule '+ms.toFixed(0)+' ms in all, at most '+worst.toFixed(1)+' ms a tile')
console.table(sum)
for(const [k,[a,b]] of Object.entries(walls))console.log(k+': a road ran into a standing house at '+a+' places, now it stops at a garage door at '+b)
found.sort((a,b)=>b.width-a.width||b.length-a.length)
for(const kind of ['pass','low','ends','touch']){
  const list=found.filter(q=>q.kind===kind)
  console.log('\n'+kind+': '+list.length)
  for(const q of list.slice(0,top))console.log(`${q.x},${q.z} ${q.name||'-'} ${q.width} m wide, ${q.length} m under a house of ${q.h} m`+(q.passage?', mapped passage':'')+(q.tags?' '+JSON.stringify({...q.tags,name:undefined}):''))
}
if(opt('json'))writeFileSync(opt('json'),JSON.stringify(found))
