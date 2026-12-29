// B2102: which street of which settlement a place in the world is on, for the explorer (explorer.mjs) and for the list
// of what counts (tools/pack-explorer.mjs): both ask here, so whatever is on the list can be found by going there.
import {createHash} from 'node:crypto'

export const REACH=9 // metres from the edge of the street that still are on it: the pavement and a stop
// Names that are no street's own: a road's two ends, a slip road's direction, a motorway junction.
export const named=w=>!!w.name&&w.width>=3&&!/ — | - |suund\)|liiklussõlm|^\d+$/.test(w.name)
export function streetOf(ways,x,z){
  let best=Infinity,name=''
  for(const w of ways){
    if(!named(w))continue
    const r=w.width/2+REACH
    for(let k=1;k<w.line.length;k++){
      const [a,b]=w.line[k-1],dx=w.line[k][0]-a,dz=w.line[k][1]-b
      if(Math.min(a,a+dx)-r>x||Math.max(a,a+dx)+r<x||Math.min(b,b+dz)-r>z||Math.max(b,b+dz)+r<z)continue
      const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(x-a-dx*f,z-b-dz*f)-w.width/2
      if(d<REACH&&d<best){best=d;name=w.name}
    }
  }
  return name
}
// A street's number for good: from its name and settlement, so a new map with other streets leaves the found ones as they are.
export const idOf=(county,town,name)=>parseInt(createHash('sha1').update(county+'|'+town+'|'+name).digest('hex').slice(0,12),16)
