// B1444: how long the houses of a few busy tiles take to build in node: the facade geometry of every house
// (facades.js add + finish's buffers, no atlas) as city.js footprint() draws it, with the LoD2 houses of Tallinn.
// node dev/housing-bench.mjs [root=.] [zip=path to hooned_lod2-Tallinn-citygml.zip]
// The root lets the same run time an older checkout (git archive HEAD public server | tar -x -C /tmp/old).
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=resolve(process.argv[2]||'.'),zip=process.argv[3]
const load=p=>import(pathToFileURL(resolve(root,p)).href)
const {data,E,N}=await import(pathToFileURL(resolve('server/geo.mjs')).href)
const {indexZip}=await load('server/land.mjs')
const {facades}=await load('public/facades.js')
const {mergeBlocks,dropped}=await load('public/city.js')
const {inside,distance}=await load('public/shapes.js')
const {labelsAt}=await load('public/areas.js')
let housing=null
try{housing=await load('public/housing.js')}catch{}
const T=await import(pathToFileURL(resolve(root,'public/vendor/three.module.min.js')).href)
const tiles=process.env.TILES?JSON.parse(process.env.TILES):{kalamaja:[0,-2],kalasadam:[0,-3],lasnamae:[19,0],mustamae:[-12,12],kesklinn:[2,2],rotermann:[4,0],nomme:[-9,20],supilinn:[390,380],karlova:[394,387]}
// A canvas that draws nothing, so finish() can make its atlas material in node.
const pen=new Proxy({},{get:(o,k)=>k==='canvas'?{}:()=>({addColorStop(){}})})
globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
let t0=performance.now()
const lod2=zip?await indexZip(readFileSync(zip),E,N):new Map()
console.log('lod2 indexed',Math.round(performance.now()-t0),'ms')
const out={}
for(const [name,[i,j]] of Object.entries(tiles)){
  const tile=await data('tile',i,j)
  const blocks=mergeBlocks(tile.blocks,lod2.get(i+','+j)||null)||[]
  const t={x:i*300,z:j*300,addresses:(tile.labels||[]).filter(r=>r.length===6),areas:tile.areas||[],housing:tile.housing,ways:tile.ways,sources:{houses:lod2.get(i+','+j)||[]},marks:[],fuel:[]}
  const streets=t.ways.filter(w=>w.passage===false)
  const runs=[]
  let count=0,types={}
  for(let run=0;run<11;run++){
    const faces=facades(),start=performance.now()
    const ctx=housing?.houses?.(t,(x,z)=>Math.min(60,...streets.map(w=>distance(w.line,x,z,60)-w.width/2)))
    count=0;types={}
    for(const b of blocks){
      if(dropped(t,b,streets))continue
      const address=t.addresses.find(([u,v])=>inside(b,u,v,0))
      const house=ctx?.(b,address)
      if(house){types[house.type]=(types[house.type]||0)+1}
      faces.add(b.line,0,b.h,address,b.holes,undefined,undefined,house);count++
    }
    const mid=performance.now()
    let tris=0
    faces.finish({add:m=>{tris+=m.geometry.index.count/3}})
    runs.push([mid-start,performance.now()-mid,tris])
  }
  // The best and the middle of 11 runs: the machine is shared, the best is the cost itself.
  runs.sort((a,b)=>a[0]+a[1]-b[0]-b[1])
  const [add,finish,tris]=runs[0],mid=runs[5][0]+runs[5][1]
  out[name]={where:labelsAt(t.areas,t.x,t.z).filter(Boolean).slice(1).join('/'),houses:count,best:+(add+finish).toFixed(1),add:+add.toFixed(1),finish:+finish.toFixed(1),median:+mid.toFixed(1),tris,types}
  console.log(name,JSON.stringify(out[name]))
}
process.exit(0)
