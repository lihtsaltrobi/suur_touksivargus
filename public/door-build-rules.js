// B1737: when a tile's doors are made (places.js) and how much of a frame that may take. Pure.
// Doors matter within this far of the player's tile (m along x or z, from its middle).
export const REACH=280
// Which of the live tiles' walls a tile's doors were worked out from: those of the tiles whose middle is within `far`
// metres of its places. A tile that is not there yet has no walls, so its coming and going changes nothing.
const FAR=270
export function boxOf(places){
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(const {x,z} of places){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
  return {places,x0,x1,z0,z1}
}
const counts=(t,o)=>o.solids.length>0&&(o===t||o.x>t.placeBox.x0-FAR&&o.x<t.placeBox.x1+FAR&&o.z>t.placeBox.z0-FAR&&o.z<t.placeBox.z1+FAR)
export const sourcesOf=(t,tiles)=>[...tiles].filter(o=>counts(t,o)).map(o=>o.solids)
// Whether the walls round tile t's places are still those of `sources` (asked many times a second, makes nothing).
export function current(t,tiles,sources){
  if(!sources)return false
  let n=0
  for(const o of tiles)if(counts(t,o)){if(!sources.includes(o.solids))return false;n++}
  return n===sources.length
}
// How soon tile t's turn comes, the smallest first: one without its doors that the player is on or near before all.
export const BARE=60
export const bare=(t,x,z)=>!t.doors&&Math.abs(t.x-x)<150+BARE&&Math.abs(t.z-z)<150+BARE
export const turn=(t,x,z)=>(t.x-x)**2+(t.z-z)**2-(bare(t,x,z)?1e9:t.doors?0:1e6)
// The ms of a frame for the doors, at least one step of the work anyway. The builder of the tiles (tile-build-rules.js
// allowance) and they share one budget of 3 ms: with both at work a third is the doors'. A door the player could be
// standing at is there within a few frames. gap: the ms since the last frame: a computer that makes few frames gives
// more in each, or it would drive past places that have no doors yet (at five frames a second a tile took 12 s).
export const SHARE=1
export const doorTime=({near,building,gap=0})=>near?Math.max(8,Math.min(60,gap*.25)):Math.max(building?SHARE:3,Math.min(30,(gap-33)*.15))
// Whether a tile's doors, worked out again, are those that stand: as many, each at its place with the same places in it.
const alike=(p,q)=>p===q||p.id===q.id&&p.name===q.name&&p.kind===q.kind&&p.type===q.type&&String(p.sign)===String(q.sign)
export const sameDoor=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z&&a.a===b.a&&!a.info===!b.info&&
  a.places.length===b.places.length&&a.places.every((p,i)=>alike(p,b.places[i]))
export const samePlan=(plan,doors)=>!!doors&&plan.length===doors.length&&plan.every((d,i)=>sameDoor(d,doors[i]))
