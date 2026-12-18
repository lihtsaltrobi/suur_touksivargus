// B1612: Tartu raudteejaam (Vaksali 6), the wooden station house of 1876, restored in 2011, on its OpenStreetMap
// outline (building=train_station, © OpenStreetMap contributors, ODbL 1.0, 2026-12-17, as tools/pack-stations.mjs
// packed it into server/stations.json.gz). It used to be missing: the rail stop "Tartu" lies 4 m off its platform-side
// wall, and city.js drops every generic block within 9 m of a stop ('jaam on peal'), so the house gave way to the
// platform and left an empty square. Now it is drawn by hand (tartu-jaam.js) and the generic blocks give way to it.
//
// Pure geometry, so node tests can import it. The house's own frame: u along the long side (south-west to north-east),
// v across it, -v towards Vaksali street and the square, +v towards the platform and the tracks. As a group turned by
// frame.a, local x is u and local z is v.
import {within} from './busstation-rules.js'

export const outline=[[116694.2,115641.5],[116682.8,115652],[116681.3,115653.4],[116679.4,115651.5],[116678.8,115652.1],[116676.2,115649.3],
  [116676.9,115648.7],[116674.8,115646.6],[116675.5,115646],[116665.9,115635.5],[116665.2,115636.2],[116663.2,115633.8],[116662.6,115634.3],
  [116660.1,115631.4],[116660.5,115631],[116658.6,115628.7],[116659.1,115628.1],[116649,115617.1],[116648.5,115617.6],[116646.7,115615.7],
  [116646.3,115616],[116644.3,115613.7],[116644.9,115613.2],[116642.4,115610.5],[116643.2,115609.8],[116643.8,115609.3],[116654.8,115599.1],
  [116656.5,115600.8],[116657.1,115600.1],[116660.1,115603.4],[116659.3,115604],[116661.8,115606.9],[116659.3,115609],[116668.9,115619.2],
  [116672.5,115616],[116678.5,115622.6],[116674.7,115626.3],[116684.8,115637.3],[116687.7,115634.6],[116689.4,115636.7],[116690.1,115636.2],
  [116692.9,115639.1],[116692.4,115639.5],[116694.2,115641.5]]

// The frame: the walls' mean direction (each edge weighs by its length, directions taken modulo half a turn) and the
// corners' mean as the origin.
const ring=outline.slice(0,-1)
const turn=(()=>{
  let c=0,s=0
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],l=Math.hypot(u-x,v-z),a=2*Math.atan2(v-z,u-x)
    c+=l*Math.cos(a);s+=l*Math.sin(a)
  }
  return Math.atan2(s,c)/2
})()
export const U=[Math.cos(turn),Math.sin(turn)],V=[-U[1],U[0]]
export const origin=[ring.reduce((s,p)=>s+p[0],0)/ring.length,ring.reduce((s,p)=>s+p[1],0)/ring.length]
export const frame={x:origin[0],z:origin[1],a:Math.atan2(-U[1],U[0])}
export const world=(u,v)=>[origin[0]+u*U[0]+v*V[0],origin[1]+u*U[1]+v*V[1]]
export const local=(x,z)=>{const dx=x-origin[0],dz=z-origin[1];return [dx*U[0]+dz*U[1],dx*V[0]+dz*V[1]]}

// The house as OSM draws it: two end pavilions standing out to the square, the long one-storey wings between them and
// the two-storey middle part standing out most to the square (the entrance) and a little to the platform. Heights after
// the photos and the 12 m of the mapped block: tall steep roofs, the pavilions' and the middle's gables to the square.
// ridge: 'u' runs along the house, 'v' across it (gables to the square and the platform).
export const parts=[
  {id:'west',u0:-28.4,u1:-18,v0:-10.6,v1:7.2,eaves:4.8,rise:5,ridge:'v'},
  {id:'wingW',u0:-18,u1:-4.05,v0:-6.6,v1:6.5,eaves:4.2,rise:4,ridge:'u'},
  {id:'centre',u0:-4.05,u1:4.95,v0:-11.6,v1:7.6,eaves:8.4,rise:4.2,ridge:'v',storeys:2},
  {id:'wingE',u0:4.95,u1:20,v0:-6.6,v1:6.5,eaves:4.2,rise:4,ridge:'u'},
  {id:'east',u0:20,u1:29.5,v0:-10.6,v1:7.3,eaves:4.8,rise:5,ridge:'v'}
]
export const partOf=id=>parts.find(p=>p.id===id)
// The waiting room: the ground floor of the middle part inside walls `thick` metres, `h` to its ceiling.
export const thick=.25
const C=partOf('centre')
export const hall={u0:C.u0+thick,u1:C.u1-thick,v0:C.v0+thick,v1:C.v1-thick,h:4.2}
// The doors: in the middle of the entrance front to the square and opposite it to the platform, the way straight through.
// strip: how far out in front of the door the floor eases from the street up to the room (the platform door's ends
// before the platform's edge).
export const doors=[
  {id:'square',u:.45,v:C.v0,n:-1,w:1.8,h:2.7,strip:1.2},
  {id:'platform',u:.45,v:C.v1,n:1,w:1.8,h:2.7,strip:.8}
]
// The way through, kept clear of furniture.
export const aisle={u0:doors[0].u-1,u1:doors[0].u+1}
// The canopy on posts along the platform side, from the walls out over the back of the platform.
export const canopy={u0:-27.9,u1:29,v0:6.4,v1:10.6,y:3.75,fall:.3,postV:8.1}
// Every 5.4 m, none in front of the platform door.
export const posts=(()=>{
  const out=[]
  for(let u=canopy.u0+.6;u<canopy.u1-.3;u+=5.4)if(!doors.some(d=>d.n>0&&Math.abs(u-d.u)<d.w/2+.9))out.push([+u.toFixed(2),canopy.postV])
  return out
})()

