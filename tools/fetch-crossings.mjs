// B978: the pedestrian crossings of Estonia from OpenStreetMap: every highway=crossing node (and a traffic signal node
// tagged as a crossing) and the middle of every footway=crossing way that has no such node, as its kind
// (server/crossings.mjs kindOf). © OpenStreetMap contributors, ODbL 1.0, via the Overpass API.
// node tools/fetch-crossings.mjs [overpass.json] writes server/crossings.json.gz (server/crossings.mjs packs per tile).
// A named file that does not exist yet keeps the Overpass answer, so a rerun needs no new query.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {kindOf,pack} from '../server/crossings.mjs'

const query='[out:json][timeout:300];area["ISO3166-1"="EE"][admin_level=2]->.a;(node(area.a)[highway=crossing];node(area.a)[highway=traffic_signals][crossing];way(area.a)[footway=crossing];);out tags geom;'
const saved=process.argv[2]
let elements
if(saved&&existsSync(saved))elements=JSON.parse(readFileSync(saved,'utf8')).elements
else{
  for(let wait=10;;wait*=2){
    try{
      const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'},signal:AbortSignal.timeout(400000)})
      if(r.ok){elements=(await r.json()).elements;break}
      console.warn(r.status)
    }catch(e){console.warn(e.message)}
    if(wait>160)throw Error('Overpass unavailable')
    await new Promise(r=>setTimeout(r,wait*1000))
  }
  if(saved)writeFileSync(saved,JSON.stringify({elements}))
}
const points=[]
for(const e of elements){
  const kind=kindOf(e.tags||{})
  if(kind==null)continue
  if(e.type==='node')points.push([...project([e.lon,e.lat]),kind,0])
  else if(e.geometry?.length>1){
    // A crossing way's middle, where it runs over the road (its ends are on the kerbs).
    const line=e.geometry.map(p=>project([p.lon,p.lat])),len=line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)
    let at=len/2
    for(let k=1;k<line.length;k++){
      const [a,b]=line[k-1],[c,d]=line[k],l=Math.hypot(c-a,d-b)
      if(at>l){at-=l;continue}
      points.push([a+(c-a)*at/l,b+(d-b)*at/l,kind,1]);break
    }
  }
}
const tiles=pack(points)
const out={_about:'B978: pedestrian crossings of Estonia per 300 m tile as [x*10, z*10, kind] (0 unmarked, 1 zebra, 2 zebra with traffic lights, 3 traffic lights without a zebra), © OpenStreetMap contributors, ODbL 1.0, via Overpass, '+new Date().toISOString().slice(0,10)+'. tools/fetch-crossings.mjs makes it.',tiles}
const gz=gzipSync(JSON.stringify(out))
writeFileSync(new URL('../server/crossings.json.gz',import.meta.url),gz)
console.log(points.length,'crossings',Object.keys(tiles).length,'tiles',gz.length,'bytes')
process.exit(0)
