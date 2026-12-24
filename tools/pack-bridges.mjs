// B1534: node tools/pack-bridges.mjs. Tallinn city model, gis.tallinn.ee/linnamudel.
// The BIM feature IDs below select structural members from the uncompressed leaves.
// Leave out asphalt, aprons, bank walls, stairs and buried foundations. No photo atlas.
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {spans} from '../public/i3s-rules.js'
import {encodeTile} from './i3s-encode.mjs'
import {source} from './bridge-source.mjs'
import {fittings} from './fit-bridges.mjs'
const concrete=0xaaa79c,shadow=0x777a76,stone=0xbcb4a2,steel=0x455b64,blue=0x427d91
const between=(n,a,b)=>a<=n&&n<=b

// B1534: s along the source bridge, h above sea level, u across. Remove the source
// camber before applying the game's deck. Dimensions from the edges of the BIM slabs.
function pirita(id,s,h,u){
  const side=u>-1.5?1:-1,way=side===1?0:1
  const y=h-(side===1?5.86:5.91)+.000092*s*s
  const cross=(u+.0024*s+1.48)*side
  // B1534: the pavements have their own OSM lines. The final eight metres of
  // the upstream one belong to the next tile and retain its procedural rails.
  const outer=side*((side>0?1.07:1.52)+cross-14.94),slope=side>0?.894:.824
  const along=s*slope-(side>0?0:4.2)
  if(between(id,112,115))return [way+2,along,y+.08,outer,blue]
  if(id===87||id===88)return [way+2,along,y+.08,outer,stone]
  if(id===89||id===90)return [way,s*.905,y+.08,side*(cross-7.92),concrete]
  const beam=id===205||between(id,284,295)||between(id,611,633)||between(id,635,646)||
    id===648||between(id,651,667)||between(id,669,722)
  const cap=id===296||id===634||id===649||id===650||between(id,724,727)
  const pier=between(id,148,163),bearing=between(id,252,259)||between(id,268,275)
  if(beam||cap||pier||bearing)return [way,s*.894,y,side*(cross-8.3)*.86,beam?shadow:bearing?steel:concrete]
}

// B1534: Pae park's two inclined pylons, connecting truss, stays, anchorages and balustrades.
function pae(id,s,h,u){
  const tower=between(id,42,47),cable=between(id,129,140),head=id===126||between(id,141,143)
  const beam=between(id,49,60),edge=id===23||id===24
  if(!tower&&!cable&&!head&&!beam&&!edge&&id!==127&&id!==128)return
  const grade=42.4+.003*s-.0004*s*s
  return [0,(s-2.65)*.977,h-grade,(u-.63-.003*s)*.715,
    tower||head?0xe4e1d4:cable?0x566776:edge?0x537989:steel]
}

function lukati(id,s,h,u){
  const rail=id===65||id===72,edge=id===21||id===22,end=between(id,1,8)
  if(!rail&&!edge&&!end&&id!==32&&id!==9&&id!==17&&id!==19)return
  return [0,s+.55,h-6.94,(u+.015*s-.41)*1.19,rail?0x395e66:end?stone:id===32?shadow:concrete]
}

function ski(id,s,h,u){
  const arch=id===36||id===40,rail=id===19||id===20
  const tie=between(id,41,50)||between(id,56,59)
  const frame=between(id,29,35)||id===37||between(id,51,55)
  // B1534: use the continuous gravel trail through both approaches. Keep
  // the arch and land the posts in the game's rim, omitting the BIM floor.
  if(!arch&&!rail&&!tie&&!frame)return
  return [0,(s+.08)*.986,h-5.92+.004*s*s-(rail?.13:0),(u+.01*s-.23)*.64,
    arch?0xa64c32:rail?0x754830:tie?steel:0x864531]
}

// B1534: bridge the narrow strip between the gravel and the timber panels.
// Follow the trail at metre intervals, leaving the full centre walkable.
function skiRim(part,[x,z,u,v,width]){
  const len=Math.hypot(u-x,v-z),n=Math.ceil(len)
  for(const side of [-1,1])for(let i=0;i<n;i++){
    const vertex=(j,o,h)=>[0,len*(j/n-.5),h,side*(width/2+o),0x864531]
    const rim=[[-.025,-.28],[-.025,.14],[.28,.14],[.28,-.28]]
    for(let k=1;k<rim.length;k++){
      const a=vertex(i,...rim[k-1]),b=vertex(i+1,...rim[k-1]),c=vertex(i,...rim[k]),d=vertex(i+1,...rim[k])
      part.add([a,b,c]);part.add([b,c,d])
    }
  }
}

// B1534: weld identical centimetre positions within a material, keeping sharp edges
// through flat shading. No coarse clustering across adjacent posts or thin handrails.
function mesh(){
  const verts=[],tris=[],keys=new Map(),seen=new Set()
  function vertex([,x,y,z,c]){
    const p=[x,y,z].map(v=>Math.round(v*100)/100),key=p.join(',')+','+c
    if(!keys.has(key)){
      keys.set(key,verts.length)
      verts.push([...p,c>>16,c>>8&255,c&255])
    }
    return keys.get(key)
  }
  return {verts,tris,add(face){
    const tri=face.map(vertex),[a,b,c]=[...tri].sort((a,b)=>a-b),key=a+','+b+','+c
    if(a===b||b===c||seen.has(key))return
    seen.add(key);tris.push(...tri)
  }}
}

const tiles={},manifest={}
for(const [key,id,angle,select] of [
  ['18,-10',1,-45.4,pirita],['23,-8',3,20.25,lukati],['23,-9',2,20,ski],
  ['13,2',28,18,pae]
]){
  const {features}=await source(id,angle),parts=tiles[key]=spans[key].map(mesh)
  if(select===ski)skiRim(parts[0],spans[key][0])
  for(const [fid,p] of features)for(let i=0;i<p.length;i+=3){
    const a=select(fid,...p[i])
    if(!a)break
    const face=[a,select(fid,...p[i+1]),select(fid,...p[i+2])]
    if(!face.every(v=>v[0]===a[0]))throw Error('face crosses carriageways')
    parts[a[0]].add(face)
  }
}
await fittings(key=>{
  const part=mesh()
  ;(tiles[key]??=[]).push(part)
  return part
})
const index={},data=[]
let offset=0
for(const [key,parts] of Object.entries(tiles)){
  const buf=gzipSync(encodeTile(0,0,parts,true),{level:9})
  const triangles=parts.reduce((sum,p)=>sum+p.tris.length/3,0)
  console.log(key,buf.length,'bytes',triangles,'triangles')
  if(parts.some(p=>!p.tris.length)||buf.length>150000||triangles>35000)throw Error('unexpected bridge size')
  if(parts[0].span)manifest[key]=parts.map(p=>p.span)
  index[key]=[offset,buf.length];offset+=buf.length;data.push(buf)
}
writeFileSync('public/bridge-fits.js','// B1534: deck matches from tools/pack-bridges.mjs. See i3s-rules.js.\nexport const matches={\n'+
  Object.entries(manifest).map(([k,v])=>"  '"+k+"':"+JSON.stringify(v)).join(',\n')+'\n}\n')
writeFileSync('server/citymodel-bridges.bin',Buffer.concat(data))
writeFileSync('server/citymodel-bridges.json',JSON.stringify(index)+'\n')
