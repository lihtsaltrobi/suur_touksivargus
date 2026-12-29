// B2074: a luxury home as the room the furniture's rules know (plugins/home/layout.js): one of several floors, open on all sides but for
// the walls that are listed. Pure.
import {homes,toWorld} from './luxury-rules.js'
const made=new Map()
export function roomOfHouse(id){
  if(made.has(id))return made.get(id)
  const h=homes[id],size={width:h.half.w*2,depth:h.half.d*2},nowhere={x:99,z:99}
  const front={x:h.door.x,z:h.door.z-.5,w:1.4,d:1,why:'Ukse ees peab ruumi olema'},keeps=q=>q.f===h.door.f?[...q.keep,front]:q.keep
  const floors=h.floors.map(q=>({...size,open:true,f:q.f,y:q.y,high:Math.max(...q.zones.filter(z=>z.high<20).map(z=>z.high)),name:q.name,spawn:q.f===h.spawn.f?h.spawn:nowhere,walls:q.walls,keep:keeps(q),
    plan:{walls:q.walls,keep:keeps(q),zones:q.zones.map(z=>({...z,f:q.f,y:q.y})),terrace:true,sauna:q.zones.some(z=>z.kind==='saun')}}))
  const rm={...floors[0],floors,door:h.door,house:h,keep:floors[0].keep}
  for(const q of floors)q.home=rm
  made.set(id,rm);return rm
}
// The street door {x, z, a (the way out of it)} and the garage's gate {x, z, a (a car's heading out of it)} in the world.
export const doorOfHouse=h=>h.streetDoor||{...toWorld(h,h.street.x,h.street.z),a:h.street.a+h.at.a}
export const gateOfHouse=h=>h.streetGate||{...toWorld(h,h.gate.x,h.gate.z),a:h.gate.a+h.at.a}
export const baysOf=h=>h.cars.length
