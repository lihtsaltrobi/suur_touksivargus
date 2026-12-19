// B1142 (M069): a vehicle on four or more wheels stands on the ground under its wheels. It was pitched along the road
// (motion.js roadPitch) only for the players' and parked vehicles; now it is also rolled across it, so on a side slope
// or with one side up on a kerb no wheel sinks in or hangs in the air, and the traffic does both. A roll past maxRoll
// is a wall or a tile seam, not a road, and is cut there. Pure, for sync.js, rides.js, parked-cars.js and road-art.js.
import {vehicles,roadPitch} from './motion.js'
import {hulls} from './thing-rules.js'
import {toward,linearRate} from './frame-rules.js'
export const maxRoll=.35,ease=10
// Between the left and the right wheels (m); 0 for what runs on one track (a bike, a scooter, a board).
export const track=type=>{const w=hulls[type]?.size?.[0];return vehicles[type]&&w>=1.1?w-.3:0}
// Rolled with the ground across a vehicle facing local -z at yaw: + lifts the right side (+x).
export function roadRoll(type,x,z,yaw,height){
  const t=track(type)
  if(!t)return 0
  const rx=Math.cos(yaw)*t/2,rz=-Math.sin(yaw)*t/2
  const rise=height(x+rx,z+rz)-height(x-rx,z-rz)
  return Number.isFinite(rise)?Math.max(-maxRoll,Math.min(maxRoll,Math.atan2(rise,t))):0
}
// Both, for a body drawn with the rotation order YXZ.
export const lie=(type,x,z,yaw,height)=>({pitch:roadPitch(type,x,z,yaw,height),roll:roadRoll(type,x,z,yaw,height)})
// Eased towards: the step of a kerb tips the body over a moment, not in one frame. B1052: exact for any frame time
// (frame-rules.js), as quick at 60 Hz as the old min(1,dt*ease).
const rate=linearRate(ease)
export const settle=(now,want,dt)=>!Number.isFinite(now)||!(dt>0)?want:now+(want-now)*toward(rate,dt)
