// B1403: Puhvet 24h (locally Kati putka), the round-the-clock roadside café at Vaimõisa by the Tallinn–Pärnu road
// E67, on its OpenStreetMap outline (way 236876192 "Pajuksi", building=retail, hipped roof; the café is node
// 1807523900 amenity=fast_food "Puhvet 24h", opening_hours=24/7; the yard shelter is way 743090302;
// © OpenStreetMap contributors, ODbL 1.0, 2026-12-17). Pure geometry, so node tests can import it; puhvet-art.js
// builds the house, the yard and the room.
import {project} from './projection.js'
import {within} from './busstation-rules.js'

export const outline=[[58.991846,24.466835],[58.991863,24.46693],[58.991839,24.466945],[58.991826,24.466867],[58.991808,24.466879],
  [58.991781,24.466728],[58.991881,24.466663],[58.991904,24.466797]].map(([lat,lon])=>project([lon,lat]))
export const shelterOutline=[[58.9917592,24.466955],[58.9917482,24.4668785],[58.9917934,24.4668541],[58.9918044,24.4669306]]
  .map(([lat,lon])=>project([lon,lat]))
// The E67 as the game draws it here: one straight stretch of the national fallback map (country.json.gz road 0).
export const road={a:[-14388,51530],b:[-15864,46374],width:7}
// The house's own frame: u along the road wall from its south corner northwards (0…11.75), v away from the road
// (0…8.1 the log house). a turns local x,z into world as a group's rotation.y does.
const o=outline[5],q=outline[6],l=Math.hypot(q[0]-o[0],q[1]-o[1]),U=[(q[0]-o[0])/l,(q[1]-o[1])/l]
export const frame={x:o[0],z:o[1],a:Math.atan2(-U[1],U[0])}
export const world=(u,v)=>({x:o[0]+u*U[0]-v*U[1],z:o[1]+u*U[1]+v*U[0]})
export const local=(x,z)=>{const dx=x-o[0],dz=z-o[1];return {u:dx*U[0]+dz*U[1],v:-dx*U[1]+dz*U[0]}}
// Where the road's centre line lies across the frame at u (v, negative: the road is west of the house).
export function roadAt(u){
  const A=local(...road.a),B=local(...road.b),t=(u-A.u)/(B.u-A.u)
  return A.v+(B.v-A.v)*t
}
// Log house on the outline, the glazed veranda along the road side, one hipped roof over both.
export const house={u0:0,u1:l,v0:0,v1:8.1,eaves:2.6,rise:3.4}
export const veranda={u0:-.4,u1:l+.4,v0:-2.8,v1:0}
// The yard: deck with planters at the south end, the shelter on its OSM outline, the car park between the house
// and the road, behind the pole fence a lawn with log tables.
export const deck={u0:-6,u1:-.6,v0:-.4,v1:5.6}
export const shelter=(()=>{const p=shelterOutline.map(([x,z])=>local(x,z)),us=p.map(r=>r.u),vs=p.map(r=>r.v)
  return {u0:Math.min(...us),u1:Math.max(...us),v0:Math.min(...vs),v1:Math.max(...vs)}})()
export const fence={u0:-34,u1:-9,v:-4.2}
export const lawn={u0:-34,u1:-9,v0:-3.6,v1:8}
// The street door: in the veranda's road wall, near its south end by the deck.
export const door={u:1.6,v:veranda.v0,w:1,h:2.1}
// Where the shop's prompt stands: on the paving in front of the door, facing it.
export const front={...world(door.u,door.v-1.4),a:frame.a}
export const middle=world(-4,2)
// The whole lot: car park from the road edge, house, deck, shelter, lawn. The bollards stand on the road's edge.
export const lot={u0:-42,u1:17,v1:13}
export const edge=u=>roadAt(u)+road.width/2+.4
export function onLot(x,z,m=0){const {u,v}=local(x,z);return u>lot.u0-m&&u<lot.u1+m&&v>edge(u)-m&&v<lot.v1+m}
// Kept clear of the tiles' own trees, benches and lamps (city.js): circles over the lot.
export const clears=[[-32,-6,13],[-16,-3,13],[0,2,14],[10,-6,12]].map(([u,v,r])=>{const p=world(u,v);return [p.x,p.z,r]})
// How far x,z lies outside the house (veranda included; 0 inside).
export function gap(x,z){
  const m=world(l/2,3)
  if(Math.abs(x-m.x)>60||Math.abs(z-m.z)>60)return 60 // most callers are far away
  const {u,v}=local(x,z),du=Math.max(veranda.u0-u,0,u-veranda.u1),dv=Math.max(veranda.v0-v,0,v-house.v1)
  if(within(outline,x,z)||!du&&!dv)return 0
  return Math.hypot(du,dv)
}
// A generic house (OSM, Overpass, LoD2 or a stand-in) whose middle falls on the house or the shelter gives way.
export function replaced(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  return gap(x,z)<3||within(shelterOutline,x,z)
}
