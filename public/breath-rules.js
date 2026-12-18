// B1291: breathing. Pure, for person-art.js (the pose), sync.js (each player's figure) and the tests.
const clamp=x=>Math.max(0,Math.min(1,x))
// Breaths a minute: calm, and out of breath after a hard run.
export const calm=15,spent=44
export const rate=effort=>calm+(spent-calm)*clamp(effort)
// How out of breath (0–1): it builds while running hard on foot (about 6 m/s and more; full after some ten
// seconds) and settles over some twenty seconds after.
export const hard=6
export function tire(effort,speed,dt,onFoot){
  const e=clamp(Number.isFinite(effort)?effort:0),k=Math.max(0,dt||0)
  // Faster than anyone runs is a warp, a fall or a ride: no effort.
  return onFoot&&speed>=hard&&speed<15?e+(1-e)*(1-Math.exp(-k/6)):e*Math.exp(-k/10)
}
// One frame of breathing: the phase goes on at the rate, so a change of rate never jumps.
export function breathe(b,speed,dt,onFoot){
  b.effort=tire(b.effort,speed,dt,onFoot)
  b.phase=((b.phase||0)+2*Math.PI*rate(b.effort)/60*Math.max(0,dt||0))%(2*Math.PI)
  return b
}
// The pose of a standing figure: the body rises as the chest fills (metres), the shoulders lift (radians outward),
// and out of breath the upper body bends forward (radians). The breath in is quicker than the breath out.
export function pose(b){
  const e=clamp(b?.effort||0),p=b?.phase||0,fill=.5-.5*Math.cos(p+.6*Math.sin(p/2))
  return {rise:(.004+.01*e)*fill,shoulders:(.012+.05*e)*fill,lean:.1*e}
}
