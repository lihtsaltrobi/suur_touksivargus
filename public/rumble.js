// B1591: the connected game controller (gamepad.js) as other modules need it, importing only tables, so any
// module can use it: a short rumble, and the pad's own mark for a key in the prompts.
import {roomMark} from './pad-rules.js'
import {streetMark,restMark,forStreet} from './pad-street-rules.js'
import {B,mark} from './pad-buttons.js'
import {blow,left,LEAST} from './rumble-rules.js'
// room: the mini-game the player is in; mode, act, cruise: what the street's buttons go by (pad-street-rules.js)
export const pad={on:false,xbox:false,room:'',mode:'foot',act:'',cruise:false,tool:false,lorry:false,gears:false} // lorry, gears: in a lorry's cab, with its gears by hand (cab.js, B2114)
// B2140: a line of the phone about the ride, in the pad's words: K there is the seat's own button.
export const seated=text=>pad.on?forStreet(text,'seat',pad):text
// The mark of the wheel (or its key), for a line about a key that has no button of its own.
export const onWheel=key=>pad.on?mark(B.l1,pad.xbox)+'-ratas':key
export const first=()=>[...(globalThis.navigator?.getGamepads?.()||[])].find(g=>g&&g.connected&&g.mapping==='standard')||null
// B2141: the mixer. pulse(): something that happens once ([low, high, left, right, ms], rumble-rules.js). feel(): what lasts, given anew each
// picture by rumble-play.js, which also sends. The browser's order lasts longer than the time to the next, so a page that stops lets go.
const HOLD=130,OFTEN=45,pulses=[]
let power=1,sent=[0,0,0,0],when=0,able=null
export const setPower=v=>{power=v}
export function pulse(q){
  if(!pad.on||!power)return
  pulses.push({q,t:performance.now()});if(pulses.length>8)pulses.shift()
}
export const rumble=(strength=.5,ms=120)=>pulse(blow(Math.max(0,Math.min(1,strength)),ms))
export function mix(lasts,now){
  const out=[...lasts]
  for(let i=pulses.length;i--;){
    const {q,t}=pulses[i],k=left(q,now-t);if(!k){pulses.splice(i,1);continue}
    for(let j=0;j<4;j++)out[j]=Math.max(out[j],q[j]*k)
  }
  for(let j=0;j<4;j++){out[j]*=power;if(out[j]<LEAST)out[j]=0}
  return out
}
export function feel(lasts,now=performance.now()){
  if(now-when<OFTEN)return
  const quiet=!lasts.some(v=>v>=LEAST)&&!pulses.length;if(quiet&&!sent.some(Boolean))return
  const v=mix(lasts,now),still=!v.some(Boolean);if(still&&!sent.some(Boolean))return
  if(now-when<HOLD-50&&v.every((q,j)=>Math.abs(q-sent[j])<.04))return
  when=now;sent=v
  try{
    const motor=first()?.vibrationActuator;if(!motor)return
    able??=motor.effects?.includes('trigger-rumble')??false
    if(still)return void(motor.reset?motor.reset():motor.playEffect?.('dual-rumble',{duration:1,strongMagnitude:0,weakMagnitude:0}))
    const o={duration:HOLD,strongMagnitude:v[0],weakMagnitude:v[1]}
    if(able){o.leftTrigger=v[2];o.rightTrigger=v[3]}else o.weakMagnitude=Math.max(v[1],v[2]*.6,v[3]*.6) // no motors in the triggers: the light one tells it
    Promise.resolve(motor.playEffect?.(able?'trigger-rumble':'dual-rumble',o)).catch(()=>{})
  }catch{}
}
// The button for a keyboard key (gamepad-rules.js keyOf), PlayStation or Xbox marks; the key itself without a pad.
const base={E:B.square,Space:B.cross,X:B.circle,O:B.create,Shift:B.l3,Esc:B.options,Tab:B.options,Weapon:B.l1}
export const glyph=key=>pad.on&&typeof key==='string'?roomMark(pad.room,key,pad.xbox)??(pad.room?null:streetMark(pad.mode,key,pad))??(base[key]!==undefined?mark(base[key],pad.xbox):restMark(key,pad.xbox,pad.mode,pad.room))??key:key
