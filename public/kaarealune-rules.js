// B1488: the "kaarealune" in Varbola, an old cellar of white silicate brick half dug into a grassy mound between the
// Rapla–Varbola road and Kaevu tee, on its OpenStreetMap outline (way 235860679 "Puurkaevpumpla", building=yes,
// © OpenStreetMap contributors, ODbL 1.0, 2026-12-18), after Karl's Street View pictures (2011). Its door is on the
// end towards the road, the long side towards the park is open under the low brown roof, and Geiro sits on a bench
// in there. Pure rules, so node tests can import them; kaarealune-art.js builds it, kaarealune.js seats Geiro.
import {project} from './projection.js'
import {within} from './busstation-rules.js'

export const outline=[[59.044021,24.455365],[59.043998,24.455431],[59.043923,24.455333],[59.043946,24.455267]]
  .map(([lat,lon])=>project([lon,lat]))
// The house's frame: u across it from the west long wall (0) to the open east side (W), v along it from the end with
// the door, towards the road (0), to the south end (L). a turns local x,z into world as a group's rotation.y does.
const [o,q,,d]=outline,W0=Math.hypot(q[0]-o[0],q[1]-o[1]),U=[(q[0]-o[0])/W0,(q[1]-o[1])/W0]
export const W=+W0.toFixed(2),L=+Math.hypot(d[0]-o[0],d[1]-o[1]).toFixed(2)
export const frame={x:o[0],z:o[1],a:Math.atan2(-U[1],U[0])}
export const world=(u,v)=>({x:o[0]+u*U[0]-v*U[1],z:o[1]+u*U[1]+v*U[0]})
export const local=(x,z)=>{const dx=x-o[0],dz=z-o[1];return {u:dx*U[0]+dz*U[1],v:-dx*U[1]+dz*U[0]}}
export const middle=world(W/2,L/2)
// Brick walls about 2.9 m up to the roof, 38 cm thick. The roof is a hipped mansard: a steep lower ring from the eaves
// (out over the mound) to the knee, then a flat hip to the ridge along v.
export const wall={h:2.85,t:.38}
export const roof={over:.5,eave:1.95,knee:3.85,inset:.55,ridge:4.65}
// Height of the roof's underside over the floor at u,v (inside or under the eaves).
export function roofAt(u,v){
  const {over,eave,knee,inset,ridge}=roof,e=Math.min(u+over,W+over-u,v+over,L+over-v),low=(knee-eave)/(inset+over)
  if(e<=inset+over)return eave+e*low
  return Math.min(ridge,knee+(e-inset-over)*(ridge-knee)/(W/2-inset))
}
// The door in the north end (towards the road), the board leaning on the wall beside it.
export const door={u:1.7,w:.95,h:1.95}
export const board={u:2.95,w:.85,h:.95}
// The open east side: brick corner piers at both ends, two posts under the beam between them.
export const pier=.55
export const posts=[L*.36,L*.64]
// Benches across both narrow ends, parallel to the end walls (Karl, B1501): the north one between the door and the
// open side, so neither way in is blocked, the south one wall to wall short of the pier.
export const benches=[{v:wall.t+.24,u0:door.u+door.w/2+.3,u1:W-.55},{v:L-wall.t-.24,u0:wall.t+.15,u1:W-.55}]
export const seatH=.46
// Geiro on the south bench, facing the door end across the floor; where the player stands to talk, in front of him.
export const geiro={u:W*.55,v:benches[1].v+.05}
export const seat=world(geiro.u,geiro.v)
export const talkSpot=world(geiro.u,geiro.v-1.3)
export const reach=2.6,hail=6
// The mound: a berm along the west wall up to H, rounded off past both ends; on the east only round the two
// corners, so the open side meets level ground. It falls away fast across the end walls: the door stays clear.
export const mound={H:1.6,R:5}
const ease=k=>k<=0?0:k>=1?1:k*k*(3-2*k)
export function moundAt(u,v){
  if(u>0&&u<W&&v>0&&v<L)return 0
  const out=Math.max(0,-v,v-L),corner=Math.min(Math.abs(v),Math.abs(v-L))*(v>0&&v<L?2.5:1)
  const west=Math.hypot(u<0?-u:u*3,out),east=Math.hypot(u>W?u-W:(W-u)*3,corner)
  return mound.H*ease(1-Math.min(west,east)/mound.R)
}
// Two concrete power poles between the house and the road, the near one with a strut leaning on it.
export const poles=[{u:3.6,v:-6.5,h:8.5,strut:{u:5.4,v:-5.6}},{u:-1.6,v:-21,h:8.5}]
// Broadleaf trees round it, the door side, the open side and the lane south kept free.
export const trees=[[-8,1],[-9.5,7.5],[-7.5,14],[-3,17.5],[11.5,20],[13,4],[14,12],[-6,-9],[10,-8],[-13,-3]]
// Trees, benches and scooters of the tile stay off the mound, the open side's grass and the poles.
export const clear=[middle.x,middle.z,17]
export const owns=(t,x=middle.x,z=middle.z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
// A generic house (OSM, Overpass, LoD2) whose middle falls inside the outline gives way to this one.
export function replaced(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  if(Math.abs(x-middle.x)>30||Math.abs(z-middle.z)>30)return false
  const {u,v}=local(x,z);return u>-1.5&&u<W+1.5&&v>-1.5&&v<L+1.5||within(outline,x,z)
}

// ---- Geiro's question and the three answers, each with his reply.
export const talk={
  name:'Geiro',
  ask:'Kas poisid nv-l Varbsi ka tulevad v?',
  replies:[
    ['Jah, tuleme','Nice! Ütlen teistele ka. Võtke pall kaasa, platsil saab õhtul viskamas käia.'],
    ['Ei tea veel','Okei, anna siis märku, eks. Ma olen siin nagunii.'],
    ['Ei, seekord mitte','Ah, kahju. No järgmine kord siis, mees.'],
  ],
}
export const answer=i=>talk.replies[i]?.[1]??''
// Geiro asks once each time the player comes near, not again until they have walked off.
export function greet(was,d){
  if(d<=hail&&!was)return {near:true,ask:true}
  return {near:d<=hail+2&&(was||d<=hail),ask:false}
}
