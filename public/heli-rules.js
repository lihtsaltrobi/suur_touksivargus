// B933: the player-flown helicopter "Kiil K-2" (a fictional make). Pure flight
// and landing rules, shared by the game, the server and the tests.
import {project} from './projection.js'

// The pad stands at the real Linnahall heliport by the harbour, on open land.
const [x,z]=project([24.7594,59.4475])
export const helipad={x,z,a:-Math.PI/4}
// Each pad has a helicopter of its own; key names it in the shared city state. B1395: the second one at the airport.
export const pads=[{key:'heli',name:'Linnahalli kopteriplats',...helipad},{key:'heli2',name:'lennujaam',x:3790,z:2240,a:-Math.PI/2}]
const kiil={speed:22,back:8,climb:6,sink:5,turn:1.1,spinUp:2.6,ceiling:150,
  land:3,skid:6,bump:9,crash:12,flare:6}
export const heli=kiil
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))

export const craft=(at)=>({x:at.x,y:at.y??0,z:at.z,a:at.a??0,vx:0,vy:0,vz:0,spin:0,landed:true,turnRate:0})

// One step. input {forward,turn,rise} in -1…1, ground(x,z) the floor or roof
// under the craft, blocked(x,y,z) whether a building fills that point.
// Returns 'crash', 'bump' (too hard a touchdown or a wall), 'land' or ''.
// B2069: h.spec: how this one flies (craft-types.js fly), the Kiil K-2 without it.
export function stepHeli(h,{forward=0,turn=0,rise=0},dt,ground,blocked){
  const heli=h.spec||kiil
  // The rotor spins up on the ground before it lifts; no lift below full speed.
  h.spin=Math.min(1,h.spin+dt/heli.spinUp)
  const floor=ground(h.x,h.z)
  if(h.landed){
    h.vx=h.vz=h.vy=0;h.y=floor;h.turnRate=0
    if(rise>0&&h.spin>=1){h.landed=false;h.vy=1}
    return ''
  }
  h.turnRate+=(turn*heli.turn-h.turnRate)*(1-Math.exp(-dt*3))
  h.a+=h.turnRate*dt
  // Gentle arcade: velocity eases towards what the stick asks for.
  const sin=Math.sin(h.a),cos=Math.cos(h.a),want=forward>0?forward*heli.speed:forward*heli.back,ease=1-Math.exp(-dt*1.1)
  h.vx+=(-sin*want-h.vx)*ease;h.vz+=(-cos*want-h.vz)*ease
  // Near the ground the descent eases off, so holding Shift sets it down softly.
  const high=h.y-floor,sink=high<heli.flare?heli.land*.8:heli.sink
  h.vy+=((rise>0?rise*heli.climb:rise*sink)-h.vy)*(1-Math.exp(-dt*2.5))
  let event=''
  for(const [axis,v] of [['x','vx'],['z','vz']]){
    const next={x:h.x,z:h.z,[axis]:h[axis]+h[v]*dt}
    if(!blocked(next.x,h.y,next.z)){h[axis]=next[axis];continue}
    if(Math.abs(h[v])>=heli.crash)return 'crash'
    h[v]*=-.3;event='bump'
  }
  h.y+=h.vy*dt
  if(h.y>floor+heli.ceiling){h.y=floor+heli.ceiling;h.vy=Math.min(0,h.vy)}
  const ground2=ground(h.x,h.z)
  if(h.y<=ground2)return touchdown(h,ground2)||event
  return event
}
// Landing only at low vertical and ground speed; harder bounces, hardest wrecks.
export function touchdown(h,floor){
  const heli=h.spec||kiil
  const down=Math.max(0,-h.vy),across=Math.hypot(h.vx,h.vz)
  h.y=floor
  if(down>heli.bump||across>heli.crash*1.5)return 'crash'
  if(down<=heli.land&&across<=heli.skid){Object.assign(h,{vx:0,vy:0,vz:0,landed:true,turnRate:0});return 'land'}
  h.vy=down*.35+1;h.vx*=.5;h.vz*=.5
  return 'bump'
}
export const canLeave=h=>!!h?.landed
// Visual tilt: nose down when flying forward, a bank into the turn.
export function tilt(h){
  const sin=Math.sin(h.a),cos=Math.cos(h.a),ahead=-(h.vx*sin+h.vz*cos)
  return {p:clamp(-ahead/(h.spec||kiil).speed*.3,-.3,.3),r:clamp(h.turnRate*.25,-.3,.3)}
}
// The snapshot field others draw: rotor speed and tilt, finite and bounded. k: 1 marks the plane (plane.js), which
// banks further; k: 2 the jet at Ämari (B1572); k: 3 the jetpack at Ämari (B1653, jetpack.js), which leans as the copter.
export function validHeli(o){
  if(!o||typeof o!=='object'||![o.s,o.p,o.r].every(Number.isFinite))return undefined
  const plane=o.k===1||o.k===2||Number.isInteger(o.k)&&o.k>=10&&o.k<=17, // B2152: 10 and up the airport's planes (plane-rules.js airLook)
    most=plane?1:.5,q={s:clamp(o.s,0,1),p:clamp(o.p,-.5,.5),r:clamp(o.r,-most,most)}
  if(plane||o.k===3)return {...q,k:o.k}
  return typeof o.t==='string'&&/^[a-z0-9]{2,8}$/.test(o.t)?{...q,t:o.t}:q // B2079: t: which make of one's own (seats.js vehicleOf)
}
// The shared parked craft in the city state: where it stands and who flies it.
// B2152: a plane of the airport taken from its stand: also when (`at`, seconds of the city clock) and whether it is wrecked.
export const airKey=/^air:(\d|s\d)$/
export const validAir=o=>{const {at,gone,...q}=o||{};return validCraft(q)&&Number.isFinite(at)&&(gone===undefined||gone===true)}
export const validCraft=o=>!!o&&[o.x,o.y,o.z,o.a].every(Number.isFinite)&&(o.owner===undefined||Number.isSafeInteger(o.owner))&&Object.keys(o).every(k=>['x','y','z','a','owner'].includes(k))
