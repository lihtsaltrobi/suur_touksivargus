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

// How far a shot from the hip may stray: little when standing still, more on the
// move, and more with every quick shot. A steady aimed shot does not stray.
export const heatUp=heat=>Math.min(.05,heat+.018)
export const coolDown=(heat,dt)=>heat*Math.exp(-dt*2.5)
export const shotSpread=(moving,heat,steady)=>steady?0:.012+(moving?.03:0)+heat

// A shot lifts the view. Most of the kick settles back by itself.
export const recoil=steady=>steady?.012:.022
export function settle(kick,dt){
  const back=kick*(1-Math.exp(-dt*7))
  return [kick-back,back]
}
// An aimed shot has to pass through the body, measured from its feet.
// drop: how steeply the shot falls for each metre ahead. Near the vertical it passes through the depth of the body.
export const hitsBody=(side,distance,height,drop=0)=>{const deep=Math.max(0,Math.abs(drop)-1)*.3;return side<.42+distance*.006&&height>-.1-deep&&height<1.95+deep}
