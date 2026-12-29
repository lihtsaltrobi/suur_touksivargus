// B1407: the waiting hall of Tallinna bussijaam, after the station's own floor plan (Karl's picture): one long
// hall along the glass to the platforms, the street door at its end with the ticket machines and the ticket
// office (Kassa) by it, rows of orange seats in the middle, the kiosk on the inner wall, the WC, the café behind
// a glass screen at the far end, and doors out to the bays. Pure rules, so node tests can import them.
// Room frame: x along the platform wall (x = s - l/2, s along busstation-rules platform), -z out to the platforms.
import {bays,front,platform,along} from './busstation-rules.js'
import {arrivals} from './transit.js'
import {operator,isCoach} from './coach-rules.js'
import {cityTime} from './clock.js'

export const hall={x0:-24,x1:26,z0:-6.5,z1:6.5,h:4.6}
const mid=platform.l/2
// Room x,z to world, and the room's facing a to a world facing (a=0 looks to -z, out to the platforms).
export const toWorld=(x,z)=>{const [u,v]=along(platform,x+mid,hall.z0-z);return {x:u,z:v}}
export const out=a=>Math.atan2(-platform.nx,-platform.nz)+a
// The street door in the end wall by the entrance; in the city, the main door on Odra (busstation.js entrance()).
export const street={x:hall.x0,z:0,w:3,inside:{x:hall.x0+1.6,z:0,a:-Math.PI/2},
  at:(()=>{const [x,z]=along(front,front.l-9,1.6);return {x,z}})(),
  leave:(()=>{const [x,z]=along(front,front.l-9,4.4);return {x,z,a:Math.atan2(-front.nx,-front.nz)}})()}
// Doors in the platform glass, between the orange benches outside (s 6, 17, 28) and clear of the board (s 23).
// Each says which bays are nearest to it.
export const gates=[3,12,33].map(s=>{
  const x=s-mid,[ax,az]=along(platform,s,1),[lx,lz]=along(platform,s,2.6)
  const near=bays.filter(b=>b.n>=4&&b.n<=9).map(b=>({n:b.n,d:Math.abs((b.x-platform.x)*platform.dx+(b.z-platform.z)*platform.dz-s)}))
    .sort((a,b)=>a.d-b.d).slice(0,2).map(b=>b.n).sort((a,b)=>a-b)
  return {s,x,z:hall.z0,w:2.2,bays:near,inside:{x,z:hall.z0+1.5,a:Math.PI},at:{x:ax,z:az},
    leave:{x:lx,z:lz,a:Math.atan2(-platform.nx,-platform.nz)}}
})
// Where a coach's bay is, to step out right by it (Kassa: "go to the bay").
export function bayStop(n){
  const b=bays.find(q=>q.n===n);if(!b)return null
  return {x:b.x-b.dx*2.6,z:b.z-b.dz*2.6,a:Math.atan2(-b.dx,-b.dz)}
}
// Furniture as boxes in room coordinates (x,z the middle, w along x, d along z, h tall). The art draws on them
// and they are the walls the player bumps into.
export const furniture=[
  // Three ticket machines by the door, the Kassa counter with two windows.
  ...[-20.6,-19.4,-18.2].map(x=>({kind:'machine',x,z:5.9,w:.9,d:.7,h:1.8})),
  {kind:'kassa',x:-13.5,z:5.5,w:6,d:1.2,h:1.1},
  // The kiosk counter on the inner wall, its shelves behind.
  {kind:'kiosk',x:2,z:5.3,w:6,d:1.2,h:1.05},
  // Two double rows of orange seats facing the platforms, broken for walking through.
  ...[-2.6,0].flatMap(z=>[[-11,-5],[-3,3],[5,11]].map(([a,b])=>({kind:'seats',x:(a+b)/2,z,w:b-a,d:1.3,h:.5}))),
  // The café: a glass screen with an opening, its counter on the end wall, four tables.
  {kind:'screen',x:15.6,z:-4.2,w:.12,d:4.6,h:2.4},{kind:'screen',x:15.6,z:4.6,w:.12,d:3.8,h:2.4},
  {kind:'cafe',x:24.7,z:0,w:1.2,d:6,h:1.1},
  ...[[18.6,-4.2],[22,-4.2],[18.6,4.4],[22,4.4]].map(([x,z])=>({kind:'table',x,z,w:1.9,d:1.6,h:.75}))
]
// What E does where: stand within r of the spot.
export const spots=[
  {kind:'kassa',x:-13.5,z:4.2,r:2.4},{kind:'machine',x:-19.4,z:5,r:1.6},{kind:'kiosk',x:2,z:4.05,r:2.4},
  {kind:'cafe',x:23.4,z:0,r:2.2},{kind:'wc',x:8.6,z:5.4,r:1.3},{kind:'board',x:-5.5,z:3.6,r:2.6}
]
export const wc={x:8.6,z:hall.z1,w:1.1}
export const board={x:-5.5,y:3.25,z:hall.z1-.06,w:6.4,h:2.4}
export const spotAt=(x,z)=>spots.find(s=>Math.hypot(x-s.x,z-s.z)<s.r)||null
// Walking into a door from inside: the street door, or a platform gate.
export function doorAt(x,z){
  if(x<hall.x0+.75&&Math.abs(z-street.z)<street.w/2)return street
  if(z<hall.z0+.75)return gates.find(g=>Math.abs(x-g.x)<g.w/2)||null
  return null
}
// Free floor for a body of radius r: inside the walls and off the furniture.
export function free(x,z,r=.32){
  if(x<hall.x0+.2+r||x>hall.x1-.2-r||z<hall.z0+.15+r||z>hall.z1-.2-r)return false
  return !furniture.some(f=>Math.abs(x-f.x)<f.w/2+r&&Math.abs(z-f.z)<f.d/2+r)
}
// The departures board: the next coaches out of Tallinn from the shared timetable (the same one the coaches
// drive by), soonest first, on the city's clock (B2261), with the made-up operator and its bay.
export const fromTallinn=r=>isCoach(r)&&r.names?.[0]==='Tallinna bussijaam'
export function departures(routes,now,n=9){
  const out=[]
  for(const r of routes||[])if(fromTallinn(r))for(const a of arrivals(r,0,now,n)){
    const o=operator(r)
    out.push({id:a.id,ref:r.ref,leaves:a.leaves,time:cityTime(a.leaves),to:r.to,company:o.company,bay:o.bay,fare:r.fare||0,
      // A coach standing at its bay boards now; one due within ten minutes is coming.
      status:a.at<=now?'PARDALE':a.leaves-now<600?'VARSTI':''})
  }
  return out.sort((a,b)=>a.leaves-b.leaves||a.bay-b.bay).slice(0,n)
}
