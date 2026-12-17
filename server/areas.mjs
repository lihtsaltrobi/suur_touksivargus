import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {E,N} from '../public/projection.js'

// B1030. Send only the edges that a horizontal ray from this tile can meet.
// Rings share the even-odd test, so lakes and enclaves need no special case.
const rows=new Map()
for(const [names,rings] of JSON.parse(gunzipSync(readFileSync(new URL('./areas.json.gz',import.meta.url))))){
  let left=Infinity,right=-Infinity,north=Infinity,south=-Infinity
  for(const ring of rings)for(let k=0;k<ring.length;k+=2){
    const x=ring[k]-=Math.round(E),z=ring[k+1]=Math.round(N)-ring[k+1]
    left=Math.min(x,left);right=Math.max(x,right);north=Math.min(z,north);south=Math.max(z,south)
  }
  const area={names,rings,left,right}
  for(let j=Math.round(north/300);j<=Math.round(south/300);j++){
    if(!rows.has(j))rows.set(j,[])
    rows.get(j).push(area)
  }
}
export function areasAt(i,j){
  const x=i*300,z=j*300,areas=[]
  for(const {names,rings,left,right} of rows.get(j)||[]){
    if(right<x-150||left>x+150)continue
    const edges=[]
    for(const ring of rings)for(let k=0;k<ring.length-2;k+=2){
      const a=ring[k],b=ring[k+1],c=ring[k+2],d=ring[k+3]
      if(b!==d&&Math.max(a,c)>=x-150&&Math.max(b,d)>z-150&&Math.min(b,d)<z+150)edges.push(a,b,c,d)
    }
    if(edges.length)areas.push([names,edges])
  }
  return areas
}