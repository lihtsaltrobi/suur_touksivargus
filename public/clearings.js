// B986: where features keep the ground clear of trees, benches and parked scooters (from city.js).
import {covered} from './balta.js'
import {waterbed} from './sea.js'
import {covers as onLandmark} from './landmark-rules.js'
import {inside,distance} from './shapes.js'

// Leave space for the whole clump, including on the far side of a junction.
// Markers and their scenery keep street furniture and trees off their ground.
// B926: features add [x,z,r] clearings for ground they build on outside any marker.
export const clearings=[]
// B1395: large grounds of any shape, as functions (x,z) that say whether a point lies on them.
export const grounds=[]
// B1395: what features lay on the ground of a tile while it is built, as functions (tile).
export const floors=[]
export const kept=(t,x,z)=>grounds.some(f=>f(x,z))||!!t.marks?.length&&onLandmark(t.marks,x,z)||t.keep?.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)||clearings.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)
export function clearVerge(t,x,z){
  return Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<148 && Math.hypot(x,z)>31 && !covered(x,z,1.35) &&
    !t.solids.some(b=>inside(b,x,z,1.35)) &&
    !t.rides.some(v=>Math.hypot(v.x-x,v.z-z)<1.8) && !kept(t,x,z) && !waterbed(t,x,z) &&
    !t.ways.some(w=>{const r=w.width/2+(w.width>=6?2:0)+1.35;return distance(w.line,x,z,r)<r})
}
