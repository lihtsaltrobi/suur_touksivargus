// B2213: the bar in Kesk-Ameerika tänav (bar-rules.js), the room one walks into. It is room.js; what goes on in it needs the page (life.js), which
// puts itself in here (fill), so that the room can be looked at without one.
import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {baar} from '../../bar-rules.js'
import {build,front} from './room.js'
import {hall} from './room-rules.js'

export const manifest={named:true,name:baar.name,at:along(baar.x,baar.z),icon:'B',color:0x4fae7a,peaceful:true}
export function* scenery(t){yield* front(t,baar,solid)}
let life=null
export const fill=q=>{life=q}
export function enter(w){
  build(w);life?.enter(w)
  const {x,z,a}=hall.spawn;w.warp(x+((w.net?.id||0)%5-2)*.3,z,a)
}
export const tick=dt=>life?life.tick(dt):manifest.name
export const view=camera=>life?.view(camera)||false
export const exit=()=>life?.exit()
