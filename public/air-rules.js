export function pickupAllowed(p,now,next){
  return p.room==='city'&&!p.ride&&!p.seat&&!p.carry&&now>=next&&
    Math.hypot(p.x,p.z)<2.5&&Math.abs(p.y-16)<1
}
export function inReach(p,pack){
  return p.room==='city'&&Math.hypot(p.x-pack.x,p.y-pack.y,p.z-pack.z)<7
}