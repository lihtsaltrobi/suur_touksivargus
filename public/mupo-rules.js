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

// B868: what MUPO does. A city bus, trolleybus or tram ride takes a ticket or not (busride.js), and now and
// then inspectors come on between two stops: a rider without a ticket pays the fine there. Outside Tallinn
// they are the town's own ticket inspectors. On a scooter on the pavement within sight of a MUPO officer on
// foot (mupo-fines.js) you are fined too, at most once a minute. Peaceful mode (p.chill) is never fined.
export const ticket=2,fare=40,scooter=30,check=.2,sight=15,again=60000,pavementSpeed=3
export const inspectors=(x,z)=>inTallinn(x,z)?'MUPO':'Piletikontroll'
// The chance that at least one check comes in n stops, for a fast-forwarded ride (busride.js hurry).
export const checkedIn=n=>1-(1-check)**Math.max(0,n)
// What a check does: {fine, text}. ticketed: bought one on this ride; money: what the rider has.
export function inspect(ticketed,money,who='MUPO'){
  if(ticketed)return {fine:0,text:who+' piletikontroll · pilet korras ✓'}
  const fine=Math.min(fare,Math.max(0,money))
  return {fine,text:who+' piletikontroll · piletita sõit · trahv €'+fine}
}
// On the pavement of a street: off its carriageway but within 3 m of its edge, and on no other street's
// carriageway (a junction). ways: [{line,width}], dist(line,x,z) the distance to a polyline (city.js).
export function onPavement(ways,x,z,dist){
  let side=false
  for(const w of ways){
    if(w.width<4)continue
    const d=dist(w.line,x,z),half=w.width/2
    if(d<half)return false
    if(d>half+.3&&d<half+3)side=true
  }
  return side
}
