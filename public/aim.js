// Aiming and recoil rules, kept free of the browser so they can be tested.
// Angles are in radians, distances in metres.
export const zoomed={fov:42,distance:2.3,walk:.5,look:.55}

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
export const hitsBody=(side,distance,height)=>side<.42+distance*.006&&height>-.1&&height<1.95
