// B959, B1443: the car parks of a tile. The asphalt and the lines are laid with the streets (streets.js lot());
// the cars are light shapes that become real beside the player (parked-cars.js, parked-real.js).
import {outlines,rowsOf,places,parkedBeside} from './car-parks-rules.js'
import {standing,park} from './parked-cars.js'
import {covers as onLandmark} from './landmark-rules.js'
import {kept} from './clearings.js'
import {covered} from './balta.js'
import {waterbed} from './sea.js'
import {inside} from './shapes.js'
import {parkingHouses} from './parking-house.js'

const middle=r=>[r.reduce((s,p)=>s+p[0],0)/r.length,r.reduce((s,p)=>s+p[1],0)/r.length]
// Built after the houses and before the streets, so that trees and lamps keep off the places.
export function* carParks(t){
  parkingHouses(t)
  const built=(x,z)=>Math.hypot(x,z)<40||kept(t,x,z)&&!onLandmark(t.marks||[],x,z)
  t.lots=[]
  // A feature with a yard of its own there has laid its ground already.
  for(const ring of outlines(t.parking,t.x,t.z))if(!built(...middle(ring)))t.lots.push({ring})
  const list=[],clear=[]
  for(const r of rowsOf(t.parking,t.x,t.z)){
    yield
    const ps=places(r);let any=false,prev=null
    for(const q of ps){
      const before=prev;prev=null
      if(kept(t,q.x,q.z)||built(q.x,q.z)||covered(q.x,q.z,2)||waterbed(t,q.x,q.z))continue
      any=true;clear.push([q.x,q.z,2.2])
      // B1287: not the same body and paint as the car in the bay before.
      const car=parkedBeside(q,before);if(!car||t.solids.some(b=>inside(b,q.x,q.z,1.7))||t.rides.some(v=>Math.hypot(v.x-q.x,v.z-q.z)<4))continue
      car.y=t.height(q.x,q.z)+.09;list.push(prev=car)
    }
    if(any)t.lots.push({row:r})
  }
  t.keep.push(...clear)
  yield
  park(t,standing(t.g,list,(x,z)=>t.height(x,z)))
}
