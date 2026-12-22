// B1114 (M032), B1115 (M033), B1127 (M045): a camera that follows softly. Pure rules for view.js and gamepad.js.
// One step of a critically damped spring: x moves to target without overshoot, exact for any frame time, so a slow
// frame does not make it jump or shake.
export function spring(x,v,target,omega,dt){
  const e=Math.exp(-omega*dt),off=x-target,j=(v+omega*off)*dt
  return [target+(off+j)*e,(v-omega*j)*e]
}
// B1114: how fast the camera's anchor follows the player: up and down softly (a jump, stairs, a kerb), sideways
// nearly at once on foot and not at all in a vehicle, whose chase camera has its own spring (ride-camera.js).
// B1887: a skier falls fast off a kicker: a stiffer spring keeps them in the picture.
export const follow={walk:{side:30,up:9},ride:{side:0,up:12},ski:{side:0,up:26},cap:.2,snap:3}
// B1115: the arm: a wall pulls the camera in at once; once clear it slides back out instead of jumping.
export const arm={out:5,done:.02}
export function reach(now,want,walled,dt){
  if(walled||now==null||want<now)return want
  const next=now+(want-now)*(1-Math.exp(-dt*arm.out))
  return want-next<arm.done?want:next
}
// B1121: the camera stays clearance above the ground at its own spot, when that ground is a slope near the player's
// feet (a hill behind); a ground more than slope metres above the feet is a bridge deck or a roof the camera is under.
export const clearance=.35,slope=2.5
export const aboveGround=(ground,feet,y)=>ground-feet<slope&&y<ground+clearance
// B1127: the stick turns the view with a little weight: it gathers speed over about a tenth of a second and coasts
// to a stop as briefly when let go. The mouse stays direct.
export const weight={gather:14,coast:10}
export function inertia(now,target,dt){
  const rate=Math.abs(target)>Math.abs(now)?weight.gather:weight.coast
  const next=now+(target-now)*(1-Math.exp(-dt*rate))
  return Math.abs(next)<5&&target===0?0:next // below 5 px a second it is still
}
