// B2264, B2266: what kind of place a stretch of road runs through, and what belongs there. One rule for all that ask: how many people walk
// (road-art.js, chats-rules.js), adverts (ads.js, ad-sites-rules.js), benches and bins (verges.js), lamps (road-lamps.js), rental scooters,
// the pavement with its kerb (road-joins.js edges) and the zebras nobody mapped (markings-rules.js).
// The server marks the ways (server/settled.mjs, by the settlement's kind and how close the houses stand): way.rural is a list of runs
// [from, to, kind, share] in metres along the line, only where it is no town. A way without it is a town's street, where all stays as it was.
// share: how many people are about, of those in a town. way.road: 0 a main (põhimaantee), 1 and 2 a secondary highway. Pure.
import {look} from './road-surface.js'

export const OPEN=0,VILLAGE=1,SMALL=2,TOWN=3 // forest and fields; a village; a small town (alevik, alev, a suburb of blocks); a town
// The run at s metres along a way, or null in a town.
export function runAt(way,s){
  const list=way?.rural
  if(!list)return null
  for(let i=0;i<list.length;i++)if(s>=list[i][0]&&s<=list[i][1])return list[i]
  return s<list[0][0]?list[0]:list[list.length-1] // a joined line may be a metre or two longer
}
export const kindAt=(way,s)=>{const r=runAt(way,s);return r?r[2]:TOWN}
export const gravel=way=>!look(way).paved
// People on a road: on gravel fewer still than on the asphalt of the same place.
export const QUIET=.4
export const peopleAt=(way,s)=>{const r=runAt(way,s);return !r?1:gravel(way)&&r[2]<TOWN?r[3]*QUIET:r[3]}
// No pavement, kerb, bench or bin outside a settlement of streets.
export const streetAt=(way,s)=>kindAt(way,s)>=SMALL
// A way with no street of a settlement on it: no sewer, so no manhole covers (streets.js).
export const wild=way=>!!way?.rural&&way.rural.every(r=>r[2]<SMALL)
// The mapped limit there (speeding-rules.js mappedAt, which this must not import: it is asked by road-joins.js).
const limitOf=(way,s)=>{for(const [a,b,v] of way.limits||[])if(s>=a-.5&&s<=b+.5)return v;return null}
export const SLOW=50
// A zebra that the map does not have: in a settlement of streets, at most 50 km/h, never over gravel.
export const zebraFits=(way,s)=>streetAt(way,s)&&!gravel(way)&&(limitOf(way,s)??SLOW)<=SLOW
// Adverts: 1 as in a town, 0 none; beside a main highway in the open a big board now and then.
export const BOARDS=.035
export const advertsAt=(way,s)=>gravel(way)?0:streetAt(way,s)?1:way.road===0?BOARDS:0
// Rental scooters are a town's.
export const scootersAt=(way,s)=>kindAt(way,s)===TOWN
// Lamps: every post in a settlement of streets, every other one in a village on a paved road, in the open only where two highways meet.
export const LIT=45
export const lampAtPlace=(way,s,n,x,z,crossroads=[])=>{
  const kind=kindAt(way,s)
  if(kind>=SMALL)return true
  if(gravel(way))return false
  if(kind===VILLAGE&&n%2===0&&way.road!==undefined)return true
  return crossroads.some(j=>Math.hypot(j.x-x,j.z-z)<LIT)
}
// The junctions (junctions.js) where highways meet: three arms of numbered roads or more.
export function crossroads(list,armsOf){
  return list.filter(j=>{let n=0;for(const w of j.ways)if(w.road!==undefined)n++;return n>1&&armsOf(j).filter(a=>a.way.road!==undefined).length>2})
}
// Whether x,z is by a gravel road: within `clear` metres of its edge.
export function byGravel(ways,x,z,distance,clear=8){
  for(let i=0;i<ways.length;i++){const w=ways[i];if(w.width>=4&&gravel(w)&&distance(w.line,x,z,w.width/2+clear)<w.width/2+clear)return true}
  return false
}
