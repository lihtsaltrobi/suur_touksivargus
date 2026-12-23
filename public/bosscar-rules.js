// B1479: the Industry62 boss's Põrsas Tšilli in its own bay at Toompuiestee 35, and the job at the office. B1758: the bay
// is the first of the car park under the house's columns (office-rules.js), no longer on the street in front of the door.
// Pure rules for bosscar.js, employ.js and the tests. The bay is in the office frame (office-lot.js): u to the street, v along it.
import {spot} from './venues.js'
import {stall} from './office-rules.js'
export const bossCar={id:'boss:tsilli',type:'Crossover',color:0x16191f,...stall(0)}
// Where it stands in the world, nose out like the other cars there.
export const home={...spot([bossCar.u,bossCar.v]),a:bossCar.a-Math.PI/4}
export const rest=30e3,wait=10*60e3 // back in the bay 30 s after it is left; a new application after 10 min
// The job: fired is when the player was let go (0 while employed), times how often.
export const fresh=()=>({fired:0,times:0})
export function revive(s){
  const out=fresh()
  if(!s||typeof s!=='object')return out
  if(Number.isFinite(s.fired)&&s.fired>0)out.fired=s.fired
  if(Number.isSafeInteger(s.times)&&s.times>0)out.times=s.times
  return out
}
export const employed=s=>!s.fired
// Taking the car a second time while fired changes nothing: the boss is not counting.
export const fire=(s,now)=>s.fired?s:{fired:now,times:(s.times|0)+1}
export const left=(s,now)=>s.fired?Math.max(0,s.fired+wait-now):0
export const rehire=(s,now)=>left(s,now)?s:{...s,fired:0}
export const isBoss=v=>v?.id===bossCar.id
// Getting into the boss's car (rideId before and after) is what fires; any other ride does not.
export const fires=(was,now)=>now===bossCar.id&&was!==now
// Whether the shared ride (net.state value) should go back to the bay: nobody drives it, and it is
// away from home, damaged or sinking.
export function astray(v,driven,at=home){
  if(!v||driven)return false
  return Math.hypot(v.x-at.x,v.z-at.z)>1||Math.abs(v.a-at.a)>.05||!!v.wear||!!v.sank||!!v.tyres
}
// Whether another car stands in the bay (a parked shared ride, or the car the player sits in): then the boss's
// car waits, or it would appear inside it.
export const blocked=(cars,at=home,r=4.5)=>cars.some(c=>c&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&Math.hypot(c.x-at.x,c.z-at.z)<r)
// The ride as it stands in the bay, fresh and unlocked.
export const parked=(at=home)=>({id:bossCar.id,type:bossCar.type,color:bossCar.color,x:at.x,z:at.z,a:at.a})
