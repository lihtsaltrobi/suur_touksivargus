// B1628 (docs/architecture-review.md step 9): the wanted level, one set of rules for the page (police-play.js,
// witness.js, accident.js, breakables.js, speeding.js, signals-play.js, friends.js) and the server (server/wanted.mjs),
// so the server's level is the game's. The level is seconds of chase, 0–maxWanted, ten a star (chase.js).
//
// A crime raises it by how it reached the police:
//   seen    police saw it (police-play.js offend): chase.js escalate, the crime names the chase; a violent one arms them.
//   call    a pedestrian's call came through (witness.js report): escalate once for each kind of crime the caller saw.
//   crash   a driver called about an accident (accident-rules.js report): a star, or a little more on top of a chase.
//   vandal  police saw public property broken (breakables-rules.js vandalism): the same with a smaller step.
//   ticket  police saw speeding or a red light (speeding-rules.js ticket, signals-rules.js redTicket): at least a star.
// It runs down by the second at police-sight-rules.js drain for what the police see (seen, search, lost, coming); not at all
// while the player is in a minigame ('game'); once at 0 the chase is over (escape) and its crime and arms are gone.
// A Kadrioru friend's favour (friends.js) takes a star off; an arrest or a death ends the chase.
import {crimes,escalate,maxWanted,violent} from './chase.js'
import {drain,radius} from './police-sight-rules.js'
import {report as called} from './accident-rules.js'
import {vandalism} from './breakables-rules.js'
export {maxWanted,radius}

// On the wire a crime is its key in chase.js crimes ('shooting'); the page keeps the name ('Tulistamine').
export const kinds=Object.keys(crimes)
export const keyOf=name=>kinds.find(k=>crimes[k]===name)||null
export const hows=['seen','call','crash','vandal','ticket']
// What the police see, as the page says it (police-sight.js w.sight), plus 'game' for a minigame.
export const sights=['seen','search','lost','coming','game']
export const none=()=>({lv:0,crime:'',armed:false})
const stepUp={crash:called,vandal:vandalism,ticket:lv=>Math.min(maxWanted,Math.max(lv,10))}

// The chase s ({lv, crime: a name, armed}) after crime k reached the police by how. Unknown kinds or hows change nothing.
export function raise(s,k,how){
  const name=crimes[k]
  if(!name||!hows.includes(how))return s
  if(how==='seen'||how==='call')return {lv:escalate(s.lv,name,s.crime),crime:name,armed:s.armed||how==='seen'&&violent.has(name)}
  const was=s.lv
  return {lv:stepUp[how](was),crime:was>0?s.crime:name,armed:s.armed}
}
// The rate the level runs down at, a second, for what the police see. A page from before says nothing: 1.
export const rate=sight=>sight==='game'?0:drain[sight]??1
// The chase after dt seconds at that sight.
export function cool(s,dt,sight){
  if(!(s.lv>0))return s.lv===0&&!s.crime&&!s.armed?s:none()
  const lv=Math.max(0,s.lv-Math.max(0,dt)*rate(sight))
  return lv>0?{...s,lv}:none()
}
// The friend's favour: one star less (friends.js got).
export function forgive(s){
  const lv=Math.max(0,s.lv-10)
  return lv>0?{...s,lv}:none()
}
// Whether 'lost' can be true: the player is outside the ring round where the police last saw it (police-sight-rules.js
// state), with slack metres for the snapshots in between.
export const away=(last,x,z,lv,slack=5)=>!last||Math.hypot(x-last.x,z-last.z)>radius(lv)-slack
// Stars, as everyone sees them: 0–5.
export const starsOf=lv=>Number.isFinite(lv)&&lv>0?Math.min(5,Math.ceil(Math.min(lv,maxWanted)/10)):0

// The server's mode (env WANTED_SERVER): 'on' the server's level is the game's for pages that say they can take it
// (who wanted:1); 'shadow' (the default) it keeps its own, compares and logs; 'off' nothing.
export const modeOf=env=>env==='on'||env==='off'?env:'shadow'
