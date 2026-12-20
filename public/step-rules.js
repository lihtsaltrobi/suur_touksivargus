// B1102 (M017): walking at something a little too high to just walk onto (a high kerb, a low step, the edge of a
// planter) steps up onto it by itself, without Space: the body rises over a short moment instead of stopping at it.
// Up to low the feet already walk on (movement.js snaps them up); above high it stays a wall to jump or climb.
// Pure rules for movement.js.
export const rule={low:.32,high:.52,pace:1.4,shortest:.16,longest:.4,lift:.06}
// Whether a rise in metres over the feet is a step to take by itself.
export const stepUp=rise=>rise>rule.low&&rise<=rule.high
// How long the step takes over a way of d metres at a speed (m/s): never slower than a slow walk.
export function stepTime(d,speed){
  const t=d/Math.max(rule.pace,Math.abs(speed)||0)
  return Math.max(rule.shortest,Math.min(rule.longest,t))
}
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// Along the step at f (0..1): the feet go forward at an even pace and the body rises in the first part of the way,
// a little over the top (the knee lifting the body) and settling onto it.
export function stepAt(from,to,f){
  f=Math.max(0,Math.min(1,f))
  const up=smooth(f/.7),over=Math.sin(Math.PI*Math.min(1,f/.85))*rule.lift
  return {x:mix(from.x,to.x,f),y:mix(from.y,to.y,up)+over,z:mix(from.z,to.z,f)}
}
