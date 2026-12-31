// B2107: the works of every bin lorry in sight, whoever drives it or left it there: its lift with the bin on it, the press, the turning
// lamps and the beep when it backs. waste.js says what a round's lift does (lifts); the rules are waste-lorry-rules.js.
import {dispose} from './art.js'
import * as sound from './sound.js'
import {works} from './waste-art.js'
import * as L from './waste-lorry-rules.js'
import {liveryKey} from './waste-livery.js'
import {G,p,w,net,outside,camera,onFrame,seldom,everybody,testApi} from './game.js'

// ride's id -> {fell: when the rubbish fell (ms) or 0, y: the lift's height now}, filled by waste.js.
export const lifts=new Map()
// ride's id -> the player's firm the lorry belongs to {name, colour, sign} (B2108); those not here are Kolm Kotti's.
export const owners=new Map()
const held=new Map()
const idOf=q=>{if(q===p)return G.rideId;const v=net.rooms.city?.values;for(const k in v)if(k.startsWith('ride:prygi-')&&v[k]?.owner===q.id)return v[k].id;return ''}
// Where a round's lorry is for this page: {x, z, y, a, speed, o: its figure, driver} or null.
export function lorryOf(ride){
  if(p.ride===L.type&&G.rideId===ride)return {x:p.x,z:p.z,y:p.y,a:p.a,speed:p.speed||0,driver:'me',o:G.actors.get('me')}
  const v=net.rooms.city?.values['ride:'+ride];if(!v)return null
  if(v.owner)for(const q of w.others)if(q.id===v.owner&&q.ride===L.type){const o=G.actors.get(q.id);return {x:o?.position.x??q.x,z:o?.position.z??q.z,y:o?.position.y??q.y,a:o?.rotation.y??q.a,speed:q.speed||0,driver:q.id,o}}
  const o=G.parked.get(ride);return {x:v.x,z:v.z,y:o?.position.y,a:v.a,speed:0,driver:0,o}
}
export function draw(key,ride,o,speed){ // B2112: also for those of the street traffic (bin-lorries.js), before this module's own frame
  if(!o||Math.hypot(camera.position.x-o.position.x,camera.position.z-o.position.z)>220)return
  const of=owners.get(ride),is=of?liveryKey(of):'';let q=held.get(key);if(!q||q.o!==o||q.is!==is){if(q)dispose(q.w.g);q={o,is,w:works(outside,of),beep:0,was:''};held.set(key,q);q.w.g.name='Prügiauto tõstuk'}
  const g=q.w.g,l=lifts.get(ride),now=net.now(),ms=l?.fell?now-l.fell:-1
  g.visible=o.visible!==false;g.position.copy(o.position);g.quaternion.copy(o.quaternion);g.scale.copy(o.scale)
  const lift=l?l.fell?L.falling(ms):l.y:0,press=l?.fell?L.press(ms):0,backs=speed<-.25
  q.w.set(lift,press,(l||backs||Math.abs(speed)<7&&key!=='parked:'+ride)&&G.elapsed%.9<.62?1:0)
  const d=Math.hypot(p.x-o.position.x,p.z-o.position.z)
  if(backs&&d<60&&G.elapsed>q.beep){q.beep=G.elapsed+.95;if(d<35)sound.beep(true)}
  // The press is heard once, the plate against what it squeezes.
  const at=press>.9?'press':press>0?'on':'';if(at!==q.was){q.was=at;if(at==='press'&&d<45){sound.thud(2.4);sound.clang(d+10)}}
  q.seen=G.elapsed
}
onFrame(475.6,()=>{
  if(!w.game&&p.room==='city'){
    for(const v of G.rides)if(v.type===L.type)draw('parked:'+v.id,v.id,G.parked.get(v.id),0)
    for(const [id,{o,r}] of G.rolled)if(r.type===L.type)draw('roll:'+id,r.id,o,1)
    for(const q of everybody())if(q.ride===L.type&&q.room==='city')draw('p'+(q===p?'me':q.id),idOf(q),G.actors.get(q===p?'me':q.id),q.speed||0)
  }
  for(const [k,q] of held)if(q.seen!==G.elapsed){dispose(q.w.g);held.delete(k)}
  return held.size?undefined:seldom
})
testApi({binLorry:{lorryOf,lifts,held}})
