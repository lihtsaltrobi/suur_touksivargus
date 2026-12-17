// B1463: Tallinn's municipal police (MUPO) on patrol, apart from the state police. Which tiles get a
// patrol car or an officer on foot, so the patrols spread over the city instead of piling up in one place.
import {project} from './projection.js'
import {inTallinn} from './chores-rules.js'

// The officers walk mostly in the centre, round the Old Town; the cars drive all over Tallinn.
export const square=project([24.7453,59.4372]) // Raekoja plats
export const centre=2600
// Every tile gets the same answer on every client.
export const spread=(x,z)=>{const i=Math.round(x/300),j=Math.round(z/300);return Math.abs(Math.imul(i,73856093)^Math.imul(j,19349663))}
const near=(x,z)=>Math.hypot(x-square[0],z-square[1])<centre
// One tile in three in Tallinn has a patrol car in its traffic, one in two in the centre.
export const carTile=(x,z)=>inTallinn(x,z)&&spread(x,z)%(near(x,z)?2:3)===0
// An officer on foot in every tile of the centre, in one tile in four elsewhere in Tallinn.
export const footTile=(x,z)=>inTallinn(x,z)&&(near(x,z)||(spread(x,z)>>3)%4===0)
// In such a tile the first car that is not a state police car (seed%8===5) and the first walker with an odd
// seed (no pet) go on patrol: one of each at most, the same ones on every client, as the build order is.
export const patrols=(x,z)=>{
  let car=carTile(x,z),foot=footTile(x,z)
  return {
    car:(seed,police)=>!police&&car&&!(car=false),
    foot:seed=>seed%2===1&&foot&&!(foot=false)
  }
}
// The uniform: dark navy jacket and trousers, black boots and a cap (see appearance.js).
export const uniform=look=>({...look,fit:[6,3,1,3,2,2],gear:3,bag:3,jewel:0,kit:0})
