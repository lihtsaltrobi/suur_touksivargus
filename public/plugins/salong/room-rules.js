// B2343: where everything is in the hall of the car salon (docs/salon.md). The door is at +z, the turntable before the back wall. Pure.
export const X=15,Z=11,H=6.4 // half the width, half the depth, how high
export const table={x:0,z:-3.2,r:3.5}
export const spawn={x:0,z:7.4}
// Eight paints on a bow before the turntable, in the order of autod-rules.js colors.
export const paints=['punane','sinine','must','valge','hall','roheline','kollane','lilla']
export const pot=i=>{const a=(i-3.5)*.21;return {x:table.x+Math.sin(a)*5.6,z:table.z+Math.cos(a)*5.6,a}}
export const beforePot=i=>{const q=pot(i);return {x:q.x+Math.sin(q.a)*.7,z:q.z+Math.cos(q.a)*.7}}
// The tyres stand along the right wall, in the order of tyre-rules.js order.
export const tyreStands=[-.7,1.3,3.3,5.3].map(z=>({x:13.9,z}))
export const desk={x:9.3,z:3.6},seller={x:-2.5,z:3.9,a:-.6},sofa={x:-9.6,z:9}
// The cars on the floor: the cheapest, a middle one and the dearest there is.
export const stages=[
  {type:'Fantoom',color:0x1d1d1f,x:-10.4,z:-6,a:2.5},
  {type:'Saabas',color:0xf2a900,x:-10.6,z:1.4,a:2.2},
  {type:'Crossover',color:0x2e7d32,x:10.4,z:-6.4,a:-2.5}
]
export const DECK=.19,TOP=.36 // how high a car stands on its stage, on the turntable
// Where the driver sits in a car whose middle is at x, z and that is turned by a: seat along it (acts.js seatOf). The car looks along its −z.
export const LEFT=-.36
export const seat=(q,at)=>({x:q.x+LEFT*Math.cos(q.a)+at*Math.sin(q.a),z:q.z-LEFT*Math.sin(q.a)+at*Math.cos(q.a)})
// Beside the driver's door, a step from it.
export const byDoor=(q,at,half=.9)=>({x:q.x-(half+.75)*Math.cos(q.a)+at*Math.sin(q.a),z:q.z+(half+.75)*Math.sin(q.a)+at*Math.cos(q.a)})
// Whether somebody at x, z sits in a car of the hall: nobody can stand where one is.
export const sits=(x,z)=>Math.hypot(x-table.x,z-table.z)<1.5||stages.some(q=>Math.hypot(x-q.x,z-q.z)<1.2)
// The view on the turntable while the window is open: from here, turned so that the car stands in the middle of what the window leaves free.
// x, y: that middle, −1 to 1 across and up the picture; fov: the camera's, in degrees, aspect: how wide the picture is to its height.
export const EYE=[2.6,2.5,6.9]
export function aim(x,y,fov,aspect){
  const t=Math.tan(fov*Math.PI/360),dx=table.x-EYE[0],dz=table.z-EYE[2],far=Math.hypot(dx,dz),yaw=Math.atan2(-dx,-dz)+Math.atan(x*t*aspect),pitch=Math.atan2(1.1-EYE[1],far)-Math.atan(y*t)
  return [EYE[0]-Math.sin(yaw)*9,EYE[1]+Math.tan(pitch)*9,EYE[2]-Math.cos(yaw)*9]
}
