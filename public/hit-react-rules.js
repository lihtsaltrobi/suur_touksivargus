// B1169 (M101): a body that takes a blow or a bullet gives with it. The upper body hangs on a damped spring: a hit
// is a kick of angular speed in the direction it came from, scaled by how hard it was, and the torso swings away and
// back with a small overshoot, so two quick hits add up. A blow from in front bends the torso back, one from the
// side tilts and twists it. Pure rules for hit-react.js and sync.js.
export const spring=130,damp=.45,most=.6,step=1/120
const c=2*damp*Math.sqrt(spring)
// How hard a hit is, in units of angular speed (rad/s per unit, see kick): by the fist move's strength
// (fists.js moves), less when blocked; a bullet by how many pellets struck and whether it was the head.
export const blow=(strength,blocked)=>(strength||2)*(blocked?.35:1)
export const bullet=(n,head)=>Math.min(4,1.6+.5*((n||1)-1))+(head?.8:0)
export const rest=()=>({x:0,vx:0,z:0,vz:0,y:0,vy:0})
// The hit came moving along (dx,dz) in the world; a is the body's heading (forward is -sin a, -cos a).
export function kick(s,dx,dz,a,power){
  const d=Math.hypot(dx,dz)||1,u=dx/d,v=dz/d
  const ahead=-u*Math.sin(a)-v*Math.cos(a),side=u*Math.cos(a)-v*Math.sin(a)
  s.vx+=-ahead*power*1.8 // pushed back (ahead<0) leans the torso back: + is back
  s.vz+=-side*power*1.5  // pushed to the right tilts it to the right
  s.vy+=side*power*.9
  return s
}
// One frame of the spring; it is at rest again when it has nearly stopped.
export function settle(s,dt){
  for(let t=Math.min(dt,.1);t>1e-6;t-=step){
    const h=Math.min(step,t)
    for(const k of ['x','z','y']){
      const v='v'+k
      s[v]+=(-spring*s[k]-c*s[v])*h
      s[k]=Math.max(-most,Math.min(most,s[k]+s[v]*h))
    }
  }
  return still(s)?null:s
}
export const still=s=>Math.abs(s.x)+Math.abs(s.z)+Math.abs(s.y)<.003&&Math.abs(s.vx)+Math.abs(s.vz)+Math.abs(s.vy)<.03
