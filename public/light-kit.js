// B2410: the lamps of the light kit (light-kit-rules.js) on what moves: where one is in the world this frame, also on a dented body, and the
// light of a pair of headlights as one record that begins at each of the two. lamps.js draws from these; no lamp's light has a place of its own.
import {T} from './art.js'
import {bend} from './dent-rules.js'
import {BEAMS} from './light-kit-rules.js'

const pushed=[0,0,0],spot=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
// A point of a body, its dents (dents.js dentsOf, or null) counted: in the body's own frame; the same vector each time.
export const bentTo=(bent,x,y,z)=>bent?spot.fromArray(bend(x,y,z,bent.size,bent.crush,pushed)):spot.set(x,y,z)
// That point in the world.
export const placeOn=(o,bent,x,y,z,to)=>to.copy(bentTo(bent,x,y,z)).applyMatrix4(o.matrixWorld)
export const beamRecord=()=>({x:0,y:0,z:0,sx:0,sy:0,sz:0,dx:0,dy:0,dz:0,cut:0,level:0,colour:null,foot:0,own:false,d:0,far:0,free:1})
// Fills q with the light of the headlights at [x,y,z] and its mirror on o. broken: bit 0 the left one, bit 1 the right (glass-rules.js): then it
// comes from the other alone. beam: 'low' or 'high'.
export function beamOn(q,o,bent,x,y,z,broken=0,beam='low'){
  const e=o.matrixWorld.elements,k=-1/(Math.hypot(e[8],e[9],e[10])||1)
  placeOn(o,bent,broken&2?-x:x,y,z,a);placeOn(o,bent,broken&1?x:-x,y,z,b)
  q.x=(a.x+b.x)/2;q.y=(a.y+b.y)/2;q.z=(a.z+b.z)/2;q.sx=(a.x-b.x)/2;q.sy=(a.y-b.y)/2;q.sz=(a.z-b.z)/2
  q.dx=e[8]*k;q.dy=e[9]*k;q.dz=e[10]*k;q.cut=q.dy+BEAMS[beam].cut
  return q
}
