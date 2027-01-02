// B2453: getting into a car that stands empty: run to its door, take the handle, open it, sit in. Pure, for board.js, the server's check and the tests.
// The way, the places about a door and the times are those of a car taken out of somebody's hands (carjack-rules.js).
import {wayTo,lengthOf,along,times,places,leaf,toWorld,PACE,rearDoor} from './carjack-rules.js'
import {hulls} from './thing-rules.js'

// Nobody is kept waiting for a walk: at most `LONGEST` seconds of it, from wherever E is offered.
export const LONGEST=2
export const walkOf=way=>Math.max(.2,Math.min(LONGEST,lengthOf(way)/PACE))
export const timesOf=way=>times(null,walkOf(way))
// A cab narrower than the wheels beside it is got into from beside those.
export const fit=(d,[wide])=>({...d,half:Math.max(d.half,wide/2-.1)})
// How far a door opens where something stands beside the car: 1 all the way, or null when there is no getting in by it. taken(x,z): something is at that place
// of the car's frame.
export const WIDE=[1,.8,.62,.5]
export function room(d,side,taken){
  const {stand,mouth}=places(d)
  if(taken(side*stand.x,stand.z)||taken(side*mouth.x,mouth.z))return null
  return WIDE.find(u=>{const [,tip]=leaf(d,side,u);return !taken(tip.x,tip.z)})??null
}
// The door to go to, of a car with its front door d: {side, way, wide} or null. from: in the car's frame. The shortest way that is free all along.
export function choose(from,own,size,taken){
  const d=fit(own,size)
  let best=null
  for(const side of from.x>0?[1,-1]:[-1,1]){
    const wide=room(d,side,taken);if(!wide)continue
    const way=wayTo(from,d,side,size),long=lengthOf(way);if(best&&long>=best.long)continue
    let free=true;for(let s=.45;s<long&&free;s+=.3){const q=along(way,s/long);free=!taken(q.x,q.z)}
    if(free)best={side,way,wide,long}
  }
  return best
}
// The record in the city's state while somebody is at it, getin:<the ride's id>: {id, type, x, z, a, at, by, side, from, wide}. One at a time: whoever's word is
// there first has the car.
export const MOST=24,LASTS=8e3
const finite=(...v)=>v.every(Number.isFinite)
export const validBoard=(key,o)=>!!o&&typeof o==='object'&&typeof o.id==='string'&&o.id.length<=80&&key==='getin:'+o.id&&typeof o.type==='string'&&Object.hasOwn(hulls,o.type)&&finite(o.x,o.z,o.a,o.at)&&
  Number.isSafeInteger(o.by)&&(o.side===1||o.side===-1)&&Array.isArray(o.from)&&o.from.length===3&&finite(...o.from)&&Math.hypot(o.from[0]-o.x,o.from[1]-o.z)<14&&WIDE.includes(o.wide)
export const stale=(o,now)=>now-o.at>LASTS
export {toWorld,rearDoor}
