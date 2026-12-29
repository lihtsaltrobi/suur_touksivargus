import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {E,N} from '../public/projection.js'

// B1030. Send only the edges that a horizontal ray from this tile can meet.
// Rings share the even-odd test, so lakes and enclaves need no special case.
const rows=new Map()
// B2225: Telliskivi is no part of Tallinn on the map, but people call it one: the creative city between Telliskivi and Reisijate streets, Kupee
// street and the railway, and the old factory yards across Telliskivi street. World metres, on the corners of its neighbours' outlines where they
// meet. Last, so that its name goes over Kalamaja's and Pelgulinn's (areas.js labelsAt).
const telliskivi=[-263,-241,-240,-217,-160,-212,-147,-220,-20,-237,-13,-209,12,-150,1,-139,-63,-70,-90,-47,-381,142,-421,172,-396,115,-380,42,-370,-34,-377,-120,-396,-196,-372,-268,-316,-275,-263,-241]
const mapped=JSON.parse(gunzipSync(readFileSync(new URL('./areas.json.gz',import.meta.url))))
mapped.push([['','','','Telliskivi asum'],[telliskivi.map((v,k)=>k%2?Math.round(N)-v:v+Math.round(E))]])
for(const [names,rings] of mapped){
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
// B1740: the outlines of the areas that pass(names), thinned to eps metres, as flat rings [x,z,…] (the big map's districts).
export function outlines(pass,eps=12){
  const out=[]
  for(const area of new Set([...rows.values()].flat()))if(pass(area.names))for(const ring of area.rings){
    const n=ring.length/2,keep=new Uint8Array(n),todo=[[0,n>>1],[n>>1,n-1]]
    keep[0]=keep[n>>1]=keep[n-1]=1
    while(todo.length){
      const [a,b]=todo.pop(),x=ring[a*2],z=ring[a*2+1],u=ring[b*2]-x,v=ring[b*2+1]-z,l=Math.hypot(u,v)||1
      let far=eps,at=-1
      for(let i=a+1;i<b;i++){const d=Math.abs((ring[i*2]-x)*v-(ring[i*2+1]-z)*u)/l;if(d>far){far=d;at=i}}
      if(at>0){keep[at]=1;todo.push([a,at],[at,b])}
    }
    const flat=[];for(let i=0;i<n;i++)if(keep[i])flat.push(ring[i*2],ring[i*2+1])
    if(flat.length>=8)out.push([area.names,flat])
  }
  return out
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
}// B2102: whether a point is in an area, and the settlement it is in: [county, name], a town's districts as the town.
const within=({rings},x,z)=>{
  let odd=false
  for(const r of rings)for(let k=0;k<r.length-2;k+=2){
    const b=r[k+1],d=r[k+3]
    if((b>z)!==(d>z)&&x<r[k]+(z-b)*(r[k+2]-r[k])/(d-b))odd=!odd
  }
  return odd
}
export function settlement(x,z){
  for(const a of rows.get(Math.round(z/300))||[])if(a.names.length<4&&x>=a.left&&x<=a.right&&within(a,x,z))return a.names.slice(0,2)
  return null
}