// The rooms's walls as rectangles {u,v,w,d} (middle and size, w along u): the outer walls of the middle part, with
// an opening for each door.
export function hallWalls(){
  const out=[],t=thick
  const along=(v,gaps)=>{
    let a=C.u0
    for(const d of gaps.sort((p,q)=>p.u-q.u)){out.push({u:(a+d.u-d.w/2)/2,v,w:d.u-d.w/2-a,d:t});a=d.u+d.w/2}
    out.push({u:(a+C.u1)/2,v,w:C.u1-a,d:t})
  }
  along(C.v0+t/2,doors.filter(d=>d.n<0));along(C.v1-t/2,doors.filter(d=>d.n>0))
  for(const u of [C.u0+t/2,C.u1-t/2])out.push({u,v:(C.v0+C.v1)/2,w:t,d:C.v1-C.v0})
  return out.filter(r=>r.w>.01)
}

// The furniture of the waiting room. Benches are the city's own (1.9 m long, 0.62 deep, seat towards `face` on u);
// the rest are boxes standing on the floor against a wall. board stands on the wall above the floor.
export const furniture=[
  {kind:'ticket',u0:hall.u0,u1:hall.u0+.65,v0:-8.3,v1:-5.7,top:1.1},
  {kind:'board',u0:hall.u1-.12,u1:hall.u1,v0:-8.2,v1:-5,y0:1.5,top:3.2,high:true},
  {kind:'cafe',u0:hall.u1-.7,u1:hall.u1,v0:1.4,v1:5.6,top:1.05},
  {kind:'table',u0:2.25,u1:2.95,v0:3.15,v1:3.85,top:1.05},
  ...[-3.2,-1,1.2,3.4].map(v=>({kind:'bench',u:-2.9,v,face:1})),
  ...[-3.2,-1].map(v=>({kind:'bench',u:2.5,v,face:-1}))
]
// Where a piece of furniture stands on the floor, as {u0,u1,v0,v1}.
export function footprint(f){
  if(f.kind==='bench')return {u0:f.u-.31,u1:f.u+.31,v0:f.v-.95,v1:f.v+.95}
  return {u0:f.u0,u1:f.u1,v0:f.v0,v1:f.v1}
}
// Where u,v is: 'room' inside the waiting room, 'door' on the strip in front of a door, else ''.
export function zone(u,v){
  if(u>hall.u0&&u<hall.u1&&v>hall.v0&&v<hall.v1)return 'room'
  return doorAt(u,v)?'door':''
}
// The door whose strip (or opening) u,v stands on, and how far out (0 at the room, 1 at the strip's outer end).
export function doorAt(u,v){
  for(const d of doors){
    const out=(v-d.v)*d.n
    if(Math.abs(u-d.u)<d.w/2&&out>-thick&&out<d.strip)return {d,k:Math.max(0,out/d.strip)}
  }
  return null
}
// The floor under u,v: the room's own level y0 inside, easing to the street's at the outer end of a door's strip.
// street(u,v) is the ground there. Undefined elsewhere (the city's own ground).
export function floorAt(u,v,y0,street){
  if(zone(u,v)==='room')return y0
  const at=doorAt(u,v)
  if(!at)return
  const {d,k}=at
  return y0+(street(u,d.v+d.n*d.strip)-y0)*k
}
// How far in for the light of the rooms (view.js): 1 in the room, easing to 0 at the strip's end.
export function depthAt(u,v){
  if(zone(u,v)==='room')return 1
  const at=doorAt(u,v)
  return at?1-at.k:0
}
// The parts as rings in game metres, for the walls one bumps into.
export const rings=parts.filter(p=>p.id!=='centre').map(p=>({id:p.id,line:[[p.u0,p.v0],[p.u1,p.v0],[p.u1,p.v1],[p.u0,p.v1],[p.u0,p.v0]].map(([u,v])=>world(u,v))}))
// A generic house (OSM, Overpass, LoD2 or a stand-in) whose middle falls on the station house gives way to it.
export function replaced(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  if(Math.abs(x-origin[0])>80||Math.abs(z-origin[1])>80)return false // most callers are far away
  if(within(outline,x,z))return true
  const [u,v]=local(x,z)
  return parts.some(p=>u>p.u0-1&&u<p.u1+1&&v>p.v0-1&&v<p.v1+1)
}
// The tile that draws it: the one holding its middle.
export const owner=[Math.round(origin[0]/300)*300,Math.round(origin[1]/300)*300]
// Kept clear of the tiles' own trees, benches and lamps (city.js): circles along the house and the canopy.
export const clears=[-24,-16,-8,0,8,16,24].map(u=>[...world(u,-1),10])
