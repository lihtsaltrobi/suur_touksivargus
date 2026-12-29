// B1362: stand up in a bus, trolleybus, tram or coach and walk about inside it. G stands up or sits
// down, E on a free seat sits; WASD and the mouse walk and look as on foot. The spot is kept in the
// vehicle's own frame (buswalk-rules.js), so it is carried through braking, curves and stops, and
// it goes out in the snapshot (p.stand) so others draw you standing there inside the same vehicle.
import {cabin,clamp,toWorld,step,freeSeat,doorway,eye} from './buswalk-rules.js'
import {stride} from './physics.js'
import {dispose} from './art.js'
import {furnish as inside} from './bus-cabin.js'
import {seatEye} from './bus-cabin-rules.js'
import {at,upcoming} from './busride-rules.js'
import {openAt} from './trainride-rules.js'
import {names} from './busride.js'
import {daylightAt} from './clock.js'
import {toast} from './hud.js'
import {G,onKey,onPrompt,onFrame,ask,testApi,p,w,net,ui,pad,camera,seldom} from './game.js'

let stand=null,room=null,seated=null,chair=null
// B1438: the train seat you sit in (trainride.js sets it), in the cabin frame; null in a bus or standing.
export const seatIn=s=>{seated=s}
export const standing=()=>stand
// B1560: held by the collar (conductor.js): she moves you, not your keys; null lets go.
let held=null
export const hold=at=>{held=at}
// B2014 (mission-tram.js): thrown dz metres along the aisle, over some moments; fn(from, to): how far one gets, for who stands in the way.
let flung=0,barrier=null
export const fling=dz=>{flung+=dz}
export const block=fn=>{barrier=fn}
// B1478: the bus or tram seat you sat down in from the aisle (E Istu), in the cabin frame; you look out from it.
export const sitting=()=>chair
const local=()=>{const c=G.passenger&&!w.game&&cabin(G.passenger.body);return c||null}
// Others standing in the same vehicle, in its frame, so their seat does not count as free.
const others=v=>net.players.filter(q=>q.id!==net.id&&q.bus===v.id&&q.stand).map(q=>q.stand)
// B1478: the inside of a city bus, trolleybus or tram (bus-cabin.js), built only for the one you stand or sit in;
// its outside is hidden while you are in it (a coach has its own, coach-inside.js).
function furnish(v,c){
  if(v.kind===8||v.k.rail||room?.v===v)return
  unfurnish()
  room={v,made:inside(v,c),hid:[]}
}
function shell(on){
  if(!room)return
  if(!on){for(const [o,was] of room.hid)o.visible=was;room.hid=[]}
  else if(!room.hid.length)for(const part of room.v.parts)for(const o of part.children)if(!o.userData.cabin){room.hid.push([o,o.visible]);o.visible=false}
  for(const g of room.made.groups)g.visible=on
}
function unfurnish(){if(room){shell(false);for(const g of room.made.groups)dispose(g);room=null}}
export function up(at){
  const v=G.passenger,c=local()
  if(!c||stand)return
  // From the seat into the aisle, facing where you looked (B1438: beside your train seat).
  at??=chair;chair=null
  stand={v,...clamp(c,at?.x??0,at?.z??0),a:G.vehicleLook}
  furnish(v,c)
  if(!v.r.special)toast('Seisad · WASD kõnnib, G või E vabal istmel istub')
}
// G (and the train's own seat) sit as before: back in your seat, seen from outside. B1478: E Istu (here=true) sits
// on the free seat beside you in a bus or tram, looking the way it faces.
export function sit(here=false){
  if(!stand)return
  const c=local(),v=stand.v,s=here&&!c.train&&v.kind!==8&&freeSeat(c,stand.x,stand.z,others(v))
  stand=null;p.moving=false
  if(s){chair={v,x:s.x,z:s.z,a:s.a||0};G.vehicleLook=chair.a}
  toast('Istud')
}
onKey(44,e=>{
  if(e.code!=='KeyG'||e.repeat||!local()||G.passenger.r.special)return
  stand?sit():up(chair)
  return true
})
onPrompt(49,()=>{
  // At a stop E still steps out (busride.js, by the nearest door); G sits there.
  if(!stand||!local()||at(stand.v)>=0||stand.v.r.special)return
  const c=local()
  if(freeSeat(c,stand.x,stand.z,others(stand.v)))return ask('E','Istu',()=>sit(true))
})
// rides.js carry() asks this each frame while you are a passenger: true when standing moved you.
// B2261: G.inCabin: where you are in the vehicle's own frame, {x,z,a}. The legs, the breath and the lean go by it (footfall.js, sync.js):
// by the place in the world one walked down the aisle at the speed of the train.
export function walk(v,dt){
  const there=ride(v,dt)
  G.inCabin=there?stand||(chair?.v===v?chair:null)||seated:middle
  return there
}
const middle={x:0,z:0,a:0}
function ride(v,dt){
  const c=local()
  if(!stand&&seated&&c?.train){
    // Sitting in a train seat: there, facing the way the seat does.
    const at=toWorld(c,v.boxes,seated.x,seated.z)
    p.x=at.x;p.y=at.y;p.z=at.z;p.a=at.a+(seated.face<0?0:Math.PI)
    return true
  }
  if(!stand&&chair?.v===v&&c){
    const at=toWorld(c,v.boxes,chair.x,chair.z)
    p.x=at.x;p.y=at.y;p.z=at.z;p.a=at.a+chair.a;p.moving=false
    return true
  }
  if(!stand||stand.v!==v||!c)return false
  if(held){
    Object.assign(stand,clamp(c,held.x,held.z));stand.a=G.vehicleLook
    const at=toWorld(c,v.boxes,stand.x,stand.z)
    p.x=at.x;p.y=at.y;p.z=at.z;p.a=at.a+stand.a;p.moving=false
    return true
  }
  const key=k=>!ui.still&&G.keys.has(k)?1:0
  const stick=!ui.still&&pad.on
  const [ahead,across]=stride(stick?pad.forward:key('KeyW')-key('KeyS'),stick?pad.side:key('KeyD')-key('KeyA'))
  G.vehicleLook+=(key('ArrowLeft')-key('ArrowRight'))*dt*2
  stand.a=G.vehicleLook
  const speed=(key('ShiftLeft')||key('ShiftRight')||stick&&pad.sprint?2.6:1.5)*(stick?Math.max(.35,pad.amount):1)
  const was=stand.z
  Object.assign(stand,step(c,stand,ahead,across,speed,dt))
  if(flung){const by=Math.abs(flung)<.03?flung:flung*Math.min(1,dt*6);flung-=by;Object.assign(stand,clamp(c,stand.x,stand.z+by))}
  if(barrier)stand.z=barrier(was,stand.z)
  const at=toWorld(c,v.boxes,stand.x,stand.z)
  p.x=at.x;p.y=at.y;p.z=at.z;p.a=at.a+stand.a
  p.moving=!!(ahead||across)
  return true
}
// Where you step out when the ride ends while you stand: beside the nearest door.
export function doorOut(v){
  const c=local()
  // B1438: out of a train by the door nearest your seat, onto the platform side.
  const from=stand?.v===v?stand:chair?.v===v?chair:c?.train&&seated
  if(!from||!c)return null
  const i=Math.max(0,v.next-1),d=doorway(c.train?openAt(c,v.r,i):c,from.z),side=c.train?v.r.sides?.[i]??1:1
  return toWorld(c,v.boxes,d.x*side,d.z)
}
// Before view.js reads it: a ride that ended or a reload (busride.js reseat) leaves you seated.
onFrame(107,()=>{
  if(!G.passenger)G.inCabin=null
  if(!G.passenger&&!stand&&!chair&&!room)return seldom
  const v=(stand||chair)?.v
  if(v&&(G.passenger!==v||w.game)){stand=chair=null;unfurnish()}else if(room&&(!G.passenger||G.passenger!==room.v))unfurnish()
})
// With the snapshot: the cabin spot, which the server clamps to that kind's cabin.
onFrame(226,()=>{
  const s=stand||chair&&{...chair,sit:1}||p.bus&&local()?.train&&seated&&{...seated,a:seated.face<0?0:Math.PI,sit:1}
  p.stand=s&&p.bus?{x:Math.round(s.x*100)/100,z:Math.round(s.z*100)/100,a:Math.round(s.a*1000)/1000,...s.sit&&{sit:1}}:undefined
})
// After view.js (500) and the coach's window seat (505): a short camera behind you, inside the walls.
// B1478: in a bus seat the eye is over the cushion, turned with the free look; the shell is hidden while you are in.
onFrame(506,()=>{
  const v=G.passenger,c=local(),me=G.actors.get('me')
  shell(!!(stand||chair)&&!!c)
  if(!G.passenger&&!stand&&!chair)return seldom
  if(!c||!(stand||chair))return
  if(stand){
    const e=eye(c,stand,G.pitch),at=toWorld(c,v.boxes,e.x,e.z)
    camera.position.set(at.x,at.y+e.y,at.z)
    camera.rotation.set(-G.pitch,at.a+stand.a,0,'YXZ')
    me.visible=e.d>.6
  }else{
    const e=seatEye(c,chair),at=toWorld(c,v.boxes,e.x,e.z)
    camera.position.set(at.x,at.y+e.y,at.z)
    camera.rotation.set(-G.pitch*.8,at.a+G.vehicleLook,0,'YXZ')
    me.visible=false
  }
  G.cabin=true
  if(room?.v===v){
    room.made.day(daylightAt(G.minutes))
    const all=names(v),here=at(v)
    room.made.tell(v.r.ref+' → '+v.r.to,(here>=0?'Peatus: ':'Järgmine: ')+(all[here>=0?here:upcoming(v)]||v.r.to))
  }
})
testApi({buswalk:{
  get stand(){return stand&&{x:stand.x,z:stand.z,a:stand.a,id:stand.v.id}},
  get chair(){return chair&&{x:chair.x,z:chair.z,a:chair.a,id:chair.v.id}},
  // The cabin you are in: triangles drawn, and whether its shell is hidden.
  room:()=>room&&{id:room.v.id,triangles:room.made.size(),inside:room.made.groups[0].visible,hidden:room.hid.length},
  put(z){if(stand)Object.assign(stand,clamp(cabin(stand.v.body),0,z))},
  up,sit,face(a){G.vehicleLook=a;if(stand)stand.a=a},
  cabin:mode=>cabin(mode),
  // The world point at the middle of a vehicle's rear (the last section's back wall), for checks.
  rear(v){const c=cabin(v.body);return toWorld(c,v.boxes,0,c.end)},
  seat:()=>!!stand&&!!freeSeat(local(),stand.x,stand.z,others(stand.v)),
  furnished:()=>room?.v.id||''
}})
