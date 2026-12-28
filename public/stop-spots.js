// Where the pole of a mapped bus or tram stop stands: beside the nearest street, facing it (buses.js draws it). B2009:
// and never in a house. A small house the map draws round a shelter is that shelter, so it is not built twice (city.js).
import {inside,distance} from './shapes.js'
import {toWorld} from './props-rules.js'
import {covers as onLandmark} from './landmark-rules.js'

// The spot by the kerb, {x, z, a, dir}: dir the street's nearest point; without a street the mapped point itself.
export function stopSpot(t,[sx,sz]){
  // B1454: a stop mapped inside a landmark (Taksopark in Kristiine keskus) looks up to 70 m for a street
  // whose pavement, on either side, is clear of the mall and its car parks.
  const walled=!!t.marks?.length&&onLandmark(t.marks,sx,sz),near=[]
  for(const w of t.ways){
    if(w.width<4)continue
    const {line}=w
    let best=walled?70:24,dir=null
    for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,len=Math.hypot(dx,dz)
      if(len<.5)continue
      const f=Math.max(0,Math.min(1,((sx-a)*dx+(sz-b)*dz)/len/len)),px=a+dx*f,pz=b+dz*f,d=Math.hypot(sx-px,sz-pz)
      if(d<best){best=d;dir={dx:dx/len,dz:dz/len,px,pz,width:w.width,d}}
    }
    if(dir)near.push(dir)
  }
  near.sort((p,q)=>p.d-q.d)
  for(const dir of walled?near:near.slice(0,1)){
    // Away from the road centre, at least to the kerb plus a metre.
    let nx=-dir.dz,nz=dir.dx
    if((sx-dir.px)*nx+(sz-dir.pz)*nz<0){nx=-nx;nz=-nz}
    const out=walled?dir.width/2+1.3:Math.max(dir.d,dir.width/2+1.3)
    const clear=(u,v)=>!walled||!onLandmark(t.marks,dir.px+u*out,dir.pz+v*out)
    if(!clear(nx,nz)){nx=-nx;nz=-nz}
    if(!clear(nx,nz))continue
    return {x:dir.px+nx*out,z:dir.pz+nz*out,a:Math.atan2(-nx,-nz),dir,nx,nz}
  }
  return {x:sx,z:sz,a:0}
}
const deep=.3 // metres in a house before a thing that stood there must move
const housed=(t,x,z,r=0)=>t.solids.some(b=>b.line&&inside(b,x,z,r)&&(r||distance(b.line,x,z)>deep))
// The pole, and the back and the middle of the shelter (buses.js), all clear of the houses.
export const pole=[[0,.2]],glass=[[0,-1.82],[-1.55,-1.82],[1.55,-1.82],[0,-1.1]]
const clear=(t,q,points,r,barred)=>points.every(([u,v])=>{const p=toWorld(q.x,q.z,q.a,u,v);return !housed(t,p.x,p.z,r)&&!barred?.(p.x,p.z)})
// The spot out of the houses: as it is, else nearer the kerb or some metres along it, else with no shelter, else null.
// barred(x, z): where nothing may stand besides (B2139: a track, track-way.js).
export function clearStop(t,q,shelter,barred=null){
  const all=shelter?[...pole,...glass]:pole
  if(clear(t,q,all,0,barred))return {...q,shelter}
  const {dir}=q
  if(dir)for(const points of shelter?[all,pole]:[pole])for(const on of [0,3,-3,6,-6,9,-9,12,-12]){
    const out=dir.width/2+1.3,p={...q,x:dir.px+dir.dx*on+q.nx*out,z:dir.pz+dir.dz*on+q.nz*out}
    if(!clear(t,p,points,.3,barred)||t.ways.some(w=>w.width>=4&&distance(w.line,p.x,p.z,w.width/2+1)<w.width/2+.5))continue
    return {...p,shelter:shelter&&points===all}
  }
  return clear(t,q,pole,0,barred)?{...q,shelter:false}:null
}
// Whether a mapped block is the shelter of one of the tile's stops.
const spots=new WeakMap(),SHED=40 // m²
export function ownShelter(t,{line}){
  if(!t.stops?.length)return false
  const area=Math.abs(line.reduce((s,p,k)=>k?s+line[k-1][0]*p[1]-p[0]*line[k-1][1]:0,0))/2
  if(area>SHED)return false
  if(!spots.has(t.stops))spots.set(t.stops,t.stops.filter(s=>s[4]).map(s=>stopSpot(t,s)))
  const b={line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity}
  return spots.get(t.stops).some(q=>[...pole,...glass].some(([u,v])=>{const p=toWorld(q.x,q.z,q.a,u,v);return inside(b,p.x,p.z,0)}))
}
