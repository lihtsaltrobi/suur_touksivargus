// B986: where features keep the ground clear of trees, benches and parked scooters (from city.js).
import {covered} from './balta.js'
import {waterbed} from './sea.js'
import {covers as onLandmark} from './landmark-rules.js'
import {nearer,anyAt,thingBy} from './shapes.js'
import {among} from './roadway.js'
import {solidsBy,waysBy} from './squares-rules.js'
import {inTheWay,onTrack} from './track-way.js' // B2139
import {stairAt} from './stairs-rules.js' // B2157

// Leave space for the whole clump, including on the far side of a junction.
// Markers and their scenery keep street furniture and trees off their ground.
// B926: features add [x,z,r] clearings for ground they build on outside any marker.
export const clearings=[]
// B1395: large grounds of any shape, as functions (x,z) that say whether a point lies on them.
export const grounds=[]
// B1395: what features lay on the ground of a tile while it is built, as functions (tile).
export const floors=[]
export function kept(t,x,z){
  for(let i=0;i<grounds.length;i++)if(grounds[i](x,z))return true
  return !!t.marks?.length&&onLandmark(t.marks,x,z)||among(t.keep,x,z)||among(clearings,x,z)||inTheWay(t,x,z,.3)||!!stairAt(t.grades,x,z,.6)
}
export function clearVerge(t,x,z){
  return Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<148 && Math.hypot(x,z)>31 && !covered(x,z,1.35) &&
    !anyAt(solidsBy(t.solids,x,z),x,z,1.35) &&
    !thingBy(t.rides,x,z,1.8) && !kept(t,x,z) && !onTrack(t,x,z,1.2) && !waterbed(t,x,z) && !byWay(waysBy(t.ways,x,z),x,z)
}
function byWay(ways,x,z){
  for(let i=0;i<ways.length;i++){const w=ways[i];if(nearer(w.line,x,z,w.width/2+(w.width>=6?2:0)+1.35))return true}
  return false
}
