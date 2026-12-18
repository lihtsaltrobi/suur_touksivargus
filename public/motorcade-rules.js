// B1476: motorcades of foreign visits in Tallinn's centre. A police car leads, two black SUVs with the guest's
// flags on their wings follow and a police car closes the line. Walk up to an SUV and it stops: two made-up
// guards in black suits and dark glasses step out, and the car is yours only once you beat them. Pure rules.
import {project} from './projection.js'

export const square=project([24.7453,59.4372]) // Raekoja plats
export const centre=3000,every=180,speed=11,gap=9,stopAt=7,reach=3
export const inCentre=(x,z)=>Math.hypot(x-square[0],z-square[1])<centre
export const order=['police','suv','suv','police']
export const black=0x15161a
// Guest countries and their flags: [name, kind, colours, code] (flags-rules.js, B1535: never Russia). The guest
// of a motorcade is the guest of the state visit on the shared clock, the same one whose flags the buses fly.
export {guests as flags,pick as flagOf} from './flags-rules.js'
// The fight with the guards: roll 0..1. Armed players win more often; a loss costs health and you are pushed off.
export function fight(roll,armed=false){
  const odds=armed?.55:.35
  if(roll<odds)return {won:true,health:15,text:'Turvamehed lamavad asfaldil. Uks on lahti, rool on sinu.'}
  return {won:false,health:35,text:'Turvamehed väänavad su käed selja taha ja viskavad sind kõnniteele. „Turvatsoon!“'}
}
// Where each car of the line is: its arc length s behind the head (sHead) on the road.
export const places=sHead=>order.map((kind,i)=>({kind,s:sHead-i*gap}))
