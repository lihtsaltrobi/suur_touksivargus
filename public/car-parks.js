// B959, B1443: the car parks of a tile. The asphalt and the lines are laid with the streets (streets.js lot());
// the cars are light shapes that become real beside the player (parked-cars.js, parked-real.js).
// B1538: kerbstones round them, and a kerbed strip with a low hedge between rows that stand nose to nose.
import {outlines,rowsOf,places,parkedBeside,islanding,hedges,rimming,strip,rankOf,colorsOf} from './car-parks-rules.js'
import {exoticPlace} from './car-mix-rules.js' // B1884
import {placing,leaning,park} from './parked-cars.js'
import {useAt} from './parked-hours-rules.js'
import {settle} from './parked-hours.js'
import {covers as onLandmark} from './landmark-rules.js'
import {kept} from './clearings.js'
import {onTrack} from './track-way.js' // B2139
import {onYard} from './fuel-yard-rules.js'
import {covered} from './balta.js'
import {waterbed} from './sea.js'
import {inside,nearer,anyAt} from './shapes.js'
import {within} from './roadway.js'
import {parkingHouses} from './parking-house.js'
import {layDepots} from './depot-yard.js' // B1790
import {terrain} from './streets.js'
import {slab} from './props-rules.js'
import {bushLooks} from './repeat-rules.js'
import {places as kerbPlaces,kerbCars} from './kerb-parking-rules.js'
import {rings} from './parking.js'
import {edges} from './road-joins.js'
import {late} from './build-steps.js'
import {carPark,stripes,grounds} from './office-rules.js' // B1758
import {spot,along} from './venues.js'
import {solidsBy,waysBy} from './squares-rules.js'

