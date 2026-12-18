import {frame} from './venues.js'

// The job, the market mesh and the collision boxes use the same Kopli 1 frame.
export const hall=frame(57,-297,-.53)
export const front={x:-17,z:47,width:100,bay:6.5}
export const jobPost=hall.world(26,front.z+3.5)
// B1449: the army-surplus stall at the west end of the courtyard row of stalls (balta.js); the player
// buys at `counter`, on the path side, from the same list as the Relvapood in Kopli.
export const gunStall={u:-52,v:53,counter:hall.world(-52,55.2)}
// B1564: Talutoodang, the first of the six fruit stalls (balta.js, x = −44 + 12 i), buys the farm produce of Lapitalu
// (farm-trade-rules.js); the seller stands at the counter on the path side like at the gun stall.
export const farmStall={u:-44,v:53,counter:hall.world(-44,55.2)}

// Four consecutive bays at the open end of the market courtyard. The player
// stands outside the glass, which is 13 cm proud of the building wall.
export function shopWindows(){
  return [10,11,12,13].map(i=>{
    const u=front.x-front.width/2+(i+.5)*front.bay
    return {...hall.world(u,front.z+1.3),pane:hall.world(u,front.z+.17)}
  })
}
