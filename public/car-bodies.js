// B1484: a vehicle's body as a walker meets it, and the way out for one who ends up inside it (a car drove onto
// him, he was put down on one). Pure rules for rides.js (vehicleSolids) and movement.js, and the tests.
// B1527: and the top one stands on: roof, bonnet and boot of a car, the roof of a van or a bus, and being carried by it.
import {solid,inside} from './shapes.js'
import {hulls} from './thing-rules.js'
// The top of a body style along its length, metres over the ground it stands on, read off the models (parked-cars.js,
// vehicles-art.js, varbola-cars-art.js): [bonnet and boot, foot of the windscreen, roof from, roof to, foot of the rear
// window, a pickup's bed: half its width, from where to where, its floor]. Front at negative v (see toLocal); between the feet of the glass and the roof the top rises evenly.
const shapes={
  Car:[.99,-1.02,-.34,1.5,1.86], // B1819: the compact hatchback, its roof carried to the tailgate
  Saloon:[1,-.95,-.26,1.15,1.86], // B1904: saloon.glb
  Estate:[1.01,-.93,-.24,2.08,2.3], // B1904: estate.glb, upright at the back
  Wagon:[.96,-.93,-.25,1.9,2.2], // B1904: wagon.glb
  SUV:[1.24,-.98,-.26,1.98,2.36], // B1904: suv.glb
  Crossover:[1.02,-.93,-.1,1.7,2.22], // B1883: crossover.glb
  Sport:[.83,-1.15,-.12,.42,1.9], // B1884: sportcar.glb, the wedge
  Coupe:[.84,-.55,-.02,.62,1.72], // B1904: coupe.glb, one line from the roof to the tail
  Pemm:[1.0,-.83,-.12,1.08,1.8], // B1884: pemm.glb, laada.glb, aiksamm.glb
  Laada:[.95,-.8,-.4,1.02,1.42],
  Aiksamm:[.86,-1.02,-.14,1.38,1.42],
  Aukude:[.97,-.84,.02,1.75,2.4], // aukude.glb, toidujota.glb, tosla.glb
  Toidujota:[1.08,-.96,-.2,2,2.24],
  Tosla:[.94,-1.1,-.3,.95,2.2],
  Hiiluks:[1.17,-1.12,-.36,.74,.83,{x:.73,from:.885,to:2.4,floor:.88}], // hiiluks.glb: one stands in its open bed
  Fantoom:[1.1,-1,-.24,1.1,1.62], // fantoom.glb
  Van:[1.06,-2.2,-1.6,2.45,2.45]
}
// The footprint of the vehicle from the ground it stands on (y) up to its roof. null for a type without a hull.
// stand: wide enough to stand on (a car, not a scooter). A height other than the hull's (a bus) has a flat top.
export function body(x,y,z,type,a,high=hulls[type]?.high){
  const f=hulls[type]?.size
  if(!f)return null
  const b={...solid(x,z,f[0],f[1],y+high,a),base:y}
  if(f[0]>=1)b.stand=true
  if(high===hulls[type].high&&shapes[type])b.shape=shapes[type]
  return b
}
// The height of the top of a body at x,z: the roof, or the bonnet, the boot or the glass between them. Beyond its
// ends it is the height at the end.
export function top(b,x,z){
  const f=b.shape
  if(!f)return b.h
  const [belt,g0,r0,r1,g1,bed]=f,low=b.base+belt,v=Math.max(-b.d/2,Math.min(b.d/2,(z-b.z)*b.c+(x-b.x)*b.s))
  if(bed&&v>bed.from&&v<bed.to&&Math.abs((x-b.x)*b.c-(z-b.z)*b.s)<bed.x)return b.base+bed.floor
  if(v>=r0&&v<=r1)return b.h
  if(v<=g0||v>=g1)return low
  return v<r0?low+(b.h-low)*(v-g0)/(r0-g0):b.h-(b.h-low)*(v-r1)/(g1-r1)
}
// Whether a box is in the way of a body standing at height y: its roof above the knees and its floor below the head,
// so a car on a deck overhead or one far below does not count.
export const level=(b,y)=>b.h>y+.32&&!(b.base>y+1.9)
// The same at x,z: one standing on the bonnet is not in the way of the bonnet, only of the windscreen ahead.
export const over=(b,x,z,y)=>(b.stand?top(b,x,z):b.h)>y+.32&&!(b.base>y+1.9)
// Whether stepping from x0,z0 to x1,z1 at height y runs into the box. One already in it may still step away.
export function bumps(b,x0,z0,x1,z1,y,r=.32){
  return over(b,x1,z1,y)&&inside(b,x1,z1,r)&&(!inside(b,x0,z0,r)||Math.hypot(x1-b.x,z1-b.z)<Math.hypot(x0-b.x,z0-b.z))
}
// The highest top one can stand on under a walker of radius r at x,z with feet at y: within a step above them or
// anywhere below. {y,b} or null.
export function support(boxes,x,z,y,r=.3){
  let best=null
  for(const b of boxes){
    if(!b.stand||!inside(b,x,z,r))continue
    const t=top(b,x,z)
    if(t<=y+.32&&!(best&&best.y>=t))best={y:t,b}
  }
  return best
}
// Riding on a roof. Faster than slip m/s for hold seconds on end a vehicle loses its rider: he keeps his footing no
// longer, and the server takes no walker much faster (leap.mjs topSpeed 20). One fast frame (a hitch) does not count.
// A body that moved more than warp metres in one frame (and more than its speed explains) was put elsewhere.
export const ride={slip:15,hold:.3,warp:6}
// The pose a body is followed by from frame to frame.
export const pose=b=>({x:b.x,z:b.z,a:b.a,c:b.c,s:b.s,base:b.base})
// What a body that moved from pose was to b in dt seconds does to its rider: how 'carry', 'slip' or 'lost', and fast,
// the seconds it has been too fast on end (fast: that until now).
export function fare(was,b,dt,fast=0){
  const d=Math.hypot(b.x-was.x,b.z-was.z)
  if(d>Math.max(ride.warp,ride.slip*dt*2))return {how:'lost',fast}
  fast=d>ride.slip*Math.max(dt,.001)?fast+dt:0
  return {how:fast>ride.hold?'slip':'carry',fast}
}
// Where one at x,y,z on a body that moved from pose was to b goes with it, and how far he turns with it.
export function carried(was,b,x,y,z){
  const [u,v]=toLocal(was,x,z),q=toWorld(b,u,v),t=b.a-was.a
  return {x:q.x,y:y+b.base-was.base,z:q.z,turn:Math.atan2(Math.sin(t),Math.cos(t))}
}
// Local frame of a box: u across it, v along it (as inside() measures).
const toLocal=(b,x,z)=>{const dx=x-b.x,dz=z-b.z;return [dx*b.c-dz*b.s,dz*b.c+dx*b.s]}
const toWorld=(b,u,v)=>({x:b.x+u*b.c+v*b.s,z:b.z-u*b.s+v*b.c})
// Where a walker of radius r standing inside one of the boxes goes: straight out through the nearest side of the box
// he is in, else the nearest free spot on rings around him (up to 8 m). free(x,z) says whether walls allow the spot.
// null when he is in none of them, or nothing is free.
export function pushOut(x,z,y,boxes,free=()=>true,r=.32){
  const hold=boxes.filter(b=>over(b,x,z,y)&&inside(b,x,z,r-.02))
  if(!hold.length)return null
  const clear=q=>!boxes.some(b=>level(b,y)&&inside(b,q.x,q.z,r))&&free(q.x,q.z)
  const spots=[]
  for(const b of hold){
    const [u,v]=toLocal(b,x,z),eu=b.w/2+r+.05,ev=b.d/2+r+.05
    for(const [su,sv] of [[eu,v],[-eu,v],[u,ev],[u,-ev]])spots.push(toWorld(b,su,sv))
  }
  spots.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))
  const side=spots.find(clear)
  if(side)return side
  for(let d=.5;d<=8;d+=.5)for(let i=0;i<24;i++){
    const a=i*Math.PI/12,q={x:x+d*Math.sin(a),z:z+d*Math.cos(a)}
    if(clear(q))return q
  }
  return null
}
