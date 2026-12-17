// B1402: Meie Toidukaubad, the village shop in Varbola that locals call Rita pood, on its OpenStreetMap
// outline (way 243696836 "Meie Rita pood", shop=convenience, © OpenStreetMap contributors, ODbL 1.0,
// 2026-12-17). Pure geometry, so node tests can import it; rita-art.js builds the house and the room.
import {project} from './projection.js'
import {within} from './busstation-rules.js'

export const outline=[[59.0452711,24.4497191],[59.0453505,24.4498028],[59.0453283,24.4498822],[59.045342,24.4498967],
  [59.0453276,24.4499482],[59.0453141,24.4499339],[59.0452917,24.4500142],[59.0452708,24.4499921],[59.0452414,24.4500972],
  [59.0451909,24.450044],[59.0452192,24.449943],[59.0452109,24.4499343]].map(([lat,lon])=>project([lon,lat]))
// The house's own frame: u across the main house (0…10.1, +u is the gable with the banner, towards the
// Rapla–Varbola road), v along it (0…14, the annex beyond). a turns local x,z into world as a group's rotation.y does.
const [o,q]=outline,l=Math.hypot(q[0]-o[0],q[1]-o[1]),U=[(q[0]-o[0])/l,(q[1]-o[1])/l]
export const frame={x:o[0],z:o[1],a:Math.atan2(-U[1],U[0])}
export const world=(u,v)=>({x:o[0]+u*U[0]-v*U[1],z:o[1]+u*U[1]+v*U[0]})
export const local=(x,z)=>{const dx=x-o[0],dz=z-o[1];return {u:dx*U[0]+dz*U[1],v:-dx*U[1]+dz*U[0]}}
// Main house with the ridge across it, so its 14 m gables face the road and the back; the lower annex with the
// entrance on the north-east long side, its own gable and the black door facing away from the house.
export const main={u0:0,u1:10.1,v0:0,v1:14.05,eaves:3,rise:7.2}
export const annex={u0:1.06,u1:7.46,v0:14.05,v1:20.65,eaves:2.5,rise:2.3}
export const door={u:3.4,v:annex.v1,w:1,h:2.1}
// Where the shop's prompt stands: on the ground in front of the steps, facing the door.
export const front={...world(door.u,door.v+1.5),a:frame.a+Math.PI}
export const middle=world(5.5,10)
// Kept clear of the tiles' own trees, benches and lamps (city.js).
export const clear=[middle.x,middle.z,15]
// How far x,z lies outside the outline (0 inside).
export function gap(x,z){
  if(Math.abs(x-middle.x)>60||Math.abs(z-middle.z)>60)return 60 // most callers are far away
  if(within(outline,x,z))return 0
  let best=Infinity
  for(let i=0;i<outline.length;i++){
    const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length],dx=c-a,dz=d-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    best=Math.min(best,Math.hypot(a+dx*t-x,b+dz*t-z))
  }
  return best
}
// A generic house (OSM, Overpass, LoD2 or a stand-in) whose middle falls on the lot gives way to the shop.
export function replaced(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  return gap((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2)<3
}
