// B2084: the casino Kuldne Tamm at the corner of Kreutzwaldi and Gonsiori (docs/casino.md). front.js is the house's street side; the rooms (room.js),
// the people and what one does there need the page (life.js), which puts itself in here.
import {along} from '../../venues.js'
import {marker} from './front-rules.js'
import {front} from './front.js'
import {way} from '../../room-door.js'
import {L,low,spawn,floorAt} from './plan.js'

export const manifest={name:'Kasiino Kuldne Tamm',at:along(marker.x,marker.z),icon:'♠',color:0xe0a83a,peaceful:true}
export function* scenery(t){yield* front(t)}
let life=null
export const fill=q=>{life=q}
export function enter(w){
  way(w,0,L.foyer.z1,Math.PI,{half:L.foyer.door.half-.35,draw:false});w.solids=low
  w.warp(spawn.x+((w.net?.id||0)%5-2)*.35,spawn.z,spawn.a);life?.enter(w)
}
export const tick=dt=>life?life.tick(dt):manifest.name
export const view=camera=>life?.view(camera)||false
export const key=code=>{life?.key(code)}
export const floor=(x,z,y)=>life?.floor(x,z,y)??floorAt(x,z,y)
export const arm=(...at)=>life?.arm(...at)??Infinity
export const exit=()=>life?.exit()
export const lift={get x(){return life?.lift.x??0},get z(){return life?.lift.z??0}}
