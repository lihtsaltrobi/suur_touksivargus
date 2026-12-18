// B1609: Lapitalu's farmyard, so it looks like an Estonian farm and not a schoolyard. The big mapped building north of
// the plots is a real one: a comb of long one-storey wings (Maa-amet LoD2: 9.3 m to the top, eaves at 4 m, 5800 m²),
// an old kolhoos cowshed complex. The general city look stacked it into a three-storey brick block with rows of big
// windows; here it keeps its plan but gets the farm building type (housing-rules.js farmbuilding): silicate brick,
// a few small high windows, one storey under a low roof. In the yard itself (made up, like the farm): a wooden
// dwelling house with upright boards, a steep gable roof and a small glass veranda, an ait (granary shed) beside it and
// a plain two-rail wooden fence round the whole farmyard with gates. The red laut is the animals' barn of B1562
// (farm-animals-rules.js barn), not drawn again. Pure rules, so node tests check the layout.
// Local frame as farm-rules.js: x east, z south, metres from the farm's middle.
import {middle,local,bedAt,postAt,signAt,glass,sets,beds} from './farm-rules.js'
import {paddock,barn,stall,stallSpot} from './farm-animals-rules.js'
import {park,yard,meadow} from './farm-machines-rules.js'

// ---- The map building: a big building (≥ 400 m²) that comes within 50 m of the middle is a farm building. The
// houses round the farm (the nearest dwelling, 220 m², 53 m east) keep their own look.
export const reach=50,big=400
const area=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)
// Metres from (x,z) to the nearest wall of a ring; 0 inside it.
export function gap(line,x,z){
  let best=Infinity,inside=false
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],dx=c-a,dz=d-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
    if((b>z)!==(d>z)&&x<a+(z-b)*dx/(d-b))inside=!inside
  }
  return inside?0:best
}
// b: a tile block {line (world, closed ring), h, eaves?}.
export const farmBuilding=b=>!!b?.line?.length&&area(b.line)>=big&&gap(b.line,middle.x,middle.z)<=reach
// Its farm look: eaves at 3–4.5 m (4 m where the map gives none), the top at most 6 m over them.
export function restyle(b){
  const eaves=b.eaves>0?Math.min(4.5,Math.max(3,b.eaves)):4
  return {...b,style:'farmbuilding',eaves,h:Math.min(b.h,eaves+6)}
}
export const restyled=blocks=>blocks.map(b=>farmBuilding(b)?restyle(b):b)

// ---- The yard. The dwelling house west of the plots, its long side and veranda facing the yard (east); the ait
// north of it. wall: the wall height over the plinth; the roofs are 45°, ridge along the longer side.
export const dwelling={x0:-30,x1:-23,z0:-10,z1:0,plinth:.4,wall:2.9,color:0xd9b45a,trim:0xf3efe4,roof:0x4f5a55,
  veranda:{x0:-23,x1:-21,z0:-6.8,z1:-3.2,wall:2.2},steps:{x:-20.6,z:-5,w:.8,d:1.6}}
export const ait={x0:-29,x1:-24,z0:-18.5,z1:-14.5,plinth:.3,wall:2.3,color:0x8a7f70,roof:0x6b5f52,door:{x:-26.5,w:1.2,h:1.8}}
// What stands on the ground, in the local frame, with the veranda's steps.
export const houses=[
  {name:'Elumaja',x0:dwelling.x0,x1:dwelling.veranda.x1,z0:dwelling.z0,z1:dwelling.z1},
  {name:'Ait',x0:ait.x0,x1:ait.x1,z0:ait.z0,z1:ait.z1},
]
export const stepsBox={x0:dwelling.steps.x-dwelling.steps.w/2,x1:dwelling.steps.x+dwelling.steps.w/2,z0:dwelling.steps.z-dwelling.steps.d/2,z1:dwelling.steps.z+dwelling.steps.d/2}
// The solid plans (world, closed rings) for the tile's collisions: the dwelling with its veranda, the ait.
export function solids(){
  return houses.map(({x0,x1,z0,z1})=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]].map(([u,v])=>[middle.x+u,middle.z+v]))
}

