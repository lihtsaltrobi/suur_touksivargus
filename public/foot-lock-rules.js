// B1099 (M014): foot locking. While a leg bears the figure (its stance, the half of the walk cycle when the knee is
// straight and the leg swings back) its sole stays where it came down on the ground: the hip and the knee are
// solved anew each frame so the foot reaches that spot, instead of the cycle's angles carrying it along the ground
// a little faster or slower than the figure moves. Eased in after the heel comes down and out before the toe lifts,
// let go at once when the spot falls out of reach (a sharp turn, a stop with a slide, a jump of the figure).
// Pure, for foot-lock.js and the tests.
import {thigh,shin,hip,footAt} from './foot-plant-rules.js'

const TAU=Math.PI*2
// ease: the share of the stance (radians of stride) it takes to ease in and out; slip: how far (m) the held spot
// may lie from where the cycle would put the foot before it is let go; widest: the most spread to the side (rad).
export const lock={ease:.45,slip:.28,widest:.35,fade:.1}
// How much of the leg is held at stride s (radians, person-art.js: a heel comes down at π/2, the toe lifts at 3π/2):
// 0 in the swing, rising to 1 and back to 0 across the stance.
export function held(s){
  const u=((s-Math.PI/2)%TAU+TAU)%TAU
  if(u>Math.PI)return 0
  const k=Math.min(1,u/lock.ease,(Math.PI-u)/lock.ease)
  return k*k*(3-2*k)
}
// The hip swing (+ forwards) and the knee bend (≤ 0) that put the sole f metres in front of the hip and d below it.
export function reachTo(f,d){
  const most=(thigh+shin)*.999,least=Math.abs(thigh-shin)+.05
  const l=Math.max(least,Math.min(most,Math.hypot(f,d)))
  const inner=Math.acos(Math.max(-1,Math.min(1,(thigh*thigh+shin*shin-l*l)/(2*thigh*shin))))
  const atHip=Math.acos(Math.max(-1,Math.min(1,(thigh*thigh+l*l-shin*shin)/(2*thigh*l))))
  return {leg:Math.atan2(f,d)+atHip,knee:-(Math.PI-inner)}
}
// How far below the hip the sole is in a pose.
export const dropOf=(leg,knee)=>thigh*Math.cos(leg)+shin*Math.cos(leg+knee)
// The world spot of a local sole (x right, z back) for a figure at x,z facing yaw a, and the way back.
export const toWorld=(f,x,z,a)=>{const c=Math.cos(a),s=Math.sin(a);return {x:x+f.x*c+f.z*s,z:z-f.x*s+f.z*c}}
export const toLocal=(g,x,z,a)=>{const c=Math.cos(a),s=Math.sin(a),dx=g.x-x,dz=g.z-z;return {x:dx*c-dz*s,z:dx*s+dz*c}}
// One leg for one frame. st: the leg's memory ({at, w}); side -1 left, +1 right; pose: the cycle's {leg, knee,
// spread}; s: its stride; x,z,a: the figure; walking: on foot and moving; dt: seconds. Returns the pose to draw.
export function hold(st,side,pose,s,x,z,a,walking,dt){
  const want=walking?held(s):0
  const own=footAt(side,pose.leg,pose.knee,pose.spread)
  if(want>0&&!st.at)st.at=toWorld(own,x,z,a)
  if(want<=0&&!walking)st.w=Math.max(0,(st.w||0)-(dt>0?dt/lock.fade:1))
  else st.w=want
  if(!st.at||st.w<=0){if(want<=0)st.at=null;return pose}
  const g=toLocal(st.at,x,z,a)
  if(Math.hypot(g.x-own.x,g.z-own.z)>lock.slip){st.at=null;st.w=0;return pose}
  const d=dropOf(pose.leg,pose.knee),r=reachTo(-g.z,d)
  const spread=Math.max(-lock.widest,Math.min(lock.widest,Math.asin(Math.max(-1,Math.min(1,(g.x-side*hip)/(thigh+shin))))))
  const mix=(p,q)=>p+(q-p)*st.w
  return {leg:mix(pose.leg,r.leg),knee:mix(pose.knee,r.knee),spread:mix(pose.spread,spread)}
}
