// B1170 (M102): the cover system (takecover-rules.js). Ä (Quote), or R1 on a pad, on foot puts the player into cover
// against the nearest wall, parked car, bin, crate or low fence within 1.5 m: crouched behind low cover, flat against
// high cover. A and D (or the stick) slide along it and stop at its ends. Aiming pops out, over low cover or round
// the near end of high cover; letting go of aim goes back. The key again, a sprint, a jump or a push straight away
// leaves it. While in cover, shots from the far side stop in it (shielded() on p.hide, asked by the police, the gang
// and the camp soldiers; another player's client asks it of this player's snapshot in castShot).
// The pose travels in the player's snapshot as p.hide, so the others see it with no new messages.
// Keys reach this only while no window is open (keys.js stops them), so a menu neither starts cover nor, on closing,
// does anything by itself; inside cover, while a window is open, the player stays put.
import {rule,findCover,spotAt,intent,slide,peekOf,leaveWhy,hideOf,facing,shielded,clampAlong} from './takecover-rules.js'
import {nearby} from './shoulder.js'
import {inside} from './city.js'
import {vehicleSolids} from './rides.js'
import {aiming} from './weapons-play.js'
import {toast} from './hud.js'
import {G,onKey,onFrame,testApi,p,w,net,ui,copter,down,floor,everybody} from './game.js'

export const key='Quote'
let spot=null // the face, t along it, peek
let lastWhy=null,count=0,edge=0,checked=0
// On foot in the city, standing.
const able=()=>!w.game&&!p.ride&&!p.seat&&!G.passenger&&!G.heli&&!G.boat&&!G.wheel&&!copter.flying&&!down()&&!G.rescue&&!p.carry&&!p.swimming&&!p.climb
// What can be cover round x,z: the walls (lines of buildings and boxes), the props, the parked and standing vehicles.
function around(x,z){
  const boxes=[],lines=[],r=rule.reach+1
  for(const b of nearby(G.walls||[],x,z,r)){
    if(b.key)continue // a door's own leaf (doors.js) swings away
    if(!b.line){boxes.push(b);continue}
    for(const line of [b.line,...(b.holes||[])])for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i]
      if(Math.min(ax,bx)-r<x&&Math.max(ax,bx)+r>x&&Math.min(az,bz)-r<z&&Math.max(az,bz)+r>z)lines.push({ax,az,bx,bz,h:b.h,ref:b})
    }
  }
  for(const b of G.props||[])if(Math.abs(b.x-x)<r+3&&Math.abs(b.z-z)<r+3)boxes.push(b)
  for(const b of vehicleSolids())boxes.push(b)
  return {boxes,lines}
}
const blocked=(x,z,except)=>nearby(G.walls||[],x,z,1).some(b=>b!==except&&!b.key&&b.h>p.y+.32&&!(b.base>p.y+1.8)&&inside(b,x,z,.25))
function place(t){
  const s=spotAt(spot,t)
  if(blocked(s.x,s.z,spot.ref))return false
  p.x=s.x;p.z=s.z
  return true
}
export function enter(){
  if(spot||!able())return false
  const f=findCover(around(p.x,p.z),p.x,p.z,p.y)
  if(!f){toast('Siin pole millegi taha varjuda');return false}
  spot={...f,peek:null}
  if(!place(spot.t)){spot=null;toast('Siin pole millegi taha varjuda');return false}
  count++;lastWhy=null;edge=0;checked=G.elapsed
  G.footVel=null
  p.hide=hideOf(spot,false)
  return true
}
export function leave(why='key'){
  if(!spot)return
  // From a peek round a corner the player stays where they stepped out to.
  spot=null;lastWhy=why;edge=0
  delete p.hide
  p.moving=false
}
export const toggle=()=>spot?(leave('key'),false):enter()
// Is the face still there? A car may have driven off. Looked at a few times a second.
function stillThere(){
  const s=spotAt(spot,spot.t),f=findCover(around(s.x,s.z),s.x,s.z,p.y,rule.gap+.4)
  if(!f||f.nx*spot.nx+f.nz*spot.nz<.9)return false
  // A moved car: the face follows it.
  Object.assign(spot,{ox:f.ox,oz:f.oz,nx:f.nx,nz:f.nz,tx:f.tx,tz:f.tz,lo:f.lo,hi:f.hi,ref:f.ref,kind:f.kind,top:f.top})
  spot.t=clampAlong(f,f.tx*(s.x-f.ox)+f.tz*(s.z-f.oz))
  return true
}
// movement.js hands the frame over while in cover (G.inCover): true means this moved the player.
G.inCover=(dt,{forward,side,sprint,jump})=>{
  if(!spot)return false
  if(ui.modal){p.moving=false;return true} // a window open: stay put, nothing starts or ends
  let gone=false
  if(G.elapsed-checked>.25){checked=G.elapsed;gone=!stillThere()}
  const move=intent(p.a,forward,side),s=slide(spot,spot.t,move,dt)
  const why=leaveWhy({sprint,jump,away:s.away,gone,busy:!able()})
  if(why){leave(why);return false}
  const peek=aiming()?peekOf(spot,spot.t):null
  if(peek){
    spot.peek=peek
    place(peek.t)
    p.moving=false
  }else{
    spot.peek=null
    if(place(s.t))spot.t=s.t
    edge=s.edge
    p.moving=s.moving
  }
  p.y=floor(p.x,p.z,p.y+.3)
  const h=hideOf(spot,!!peek)
  if(!p.hide||p.hide.a!==h.a||p.hide.low!==h.low||p.hide.peek!==h.peek)p.hide=h
  return true
}
// Shots at this player: does the cover stop one from `from`? The shooters ask shielded(p.hide,…) themselves
// (takecover-rules.js), so no import cycle runs through here.
export const shields=from=>!!spot&&shielded(p.hide,p,from)
export const inCover=()=>!!spot
// The figures: back to the cover, crouched behind low cover; popped out they aim as usual.
onFrame(475,()=>{
  for(const q of everybody()){
    const hide=q===p?p.hide:q.hide
    if(!hide||hide.peek||q.ride)continue
    const o=G.actors.get(q===p?'me':q.id),j=o?.body?.userData?.joints
    if(!o||o.pose)continue
    o.rotation.y=facing(hide)
    if(!hide.low||!j)continue
    o.body.position.y=-.42
    for(const i of [0,1]){j.legs[i].rotation.x=1.25;j.shins[i].rotation.x=-1.95;j.arms[i].rotation.x=.55}
    j.body.rotation.x=(j.body.rotation.x||0)+.2
  }
})
onKey(116,e=>{
  if(e.code!==key)return
  toggle()
  return true
})
testApi({takeCover:{toggle,enter,leave,get on(){return !!spot},get spot(){return spot&&{kind:spot.kind,t:spot.t,lo:spot.lo,hi:spot.hi,nx:spot.nx,nz:spot.nz,peek:spot.peek?.kind||null}},
  get edge(){return edge},get lastWhy(){return lastWhy},get count(){return count},shields,get hide(){return p.hide||null},
  aim:on=>{G.aimHeld=on},get shot(){return {last:G.lastShot,held:!!G.fireHeld,aim:!!G.aimHeld}}}})
