// B2327: what a page says of the things of the street is looked at by where its player is: nobody breaks, throws or pushes what is far from him,
// and nothing leaves a hand faster than one throws. The way itself is each page's own to check (topple-rules.js validWay).
import {validToss,validPushed} from '../public/breakables-rules.js'

// Metres from the player: a throw leaves the hands (he may have run on meanwhile), a blast or a shot breaks things farther off, and what one
// drives into may push others on; then where a moved thing may come to rest.
export const far={toss:25,broke:450,pushed:450,moved:200}
const off=(p,x,z,most)=>!(Math.hypot(x-p.x,z-p.z)<=most)
export function thingsFair(e,p){
  if(e.toss!==undefined&&(!validToss(e.toss)||off(p,e.toss.X,e.toss.Z,far.toss)))return false
  if(e.broke!==undefined&&(!e.broke||off(p,e.broke.x,e.broke.z,far.broke)))return false
  if(e.pushed!==undefined&&(!validPushed(e.pushed)||e.pushed.some(o=>off(p,o[5]?.[0]??o[1],o[5]?.[2]??o[2],far.pushed))))return false
  return true
}
// Of a change of the room state.
export const movesFair=(change,p)=>Object.entries(change).every(([k,o])=>!k.startsWith('moved:')||!o||!off(p,o.X,o.Z,far.moved))
