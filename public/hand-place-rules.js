// B1158 (M090): hands put on what they hold: the grips of a handlebar (a scooter, a motorbike, a bicycle, a cargo
// bike) and the sides of a carried crate. The arm is turned to the spot by stroke-rules.js reach(), the two-bone
// solver the petting already uses. Pure, for hand-place.js and the tests.
import {reach} from './stroke-rules.js'
import {rear} from './cycle-rules.js'
import {AT} from './sidecar-rules.js'
// The middle of the right grip in the frame the vehicle is drawn in (vehicles-art.js, cycle-art.js); the left one
// mirrors it.
export const grips={Bolt:[.29,1.4,-.45],Moto:[.4,1.34,-.46],Bike:[.255,1.098,-.253],Cargo:[.255,1.098,-.253+rear],Kick:[.21,1.156,-.372],Quad:[.365,1.14,-.17],Sidecar:[.36,1.11,-.35]}
// B1822: the axis a handlebar of cycles.glb turns about: a point of it and its way up. The grips go round with it.
const lean=(x,y,z)=>{const d=Math.hypot(y,z);return [x,y/d,z/d]}
export const steering={
  Bolt:{at:[0,.17,-.612],up:lean(0,1.205,.16)},Kick:{at:[0,.13,-.478],up:lean(0,1.02,.106)},
  Bike:{at:[0,.71,-.43],up:lean(0,.35,.113)},Cargo:{at:[0,.71,-.43+rear],up:lean(0,.35,.113)},
  Sidecar:{at:[AT,.34,-.75],up:lean(0,.71,.25)}, // B2276: the bike stands beside the vehicle's own middle
  Moto:{at:[0,.33,-.74],up:lean(0,.87,.249)},Quad:{at:[0,.72,-.38],up:lean(0,.42,.19)}
}
// A place q on the handlebar when it is turned by a (to the left above zero).
export function onBar(type,q,a){
  const s=steering[type];if(!s||!a)return q
  const [,uy,uz]=s.up,C=Math.cos(a),S=Math.sin(a),x=q[0]-s.at[0],y=q[1]-s.at[1],z=q[2]-s.at[2],k=(uy*y+uz*z)*(1-C)
  return [s.at[0]+x*C+(uy*z-uz*y)*S,s.at[1]+y*C+uz*x*S+uy*k,s.at[2]+z*C-uy*x*S+uz*k]
}
// The carried crate (vehicles-art.js crate(), put .76 m up and .88 m ahead by sync.js): a 1.08 m cube, its near face
// .34 m ahead of the carrier. The palms lie flat on its sides, a hand's width from that face.
export const crate={half:.54,near:-.34}
// Where a palm goes, side -1 left or +1 right; type is a ride or 'crate'. Null for what has no grips.
export function spot(type,side){
  const g=type==='crate'?[crate.half+.05,1.12,crate.near-.12]:grips[type]
  return g?[side*g[0]+(steering[type]?.at[0]||0),g[1],g[2]]:null
}
// Turns the arm and the forearm so the palm is at v (x,y,z from the shoulder, in the torso's frame).
export function lay(arm,forearm,v){
  const j=reach(v);arm.rotation.set(j.x,0,j.z,'XYZ');forearm.rotation.set(j.bend,0,0);return j
}
