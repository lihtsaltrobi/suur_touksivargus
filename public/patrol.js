// The patrol car's look, one for the traffic, the driver's seat and a parked one (B1005).
import {vehicle,box,orb,sign,flats} from './art.js'

export const patrolPaint=0xf2f4f8
export function patrolCar(g,wear=0,tyres=0){
  const o=vehicle(g,'Car',patrolPaint,wear)
  orb(o,0x3d8bff,0,1.78,.2,.5,.22,.42)
  sign(o,'POLITSEI',0,2.45,0,1.7,.4,'#1851a9','#ffffff',true)
  return tyres?flats(o,'Car',tyres):o
}
// B1014: the vest a player wears, bought or found. Dark body armour like the squads', without a unit's name.
export function vest(o){
  // Plates on chest and back over a thick jacket, a belt round the sides and straps over the shoulders.
  for(const d of [-1,1]){
    box(o,0x232a36,0,1.27,d*.26,.5,.5,.1);box(o,0x151a22,d*.17,1.52,0,.1,.07,.56)
    box(o,0x2f3948,d*.13,1.16,-.33,.2,.2,.06)
  }
  box(o,0x151a22,0,1.12,0,.62,.16,.52)
  for(const d of [-1,1])box(o,0xd9f24a,0,1.41,d*.315,.36,.05,.01)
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
