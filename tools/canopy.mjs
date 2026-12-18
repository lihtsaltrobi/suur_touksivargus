// B1549: pure helpers for tools/fetch-canopy.mjs. The Land Board's normalised surface model (nDSM, 5 m cells: what
// stands above the bare ground) says where a town's trees really are and how tall its houses are.
// grid: {w,h,at(c,r)} in metres above ground, column c east and row r south; x0,z0 the world x,z of cell 0,0's middle.
import {within} from '../public/busstation-rules.js'
import {corners} from '../public/storeys.js'

export const CELL=5
// How far x,z lies from an outline's edges (inside or out).
function gap(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(a+dx*t-x,b+dz*t-z))
  }
  return best
}
// The trees over the canopy: the tallest cell first, then every cell at least `min` m up that stands `spacing` m from
// all trees so far, so a crown is a tree and a wooded park is filled, not dotted. Off every house and `clear` metres
// from its walls. A cell no neighbour tops sits at its 3×3 cells' height-weighted middle (the crown's middle), the
// others a little off the 5 m grid. Its size is grove.js's (a tree of size s stands about 6·s m tall).
export function crowns(grid,x0,z0,houses,{min=4,max=30,clear=2.5,spacing=6.5}={}){
  const boxes=houses.map(line=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);return [Math.min(...xs)-clear,Math.min(...zs)-clear,Math.max(...xs)+clear,Math.max(...zs)+clear,line]})
  const cells=[]
  for(let r=0;r<grid.h;r++)for(let c=0;c<grid.w;c++){const v=grid.at(c,r);if(v>=min&&v<=max)cells.push([v,c,r])}
  cells.sort((a,b)=>b[0]-a[0]||a[2]-b[2]||a[1]-b[1])
  const out=[],near=new Map(),key=(x,z)=>Math.floor(x/spacing)+','+Math.floor(z/spacing)
  for(const [v,c,r] of cells){
    let sx=0,sz=0,sw=v-min/2,top=true
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){
      const C=c+dc,R=r+dr
      if(!dr&&!dc||C<0||R<0||C>=grid.w||R>=grid.h)continue
      const u=grid.at(C,R)
      if(u>v)top=false
      const wt=Math.max(0,u-min/2);sx+=dc*wt;sz+=dr*wt;sw+=wt
    }
    const j=((c*7919+r*104729)%1000)/1000-.5
    const x=x0+c*CELL+(top?sx/sw*CELL:j*2),z=z0+r*CELL+(top?sz/sw*CELL:((j*7.3)%1)*2)
    const [a,b]=key(x,z).split(',').map(Number)
    let free=true
    for(let i=a-1;i<=a+1&&free;i++)for(let k=b-1;k<=b+1&&free;k++)for(const [u,w] of near.get(i+','+k)||[])if(Math.hypot(u-x,w-z)<spacing){free=false;break}
    if(!free)continue
    if(boxes.some(([p,q,u,w,line])=>x>p&&x<u&&z>q&&z<w&&(within(line,x,z)||gap(line,x,z)<clear)))continue
    const t=[Math.round(x*10)/10,Math.round(z*10)/10,Math.round(Math.min(3,Math.max(.6,v/6))*100)/100]
    out.push(t);const k=a+','+b;if(!near.has(k))near.set(k,[]);near.get(k).push(t)
  }
  return out
}
// A house's height from the cells whose middle falls inside it: the 80th percentile, so a gable's ridge and a
// chimney count less than the roof. null where too few cells fall inside or nothing stands there any more.
export function roofHeight(grid,x0,z0,line,{cells=4,least=2.5}={}){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),hs=[]
  const c0=Math.max(0,Math.ceil((Math.min(...xs)-x0)/CELL)),c1=Math.min(grid.w-1,Math.floor((Math.max(...xs)-x0)/CELL))
  const r0=Math.max(0,Math.ceil((Math.min(...zs)-z0)/CELL)),r1=Math.min(grid.h-1,Math.floor((Math.max(...zs)-z0)/CELL))
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)if(within(line,x0+c*CELL,z0+r*CELL))hs.push(grid.at(c,r))
  if(hs.length<cells)return null
  hs.sort((a,b)=>a-b)
  const h=hs[Math.floor(.8*(hs.length-1))]
  return h>=least?Math.round(h*10)/10:null
}
// The fixes server/geo.mjs applies (fixHeights): [x,z,h] by the block's corner mean, where the measured height
// differs from the archive's by more than `by` metres.
export function heightFixes(grid,x0,z0,blocks,by=2){
  const out=[]
  for(const b of blocks){
    const h=roofHeight(grid,x0,z0,b.line)
    if(h===null||Math.abs(h-b.h)<=by)continue
    const [x,z]=corners(b.line);out.push([Math.round(x*10)/10,Math.round(z*10)/10,h])
  }
  return out
}
