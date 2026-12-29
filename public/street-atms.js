// B1909: the cash machines of a tile (server/atms.json: the map's own, each with one of the made-up banks) stood where
// the tile's houses really are (atm-place-rules.js), solid, and kept clear by what comes after them. t.cash: {list, near,
// far, x, z, r}; list [{x, y, z, a, b (the bank), free}]. bank.js asks for the one before the player by tile.
import {bankOf} from './bank-rules.js'
import {settling,size} from './atm-place-rules.js'
import {worldOf,paved} from './atm-world-rules.js'
import {cashMachines} from './atm-art.js'
import {frontageFor} from './places.js'
import {solid,inside} from './shapes.js'
import {waterbed} from './sea.js'
import {late,finish} from './build-steps.js'

export const streetAtms=t=>finish(standingAtms(t))
// B1982: a place and a machine at a time, for the tile build (city.js).
export function* standingAtms(t){
  const height=(x,z)=>t.height(x,z),list=[]
  t.cash=null;t.cashLost=0
  // The game's own doors to its places (places.js puts them up later) and the houses' own, already drawn.
  const doors=[]
  for(const p of t.places||[])if(t.atms.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<40)){
    if(late())yield
    const d=p.door?{x:p.door[0],z:p.door[1]}:frontageFor(p,t.solids,inside)
    if(d)doors.push(d)
  }
  if(late())yield
  const ground=paved(t);if(late())yield
  const world=worldOf(t.solids,{height,ways:[...t.ways,...t.reach||[]],rails:t.rails,trams:t.trams,stops:t.stops,doors,entrances:t.kits?.entrances||[],
    wet:(x,z)=>waterbed(t,x,z),spots:t.keep||[],machines:list,marks:t.marks||[],...ground})
  for(const row of t.atms){
    if(late())yield
    const q=yield* settling(world,row),b=bankOf(row.bank)
    if(!q||!b){t.cashLost++;continue}
    const c=Math.cos(q.a),s=Math.sin(q.a),corner=(u,v)=>height(q.x+u*c+v*s,q.z-u*s+v*c)
    // On its highest corner; the foot goes .3 m into the ground (atm-art.js).
    const y=Math.max(corner(-size.half,-.3),corner(size.half,-.3),corner(-size.half,.3),corner(size.half,.3))
    list.push({...q,y,b})
  }
  if(!list.length)return
  if(late())yield
  for(const q of list){
    t.solids.push({...solid(q.x+.04*Math.sin(q.a),q.z+.04*Math.cos(q.a),2*size.half,.8,q.y+size.h,q.a),atm:q.b.id})
    // Nothing is put or grown on it or where one stands to use it; a car leaves the place in front free too.
    // The big advert boards keep further off (ads.js).
    t.keep.push([q.x,q.z,1.2],[q.x+1.6*Math.sin(q.a),q.z+1.6*Math.cos(q.a),1.6])
  }
  const x=list.reduce((n,q)=>n+q.x/list.length,0),z=list.reduce((n,q)=>n+q.z/list.length,0)
  t.cash={list,x,z,r:Math.max(...list.map(q=>Math.hypot(q.x-x,q.z-z))),...yield* cashMachines(t.g,list)}
}
