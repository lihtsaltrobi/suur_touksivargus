// B1476: motorcades of foreign visits in Tallinn's centre. A police car leads, two black SUVs with the guest's
// flags on their wings follow and a police car closes the line. Walk up to an SUV and it stops: two made-up
// guards in black suits and dark glasses step out, and the car is yours only once you beat them. Pure rules.
import {project} from './projection.js'

export const square=project([24.7453,59.4372]) // Raekoja plats
export const centre=3000,every=180,speed=11,gap=9,stopAt=7,reach=3
export const inCentre=(x,z)=>Math.hypot(x-square[0],z-square[1])<centre
export const order=['police','suv','suv','police']
export const black=0x15161a
// Guest countries and their flags: [name, kind, colours]. h: horizontal stripes, v: vertical, cross: Nordic.
export const flags=[
  ['Soome','cross',['#ffffff','#003580']],['Rootsi','cross',['#006aa7','#fecc00']],['Norra','cross',['#ba0c2f','#ffffff','#00205b']],
  ['Taani','cross',['#c8102e','#ffffff']],['Läti','h',['#9e3039','#ffffff','#9e3039']],['Leedu','h',['#fdb913','#006a44','#c1272d']],
  ['Saksamaa','h',['#000000','#dd0000','#ffce00']],['Prantsusmaa','v',['#002395','#ffffff','#ed2939']],['Ukraina','h',['#0057b7','#ffd700']],
  ['Poola','h',['#ffffff','#dc143c']],['Itaalia','v',['#009246','#ffffff','#ce2b37']],['Holland','h',['#ae1c28','#ffffff','#21468b']],
]
export const flagOf=seed=>flags[Math.abs(seed|0)%flags.length]
// The fight with the guards: roll 0..1. Armed players win more often; a loss costs health and you are pushed off.
export function fight(roll,armed=false){
  const odds=armed?.55:.35
  if(roll<odds)return {won:true,health:15,text:'Turvamehed lamavad asfaldil. Uks on lahti, rool on sinu.'}
  return {won:false,health:35,text:'Turvamehed väänavad su käed selja taha ja viskavad sind kõnniteele. „Turvatsoon!“'}
}
// Where each car of the line is: its arc length s behind the head (sHead) on the road.
export const places=sHead=>order.map((kind,i)=>({kind,s:sHead-i*gap}))
