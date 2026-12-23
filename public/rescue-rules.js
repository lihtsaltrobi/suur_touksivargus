// B1194 (M127): the rescue service. A wreck burning within reach metres of the player gets a fire engine, which stops
// 8 m from the fire, sprays water on it for spray seconds, after which the flames die down within out seconds (blaze.js
// douse) instead of burning their full time, stays linger seconds more and drives off. Pure rules for rescue.js.
// B1790: it sets out lead seconds after the wreck went up and is there about nine seconds after it as before
// (callout-rules.js units.fire, dev/callout-check.mjs), from the nearest fire station or from its side. When the page
// whose turn it is has sent none for patience seconds more, any other near does.
export const reach=130,lead=2.4,patience=3,spray=4,out=2,linger=5,most=2
// Whether a fire wants an engine: still in flames, near the player, burning for lead seconds, none sent yet.
export const wants=(f,px,pz,now)=>!f.engine&&now-f.time>=lead&&now-f.time<f.life&&Math.hypot(f.x-px,f.z-pz)<=reach
// The water: puffs a second, each born at a point s (0 the nozzle, 1 the fire) of the jet's arc, which rises lift
// metres above the straight line at its middle (a puff cannot fall below where it is born, puffs.js).
export const jet=70,lift=1.1,drift=2.5
export function along(s,x0,y0,z0,x1,y1,z1){
  return [x0+(x1-x0)*s,y0+(y1-y0)*s+4*lift*s*(1-s),z0+(z1-z0)*s]
}
// The blue lights take turns, twice a second.
export const flash=(t,i)=>Math.floor(t*4+i*2)%4===0
