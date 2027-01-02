// B2091: the submarine yard, the room: one walks in from the quay at Noblessner. The hall is hall.js. What goes on in it needs the page (life.js),
// which puts itself in here (fill), so that the room can be looked at without one.
import {solid} from '../../city.js'
import {along} from '../../venues.js'
import {yard} from '../../yard-rules.js'
import {build,front} from './hall.js'
import {hall,floor} from './hall-rules.js'

export const manifest={named:true,name:'Allveelaevahall',at:along(yard.door.x,yard.door.z),icon:'⚓',color:0xffc62b,peaceful:true}
export {floor}
export function* scenery(t){yield* front(t,solid)}
let life=null
export const fill=q=>{life=q}
export function enter(w){
  build(w,life?.minutes());life?.enter(w)
  const {x,z,a}=hall.spawn;w.warp(x+((w.net?.id||0)%5-2)*.35,z,a)
}
export const tick=dt=>life?life.tick(dt):manifest.name
export const pose=(body,id)=>life?.pose(body,id)
export const exit=()=>life?.exit()
