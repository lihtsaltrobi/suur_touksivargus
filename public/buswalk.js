// B1362: stand up in a bus, trolleybus, tram or coach and walk about inside it. G stands up or sits
// down, E on a free seat sits; WASD and the mouse walk and look as on foot. The spot is kept in the
// vehicle's own frame (buswalk-rules.js), so it is carried through braking, curves and stops, and
// it goes out in the snapshot (p.stand) so others draw you standing there inside the same vehicle.
import {cabin,clamp,toWorld,step,freeSeat,doorway,eye} from './buswalk-rules.js'
import {stride} from './physics.js'
import {at} from './busride-rules.js'
import {box,cyl,group,batch,dispose} from './art.js'
import {toast} from './hud.js'
import {G,onKey,onPrompt,onFrame,ask,testApi,p,w,net,ui,pad,camera} from './game.js'

let stand=null,room=null,seated=null
// B1438: the train seat you sit in (trainride.js sets it), in the cabin frame; null in a bus or standing.
export const seatIn=s=>{seated=s}
export const standing=()=>stand
const local=()=>{const c=G.passenger&&!w.game&&cabin(G.passenger.kind);return c||null}
// Others standing in the same vehicle, in its frame, so their seat does not count as free.
const others=v=>net.players.filter(q=>q.id!==net.id&&q.bus===v.id&&q.stand).map(q=>q.stand)
// The seats, poles and walls of a city bus or tram, built only while you stand in it (a coach has its own).
function furnish(v,c){
  if(v.kind===8||v.k.rail||room?.v===v)return
  unfurnish()
  room={v,parts:[]}
  for(let i=0;i<c.n;i++){
    const g=group(v.parts[i]),at=i*(c.L+.4),f=c.floor,L=c.L
    box(g,0x4d535c,0,f-.01,0,2.4,.04,L-.3)
    box(g,0xe4e1d8,0,c.ceil,0,2.4,.05,L-.3)
    for(const d of [-1,1]){
      box(g,0xc9cdd2,d*1.21,(f+1.42)/2,0,.04,1.42-f,L-.3)
      box(g,0xc9cdd2,d*1.21,(2.44+c.ceil)/2,0,.04,c.ceil-2.44,L-.3)
      box(g,0xf2c230,d*.44,2.52,0,.04,.04,L-.8)
    }
    for(const s of c.seats)if(Math.abs(s.z-at)<L/2){
      const z=s.z-at
      box(g,0x2f4f8f,s.x,f+.42,z,s.hx*1.8,.1,.42)
      box(g,0x2f4f8f,s.x,f+.78,z+.2,s.hx*1.8,.62,.08)
      box(g,0x6c737c,s.x,f+.2,z,.06,.38,.06)
    }
    for(let z=-L/2+1.5;z<L/2-1;z+=2.4)for(const d of [-1,1])cyl(g,0xf2c230,d*.44,(f+2.52)/2,z,.05,2.52-f,.05)
    if(!i)box(g,0x2a2e35,c.cab.x,f+.6,c.cab.z,c.cab.hx*2,1.2,c.cab.hz*2)
    batch(g)
    room.parts.push(g)
  }
}
function unfurnish(){if(room){for(const g of room.parts)dispose(g);room=null}}
export function up(at){
  const v=G.passenger,c=local()
  if(!c||stand)return
  // From the seat into the aisle, facing where you looked (B1438: beside your train seat).
  stand={v,...clamp(c,at?.x??0,at?.z??0),a:G.vehicleLook}
  furnish(v,c)
  toast('Seisad · WASD kõnnib, G või E vabal istmel istub')
}
export function sit(){if(stand){stand=null;p.moving=false;toast('Istud')}}
onKey(44,e=>{
  if(e.code!=='KeyG'||e.repeat||!local())return
  stand?sit():up()
  return true
})
onPrompt(49,()=>{
  // At a stop E still steps out (busride.js, by the nearest door); G sits there.
  if(!stand||!local()||at(stand.v)>=0)return
  const c=local()
  if(freeSeat(c,stand.x,stand.z,others(stand.v)))return ask('E','Istu',sit)
})
// rides.js carry() asks this each frame while you are a passenger: true when standing moved you.
export function walk(v,dt){
  const c=local()
  if(!stand&&seated&&c?.train){
    // Sitting in a train seat: there, facing the way the seat does.
    const at=toWorld(c,v.boxes,seated.x,seated.z)
    p.x=at.x;p.y=at.y;p.z=at.z;p.a=at.a+(seated.face<0?0:Math.PI)
    return true
  }
  if(!stand||stand.v!==v||!c)return false
  const key=k=>!ui.modal&&G.keys.has(k)?1:0
  const stick=!ui.modal&&pad.on
  const [ahead,across]=stride(stick?pad.forward:key('KeyW')-key('KeyS'),stick?pad.side:key('KeyD')-key('KeyA'))
  G.vehicleLook+=(key('ArrowLeft')-key('ArrowRight'))*dt*2
  stand.a=G.vehicleLook
  const speed=(key('ShiftLeft')||key('ShiftRight')||stick&&pad.sprint?2.6:1.5)*(stick?Math.max(.35,pad.amount):1)
  Object.assign(stand,step(c,stand,ahead,across,speed,dt))
  const at=toWorld(c,v.boxes,stand.x,stand.z)
  p.x=at.x;p.y=at.y;p.z=at.z;p.a=at.a+stand.a
  p.moving=!!(ahead||across)
  return true
}
// Where you step out when the ride ends while you stand: beside the nearest door.
export function doorOut(v){
  const c=local()
  // B1438: out of a train by the door nearest your seat, onto the platform side.
  const from=stand?.v===v?stand:c?.train&&seated
  if(!from||!c)return null
  const d=doorway(c,from.z),side=c.train?v.r.sides?.[Math.max(0,v.next-1)]??1:1
  return toWorld(c,v.boxes,d.x*side,d.z)
}
// Before view.js reads it: a ride that ended or a reload (busride.js reseat) leaves you seated.
onFrame(107,()=>{if(stand&&(G.passenger!==stand.v||w.game)){stand=null;unfurnish()}else if(!G.passenger&&room)unfurnish()})
// With the snapshot: the cabin spot, which the server clamps to that kind's cabin.
onFrame(226,()=>{
  const s=stand||p.bus&&local()?.train&&seated&&{...seated,a:seated.face<0?0:Math.PI,sit:1}
  p.stand=s&&p.bus?{x:Math.round(s.x*100)/100,z:Math.round(s.z*100)/100,a:Math.round(s.a*1000)/1000,...s.sit&&{sit:1}}:undefined
})
// After view.js (500) and the coach's window seat (505): a short camera behind you, inside the walls.
onFrame(506,()=>{
  const v=G.passenger,c=local()
  if(!stand||!c)return
  const e=eye(c,stand,G.pitch),at=toWorld(c,v.boxes,e.x,e.z)
  camera.position.set(at.x,at.y+e.y,at.z)
  camera.rotation.set(-G.pitch,at.a+stand.a,0,'YXZ')
  G.cabin=true
  G.actors.get('me').visible=e.d>.6
})
testApi({buswalk:{
  get stand(){return stand&&{x:stand.x,z:stand.z,a:stand.a,id:stand.v.id}},
  up,sit,face(a){G.vehicleLook=a;if(stand)stand.a=a},
  cabin:mode=>cabin(mode),
  // The world point at the middle of a vehicle's rear (the last section's back wall), for checks.
  rear(v){const c=cabin(v.kind);return toWorld(c,v.boxes,0,c.end)},
  seat:()=>!!stand&&!!freeSeat(local(),stand.x,stand.z,others(stand.v)),
  furnished:()=>room?.v.id||''
}})
