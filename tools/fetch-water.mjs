// Inland water areas (ponds, lakes, river areas) from OpenStreetMap natural=water and
// waterway=riverbank, clipped to the bundled 300 m tiles, so swimming works offline.
// node tools/fetch-water.mjs [overpass.json] writes server/water.json.gz. A named file that
// does not exist yet keeps the Overpass answer, so a rerun needs no new queries.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project,inverse} from '../public/projection.js'

const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url)))
const covered=new Set(Object.keys(index))
// One Overpass box per bundled city: flood-fill the tile index into clusters.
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
const query=b=>'[out:json][timeout:180];(way[natural=water]('+b+');relation[natural=water]('+b+');way[waterway=riverbank]('+b+'););out tags geom;'
const date=new Date().toISOString().slice(0,10)
async function overpass(b){
  for(let wait=5;;wait*=2){
    try{
      const r=await fetch('https://lz4.overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query(b)}),headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'},signal:AbortSignal.timeout(200000)})
      if(r.ok)return (await r.json()).elements
      console.warn(b,r.status)
    }catch(e){console.warn(b,e.message)}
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

const round=v=>Math.round(v*10)/10
const pts=g=>g.map(({lon,lat})=>project([lon,lat]))
// Chain open member ways end to end into closed rings.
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
const inside=(ring,x,z)=>{
  let odd=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[u,v]=ring[j]
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))odd=!odd
  }
  return odd
}
const area=ring=>Math.abs(ring.reduce((s,[x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];return s+x*v-u*z},0))/2
// Fountains, culverts and seasonal puddles are not for swimming.
const skip=t=>/^(fountain|reflecting_pool|wastewater)$/.test(t.water)||t.intermittent==='yes'||t.seasonal==='yes'||t.covered==='yes'||t.tunnel
const polygons=[]
for(const e of elements.values()){
  if(!e.tags||skip(e.tags))continue
  let outer,inner=[]
  if(e.type==='way'){outer=rings([pts(e.geometry||[])])}
  else{
    const role=r=>rings((e.members||[]).filter(m=>m.type==='way'&&m.role===r&&m.geometry).map(m=>pts(m.geometry)))
    outer=role('outer');inner=role('inner')
  }
  for(const ring of outer){
    if(area(ring)<30)continue
    polygons.push([ring,...inner.filter(h=>inside(ring,...h[0]))])
  }
}
// Sutherland-Hodgman against the tile square plus 2 m, so seams overlap.
function clip(ring,x0,z0,x1,z1){
  let out=ring
  for(const [axis,limit,keep] of [[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]]){
    const input=out;out=[]
    for(let k=0;k<input.length;k++){
      const p=input[k],q=input[(k+1)%input.length],dp=(p[axis]-limit)*keep,dq=(q[axis]-limit)*keep
      if(dp>=0)out.push(p)
      if(dp*dq<0){const f=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}
    }
    if(out.length<3)return null
  }
  return out
}
// Drop points that sit on a straight run within 15 cm.
function simplify(ring){
  const out=[]
  for(let k=0;k<ring.length;k++){
    const a=out.at(-1)||ring.at(-1),p=ring[k],b=ring[(k+1)%ring.length]
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(len>.01&&Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/len<.15)continue
    out.push(p)
  }
  return out.length>2?out:null
}
const tiles={}
for(const poly of polygons){
  const xs=poly[0].map(p=>p[0]),zs=poly[0].map(p=>p[1])
  for(let i=Math.round(Math.min(...xs)/300);i<=Math.round(Math.max(...xs)/300);i++)
    for(let j=Math.round(Math.min(...zs)/300);j<=Math.round(Math.max(...zs)/300);j++){
      const key=i+','+j
      if(!covered.has(key))continue
      const box=[i*300-152,j*300-152,i*300+152,j*300+152]
      const cut=poly.map(r=>clip(r,...box)).map(r=>r&&simplify(r))
      if(!cut[0])continue
      // Flat [x,z,x,z,...] rings, the outline first and any islands after it.
      ;(tiles[key]??=[]).push(cut.filter(Boolean).map(r=>r.flatMap(([x,z])=>[round(x),round(z)])))
    }
}
const out={source:'© OpenStreetMap contributors, ODbL 1.0, via the Overpass API',date,query:query('{bbox}'),tiles}
writeFileSync(new URL('../server/water.json.gz',import.meta.url),gzipSync(JSON.stringify(out)))
console.log(polygons.length,'water areas in',Object.keys(tiles).length,'tiles')
