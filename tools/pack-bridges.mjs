// B1534: node tools/pack-bridges.mjs. Tallinn city model, gis.tallinn.ee/linnamudel.
// The BIM feature IDs below select structural members from the uncompressed leaves.
// Leave out asphalt, aprons, bank walls, stairs and buried foundations. No photo atlas.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {bridgeFrame,encodeTile,spans} from '../public/i3s-rules.js'
import {scene} from './pack-i3s.mjs'

const urls=readFileSync(new URL('./i3s-bridges.txt',import.meta.url),'utf8').trim().split(/\s+/)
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
  if(!arch&&!rail&&!tie&&!frame&&id!==9)return
  return [0,(s+.08)*.986,h-5.92+.004*s*s,(u+.01*s-.23)*.64,
    arch?0xa64c32:rail?0x754830:tie?steel:id===9?0xaf8155:0x864531]
}

// B1534: Varraku's source piers would cross the protected Laagna corridor.
// Keep the game's pier decisions and fit the skewed outer rails to the shorter carriageway.
function varraku(id,s,h,u){
  const rail=id===17||id===21,edge=id===15||id===16
  const beam=between(id,84,86)||between(id,92,104)
  if(!rail&&!edge&&!beam)return
  const side=u>2?1:-1
  const along=beam?(s+2)*.87:(s+(side>0?8:.8))*.94
  const across=beam?(u-1.9)*.52:side*(3.92+(Math.abs(u-1.9)-8.12)*.55)
  return [0,along,h-42.65+.00038*s*s,across,rail?blue:edge?concrete:shadow]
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

async function pack(key,id,angle,select){
  const {info,nodes,get}=await scene(urls.find(u=>u.includes('/services/'+id+'_')))
  if(info.spatialReference.wkid!==4326)throw Error('expected geographic coordinates')
  const frame=bridgeFrame(nodes[0].obb.center,angle),parts=spans[key].map(mesh)
  for(const n of nodes){
    if(!n.mesh||n.children?.length)continue
    const {resource,vertexCount,featureCount}=n.mesh.geometry
    const g=await get('nodes/'+resource+'/geometries/0',true)
    const vc=g.readUInt32LE(0),fc=g.readUInt32LE(4),end=g.length-16*fc
    if(vc!==vertexCount||fc!==featureCount||vc%3||end<8+12*vc)throw Error('invalid geometry')
    const point=(id,i)=>select(id,...frame(n.obb.center,g.readFloatLE(i),g.readFloatLE(i+4),g.readFloatLE(i+8)))
    for(let k=0;k<fc;k++){
      const fid=Number(g.readBigUInt64LE(end+8*k)),o=end+8*(fc+k)
      const first=g.readUInt32LE(o),last=g.readUInt32LE(o+4)
      if(first>last||last>=vc/3)throw Error('invalid face range')
      for(let f=first;f<=last;f++){
        const i=8+36*f,a=point(fid,i)
        if(!a)break
        const face=[a,point(fid,i+12),point(fid,i+24)]
        if(!face.every(v=>v[0]===a[0]))throw Error('face crosses carriageways')
        parts[a[0]].add(face)
      }
    }
  }
  const bytes=gzipSync(encodeTile(0,0,parts),{level:9})
  console.log(key,bytes.length,'bytes',parts.map(p=>p.tris.length/3),'triangles')
  if(parts.some(p=>!p.tris.length)||bytes.length>250000)throw Error('unexpected bridge size')
  return bytes
}

const index={},data=[]
let offset=0
for(const [key,id,angle,select] of [
  ['18,-10',1,-45.4,pirita],['23,-8',3,20.25,lukati],['23,-9',2,20,ski],['22,-1',8,67,varraku],
  ['13,2',28,18,pae]
]){
  const buf=await pack(key,id,angle,select)
  index[key]=[offset,buf.length];offset+=buf.length;data.push(buf)
}
writeFileSync('server/citymodel-bridges.bin',Buffer.concat(data))
writeFileSync('server/citymodel-bridges.json',JSON.stringify(index)+'\n')
