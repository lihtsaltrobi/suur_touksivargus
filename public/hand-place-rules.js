// B1158 (M090): hands put on what they hold: the grips of a handlebar (a scooter, a motorbike, a bicycle, a cargo
// bike) and the sides of a carried crate. The arm is turned to the spot by stroke-rules.js reach(), the two-bone
// solver the petting already uses. Pure, for hand-place.js and the tests.
import {reach} from './stroke-rules.js'
import {rear} from './cycle-rules.js'
// The middle of the right grip in the frame the vehicle is drawn in (vehicles-art.js, cycle-art.js); the left one
// mirrors it.
export const grips={Bolt:[.29,1.4,-.45],Moto:[.4,1.34,-.56],Bike:[.255,1.098,-.253],Cargo:[.255,1.098,-.253+rear]}
// The carried crate (vehicles-art.js crate(), put .76 m up and .88 m ahead by sync.js): a 1.08 m cube, its near face
// .34 m ahead of the carrier. The palms lie flat on its sides, a hand's width from that face.
export const crate={half:.54,near:-.34}
// Where a palm goes, side -1 left or +1 right; type is a ride or 'crate'. Null for what has no grips.
export function spot(type,side){
  const g=type==='crate'?[crate.half+.05,1.12,crate.near-.12]:grips[type]
  return g?[side*g[0],g[1],g[2]]:null
}
// Turns the arm and the forearm so the palm is at v (x,y,z from the shoulder, in the torso's frame).
export function lay(arm,forearm,v){
  const j=reach(v);arm.rotation.set(j.x,0,j.z,'XYZ');forearm.rotation.set(j.bend,0,0);return j
}