const middle=r=>[r.reduce((s,p)=>s+p[0],0)/r.length,r.reduce((s,p)=>s+p[1],0)/r.length]
const granite=0xa8a7a2,mulch=0x4f4132,leaves=0x3b7031
// Built after the houses and before the streets, so that trees and lamps keep off the places.
export function* carParks(t){
  const floors=yield* parkingHouses(t)
  if(late())yield
  const built=(x,z)=>Math.hypot(x,z)<40&&grounds(...along(x,z))||kept(t,x,z)&&!onLandmark(t.marks||[],x,z)
  t.lots=[];t.lotTrees=[]
  // B2009: in an open car park a car stands under the storeys (parkHouse), clear of the posts.
  const walled=(x,z,r)=>solidsBy(t.solids,x,z).some(b=>!b.parkHouse&&inside(b,x,z,r))
  // A feature with a yard of its own there has laid its ground already.
  const ways=[...t.ways,...t.reach||[]],rings=[],found=outlines(t.parking,t.x,t.z)
  for(const ring of found){if(late())yield;if(!built(...middle(ring)))rings.push(ring)}
  if(late())yield
  for(const ring of rings)t.lots.push({ring})
  // B2009: the floor of an open car park, also the part of one that reaches in from the next tile: each lays its own half.
  for(const b of t.solids)if(b.beyond&&b.parkHouse)floors.push(b.line)
  for(const ring of floors){if(late())yield;if(!rings.some(r=>within([...r,r[0]],...middle(ring))))t.lots.push({ring:ring.slice(0,-1)})}
  if(late())yield
  layDepots(t) // B1790
  // B1758: the asphalt and the lines under the columns of Toompuiestee 35; its cars are the tile's rides (office-lot.js).
  if(!t.x&&!t.z){
    const at=q=>{const {x,z}=spot(q);return [x,z]}
    t.lots.push({ring:carPark.map(at)},{lines:stripes.map(at),nose:at([1,0])})
  }
  yield
  const all=rowsOf(t.parking,t.x,t.z);if(late())yield
  const {rows,strips}=yield* islanding(all),list=[],clear=[]
  for(const r of rows){
    yield
    const ps=places(r),mid=ps[r.n>>1],use=useAt(t.addresses,mid.x,mid.z);let any=false,prev=null
    for(const q of ps){
      if(late())yield
      const before=prev;prev=null
      if(onYard(t.yards,q.x,q.z)||kept(t,q.x,q.z)||built(q.x,q.z)||covered(q.x,q.z,2)||waterbed(t,q.x,q.z)||[-2.2,0,2.2].some(k=>onTrack(t,q.x+r.nose[0]*k,q.z+r.nose[1]*k,1.2)))continue
      any=true;clear.push([q.x,q.z,2.2])
      // B1287: not the same body and paint as the car in the bay before. B1538: the car of the place as it was
      // before its row stepped back for a hedge, so the same cars stand there.
      const home=r.back?{...q,x:q.x+r.nose[0]*r.back,z:q.z+r.nose[1]*r.back}:q
      const car=parkedBeside(home,before);if(!car||walled(q.x,q.z,1.7)||t.rides.some(v=>Math.hypot(v.x-q.x,v.z-q.z)<4))continue
      if(r.back){car.x-=r.nose[0]*r.back;car.z-=r.nose[1]*r.back}
      car.use=use;car.rank=rankOf(home.x,home.z) // B1693
      car.y=t.height(car.x,car.z)+.09;list.push(prev=car)
    }
    if(any)t.lots.push({row:r})
  }
  // Where a path, a street, a house or a feature's ground lies there is no strip and no kerb. Asked before the places
  // keep the verges off themselves (t.keep), which kept() also reads.
  const open=(x,z,r=.6)=>!built(x,z)&&!covered(x,z,.5)&&!waterbed(t,x,z)&&!anyAt(solidsBy(t.solids,x,z),x,z,.3)&&
    !waysBy(ways,x,z).some(w=>nearer(w.line,x,z,w.width/2+r))
  for(const s of strips){yield;const blocks=island(t,s,open);if(blocks.length)t.lots.push({blocks})}
  for(const ring of rings){
    yield
    const blocks=[]
    for(const k of yield* rimming(ring,ways,rings.filter(o=>o!==ring))){
      if(late())yield
      if(open(k.x,k.z,0))blocks.push([k.x,k.z,terrain(t,k.x,k.z)-.04,.14,.2,k.len+.02,k.a,granite,.8])
    }
    if(blocks.length)t.lots.push({blocks})
  }
  yield
  // B964: and cars along the kerbs of the town's side streets, in the body styles the tile draws already.
  const kinds=new Set(list.map(q=>q.type)),rare=exoticPlace(t.x,t.z,list)
  // B1884: now and then one of the exotics on one of the places, at most one to nine tiles.
  if(rare){const own=colorsOf(rare.type);Object.assign(list[rare.k],{type:rare.type,color:own[rare.h%own.length]})}
  list.push(...yield* kerbside(t,built,kinds,clear))
  t.keep.push(...clear)
  yield
  settle(t,list)
  yield* leaning(list,(x,z)=>t.height(x,z))
  yield
  const placed=yield* placing(t.g,list)
  yield
  park(t,placed)
}
// A tile without a car park draws its kerb's cars in two styles, two meshes.
const plain=['Car','Estate']
// B964: the tile's cars at the kerb (kerb-parking-rules.js): along streets with houses close by, clear of the houses,
// the features' ground and the cars already there; each keeps the verges' trees and lamps off its place (clear).
function* kerbside(t,built,present,clear){
  const others=[...t.ways,...t.reach||[]],loops=rings(t.ways),box=[t.x-150,t.z-150,t.x+150,t.z+150]
  const houses=t.solids.filter(b=>b.line&&!b.beyond)
  const front=(x,z,nx,nz)=>anyAt(solidsBy(houses,x+nx*9,z+nz*9),x+nx*9,z+nz*9,9)
  // B1964: nor right before a door by a narrow pavement.
  const doors=t.kits?.entrances||[]
  const free=(x,z)=>!onYard(t.yards,x,z)&&!onTrack(t,x,z,1.2)&&!built(x,z)&&!covered(x,z,2)&&!waterbed(t,x,z)&&!anyAt(solidsBy(t.solids,x,z),x,z,1.2)&&!t.rides.some(v=>Math.hypot(v.x-x,v.z-z)<5)&&!doors.some(d=>{const u=x-d.x,v=z-d.z;return u*d.nx+v*d.nz<1.4&&Math.abs(u*d.nz-v*d.nx)<2.9&&u*d.nx+v*d.nz>-3})
  // B1618: a car half on the pavement only where the street has one on that side (road-joins.js edges).
  const pavement=(way,s,side)=>(edges(way,s)&(side>0?4:8))!==0
  const spots=[],about={others,loops,crossings:t.crossings||[],stops:t.stops||[],trams:t.trams||[],front,free,pavement}
  for(const way of t.ways){if(late())yield;spots.push(...kerbPlaces(way,box,about))}
  const cars=kerbCars(spots,present.size?[...present]:plain)
  cars.forEach((car,i)=>{const q=spots[i];if(q.half)Object.assign(car,{half:true,nx:q.nx,nz:q.nz})})
  for(const car of cars){
    if(late())yield
    // B1618: one side up on the kerb: halfway between the heights under its two sides (standing() rolls it).
    car.y=(car.half?(t.height(car.x+car.nx*.8,car.z+car.nz*.8)+t.height(car.x-car.nx*.8,car.z-car.nz*.8))/2:t.height(car.x,car.z))+.09
    for(const f of [-1.3,1.3])clear.push([car.x-Math.sin(car.a)*f,car.z-Math.cos(car.a)*f,1.1,'car'])
  }
  return cars
}
// B1538: the blocks of one strip ([x,z,foot,across,up,along,angle,colour,taper], streets.js block()): kerbstones round
// it, mulch inside a wide one, and a hedge of about 0.7 m with gaps to walk through, its top lumpy with low-poly
// bushes; now and then a tree in it (verges.js). Pieces of at most two places follow the ground. The blocks are laid
// with the surface of the tile, so a car park costs no draw more.
function island(t,s,open){
  const {kerb,high}=strip,[ux,uz]=s.along,[nx,nz]=s.nose,turn=Math.atan2(ux,uz),out=[]
  const at=(d,v=0)=>[s.x+ux*d+nx*v,s.z+uz*d+nz*v],floor=(x,z)=>terrain(t,x,z)+.045
  const block=(d,v,foot,w,h,l,color,taper)=>{const [x,z]=at(d,v);out.push([x,z,floor(x,z)+foot,w,h,l,turn,color,taper])}
  const n=Math.max(1,Math.ceil(s.len/2.6)),each=s.len/n,free=Array.from({length:n},(_,k)=>[.1,.5,.9].every(f=>open(...at((k+f)*each))))
  for(let k=0;k<n;){
    if(!free[k]){k++;continue}
    let e=k;while(e<n&&free[e])e++
    run(k*each,(e-k)*each);k=e
  }
  return out
  function run(from,len){
    if(len<2)return
    const m=Math.ceil(len/5.2),piece=len/m
    for(let i=0;i<m;i++){
      const d=from+(i+.5)*piece
      for(const v of [-1,1])block(d,v*(s.w-kerb)/2,-.06,kerb,.2,piece+.01,granite,.8)
      if(s.w>1.2)block(d,0,-.02,s.w-2*kerb,.12,piece,mulch,1)
    }
    for(const d of [from+kerb/2,from+len-kerb/2])block(d,0,-.06,s.w-.02,.2,kerb,granite,.8)
    const wide=Math.min(1.1,s.w-2*kerb-.02)
    hedges(len).forEach(([a,b],k)=>{
      const parts=Math.ceil((b-a)/5.2),l=(b-a)/parts
      for(let i=0;i<parts;i++)block(from+a+(i+.5)*l,0,.06,wide,high-.3,l,leaves,.9)
      const lumps=Math.max(1,Math.round((b-a)/1.1)),size=(b-a)/lumps
      for(let i=0;i<lumps;i++)block(from+a+(i+.5)*size,0,high-.34,wide*1.08,.34,size*1.04,bushLooks[(k+i)%bushLooks.length][0],.45)
      const [x,z]=at(from+(a+b)/2),top=Math.max(...[a,b].map(d=>floor(...at(from+d))))
      t.props.push(slab(x,z,wide,b-a,top+high,turn))
      if(k%3===1&&len>12)t.lotTrees.push([x,z])
    })
  }
}
