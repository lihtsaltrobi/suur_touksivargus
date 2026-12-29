// B1159 (M091): grabbing and moving the loose things of the street (grab-rules.js). F, or the pad's □ when one is
// within reach, grabs the nearest: a cone, a box, a crate or a café chair is carried, a wheelie bin dragged on a
// slower walk. F again lets it go with the player's own speed; fire (click, R2) while carrying throws it the way one
// aims. The holding, the flight and the shared rest spot are things.js (lift, hurl), the E prompts breakables.js.
// A menu drops nothing, and the key or click that closed it does nothing for a moment (door-rules.js calm).
import {thingsNear} from './props-rules.js'
import {things} from './thing-rules.js'
import {classOf,free,throwOf,dropOf,burden,settled,grabbable,reach,step} from './grab-rules.js'
import {chooser} from './nearest.js'
import {lift,regrab,lying,hurl,holding} from './things.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,w,ui,town,onFrame,onUi,onKey,onSetup,testApi,down} from './game.js'
import {toward,linearRate} from './frame-rules.js'

let calmFrom=-Infinity,wasModal=false,near=null,lastX=0,lastZ=0,vx=0,vz=0
const clock=()=>performance.now()/1000
const state=()=>({game:!!w.game,room:p.room,ride:p.ride,seat:p.seat,carry:p.carry,swimming:p.swimming,down:down()||!!G.rescue||!!G.boat||!!G.wheel||!!G.heli||!!G.passenger,modal:!!ui.modal,holding:!!holding()})
// wasModal: no frame has gone by yet since a window closed (the key or click that closed it is still being handled).
const calm=()=>!ui.modal&&!wasModal&&settled(calmFrom,clock())
// A crate of rides.js (the big ones by the start) keeps its own F.
const crateNear=()=>p.carry||[...G.blocks.values()].some(o=>Math.hypot(o.position.x-p.x,o.position.z-p.z)<2.7)
function candidates(){
  const out=[],by=[]
  for(const t of town.tiles.values()){
    if(!t.things||Math.abs(t.x-p.x)>152||Math.abs(t.z-p.z)>152)continue
    by.length=0;thingsNear(t,p.x,p.z,3,by)
    for(const q of by)if(Math.abs(q.x-p.x)<3&&Math.abs(q.z-p.z)<3)out.push(q)
  }
  // Again: what lies where it was dropped or thrown.
  for(const o of lying())if(Math.abs(o.x-p.x)<3&&Math.abs(o.z-p.z)<3)out.push(o)
  return out
}
// B1156: of several within reach the one in front, none behind a wall, the last one held (nearest.js).
const picks=chooser('grab')
const nearest=(list,me)=>picks.pick(list.filter(q=>!q.was&&grabbable(q.kind)&&Math.abs((q.y??me.y)-me.y)<=step),{reach})
export function grab(q=nearest(candidates(),p)){
  if(!q||!free(state())||!calm())return false
  if(!(q.body?regrab(q):lift(q)))return false
  sound.thud(1)
  if(classOf(q.kind)==='drag')toast('Lohistad · '+things[q.kind].name+' · F laseb lahti')
  return true
}
// Let go: it falls with the player's own velocity.
export function release(){
  const h=holding()
  if(!h||!calm())return false
  const d=dropOf(vx,vz,p.a)
  return hurl(h.mode==='drag'?0:d.v,h.mode==='drag'?p.a:d.a,0)
}
// Fire while carrying: thrown the way one aims, up as far as the view looks up.
export function toss(){
  const h=holding()
  if(!h||w.game)return false
  if(!calm())return true
  const t=throwOf(h.kind,.2-(G.pitch||0))
  if(!t){toast(things[h.kind].name+' on viskamiseks liiga raske · F laseb lahti');return true}
  sound.thud(2)
  return hurl(t.v,p.a,t.u)
}
// keys.js: F. True when it was ours.
export function press(){
  if(w.game)return false
  if(holding())return release()||true
  if(crateNear())return false
  return grab()
}
G.grabThrow=toss // input.js trigger(): fire while carrying throws
// Any key or click while a window is open (the one that closes it too) starts the calm again; so does every frame.
const mark=()=>{if(ui.modal)calmFrom=clock()}
onKey(1,e=>{mark()})
onSetup(()=>{for(const k of ['pointerdown','mousedown','keydown'])addEventListener(k,mark,true)})
onUi(104,()=>{near=!w.game&&p.room==='city'&&!holding()&&free(state())?nearest(candidates(),p):null;G.holding=!!holding();G.grabNear=!!near||G.holding})
onFrame(225,dt=>{
  // B1164's pattern: a window coming up marks the time, so its closing key or click does nothing.
  // and the first frame after it closed too, so a slow frame between the closing key and the next one is no gap.
  if(ui.modal||wasModal)calmFrom=clock()
  wasModal=!!ui.modal
  if(dt>0){const k=toward(linearRate(8),dt);vx+=((p.x-lastX)/dt-vx)*k;vz+=((p.z-lastZ)/dt-vz)*k}
  if(Math.abs(p.x-lastX)>5||Math.abs(p.z-lastZ)>5)vx=vz=0
  lastX=p.x;lastZ=p.z
  const h=holding()
  if(h)G.pace=(G.pace??1)*burden(h.kind) // after uphill.js (223) and powers.js (224)
})
testApi({grab:{press,grab:()=>grab(),release,toss,holding,near:()=>near&&{kind:near.kind,x:near.x,z:near.z,mode:classOf(near.kind)},
  get calm(){return calm()},get pace(){return G.pace},get velocity(){return [vx,vz]}}})
