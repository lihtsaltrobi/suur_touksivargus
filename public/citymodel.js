// B1534: Tallinn city model bridge fittings, packed by tools/pack-bridges.mjs.
// Fetch only for surveyed spans. The visit owns the data and the tile owns the mesh.
import {T} from './art.js'
import {late,finish} from './build-steps.js'
import {onSetup,scene} from './game.js'
import {deck,overWater} from './streets.js'
import {ribbons,stations,railed} from './deck-ribbon.js'
import {bridges,carrier} from './grades.js'
import {abutmentShift} from './piers.js'
import {pier} from './props-rules.js'
import {support} from './bridge-support.js'
import {decodeTile,fitSpan,matchSpan,spans,wanted} from './i3s-rules.js'

const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.84,side:T.DoubleSide})
const linear=Uint8Array.from({length:256},(_,c)=>Math.round(255*new T.Color(c/255,0,0).convertSRGBToLinear().r))

// B1534: let precompile.current see the existing material before the first
// tile replaces its parapets. No bridge data, draw call or shadow pass here.
onSetup(()=>{
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(0),3))
  geo.setAttribute('color',new T.BufferAttribute(new Uint8Array(0),4,true))
  const mesh=new T.Mesh(geo,material)
  mesh.visible=false
  mesh.receiveShadow=true
  scene.add(mesh)
})

export async function request(t,i,j,quality){
  const key=i+','+j,{signal}=t.controller
  if(!wanted(key,quality))return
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

function corners(q,fit,from,to,pos,col,v){
  const p=q.positions
  for(let j=from;j<to;j+=3){
    fit(q.cx+p[j],q.base+p[j+1],q.cz+p[j+2],pos,v*3+j)
    for(let c=0;c<3;c++)col[v*4+j/3*4+c]=linear[q.colors[j+c]]
  }
}
function turns(index,idx,i,v){for(const n of index)idx[i++]=v+n}
// B1534: build in the same pass as the fallback shapes, never attach a late mesh
// to an abandoned group. Only replace details when the whole fit succeeds.
export const attach=(t,quality)=>finish(attaching(t,quality))
export function* attaching(t,quality){ // B1982: a piece a step
  if(!t.fittings||!t.grid||!wanted(t.fittings.key,quality))return
  const {pieces,key}=t.fittings,replace=new Set(),fits=[],under=new Map(),piers=[]
  let vc=0,ic=0
  for(const [k,q] of pieces.entries()){
    if(late())yield
    const span=spans[key][k]
    vc+=q.positions.length/3;ic+=q.index.length
    if(span[5]==='pier'){
      const fit=support(t,span,under)
      if(!fit)return
      fits.push(fit);piers.push(fit.solid)
      continue
    }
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
    if(span[5]){
      const fit=ribbonFit(t,span,replace)
      if(!fit)return
      fits.push(fit)
      continue
    }
    const w=matchSpan(t.ways,span)
    if(!w)return
    if(carrier(t.grades||[],w))return
    const fit=fitSpan(span,(x,z)=>deck(t,x,z,w))
    if(!fit)return
    replace.add(w);fits.push(fit)
  }
  const pos=new Float32Array(vc*3),col=new Uint8Array(vc*4).fill(255),idx=vc>65535?new Uint32Array(ic):new Uint16Array(ic)
  let v=0,i=0
  for(const [k,q] of pieces.entries()){
    const p=q.positions
    for(let j=0;j<p.length;j+=900){if(late())yield;corners(q,fits[k],j,Math.min(p.length,j+900),pos,col,v)}
    if(late())yield
    turns(q.index,idx,i,v);i+=q.index.length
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
  for(const o of piers)(t.railings??=[]).push(...pier(...o)) // B2275
  return replace
}

// B1534: packed cuts use the same station numbers as roadDecks and waterBridges.
// Check the mouths of paths and ramps again before replacing either railing.
function ribbonFit(t,[x,z,u,v,width,id,first,flags,step],replace){
  const r=ribbons(t).find(({line,g,way})=>(g?.id||'way')===id&&(g||way).width===width&&
    line[0][0]===x&&line[0][1]===z&&line.at(-1)[0]===u&&line.at(-1)[1]===v)
  if(!r||r.way&&(overWater(t,r.way).lift?1.5:4)!==step)return
  const at=stations(t,r,step),last=first+flags.length
  for(let i=first;i<last;i++){
    const a=at[i],b=at[i+1],bits=parseInt(flags[i-first],16)
    if(!a||!b||!Number.isFinite(a.y+b.y))return
    for(let k=0;k<2;k++)if(bits&(1<<k)){
      if(!railed(a,b,k,true))return
      replace.add(a.sides[k])
    }
    if(bits&4)replace.add(a)
    if(bits&8)replace.add(a.sides)
  }
  const centre=(at[first].s+at[last].s)/2
  return (along,y,across,out,j)=>{
    const s=centre+along
    let i=first,n=last
    while(n-i>1){const m=(n+i)>>1;if(at[m].s<=s)i=m;else n=m}
    const a=at[i],b=at[i+1],f=Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s)))
    const k=across<0?1:0,sign=k?-1:1,beam=y<-.2
    const A=a.sides[k],B=b.sides[k],d=across-sign*width/2
    const p=beam?across*A.e*2/width:sign*A.e+d,q=beam?across*B.e*2/width:sign*B.e+d
    out[j]=(a.x+a.nx*p)*(1-f)+(b.x+b.nx*q)*f
    out[j+1]=(beam?a.y:A.y)*(1-f)+(beam?b.y:B.y)*f+y
    out[j+2]=(a.z+a.nz*p)*(1-f)+(b.z+b.nz*q)*f
  }
}
