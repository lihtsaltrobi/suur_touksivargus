// B1108 (M026): a badly hurt figure limps. From 40 health down it favours its right leg more and more: on the move
// that leg swings short, and while it carries the weight the hips dip and the body leans over it; standing, the
// weight stays off it, the knee bent. A hurt player on foot also goes slower, up to a quarter at 10 health and
// below. Pure rules for sync.js and movement.js.
export const from=40,worst=10
// How hurt, 0 (40 health or more, or unknown) to 1 (10 or less).
export const hurt=health=>Number.isFinite(health)?Math.max(0,Math.min(1,(from-health)/(from-worst))):0
export const slower=h=>1-.25*h
// phase: the walk phase (person-art.js, clock x 11), where the right leg carries the weight while cos(phase) > 0.
export function limp(h,phase,moving){
  if(!h)return {swing:1,dip:0,roll:0,knee:0}
  if(!moving)return {swing:1,dip:.02*h,roll:.035*h,knee:.2*h}
  const load=Math.max(0,Math.cos(phase))
  return {swing:1-.45*h,dip:.05*h*load,roll:-.08*h*load||0,knee:0}
}
