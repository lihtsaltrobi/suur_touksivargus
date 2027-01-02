// B2232: the car workshop in the old machine works in Kopli (repair-rules.js), the room one walks into. It is room.js; what goes on in it needs the
// page (life.js), which puts itself in here (fill), so that the room can be looked at without one.
import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {remont} from '../../repair-rules.js'
import {build,front} from './room.js'
import {hall} from './room-rules.js'

export const manifest={named:true,name:remont.name,at:along(remont.x,remont.z),icon:'V',color:0xe2852a,peaceful:true}
export function* scenery(t){yield* front(t,remont,solid)}
let life=null
export const fill=q=>{life=q}
export function enter(w){
  build(w);life?.enter(w)
  const {x,z,a}=hall.spawn;w.warp(x+((w.net?.id||0)%5-2)*.3,z,a)
}
export const tick=dt=>life?life.tick(dt):manifest.name
export const exit=()=>life?.exit()
