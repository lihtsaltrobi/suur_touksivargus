// B1083: Tallinna bussijaam at Lastekodu 46, after OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0,
// 2026-12-17): the house (relation 15880743, three storeys), the platform roof (15880742), the station
// ground (15880740) and the numbered bays with their yard roads. Pure geometry, so node tests can import it.
import {project} from './projection.js'

const P=list=>list.map(([lat,lon])=>project([lon,lat]))
// The house: a bent bar, its long front on Odra and the short wing on Lastekodu, the yard in the bend.
export const house=P([[59.427132,24.772879],[59.427232,24.772769],[59.427591,24.773994],[59.427617,24.774078],
  [59.427568,24.774131],[59.427527,24.774176],[59.427499,24.774081],[59.427413,24.77419],[59.427356,24.774295],
  [59.42731,24.774389],[59.427253,24.774543],[59.427246,24.774562],[59.427199,24.774498],[59.427188,24.774532],
  [59.427143,24.774466],[59.427178,24.774358],[59.427221,24.774233],[59.427266,24.774136],[59.427413,24.773899],
  [59.42734,24.773615],[59.427178,24.773035]])
// The roof over the platforms: along the yard side of the house and out on a spur between the bays.
export const canopy=P([[59.427132,24.772879],[59.427178,24.773035],[59.42734,24.773615],[59.427413,24.773899],
  [59.427266,24.774136],[59.427221,24.774233],[59.427178,24.774358],[59.427143,24.774466],[59.426734,24.773959],
  [59.426758,24.773864],[59.427127,24.774324],[59.427179,24.774183],[59.427228,24.774071],[59.427271,24.773988],
  [59.427309,24.77393],[59.427349,24.773869],[59.427059,24.772875],[59.427087,24.772848],[59.427106,24.772823],[59.427126,24.772886]])
// The station ground: house, platforms and the bus yard.
export const ground=P([[59.427132,24.772879],[59.427232,24.772769],[59.427591,24.773994],[59.427617,24.774078],
  [59.427499,24.774081],[59.42731,24.774389],[59.427246,24.774562],[59.427143,24.774466],[59.426734,24.773959],
  [59.426724,24.773946],[59.426706,24.77388],[59.426725,24.773733],[59.426784,24.773371],[59.426799,24.773274],
  [59.426928,24.773135],[59.427053,24.773183],[59.427178,24.773035]])
// Each bay: its number, and the yard road the bus stands on, from the platform edge outwards.
export const bays=[[2,59.42695,24.77317,59.42689,24.77354],[3,59.427,24.77311,59.42692,24.77357],[4,59.42703,24.7732,59.42696,24.7736],
  [5,59.42714,24.77324,59.42709,24.77371],[6,59.42718,24.77334,59.42713,24.77374],[7,59.42721,24.77346,59.42717,24.77379],
  [8,59.42724,24.77356,59.4272,24.77387],[9,59.42728,24.77367,59.42724,24.77398],[10,59.42708,24.77425,59.427,24.77391],
  [11,59.42702,24.77415,59.42693,24.77381],[12,59.42695,24.77406,59.42685,24.77369],[13,59.4269,24.77404,59.4268,24.77366]]
  .map(([n,a,b,c,d])=>{const [[x,z],[u,v]]=P([[a,b],[c,d]]),l=Math.hypot(u-x,v-z);return {n,x,z,dx:(u-x)/l,dz:(v-z)/l,length:l}})
// The Kiirtigu coach to Tartu leaves from bay 9 (tools/build-coach.mjs starts its line there), Rannakajakas
// to Pärnu from bay 8 (B1404, coach-rules.js operators).
export const coachBay=9
export const storeys=3,storey=3.7,parapet=1.9,top=storeys*storey+parapet,eaves=4.3

// Signed area: negative when the ring runs clockwise seen from above (+x east, +z south).
export const area=ring=>ring.reduce((s,[x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];return s+x*v-u*z},0)/2
export function within(ring,x,z){
  let inn=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inn=!inn
  }
  return inn
}
// The walls of a ring with the unit normal pointing out of it, longest first.
export function walls(ring){
  const s=Math.sign(area(ring))
  return ring.map(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length],l=Math.hypot(u-x,v-z)
    return {x,z,u,v,l,dx:(u-x)/l,dz:(v-z)/l,nx:s*(v-z)/l,nz:-s*(u-x)/l}
  }).filter(w=>w.l>.3)
}
// A generic block (LoD2, OSM or a stand-in) whose middle falls on the station ground gives way to it.
export function replaced(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  return within(ground,(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2)
}
// The long front on Odra with the main door, and the glass wall of the long wing on the platform (yard) side.
// B1407: shared by the house (busstation.js) and its waiting hall (busstation-hall-rules.js).
export const front=walls(house).sort((a,b)=>b.l-a.l)[0]
export const yard=w=>within(canopy,(w.x+w.u)/2+w.nx*1.2,(w.z+w.v)/2+w.nz*1.2)
export const platform=walls(house).filter(yard).sort((a,b)=>b.l-a.l)[0]
export const along=(w,s,o=0)=>[w.x+w.dx*s+w.nx*o,w.z+w.dz*s+w.nz*o]
