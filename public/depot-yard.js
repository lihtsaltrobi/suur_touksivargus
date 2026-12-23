// B1790: the ground where the emergency vehicles stand (depot-rules.js), laid with the tile: clear of trees, benches and
// parked cars, and paved with a way out to the street where the map shows no car park. car-parks.js calls it.
import {sizes,DRIVE,toMap} from './depot-rules.js'

// The paved pieces of a home's yard: the row with a metre round it, and the way from its middle to the street.
export function padOf({kind,bays,out}){
  const [W,L]=sizes[kind],a=bays[0].a,m={x:bays.reduce((s,b)=>s+b.x,0)/bays.length,z:bays.reduce((s,b)=>s+b.z,0)/bays.length}
  const wide=Math.hypot(bays.at(-1).x-bays[0].x,bays.at(-1).z-bays[0].z)/2+W/2+.6,rect=[[-wide,-L/2-.6],[wide,-L/2-.6],[wide,L/2+.8],[-wide,L/2+.8]].map(([u,v])=>toMap(m.x,m.z,a,u,v))
  const [x,z]=toMap(m.x,m.z,a,0,L/2+.5),d=Math.hypot(out[0]-x,out[1]-z)||1,nx=-(out[1]-z)/d*DRIVE/2,nz=(out[0]-x)/d*DRIVE/2
  const way=[[x+nx,z+nz],[out[0]+nx,out[1]+nz],[out[0]-nx,out[1]-nz],[x-nx,z-nz]]
  return [rect,way].map(r=>[...r,r[0]])
}
// The circles nothing else stands in.
export function keepOf({kind,bays,out}){
  const L=sizes[kind][1],list=[]
  for(const b of bays)for(const v of [-L/4,L/4])list.push([...toMap(b.x,b.z,b.a,0,v),L/4+1.3])
  const mid=bays[bays.length>>1],[x,z]=toMap(mid.x,mid.z,mid.a,0,L/2),n=Math.ceil(Math.hypot(out[0]-x,out[1]-z)/2.5)
  for(let k=1;k<n;k++)list.push([x+(out[0]-x)*k/n,z+(out[1]-z)*k/n,2.2])
  return list
}
export function layDepots(t){
  for(const h of t.depots||[]){
    if(h.pad)for(const ring of padOf(h))t.lots.push({ring})
    t.keep.push(...keepOf(h))
  }
}
