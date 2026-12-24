// B1534: Tallinn city model bridge fittings, packed by tools/pack-bridges.mjs.
// Fetch only for surveyed spans. The visit owns the data and the tile owns the mesh.
import {T} from './art.js'
import {deck} from './streets.js'
import {bridges,carrier} from './grades.js'
import {abutmentShift} from './piers.js'
import {decodeTile,fitSpan,matchSpan,spans,wanted} from './i3s-rules.js'

const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.84,side:T.DoubleSide})
const linear=Uint8Array.from({length:256},(_,c)=>Math.round(255*new T.Color(c/255,0,0).convertSRGBToLinear().r))
const preview=typeof location!=='undefined'&&new URLSearchParams(location.search).has('i3sPreview')

export async function request(t,i,j,quality){
  const key=i+','+j,{signal}=t.controller
  if(!wanted(key,quality,preview))return
  try{
    const r=await fetch('/citymodel/'+i+'/'+j,{signal})
    if(!r.ok)return
    const pieces=decodeTile(await r.arrayBuffer())
    if(signal.aborted||pieces.length!==spans[key].length)return
    t.fittings={pieces,key}
    if(t.ready)t.dirty=true
  }catch(e){
    if(!signal.aborted)console.warn('citymodel',e.message)
  }
}

// B1534: build in the same pass as the fallback shapes, never attach a late mesh
// to an abandoned group. Only replace details when the whole fit succeeds.
export function attach(t,quality){
  if(!t.fittings||!t.grid||!wanted(t.fittings.key,quality,preview))return
  const {pieces,key}=t.fittings,replace=new Set(),fits=[]
  let vc=0,ic=0
  for(const [k,q] of pieces.entries()){
    const span=spans[key][k]
    vc+=q.positions.length/3;ic+=q.index.length
    if(span[5]==='rail'){
      // B1534: match the actual bed including both lane clearance extensions.
      const [x,z,u,v,width,,e0,e1,beams]=span
      const b=bridges(t.grades||[]).find(b=>b.from[0]===x&&b.from[1]===z&&b.to[0]===u&&b.to[1]===v&&b.width===width)
      if(!b||!Number.isFinite(b.y))return
      const [a,c]=abutmentShift(t,b)
      if(a!==e0||c!==e1)return
      const l=Math.hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l
      fits.push(fitSpan([x-dx*a,z-dz*a,u+dx*c,v+dz*c],()=>b.y))
      replace.add(b.from)
      if(beams)replace.add(b.to)
      continue
    }
    const w=matchSpan(t.ways,span)
    if(!w)return
    const g=carrier(t.grades||[],w)
    if(key==='22,-1'?g?.id!=='laagna-varraku-bridge':g)return
    const fit=fitSpan(span,(x,z)=>deck(t,x,z,w))
    if(!fit)return
    replace.add(g||w);fits.push(fit)
  }
  const pos=new Float32Array(vc*3),col=new Uint8Array(vc*4).fill(255),idx=vc>65535?new Uint32Array(ic):new Uint16Array(ic)
  let v=0,i=0
  for(const [k,q] of pieces.entries()){
    const p=q.positions
    for(let j=0;j<p.length;j+=3){
      fits[k](q.cx+p[j],q.base+p[j+1],q.cz+p[j+2],pos,v*3+j)
      for(let c=0;c<3;c++)col[v*4+j/3*4+c]=linear[q.colors[j+c]]
    }
    for(const n of q.index)idx[i++]=v+n
    v+=p.length/3
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('color',new T.BufferAttribute(col,4,true)) // bytes in fours: see litter.js
  geo.setIndex(new T.BufferAttribute(idx,1))
  const mesh=new T.Mesh(geo,material)
  mesh.castShadow=mesh.receiveShadow=mesh.userData.tileGeometry=true
  mesh.name='Linnamudel'
  t.g.add(mesh)
  return replace
}
