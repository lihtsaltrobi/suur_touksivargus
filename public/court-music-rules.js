// B1522 (andres #20759): by the basketball court of a small place a song plays quietly in the background. Pure rules
// for court-music.js: which courts, and how loud the song is where the player stands.
import {frame} from './varbola-court-rules.js'
import {places} from './court-places.js'

export const song={url:'/media/court.mp3',peak:.16,rise:2.5,fall:2.5}
// The small places' courts (never Tallinn's): the one the game has built by the Varbola school, and the outdoor ones
// on OpenStreetMap (andres #22324, tools/fetch-courts.mjs) that are not that same court.
export const courts=[{name:'Varbola',x:frame.x,z:frame.z}]
for(let k=0;k<places.length;k+=2)
  if(Math.hypot(places[k]-frame.x,places[k+1]-frame.z)>60)courts.push({x:places[k],z:places[k+1]})
// The whole of it on the court and by its bench, nothing any more this far from its middle (metres).
export const near=16,far=60
// The song is fetched a little before it can be heard.
export const fetchAt=far+40
// Metres to the nearest court (asked every frame: no garbage).
export function nearest(x,z){
  let best=Infinity
  for(const c of courts){const dx=x-c.x,dz=z-c.z,d=dx*dx+dz*dz;if(d<best)best=d}
  return Math.sqrt(best)
}
export function loudness(d){
  const k=Math.max(0,Math.min(1,(far-d)/(far-near)))
  return song.peak*k*k
}
// The level a frame later, on its way to `want` without a jump.
export function towards(level,want,dt){
  const up=song.peak/song.rise*dt,down=song.peak/song.fall*dt
  return want>level?Math.min(want,level+up):Math.max(want,level-down)
}
