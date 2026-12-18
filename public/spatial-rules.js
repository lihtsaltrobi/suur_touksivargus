// B1320: where a sound is heard from. Pure, for sound.js, spatial.js and the tests. The ears are the camera:
// (x,y,z) and a forward direction (fx,fy,fz). A place without a height is taken at the ears' height, so a shot
// on the street is heard level, not from the ground.
export const placed=at=>!!at&&Number.isFinite(at.x)&&Number.isFinite(at.z)
export function where(at,ears){
  const x=at.x-ears.x,y=(Number.isFinite(at.y)?at.y:ears.y)-ears.y,z=at.z-ears.z
  // The forward direction flattened onto the ground; right of it is forward × up = (−fz, 0, fx).
  const f=Math.hypot(ears.fx,ears.fz)||1,fx=ears.fx/f,fz=ears.fz/f
  return {ahead:x*fx+z*fz,right:-x*fz+z*fx,up:y,metres:Math.hypot(x,y,z)}
}
