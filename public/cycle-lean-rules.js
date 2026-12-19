// B1151 (M082, after B756): how far a two-wheeler banks into a bend. Pure rules, used by motion.js (the rider's own
// ride), sync.js (every rider on every screen) and the server (which caps what it passes on).
// A rider in a steady bend leans so the pull of the bend and gravity add up along the bike: tan(lean) = v²/(g·r),
// the same as v·yaw/g with the yaw rate v/r. Angles in radians, speeds in m/s, radii in metres, time in seconds.
const G=9.81,deg=Math.PI/180
// most: the steepest bank of each kind; roll: the seconds it takes to roll 90% of the way into a bend or back up
// out of it; rider: how much further the rider leans than the frame (a cyclist hangs a little into the bend).
// A kick scooter (Bolt) stands on small wheels and banks only a little; a cargo bike is long and slow to lean (B1448).
export const banks={
  Moto:{most:45*deg,roll:.28,rider:.05},
  Bike:{most:30*deg,roll:.32,rider:.15},
  Cargo:{most:22*deg,roll:.55,rider:.1},
  Bolt:{most:20*deg,roll:.25,rider:.1},
  Skate:{most:18*deg,roll:.3,rider:.1},
  Solo:{most:18*deg,roll:.3,rider:.1}
}
// Whether a ride banks at all; cars, vans, buses and quads do not.
export const banking=type=>Object.hasOwn(banks,type)
const cap=(type,a)=>{const m=banks[type]?.most??0;return Math.max(-m,Math.min(m,a))}
// Below this a rider holds the bike upright with a foot or the bars: no bank at a standstill.
export const still=.1
// The bank of a steady bend of radius r (sign: left bends positive, as the yaw) at speed v.
export function bankFor(type,v,r){
  if(!banking(type)||!r||Math.abs(v)<still)return 0
  return cap(type,Math.sign(r)*Math.atan(v*v/(G*Math.abs(r))))
}
// The same from the yaw rate (rad/s, left positive) the ride turns with: what every screen can see.
export function bankOfYaw(type,v,yaw){
  if(!banking(type)||Math.abs(v)<still)return 0
  return cap(type,Math.atan(v*yaw/G))
}
// The rate of the roll: 90% of the way in roll seconds.
export const rollRate=type=>Math.LN10/(banks[type]?.roll||.3)
// One step of the roll towards target over dt; exact for any dt, so it reads the same at 20 fps as at 120.
export function rollToward(type,lean,target,dt){
  return target+((lean||0)-target)*Math.exp(-rollRate(type)*Math.max(0,dt))
}
// The pull of the bend a bank stands for, m/s²: what turns the ride (motion.js).
export const pullOf=lean=>G*Math.tan(lean)
// How far the rider's body rolls on top of the frame.
export const riderLean=(type,lean)=>(banks[type]?.rider||0)*(lean||0)
// Another player's bank, followed smoothly between their snapshots; a time constant of 0.08 s, the same at any frame rate.
export const follow=(shown,lean,dt)=>lean+((shown||0)-lean)*Math.exp(-Math.max(0,dt)/.08)
// What the server passes on: a number within the ride's steepest bank, else nothing.
export const sentLean=(type,lean)=>banking(type)&&Number.isFinite(lean)?cap(type,lean):undefined