// ---- The fence round the farmyard: corners in order, gates as metres along an edge from its first corner. North
// of the plots it runs a few metres south of the mapped farm track; south it stays well off Sepamäe tee.
export const fence={corners:[[-34,-19],[-4,-24],[38,-25],[38,18],[-34,18]],post:2.5,rails:[.45,.9],h:1.15,
  gates:[
    {edge:0,from:20,to:28.5,name:'to the track and the old cowshed'},
    {edge:3,from:10,to:26,name:'the tractor gate to Sepamäe tee'},
    {edge:3,from:54,to:64,name:'the gate by the house and Loomaturg'},
  ]}
const edgeOf=k=>[fence.corners[k],fence.corners[(k+1)%fence.corners.length]]
export const edgeLength=k=>{const [a,b]=edgeOf(k);return Math.hypot(b[0]-a[0],b[1]-a[1])}
// The runs of fence between the gates: [ax,az,bx,bz] in the local frame.
export function runs(){
  const out=[]
  for(let k=0;k<fence.corners.length;k++){
    const [a,b]=edgeOf(k),len=edgeLength(k),at=s=>[a[0]+(b[0]-a[0])*s/len,a[1]+(b[1]-a[1])*s/len]
    const cuts=fence.gates.filter(g=>g.edge===k).sort((p,q)=>p.from-q.from)
    let s=0
    for(const g of cuts){if(g.from>s)out.push([...at(s),...at(g.from)]);s=g.to}
    if(s<len)out.push([...at(s),...at(len)])
  }
  return out
}
// The posts of one run, about every fence.post metres, both ends included.
export function posts([ax,az,bx,bz]){
  const len=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(len/fence.post))
  return Array.from({length:n+1},(_,i)=>[ax+(bx-ax)*i/n,az+(bz-az)*i/n])
}

// ---- What the yard must leave free, in the local frame: the beds and their posts, the glasshouse with its doors,
// the name board, the paddock, the barn, Loomaturg and where its buyer stands, the tractor and the implements, the
// meadow, the headland north of the beds where the tractor turns, and the lane between the posts and the paddock.
export function keepOut(){
  const out=[]
  for(let i=0;i<sets;i++)for(let k=0;k<beds;k++){const b=bedAt(i,k);out.push({what:'bed',x0:b.x-b.w/2,x1:b.x+b.w/2,z0:b.z-b.d/2,z1:b.z+b.d/2})}
  for(let i=0;i<sets;i++){const q=postAt(i);out.push({what:'post',x0:q.x-1.2,x1:q.x+1.2,z0:q.z-1.2,z1:q.z+1.2})}
  out.push({what:'glasshouse',x0:glass.x0-1.5,x1:glass.x1+1.5,z0:glass.z0,z1:glass.z1})
  out.push({what:'sign',x0:signAt.x-1.4,x1:signAt.x+1.4,z0:signAt.z-.3,z1:signAt.z+1.5})
  out.push({what:'paddock',...paddock},{what:'barn',x0:barn.x0,x1:barn.x1,z0:barn.z0,z1:barn.z1})
  out.push({what:'Loomaturg',x0:stall.x-stall.d/2,x1:stallSpot.x+.8,z0:stall.z-stall.w/2,z1:stall.z+stall.w/2})
  out.push({what:'tractor',x0:park.x-1.5,x1:park.x+1.5,z0:park.z-3,z1:park.z+3})
  for(const [k,q] of Object.entries(yard))out.push({what:k,x0:q.x-1.5,x1:q.x+1.5,z0:q.z-3,z1:q.z+3})
  out.push({what:'meadow',...meadow})
  out.push({what:'headland',x0:-17,x1:17,z0:-13,z1:-3})
  out.push({what:'lane',x0:-17,x1:17,z0:4,z1:7})
  return out
}
// The mapped ways next to the farm (belt.bin, tile 22,47), in the local frame: [half width, line].
export const ways={
  track:[2,[[61,-88],[64,-74],[58,-63],[36,-46],[2,-30],[-25,-24],[-32,-27],[-39,-37],[-48,-63]]],
  'Sepamäe tee':[3.5,[[-72,31],[-63,37],[-55,38],[-38,34],[-18,34],[26,40],[94,46]]],
}
export const wayGap=(line,x,z)=>{
  let best=Infinity
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],dx=c-a,dz=d-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
  }
  return best
}
// Trees and benches stay off the yard's buildings: [x, z, r] in the world (clearings.js).
export const clear=()=>{const [x,z]=[-26.5,-9.25];return [middle.x+x,middle.z+z,11.5]}
export {middle,local}
