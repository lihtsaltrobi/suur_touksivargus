// Aiming and recoil rules, kept free of the browser so they can be tested.
// Angles are in radians, distances in metres.
export const zoomed={fov:42,distance:2.3,walk:.5,look:.55}

// B1471: how far the view tilts, [up, down] as the pitch of the view (below zero is up). Aiming and the binoculars
// reach almost straight up and down; let go, the view comes back within the usual limits.
export const level=.12
export const tilts=(zoom,glass=false)=>glass?[level-1.52,level+1.52]:[-.48-1.04*zoom,.84+.68*zoom]
// The camera swings round the player on a cylinder; past these angles it comes closer, so it does not run away up.
const steep=[-1.08,.84]
export const pull=pitch=>Math.cos(pitch)/Math.cos(Math.max(steep[0],Math.min(steep[1],pitch)))

// B1165 (M097): how much the shooter's own movement throws a shot off, a step for each way of moving: standing 0,
// walking 1, sprinting 1.8, in the air (a jump or a fall) 2.4. In or on a vehicle it grows with the speed: about a
// walk's worth at 30 km/h, the most from about 75 km/h.
export const unrest={walk:1,sprint:1.8,air:2.4}
export function restlessness({ride=false,speed=0,moving=false,sprint=false,air=false}={}){
  if(ride)return Math.min(unrest.air,Math.max(0,Math.abs(speed)-1)/8)
  if(air)return unrest.air
  return moving?sprint?unrest.sprint:unrest.walk:0
}
// B1167 (M099): the stray, and the crosshair ring that shows it, follow the movement with a short lag: they open
// quickly when you set off and close a little slower when you stop.
export const follow=(now,target,dt)=>now+(target-now)*(1-Math.exp(-dt*(target>now?10:4)))
// How far a shot may stray. From the hip: a little when standing still, more the more restless (above), and more
// with every quick shot. Aimed: exact when standing still, and a third of the hip's movement part when moving.
// (true and false still count as a walk and as standing.)
export const heatUp=heat=>Math.min(.05,heat+.018)
export const coolDown=(heat,dt)=>heat*Math.exp(-dt*2.5)
export const shotSpread=(unrest,heat,steady)=>steady?.01*unrest:.012+.03*unrest+heat

// A shot lifts the view. Most of the kick settles back by itself.
export const recoil=steady=>steady?.012:.022
export function settle(kick,dt){
  const back=kick*(1-Math.exp(-dt*7))
  return [kick-back,back]
}
// An aimed shot has to pass through the body, measured from its feet.
// drop: how steeply the shot falls for each metre ahead. Near the vertical it passes through the depth of the body.
export const hitsBody=(side,distance,height,drop=0)=>{const deep=Math.max(0,Math.abs(drop)-1)*.3;return side<.42+distance*.006&&height>-.1-deep&&height<1.95+deep}
