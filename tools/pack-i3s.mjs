// B1534: pack an I3S 3DObject scene layer of Tallinn's city model (gis.tallinn.ee/linnamudel) into the game's
// 300 m tiles: node -> game coordinates, a colour per vertex sampled from the node's texture, simplified by
// vertex clustering, split into buildings (connected pieces) that the browser stands on the game's own ground.
// node tools/pack-i3s.mjs <layer url | @file of urls> <out name> [--level 5|leaf] [--grid .4] [--bbox …] [--area oldtown]
// Writes server/<out>.bin (gzip per tile) and server/<out>.json ({key:[offset,size]}); see public/i3s-rules.js.
// The geometry buffer read is the uncompressed one (position, normal, uv0, color, featureId, faceRange);
// textures are the gzip DDS (DXT1/DXT5) form, so nothing outside Node is needed. Downloads are cached.
import {writeFileSync,readFileSync,existsSync,mkdirSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {project} from '../public/projection.js'
import {encodeTile} from '../public/i3s-rules.js'
import {inOldTown} from '../public/oldtown-rules.js'

// DXT1/DXT5 DDS (gzip or plain) to RGB at a texture coordinate, from the full-size level.
export function dds(buf){
  if(buf[0]===0x1f&&buf[1]===0x8b)buf=gunzipSync(buf)
  if(buf.toString('ascii',0,4)!=='DDS ')throw Error('not DDS')
  const h=buf.readUInt32LE(12),w=buf.readUInt32LE(16),four=buf.toString('ascii',84,88),dxt5=four==='DXT5',size=dxt5?16:8
  const bw=Math.max(1,w>>2),data=128
  const c565=v=>[(v>>11&31)*255/31,(v>>5&63)*255/63,(v&31)*255/31]
  return {w,h,at(u,v){
    const x=Math.min(w-1,Math.max(0,Math.floor((u-Math.floor(u))*w))),y=Math.min(h-1,Math.max(0,Math.floor((v-Math.floor(v))*h)))
    const o=data+((y>>2)*bw+(x>>2))*size+(dxt5?8:0)
    const a=buf.readUInt16LE(o),b=buf.readUInt16LE(o+2),bits=buf.readUInt32LE(o+4),k=bits>>(((y&3)*4+(x&3))*2)&3
    const p=c565(a),q=c565(b)
    if(k===0)return p
    if(k===1)return q
    if(a>b||dxt5)return k===2?p.map((c,i)=>(2*c+q[i])/3):p.map((c,i)=>(c+2*q[i])/3)
    return k===2?p.map((c,i)=>(c+q[i])/2):[0,0,0]
  }}
}
// One node: triangles in game coordinates [x,y,z]*3 and a colour [r,g,b] per vertex.
async function node(n,get){
  const g=await get('nodes/'+n.mesh.geometry.resource+'/geometries/0',true)
  const vc=g.readUInt32LE(0),pos=new Float32Array(g.buffer.slice(g.byteOffset+8,g.byteOffset+8+vc*12))
  const uv=new Float32Array(g.buffer.slice(g.byteOffset+8+vc*24,g.byteOffset+8+vc*32))
  let tex=null
  if(n.mesh.material?.texelCountHint)try{tex=dds(await get('nodes/'+n.mesh.material.resource+'/textures/0_0_1',true))}catch{}
  const [cx,cy,cz]=n.obb.center,out=new Float32Array(vc*3),col=new Uint8Array(vc*3)
  for(let i=0;i<vc;i++){
    const [x,z]=project([cx+pos[i*3],cy+pos[i*3+1]])
    out[i*3]=x;out[i*3+1]=cz+pos[i*3+2];out[i*3+2]=z
    const c=tex?tex.at(uv[i*2],uv[i*2+1]):[200,196,188]
    col[i*3]=c[0];col[i*3+1]=c[1];col[i*3+2]=c[2]
  }
  return {pos:out,col}
}
// Vertex clustering on a grid of g metres: one vertex per cell (the mean of its members), triangles that fall
// to a point or a line dropped, the same triangle once.
export function cluster(pos,col,g){
  const cells=new Map(),index=new Uint32Array(pos.length/3),sum=[],seen=new Set(),tris=[]
  for(let i=0;i<pos.length/3;i++){
    const key=Math.round(pos[i*3]/g)+','+Math.round(pos[i*3+1]/g)+','+Math.round(pos[i*3+2]/g)
    let k=cells.get(key)
    if(k===undefined){k=sum.length;cells.set(key,k);sum.push([0,0,0,0,0,0,0])}
    const s=sum[k];s[0]+=pos[i*3];s[1]+=pos[i*3+1];s[2]+=pos[i*3+2];s[3]+=col[i*3];s[4]+=col[i*3+1];s[5]+=col[i*3+2];s[6]++
    index[i]=k
  }
  for(let t=0;t<index.length;t+=3){
    const a=index[t],b=index[t+1],c=index[t+2]
    if(a===b||b===c||a===c)continue
    const key=[a,b,c].sort((p,q)=>p-q).join(',')
    if(seen.has(key))continue
    seen.add(key);tris.push(a,b,c)
  }
  return {verts:sum.map(s=>[s[0]/s[6],s[1]/s[6],s[2]/s[6],s[3]/s[6],s[4]/s[6],s[5]/s[6]]),tris}
}
// Connected pieces (buildings) of a triangle list: each gets its own vertices and the lowest point as its base.
export function pieces(verts,tris){
  const parent=verts.map((_,i)=>i),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
  for(let t=0;t<tris.length;t+=3){const a=find(tris[t]);parent[find(tris[t+1])]=a;parent[find(tris[t+2])]=a}
  const groups=new Map()
  for(let t=0;t<tris.length;t+=3){const r=find(tris[t]);(groups.get(r)||groups.set(r,[]).get(r)).push(tris[t],tris[t+1],tris[t+2])}
  return [...groups.values()].map(list=>{
    const map=new Map(),vs=[],ix=[]
    for(const v of list){if(!map.has(v)){map.set(v,vs.length);vs.push(verts[v])}ix.push(map.get(v))}
    return {verts:vs,tris:ix}
  })
}

// B1534: cache outside the checkout. Follow child indices, including pages beyond the first 64 nodes.
export async function scene(url){
  const cache=tmpdir()+'/stv-b1534-i3s/'+createHash('sha1').update(url).digest('hex').slice(0,12)
  mkdirSync(cache,{recursive:true})
  async function get(path,binary){
    const file=cache+'/'+path.replace(/[^\w.-]/g,'_')
    if(existsSync(file))return binary?readFileSync(file):JSON.parse(readFileSync(file,'utf8'))
    for(let tries=0;;tries++){
      try{
        const r=await fetch(url+'/'+path,{headers:{'User-Agent':'suur-touksivargus-tools'},signal:AbortSignal.timeout(60000)})
        if(!r.ok)throw Error(r.status+' '+path)
        const buf=Buffer.from(await r.arrayBuffer())
        writeFileSync(file,buf)
        return binary?buf:JSON.parse(buf.toString('utf8'))
      }catch(e){if(tries>=3)throw e;await new Promise(r=>setTimeout(r,2000*(tries+1)))}
    }
  }
  const info=await get('?f=json'),nodes=[]
  let last=0
  for(let p=0;nodes.length<=last;p++){
    const d=await get('nodepages/'+p+'?f=json')
    if(!d.nodes?.length)throw Error('missing node page')
    for(const n of d.nodes){
      if(n.index!==nodes.length)throw Error('unexpected node index')
      nodes.push(n)
      for(const i of n.children||[])last=Math.max(last,i)
    }
  }
  return {info,nodes,get}
}

// B1534: the original building experiment, separate from the fitted bridge pack.
async function layer(url,{level,grid,box,keep},tiles,count){
  const {nodes,get}=await scene(url)
  const depth=new Map([[0,0]]);for(const n of nodes)for(const c of n.children||[])depth.set(c,(depth.get(n.index)||0)+1)
  const inBox=n=>!box||n.obb.center[0]>=box[0]&&n.obb.center[1]>=box[1]&&n.obb.center[0]<=box[2]&&n.obb.center[1]<=box[3]
  // The chosen level, or a leaf above it where the tree ends sooner; 'leaf' takes the finest everywhere.
  const pick=nodes.filter(n=>n.mesh&&inBox(n)&&(level==='leaf'?!n.children?.length:depth.get(n.index)===+level||depth.get(n.index)<+level&&!n.children?.length))
  console.log(url.split('/services/')[1]?.split('/')[0]||url,nodes.length,'nodes,',pick.length,'picked')
  for(const n of pick){
    const {pos,col}=await node(n,get)
    count.before+=pos.length/3
    const {verts,tris}=cluster(pos,col,grid)
    for(const piece of pieces(verts,tris)){
      const xs=piece.verts.map(v=>v[0]),zs=piece.verts.map(v=>v[2])
      const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2,key=Math.round(cx/300)+','+Math.round(cz/300)
      if(!keep(cx,cz))continue
      if(!tiles.has(key))tiles.set(key,[])
      tiles.get(key).push(piece);count.after+=piece.verts.length
    }
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i<0?d:argv.splice(i,2)[1]}
  const level=opt('level','5'),grid=+opt('grid',.4),bbox=opt('bbox','')||null,box=bbox?.split(',').map(Number),area=opt('area','')
  // --area oldtown: only the pieces standing in the old town (oldtown-rules.js).
  const keep=area==='oldtown'?(x,z)=>inOldTown(x,z):()=>true
  const [source,name]=argv
  if(!source||!name)throw Error('usage: pack-i3s.mjs <layer url | @file of urls> <out name> [--level N|leaf] [--grid m] [--bbox lon0,lat0,lon1,lat1] [--area oldtown]')
  const urls=source.startsWith('@')?readFileSync(source.slice(1),'utf8').split('\n').map(s=>s.trim()).filter(Boolean):[source]
  const tiles=new Map(),count={before:0,after:0}
  for(const url of urls)await layer(url,{level,grid,box,keep},tiles,count)
  const index={},parts=[];let offset=0
  for(const [key,list] of tiles){
    const [i,j]=key.split(',').map(Number),buf=gzipSync(encodeTile(i*300,j*300,list))
    index[key]=[offset,buf.length];parts.push(buf);offset+=buf.length
  }
  writeFileSync('server/'+name+'.bin',Buffer.concat(parts))
  writeFileSync('server/'+name+'.json',JSON.stringify(index))
  console.log(tiles.size,'tiles,',count.before,'->',count.after,'vertices,',(offset/1e6).toFixed(1),'MB')
}
