// B1126 (M044), B1116 (M034): the camera by what the player does: walking is the usual view; running takes it a
// little further back and higher with a slightly wider view; aiming keeps the aiming view (view.js zooms in); in a
// vehicle it stands further back the faster it goes. The changes ease in and out (camera-modes.js).
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const modes={walk:{d:0,h:0,fov:0},sprint:{d:.45,h:.08,fov:4},aim:{d:0,h:0,fov:0}}
// M034: metres added behind a vehicle by its speed in m/s: from about 20 km/h, the most (1.6 m) from about 100 km/h.
export const speedBack=speed=>1.6*clamp((Math.abs(speed)-5)/23,0,1)
export function target({ride=false,speed=0,sprint=false,moving=false,aiming=false}={}){
  if(aiming)return modes.aim
  if(ride){const d=speedBack(speed);return {d,h:d*.18,fov:0}}
  return moving&&sprint?modes.sprint:modes.walk
}
// Towards the target: faster out than back in, so a sprint start is felt and the end does not jolt.
export function ease(now,want,dt){
  const k=r=>1-Math.exp(-dt*r),out=want.d>now.d?k(3):k(1.8)
  return {d:now.d+(want.d-now.d)*out,h:now.h+(want.h-now.h)*out,fov:now.fov+(want.fov-now.fov)*out}
}
