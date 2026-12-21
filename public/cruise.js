// B1694: cruise control (cruise-rules.js). C switches it on at the speed the vehicle goes and off again, ] or Numpad+
// sets it 5 km/h higher, [ or Numpad− lower (a gamepad: L1, and the D-pad up and down while it is on). It drives the
// vehicle's own throttle through rides.js ride(), so the physics stays the same; the speedometer shows "⟳ 50 km/h".
// Braking, a hit, a bend taken too tightly, a skid or getting out switches it off.
import {G,onKey,onUi,testApi,p,w,ui,copter} from './game.js'
import {toast} from './hud.js'
import {vehicles} from './motion.js'
import {fits,engage,adjust,control,after,label,why} from './cruise-rules.js'

let state=null,whose='',shown=null,last=null
const mine=()=>p.ride+'|'+(G.rideId||'')
// The player drives a motor vehicle of their own here (not a passenger, nor in a minigame, a boat or the helicopter).
const driving=()=>!!p.ride&&!w.game&&!G.passenger&&!p.seat&&!G.boat&&!G.heli&&!copter.flying&&fits(p.ride,vehicles[p.ride])
G.cruise=null
function off(reason,quiet){
  if(!state)return
  state=null;G.cruise=null;last=reason
  if(!quiet)toast(why[reason]||why.off)
}
function on(){
  const s=engage(p.speed||0,vehicles[p.ride])
  if(!s)return toast('Püsikiirus · sõida enne vähemalt 10 km/h')
  state=s;whose=mine();G.cruise=state;last=null
  toast('Püsikiirus '+label(s.set)+' · ] või [ muudab, pidur lülitab välja')
}
// The pedal to drive with this frame, in place of the driver's own (rides.js ride()).
export function cruisePedal(dt,pedal,brake){
  if(!state)return pedal
  if(!driving()||mine()!==whose){off('left',true);return pedal}
  const r=control(state,{speed:p.speed||0,pedal,brake,dt})
  if(r.off){off(r.off);return pedal}
  state.i=r.i;state.out=r.throttle
  return r.throttle
}
// A walker or an officer met on the way (rides.js onContact) is a hit too.
export const cruiseOff=reason=>off(reason)
// After the physics step: impact (m/s), the turn made (rad).
export function cruiseAfter(dt,impact,turn){
  if(!state)return
  const reason=after({impact,speed:p.speed||0,turn,dt,side:p.side||0,wrecked:p.wear>=3})
  if(reason)off(reason)
}
// Before the HUD keys (20), where C would open the wardrobe; after the coach (16) and the train (15.5), whose C is
// a passenger's and never a driver's.
onKey(18,function cruiseKeys(e){
  if(!['KeyC','BracketRight','BracketLeft','NumpadAdd','NumpadSubtract'].includes(e.code)||ui.modal||!driving())return
  if(e.code==='KeyC'){state?off('off'):on();return true}
  if(!state)return
  state.set=adjust(state.set,e.code==='BracketRight'||e.code==='NumpadAdd'?1:-1,vehicles[p.ride])
  return true
})
onUi(63,()=>{
  if(state&&(!driving()||mine()!==whose))off('left',true)
  const el=document.getElementById('cruise');if(!el)return
  const text=state?label(state.set):''
  if(text!==shown){shown=text;el.textContent=text;el.hidden=!text}
})
testApi({cruise:{get on(){return !!state},get set(){return state?state.set:null},get last(){return last},get throttle(){return state?state.out??null:null},
  toggle(){state?off('off'):driving()&&on()},adjust(dir){if(state)state.set=adjust(state.set,dir,vehicles[p.ride])}}})
