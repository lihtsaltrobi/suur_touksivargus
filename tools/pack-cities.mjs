// Usage: node tools/pack-cities.mjs areas.json [--belt], or rural.ndjson --rural (B1400: the rest of Estonia)
import {readFileSync,writeFileSync,createReadStream} from 'node:fs'
import {createInterface} from 'node:readline'
import {deflateRawSync,inflateRawSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {surfaceClass} from '../public/road-surface.js'
import {encode} from '../server/rural-tiles.mjs'
const rural=process.argv.includes('--rural')
let areas,source
if(rural){
  // One way a line, so all of Estonia never has to sit in one string.
  const ways=[],blocks=[]
  for await(const text of createInterface({input:createReadStream(process.argv[2])})){
    const [kind,...row]=JSON.parse(text)
    if(kind==='w')ways.push(row)
    else if(kind==='b')blocks.push(row)
    else source=row[0]
  }
  areas={estonia:{ways,blocks}}
}else ({areas,source}=JSON.parse(readFileSync(process.argv[2])))
const tiles=new Map(),step=48,reach=100,tolerance=.5
function tile(i,j){
  const key=i+','+j
  if(!tiles.has(key))tiles.set(key,{ways:[],blocks:[]})
  return tiles.get(key)
}
function line(points){
  return points.map(project).map(p=>p.map(x=>Math.round(x*10)/10))
    .filter(([x,z],i,a)=>!i||x!==a[i-1][0]||z!==a[i-1][1])
}
// B1400: Douglas-Peucker; a forest track mapped every metre keeps its bends within half a metre. A point another
// way shares (a junction) always stays, or the side road would end beside the main road instead of on it.
function simplify(l,tol,fixed){
  if(l.length<3)return l
  const keep=new Uint8Array(l.length),stack=[]
  keep[0]=keep[l.length-1]=1
  let last=0
  for(let k=1;k<l.length;k++)if(k===l.length-1||fixed(l[k])){keep[k]=1;stack.push([last,k]);last=k}
  while(stack.length){
    const [a,b]=stack.pop(),[x,z]=l[a],[u,v]=l[b],dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
    let far=0,at=-1
    for(let k=a+1;k<b;k++){
      const d=len?Math.abs((l[k][0]-x)*dz-(l[k][1]-z)*dx)/len:Math.hypot(l[k][0]-x,l[k][1]-z)
      if(d>far){far=d;at=k}
    }
    if(far>tol){keep[at]=1;stack.push([a,at],[at,b])}
  }
  return l.filter((p,k)=>keep[k])
}
const shared=new Map()
if(rural)for(const {ways} of Object.values(areas))for(const [points] of ways)for(const p of new Set(line(points).map(String)))shared.set(p,(shared.get(p)||0)+1)
const junction=p=>shared.get(String(p))>1
for(const area of Object.values(areas)){
  const {ways,blocks}=area
  for(const [points,width,name,bridge,passage,made] of ways){
    const path=rural?simplify(line(points),tolerance,junction):line(points),surface=surfaceClass(made)
    // Keep complete short ways so traffic can follow a road beyond a tile edge.
    // B1400: a country road in pieces of about 100 m, or the same 2 km would be copied into every tile it crosses.
    const cuts=[0]
    if(rural)for(let k=1,run=0;k<path.length-1;k++){run+=Math.hypot(path[k][0]-path[k-1][0],path[k][1]-path[k-1][1]);if(run>=reach){cuts.push(k);run=0}}
    else for(let k=step;k<path.length-1;k+=step)cuts.push(k)
    cuts.push(path.length-1)
    for(let c=1;c<cuts.length;c++){
      const road={line:path.slice(cuts[c-1],cuts[c]+1),width,name}
      if(bridge)road.bridge=true
      // B1411: asphalt, the most of them, goes without.
      if(surface!=='asphalt')road.surface=surface
      // B951: extracts that record passages say so for every way, so the road wins over a house elsewhere.
      if(passage!==undefined)road.passage=!!passage
      const seen=new Set(),pad=width/2+2
      for(let k=1;k<road.line.length;k++){
        const [x,z]=road.line[k-1], [u,v]=road.line[k]
        for(let i=Math.round((Math.min(x,u)-pad)/300);i<=Math.round((Math.max(x,u)+pad)/300);i++){
          for(let j=Math.round((Math.min(z,v)-pad)/300);j<=Math.round((Math.max(z,v)+pad)/300);j++){
            const t=tile(i,j)
            if(!seen.has(t))t.ways.push(road)
            seen.add(t)
          }
        }
      }
    }
  }
  for(const [points,h] of blocks){
    const path=line(points)
    if(path.length<4)continue
    const [x,z]=path[0]
    tile(Math.round(x/300),Math.round(z/300)).blocks.push({line:path,h})
  }
  area.ways=area.blocks=null
}
const base=new URL('../server/',import.meta.url)
if(rural){
  // B1400: keep a tile only where the city and belt archives have none or hold fewer ways or houses (their
  // ragged edge, where a way counts only if it reaches the radius); server/geo.mjs archived() then serves it.
  const open=name=>[JSON.parse(readFileSync(new URL(name+'.json',base))).index,readFileSync(new URL(name+'.bin',base))]
  const [cityIndex,cityBin]=open('cities'),[beltIndex,beltBin]=open('belt')
  let edge=0
  for(const [key,t] of tiles){
    const [i,j]=key.split(',').map(Number),inBelt=beltIndex[key]&&(!cityIndex[key]||Math.hypot(i,j)*300>=10500)
    const at=inBelt?beltIndex[key]:cityIndex[key]
    if(!at)continue
    const old=JSON.parse(inflateRawSync((inBelt?beltBin:cityBin).subarray(at[0],at[0]+at[1])))
    // Simplifying keeps a subset of the points, so a way the old tile has leaves no point of its own inside.
    const have=new Set(old.ways.flatMap(w=>w.line.map(String)))
    const missing=t.ways.flatMap(w=>w.line).filter(([x,z])=>Math.abs(x-i*300)<150&&Math.abs(z-j*300)<150&&!have.has(x+','+z)).length
    if(missing<=3&&t.blocks.length<=old.blocks.length)tiles.delete(key)
    else edge++
  }
  console.log(edge+' edge tiles replace a city or belt tile')
}
let offset=0
const index={},chunks=[],names=new Map()
for(const [key,t] of tiles){
  const bytes=deflateRawSync(JSON.stringify(rural?encode(...key.split(',').map(Number),t,names):t),{level:9})
  index[key]=[offset,bytes.length]
  chunks.push(bytes)
  offset+=bytes.length
}
const name=rural?'rural':process.argv.includes('--belt')?'belt':'cities'
if(rural){
  // 254k tiles: the index rides in front as i,j (int16) and size (uint32), offsets follow from the sizes.
  const keys=Object.keys(index),head=Buffer.alloc(4+keys.length*8)
  head.writeUInt32LE(keys.length,0)
  keys.forEach((key,k)=>{const [i,j]=key.split(',').map(Number);head.writeInt16LE(i,4+k*8);head.writeInt16LE(j,6+k*8);head.writeUInt32LE(index[key][1],8+k*8)})
  writeFileSync(new URL('rural.bin',base),Buffer.concat([head,...chunks]))
  writeFileSync(new URL('rural.json',base),JSON.stringify({source,tiles:keys.length,names:[...names.keys()]})+'\n')
}else writeFileSync(new URL(name+'.bin',base),Buffer.concat(chunks))
if(!rural)writeFileSync(new URL(name+'.json',base),JSON.stringify({source,index})+'\n')
console.log(tiles.size+' tiles, '+offset+' bytes')
