// B1148 (M079): a car is dented where it was hit. The wear (0..3, B920) says how damaged it is; crush says on which
// side: [front, rear, left, right], each 0..3. A crash adds its wear to the side that met the wall, the car or the
// thing, found from the normal of what was hit and the car's heading. Wear that no side carries (shots, old saved cars,
// the traffic's wrecks) shows at the front as before, so a car without crush looks as it always did. A car repaired
// below half a dent starts clean. Pure, for rides.js, vehicles-art.js, the server's checks and the tests.
export const sides=['front','rear','left','right']
export const validCrush=c=>Array.isArray(c)&&c.length===4&&c.every(x=>Number.isFinite(x)&&x>=0&&x<=3)
// The side of a car facing local -z at yaw that met what was hit, when (nx,nz) is the normal of the thing hit,
// pointing back at the car: 0 front, 1 rear, 2 left, 3 right.
export function crushSide(nx,nz,yaw){
  const dx=-nx,dz=-nz,ahead=-dx*Math.sin(yaw)-dz*Math.cos(yaw),right=dx*Math.cos(yaw)-dz*Math.sin(yaw)
  return Math.abs(ahead)>=Math.abs(right)?(ahead>=0?0:1):(right>=0?3:2)
}
// After a crash that took the wear from before up by more: that side carries it.
export function crushAdd(c,before,more,side){
  const out=before<.5||!validCrush(c)?[0,0,0,0]:c.slice()
  if(more>0&&side>=0&&side<4)out[side]=Math.min(3,Math.round((out[side]+more)*100)/100)
  return out
}
// The whole dents each side shows at this wear, or null for none: what no side carries goes to the front.
export function crushShown(c,wear){
  if(!(wear>=.5))return null
  const base=validCrush(c)?c:[0,0,0,0],rest=Math.max(0,wear-base.reduce((s,x)=>s+x,0))
  const out=base.map((x,i)=>Math.min(3,Math.round(x+(i===0?rest:0))))
  return out.some(x=>x>0)?out:null
}
