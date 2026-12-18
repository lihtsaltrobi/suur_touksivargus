// B1273 (rob #20029): the Turbo 62 bays stand where Tallinn's car workshops are, not by the office: each by a car
// service building from OpenStreetMap (shop=car_repair, © OpenStreetMap contributors, ODbL 1.0), with no real name
// shown. On Laki (Kadaka), across the service road from a tyre and car service building; in Kopli by Kopliranna, at
// the end of the lane by a workshop; and by Liimi in Kristiine (Lilleküla). A bay is a drive-through arch over a
// painted pad on open ground near the workshop: its long side (dir) runs on from the road, so a car drives straight in.
export const bays=[
  {name:'Laki',x:-3123,z:2645,dir:[.91,.42],near:{x:-3146,z:2632}},
  {name:'Kopli',x:-3261.5,z:-1747.5,dir:[.8,.6],near:{x:-3284,z:-1755}},
  {name:'Kristiine',x:-2429,z:1789,dir:[.89,.45],near:{x:-2417,z:1789}}
].map(b=>{const l=Math.hypot(...b.dir),A=[b.dir[0]/l,b.dir[1]/l];return {...b,A,a:Math.atan2(A[0],A[1])}})
// The pad (w across, d along), the arch's height and its two posts across from each other at the middle.
export const pad={w:5.8,d:7,h:3.8,post:2.7}
// How near the middle of a bay a stopped car has to be to buy the turbo.
export const reach=5
export const label=b=>'Turbo 62 · '+b.name
export function nearest(x,z){
  let bay=null,d=Infinity
  for(const b of bays){const e=Math.hypot(b.x-x,b.z-z);if(e<d){d=e;bay=b}}
  return {bay,d}
}
// The bay a car at (x,z) stands in, else null.
export const at=(x,z,r=reach)=>{const n=nearest(x,z);return n.d<r?n.bay:null}
// The tile (300 m squares) that builds a bay.
export const owns=(t,b)=>Math.round(b.x/300)*300===t.x&&Math.round(b.z/300)*300===t.z
// A point of the bay's own frame in the world: u across, v along from the road (the frame group(…, b.a) turns).
export const world=(b,u,v)=>({x:b.x+u*b.A[1]+v*b.A[0],z:b.z-u*b.A[0]+v*b.A[1]})
