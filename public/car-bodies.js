// B1484: a vehicle's body as a walker meets it, and the way out for one who ends up inside it (a car drove onto
// him, he was put down on one). Pure rules for rides.js (vehicleSolids) and movement.js, and the tests.
import {solid,inside} from './shapes.js'
import {hulls} from './thing-rules.js'
// The footprint of the vehicle from the ground it stands on (y) up to its roof. null for a type without a hull.
export function body(x,y,z,type,a,high=hulls[type]?.high){
  const f=hulls[type]?.size
  return f?{...solid(x,z,f[0],f[1],y+high,a),base:y}:null
}
// Whether a box is in the way of a body standing at height y: its roof above the knees and its floor below the head,
// so a car on a deck overhead or one far below does not count.
export const level=(b,y)=>b.h>y+.32&&!(b.base>y+1.9)
// Whether stepping from x0,z0 to x1,z1 at height y runs into the box. One already in it may still step away.
export function bumps(b,x0,z0,x1,z1,y,r=.32){
  return level(b,y)&&inside(b,x1,z1,r)&&(!inside(b,x0,z0,r)||Math.hypot(x1-b.x,z1-b.z)<Math.hypot(x0-b.x,z0-b.z))
}
// Local frame of a box: u across it, v along it (as inside() measures).
const toLocal=(b,x,z)=>{const dx=x-b.x,dz=z-b.z;return [dx*b.c-dz*b.s,dz*b.c+dx*b.s]}
const toWorld=(b,u,v)=>({x:b.x+u*b.c+v*b.s,z:b.z-u*b.s+v*b.c})
// Where a walker of radius r standing inside one of the boxes goes: straight out through the nearest side of the box
// he is in, else the nearest free spot on rings around him (up to 8 m). free(x,z) says whether walls allow the spot.
// null when he is in none of them, or nothing is free.
export function pushOut(x,z,y,boxes,free=()=>true,r=.32){
  const hold=boxes.filter(b=>level(b,y)&&inside(b,x,z,r-.02))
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
