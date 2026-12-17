// B943: looking around while riding as a passenger (bus, tram, taxi, a friend's car).
// Pure, so node tests import it.
export const wrap=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
// Everybody looks all the way round, the driver too (B1380).
export const turn=(look,step)=>wrap(look+step)
// B1380: the driver's view stays where it was turned. After hold seconds without a move of the mouse it
// starts to swing back behind the vehicle, slowly at first, the shorter way.
export const hold=2.5,swing=1.6
export function back(look,idle,dt){
  if(idle<=hold)return look
  const left=wrap(look)*Math.exp(-dt*swing*Math.min(1,idle-hold))
  return Math.abs(left)<.002?0:left
}
// After the ride the walking camera eases in from the passenger view: e runs from 1 to 0.
export const settle=(e,dt)=>e<.001?0:e*Math.exp(-dt*4)
export const blend=(walk,ride,e)=>walk+(ride-walk)*e
