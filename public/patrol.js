// The patrol car's look, one for the traffic, the driver's seat and a parked one (B1005).
import {vehicle,orb,sign,flats} from './art.js'

export const patrolPaint=0xf2f4f8
export function patrolCar(g,wear=0,tyres=0){
  const o=vehicle(g,'Car',patrolPaint,wear)
  orb(o,0x3d8bff,0,1.78,.2,.5,.22,.42)
  sign(o,'POLITSEI',0,2.45,0,1.7,.4,'#1851a9','#ffffff',true)
  return tyres?flats(o,'Car',tyres):o
}
