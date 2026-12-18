// B1503: a friend's flashy car (friends-rules.js): his vehicle type in his paint, with his made-up vanity plate
// front and back. Facing -z like every vehicle, so the taxi's ride (taxi.js) can drive it.
import {T,vehicle,sign} from './art.js'

export function friendCar(g,f){
  const o=vehicle(g,f.car.type,f.car.color)
  const b=new T.Box3().setFromObject(o),y=b.min.y+.42
  for(const back of [true,false]){
    const m=sign(o,f.car.plate,0,y,back?b.max.z+.012:b.min.z-.012,.52,.12,'#f4f6f8','#101418')
    if(!back)m.rotation.y=Math.PI
  }
  return o
}
