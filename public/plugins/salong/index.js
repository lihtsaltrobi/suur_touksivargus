// B2343: the car salon Neli Ratast (docs/salon.md), the room one walks into through its glass door (salon-street.js). It is room.js; what goes on in
// it needs the page (life.js), which puts itself in here (fill), so that the room can be looked at without one.
import {along} from '../../venues.js'
import {name,sites,out} from '../../salon-rules.js'
import {build} from './room.js'
import {spawn,sits} from './room-rules.js'

// The mark stands beside the way to the door of the hall in Tallinn; the one in Tartu has its door and its mark on the map.
const mark=out(sites[0],-4.5,11.5)
export const manifest={named:true,name,at:along(mark.x,mark.z),icon:'🚗',color:0xf2a900,peaceful:true}
let life=null,me=null
export const fill=q=>{life=q}
export function enter(w){
  me=w;const made=build(w);w.warp(spawn.x+((w.net?.id||0)%5-2)*.45,spawn.z,0);life?.enter(w,made)
}
export const tick=dt=>life?life.tick(dt):name
export const view=camera=>life?.view(camera)||false
// Who sits in a car there is seen sitting; oneself is not, one looks out of it.
export function pose(body,id,q){
  if(q.id===undefined||id===me?.net?.id)life?.mine(body)
  if(!sits(q.x,q.z))return
  const j=body.userData.joints;for(let i=0;i<2;i++){j.legs[i].rotation.set(1.5,0,0);j.shins[i].rotation.set(-1.1,0,0);j.arms[i].rotation.set(1.05,0,(i?1:-1)*.1);j.forearms[i].rotation.set(.4,0,0)}
  body.position.y=-.42
}
export const key=code=>life?.key(code)||false
export const exit=()=>life?.exit()
