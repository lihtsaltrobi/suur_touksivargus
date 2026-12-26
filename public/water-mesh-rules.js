// B1982: the water of a tile's lakes, ponds and rivers as plain vertex arrays (from sea.js), so that a tile worker lays it with
// the streets (street-job-rules.js); sea.js pondSteps() puts it up.
import {datum,terrain,deck,overWater,waterLevel,surfaceOf,fineGround,iced,freezes} from './streets.js'
import {coverSteps,cuts,rise,clearOf,shoulder} from './water-rules.js'
import {sheet,levelAt} from './water-level-rules.js'
import {carrier} from './grades.js'
import {late} from './build-steps.js'
import {normalsOf} from './vertex-normals-rules.js'
import {now} from './season.js'
import {DEPTH,encodeDepth} from './water-look-rules.js'

// B892: in winter Šnelli tiik is frozen, and the Anne canal in Tartu (B1785).
export const frozen=poly=>now.season==='winter'&&poly[0].every((v,i,ring)=>i%2||freezes(v,ring[i+1]))
// B1265: how deep the water of known level is, a texel every 3.125 m as the ground's own mesh.
function* depths(t){
  const N=DEPTH.size,step=300/(N-1),data=new Uint8Array(N*N)
  for(let j=0;j<N;j++){
    if(late())yield
    for(let i=0;i<N;i++){const x=t.x-150+i*step,z=t.z-150+j*step,level=waterLevel(t,x,z);if(level!==null)data[j*N+i]=encodeDepth(level-terrain(t,x,z))}
  }
  return data
}
// [{ice, position, normals, depth?}]: a mesh each.
export function* waterLaid(t){
  const out=yield* levelWater(t)
  const rest=t.grid&&t.lie?t.ponds.filter((_,k)=>!t.lie.known[k]):t.ponds||[],solid=rest.filter(frozen),open=rest.filter(p=>!solid.includes(p))
  for(const [polys,height,ice] of [[open,rise,false],[solid,.07,true]]){const mesh=yield* surface(t,polys,height,ice);if(mesh)out.push(mesh)}
  return out
}
// B1743: the water whose level is known, a sheet that lies level (a river's falls evenly along it) over every cell of the
// ground's mesh it reaches: the ground comes down through it, so the shore is where the two meet. One mesh for all of it.
function* levelWater(t){
  const lie=t.grid&&t.lie,out=[]
  if(!lie)return out
  const cell=300/16,box=[t.x-150,t.z-150,t.x+150,t.z+150],open=[],solid=[]
  // A road keeps its ground, over the water nearly everywhere: only where it lies as low as the water is that cut away.
  const drowned=(x,z)=>{const level=waterLevel(t,x,z);return level!==null&&terrain(t,x,z)<level+.05}
  const low=c=>c.some(([x,z],k)=>{
    const [u,v]=c[(k+1)%c.length],n=Math.ceil(Math.hypot(u-x,v-z)/3)||1
    for(let e=0;e<n;e++)if(drowned(x+(u-x)*e/n,z+(v-z)*e/n))return true
    return false
  })
  const cut=[]
  for(const c of cuts([...t.ways||[],...t.reach||[]],box,w=>!!(t.grades?.length&&carrier(t.grades,w)))){if(late())yield;if(low(c))cut.push(c)}
  cut.push(...bridgeCuts(t))
  yield
  for(const [b,level] of lie.levels.entries()){
    const rings=sheet(lie.wet,b,t.x,t.z)
    if(!rings.length)continue
    yield
    const [x0,z0]=rings[0],points=iced(x0+1,z0+1)?solid:open
    for(const [p,q,r] of yield* coverSteps(rings,box,cut,cell)){
      if(late())yield
      for(const [x,z] of [p,q,r])points.push(x,levelAt(level,t.x,t.z,x,z)-datum,z)
    }
  }
  if(open.length)out.push({...yield* laid(open,false),depth:yield* depths(t)})
  if(solid.length)out.push(yield* laid(solid,true))
  return out
}
// B1500: the water of the tile's own square, out of the roads over it, on the ground mesh's own grid (water-rules.js
// cover): the old ear-cut triangles split at their middles left cracks and slivers, and the seams overlapped.
function* surface(t,polys,height,ice){
  if(!polys.length)return null
  const box=[t.x-150,t.z-150,t.x+150,t.z+150],cell=fineGround(t)?300/96:300/48
  const skip=w=>!!(t.grades?.length&&carrier(t.grades,w))
  const cut=[...cuts([...t.ways||[],...t.reach||[]],box,skip),...bridgeCuts(t)]
  yield
  const nodes=new Map(),node=(i,j)=>{const k=i*1e6+j;let h=nodes.get(k);if(h===undefined)nodes.set(k,h=terrain(t,i*cell,j*cell)+height);return h}
  const points=[]
  for(const poly of polys)for(const [a,b,c,col,row,upper] of yield* coverSteps(poly,box,cut,cell)){
    if(late())yield
    for(const [x,z] of [a,b,c]){
      // Linear in the ground mesh's triangle, so pieces meet without a step and a crack between them.
      const u=x/cell-col,v=z/cell-row
      points.push(x,upper?node(col+1,row+1)*(u+v-1)+node(col+1,row)*(1-v)+node(col,row+1)*(1-u):node(col,row)*(1-u-v)+node(col+1,row)*u+node(col,row+1)*v,z)
    }
  }
  return points.length?yield* laid(points,ice):null
}
function* laid(points,ice){const position=Float32Array.from(points);return {ice,position,normals:yield* normalsOf(position,null)}}
// B1500: where an OSM bridge over water stays under clearance over it (by its ends, where the hump of overWater
// eases into the road), the water is cut under it like under a road, a metre at a time.
export function bridgeCuts(t){
  const out=[]
  for(const w of t.ways||[]){
    // B1606: a bridge on a measured deck over water (bridge-decks.json) too, by its ends where it eases into the bank.
    if(!w.bridge||!overWater(t,w).over&&!(t.grades?.length&&carrier(t.grades,w)?.water))continue
    const r=w.width/2+shoulder(w)
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l)
      if(l<.1)continue
      const ux=(bx-ax)/l,uz=(bz-az)/l
      for(let k=0;k<=n;k++){
        const s=l*k/n,x=ax+ux*s,z=az+uz*s
        if(Math.abs(x-t.x)>151+r||Math.abs(z-t.z)>151+r)continue // B1606: only what reaches the tile's own water
        if(deck(t,x,z,w)>=surfaceOf(t,x,z)+clearOf(w.width<4)-.05)continue
        const s0=Math.max(0,s-.6),s1=Math.min(l,s+.6),nx=-uz*r,nz=ux*r
        out.push([[ax+ux*s0+nx,az+uz*s0+nz],[ax+ux*s1+nx,az+uz*s1+nz],[ax+ux*s1-nx,az+uz*s1-nz],[ax+ux*s0-nx,az+uz*s0-nz]])
      }
    }
  }
  return out
}
