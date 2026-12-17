// B1055: rain and snow stop under a roof. Pure, so tests can ask about any spot.
// Covered: the camera stands in a solid's footprint below its top, so either inside the
// building volume (an office floor, a tunnel) or under something overhead (a slab, a bridge).
// inside(b,x,z,r) is city.js's footprint test, passed in so this module needs no three.js.
export const covered=(solids,x,y,z,inside)=>solids.some(b=>b.h>y&&inside(b,x,z,0))
// B1465: inside a solid's volume, not under its raised base: the whole effect goes only here.
export const walled=(solids,x,y,z,inside)=>solids.some(b=>b.h>y&&!(b.base>y)&&inside(b,x,z,0))
// How much sky is left: eases to 0 under cover and back to 1 outside, in about half a second.
export const exposure=(now,under,dt)=>{
  const to=under?0:1,step=dt/.5
  return Math.abs(to-now)<=step?to:now+Math.sign(to-now)*step
}
