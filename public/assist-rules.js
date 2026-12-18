// B1163 (M095): aim assist for a finger or a gamepad stick; a mouse aims well enough by itself and gets none. Two
// parts: friction, turning slows while the crosshair is over a target, and magnetism, while you turn the view
// follows a target a little, so a walking target stays under the crosshair. Both are strongest close to the target's
// middle, fade out towards the edge of the gun's range and do nothing when you do not turn; and only while aiming or
// just after a shot (assist.js). Chosen per browser in
// Controls (H): off, weak (the default) or strong.
export const levels=['off','weak','strong']
export const labels={off:'Väljas',weak:'Nõrk',strong:'Tugev'}
export const known=v=>levels.includes(v)?v:'weak'
const power={off:0,weak:.6,strong:1}
// How far off the crosshair a target at d metres still counts: about a body's width either side, never under 2°.
export const reach=d=>Math.max(.035,Math.atan2(.9,Math.max(d,1)))
// The signed turn from the view (heading a, as p.a) to a point dx, dz away: + is to the right.
export function bearing(a,dx,dz){
  const fx=-Math.sin(a),fz=-Math.cos(a),rx=Math.cos(a),rz=-Math.sin(a)
  return Math.atan2(dx*rx+dz*rz,dx*fx+dz*fz)
}
// 0..1: how much a target off by `off` radians at d metres pulls; nothing behind or out of range.
export function closeness(off,d,range){
  if(d>range||Math.abs(off)>Math.PI/2)return 0
  const edge=d>range*.7?(range-d)/(range*.3):1
  return Math.max(0,1-Math.abs(off)/reach(d))*edge
}
// One look step dx (the input's own units, + turns right) with a target off by `off` radians: friction slows it, up
// to a half (strong), and magnetism adds a turn towards the target of up to a third of the step, never past it.
// unit: radians per input unit, so the pull stops on the target.
export function assist(level,dx,off,c,unit){
  const k=power[known(level)]*c
  if(!k||!dx)return dx
  const slowed=dx*(1-.5*k),toward=Math.min(Math.abs(off)/unit,.35*k*Math.abs(dx))
  return slowed+Math.sign(off)*toward
}
