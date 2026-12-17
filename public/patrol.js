// The patrol car's look, one for the traffic, the driver's seat and a parked one (B1005).
import {vehicle,box,orb,sign,flats} from './art.js'

export const patrolPaint=0xf2f4f8
export function patrolCar(g,wear=0,tyres=0){
  const o=vehicle(g,'Car',patrolPaint,wear)
  orb(o,0x3d8bff,0,1.78,.2,.5,.22,.42)
  sign(o,'POLITSEI',0,2.45,0,1.7,.4,'#1851a9','#ffffff',true)
  return tyres?flats(o,'Car',tyres):o
}
// Officers are known by their gear, not by a floating label: a hi-vis vest for
// the patrol, dark body armour for the squads, the unit's name on chest and back.
export function dress(o,label,armour){
  box(o,armour?0x1a1c22:0xd9f24a,0,1.32,0,.56,.5,.36)
  for(const side of [-1,1]){
    const patch=sign(o,label,0,1.36,side*.19,.44,.12,armour?'#15171c':'#1851a9','#fff')
    patch.rotation.y=side<0?Math.PI:0
  }
}
