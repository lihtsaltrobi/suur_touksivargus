// B1028: a Bolt scooter's battery runs down slowly while riding and charges back while parked.
// The charge (0–1) is stored on the shared ride state, so every player sees the same scooter.
import {vehicles} from './motion.js'
export const RANGE=12000 // metres of riding on a full battery
export const RECHARGE=.02 // charge per minute while parked (an empty one is full again in ~50 min)
// B2131: an electric car (car-types.js drive.motor) goes much further and fills four times as fast where it is parked.
export const CAR_RANGE=90000,CAR_RECHARGE=.08
export const isCar=type=>!!vehicles[type]?.motor&&type!=='Troll'
// B2443: a trolleybus without its wires: some streets on what its battery has, then it stands. Nothing fills it but the wires.
export const WIRELESS=300
export const hasBattery=type=>type==='Bolt'||type==='Troll'||isCar(type)
export const EMPTY_POWER=.25 // an empty scooter is only kicked along at a quarter of its top speed
export const LOW=.15
// A scooter nobody has ridden yet starts with 60–100%, the same for everyone (from its id).
export function initial(id=''){
  let h=0
  for(const c of String(id))h=(h*31+c.charCodeAt(0))>>>0
  return .6+(h%41)/100
}
// The charge when someone takes the scooter: what was left, plus what it gained since it was parked.
export function charged(v,now){
  const left=typeof v.charge==='number'?v.charge:initial(v.id)
  if(v.type==='Troll'||!(v.parked>0)||!(now>v.parked))return clamp(left)
  return clamp(left+(now-v.parked)/60000*(isCar(v.type)?CAR_RECHARGE:RECHARGE))
}
export const drain=(charge,metres,type)=>clamp(charge-Math.max(0,metres)/(type==='Troll'?WIRELESS:isCar(type)?CAR_RANGE:RANGE))
export const power=(charge,type)=>charge>0?1:type==='Troll'?0:EMPTY_POWER
export const percent=charge=>Math.round(clamp(charge)*100)
export const label=charge=>'aku '+percent(charge)+'%'
const clamp=c=>Math.max(0,Math.min(1,Number.isFinite(c)?c:1))
