// B2009: which mapped multi-storey car parks stand open: the ground floor is a floor of cars between posts, open on all
// sides, and only the storeys over it are walls. Pure rules, so the tile that draws the house (parking-house.js, city.js)
// and the tile next to it, whose rows of cars run in under it (next-door.js), come to the same answer.
import {within} from './roadway.js'

// clear: the least headroom on the ground floor; slab: what is over it; area: a smaller one is a garage with a door;
// most: a taller house is flats or offices with a car park in them, as one of several steps is (step); post: thickness, every: metres between them.
export const OPEN={clear:2.3,slab:.35,area:400,most:26,least:3,post:.45,every:6}
const area=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0))/2
export const storeysOf=(h,levels)=>{
  if(levels>1&&h/levels>2.2)return levels
  const n=Math.max(1,Math.round(h/3));return n>1&&h/n<OPEN.clear+OPEN.slab?n-1:n
}
// The mapped car park in the house, [x, z, storeys], or undefined: t with x, z and parking.h as the server sends it.
export const deckIn=(t,line)=>{for(const [dx,dz,levels] of t.parking?.h||[])if(within(line,t.x+dx/10,t.z+dz/10))return [t.x+dx/10,t.z+dz/10,levels]}
// {storeys, storey, clear} of the open house a block becomes, or null where it stays a solid one.
export function openHouse(t,{line,h,holes,step}){
  if(!t.parking?.h?.length||step||h<OPEN.least||h>OPEN.most||holes?.length||area(line)<OPEN.area)return null
  const deck=deckIn(t,line);if(!deck)return null
  const storeys=storeysOf(h,deck[2]),storey=h/storeys,clear=storey-OPEN.slab
  return clear>=OPEN.clear?{storeys,storey,clear}:null
}
// The posts along the walls, [x, z, angle]: at the corners and every few metres between them.
export function postsOf(line){
  const out=[]
  for(let k=1;k<line.length;k++){
    const [a,c]=line[k-1],[u,v]=line[k],len=Math.hypot(u-a,v-c);if(len<.4)continue
    const n=Math.max(1,Math.round(len/OPEN.every)),angle=-Math.atan2(v-c,u-a)
    for(let i=0;i<n;i++){const x=a+(u-a)*i/n,z=c+(v-c)*i/n;if(!out.some(q=>Math.hypot(q[0]-x,q[1]-z)<1.5))out.push([x,z,angle])}
  }
  return out
}
export const box=line=>{let [a,b,c,d]=[Infinity,-Infinity,Infinity,-Infinity];for(const [x,z] of line){if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z}return {minX:a,maxX:b,minZ:c,maxZ:d}}
// The solids of an open car park on the ground at y: the storeys over the cars (base) and the posts they stand on.
export function openSolids(line,y,h,open,more={}){
  return [{line,kind:'',base:y+open.clear,h:y+h,parkHouse:true,...box(line),...more},
    ...postsOf(line).map(([x,z,a])=>({x,z,w:OPEN.post,d:.6,h:y+open.clear,a,c:Math.cos(a),s:Math.sin(a),...more}))]
}
