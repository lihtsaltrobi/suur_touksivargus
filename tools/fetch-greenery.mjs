// Trees from OpenStreetMap for the bundled 300 m tiles (B931): natural=tree nodes, tree rows,
// and parks, woods, forests and cemeteries filled with trees. B821's verges.bin has no parks,
// so Toompark and other parks stood empty. node tools/fetch-greenery.mjs [overpass.json]
// writes server/greenery.json.gz: per tile flat [dx,dz,...] from the tile centre. A named file that does not exist yet keeps the Overpass
// answer, so a rerun needs no new queries.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project,inverse} from '../public/projection.js'
import {thin} from '../public/verges.js'
import {fill,row} from './greenery.mjs'

const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url)))
const covered=new Set(Object.keys(index))
// One Overpass box per bundled city, as in fetch-water.mjs.
const boxes=[],seen=new Set()
for(const key of covered){
  if(seen.has(key))continue
  const stack=[key],ij=[];seen.add(key)
  while(stack.length){
    const [i,j]=stack.pop().split(',').map(Number);ij.push([i,j])
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
      const n=(i+a)+','+(j+b)
      if(covered.has(n)&&!seen.has(n)){seen.add(n);stack.push(n)}
    }
  }
  const xs=ij.map(p=>p[0]),zs=ij.map(p=>p[1])
  const [w,s]=inverse(Math.min(...xs)*300-150,Math.max(...zs)*300+150),[e,n]=inverse(Math.max(...xs)*300+150,Math.min(...zs)*300-150)
  boxes.push([s,w,n,e].map(v=>v.toFixed(4)).join(','))
}
const query=b=>'[out:json][timeout:300];(node[natural=tree]('+b+');way[natural=tree_row]('+b+');way[leisure=park]('+b+');relation[leisure=park]('+b+');way[natural=wood]('+b+');relation[natural=wood]('+b+');way[landuse=forest]('+b+');relation[landuse=forest]('+b+');way[landuse=cemetery]('+b+'););out tags geom;'
const date=new Date().toISOString().slice(0,10)
async function overpass(b){
  for(let wait=5;;wait*=2){
    for(const host of ['https://overpass-api.de/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'])try{
      const r=await fetch(host,{method:'POST',body:new URLSearchParams({data:query(b)}),headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'},signal:AbortSignal.timeout(320000)})
      if(r.ok)return (await r.json()).elements
      console.warn(b,host,r.status)
    }catch(e){console.warn(b,host,e.message)}
    if(wait>160)throw Error('Overpass unavailable for '+b)
    await new Promise(r=>setTimeout(r,wait*1000))
  }
}
const elements=new Map()
const saved=process.argv[2]
if(saved&&existsSync(saved))for(const e of JSON.parse(readFileSync(saved,'utf8')).elements)elements.set(e.type+e.id,e)
else{
  for(const b of boxes){for(const e of await overpass(b))elements.set(e.type+e.id,e);console.log(b,elements.size)}
  if(saved)writeFileSync(saved,JSON.stringify({elements:[...elements.values()]}))
}

const pts=g=>g.map(({lon,lat})=>project([lon,lat]))
function rings(ways){
  const open=ways.filter(w=>w.length>1).map(w=>w.slice()),out=[]
  const same=(a,b)=>Math.abs(a[0]-b[0])<.01&&Math.abs(a[1]-b[1])<.01
  while(open.length){
    let ring=open.pop()
    for(let grew=true;grew&&!same(ring[0],ring.at(-1));){
      grew=false
      for(let k=0;k<open.length;k++){
        const w=open[k]
        if(same(ring.at(-1),w[0]))ring=ring.concat(w.slice(1))
        else if(same(ring.at(-1),w.at(-1)))ring=ring.concat(w.slice(0,-1).reverse())
        else continue
        open.splice(k,1);grew=true;break
      }
    }
    if(same(ring[0],ring.at(-1))&&ring.length>3)out.push(ring.slice(0,-1))
  }
  return out
}
// Metres between filled trees: woods dense, parks with room for lawns and paths.
const spacing=t=>t.natural==='wood'||t.landuse==='forest'?11:t.leisure==='park'?13:15
const mapped=new Map(),filled=new Map()
const key=([x,z])=>Math.round(x/300)+','+Math.round(z/300)
const put=(to,p)=>{const k=key(p);if(covered.has(k))(to.get(k)??to.set(k,[]).get(k)).push(p)}
for(const e of elements.values()){
  const t=e.tags||{}
  if(e.type==='node'){put(mapped,project([e.lon,e.lat]));continue}
  if(t.natural==='tree_row'){for(const p of row(pts(e.geometry||[])))put(mapped,p);continue}
  const outer=e.type==='way'?rings([pts(e.geometry||[])]):rings((e.members||[]).filter(m=>m.type==='way'&&m.role==='outer'&&m.geometry).map(m=>pts(m.geometry)))
  const inner=e.type==='way'?[]:rings((e.members||[]).filter(m=>m.type==='way'&&m.role==='inner'&&m.geometry).map(m=>pts(m.geometry)))
  for(const ring of outer){
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
    // Skip areas wholly outside the bundled tiles before filling them.
    let any=false
    for(let i=Math.round(Math.min(...xs)/300);i<=Math.round(Math.max(...xs)/300)&&!any;i++)
      for(let j=Math.round(Math.min(...zs)/300);j<=Math.round(Math.max(...zs)/300);j++)if(covered.has(i+','+j)){any=true;break}
    if(any)for(const p of fill([ring,...inner],spacing(t)))put(filled,p)
  }
}
// At most 280 trees a tile: every mapped tree first, then an even share of the fill.
// Whole metres from the tile centre keep the file small.
const tiles={}
let total=0
for(const k of new Set([...mapped.keys(),...filled.keys()])){
  const cells=new Set(),list=[],[i,j]=k.split(',').map(Number)
  for(const p of [...mapped.get(k)||[],...thin(filled.get(k)||[],Math.max(0,280-(mapped.get(k)?.length||0)))]){
    const c=Math.floor(p[0]/3)+','+Math.floor(p[1]/3)
    if(!cells.has(c)){cells.add(c);list.push(Math.round(p[0]-i*300),Math.round(p[1]-j*300))}
  }
  tiles[k]=list;total+=list.length/2
}
const out={source:'© OpenStreetMap contributors, ODbL 1.0, via the Overpass API',date,query:query('{bbox}'),tiles}
writeFileSync(new URL('../server/greenery.json.gz',import.meta.url),gzipSync(JSON.stringify(out)))
console.log(elements.size,'elements,',total,'trees in',Object.keys(tiles).length,'tiles')
