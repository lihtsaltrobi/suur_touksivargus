// B1591: the connected game controller (gamepad.js) as other modules need it, importing only tables, so any
// module can use it: a short rumble, and the pad's own mark for a key in the prompts.
import {roomMark} from './pad-rules.js'
import {streetMark,restMark,forStreet} from './pad-street-rules.js'
import {B,mark} from './pad-buttons.js'
// room: the mini-game the player is in; mode, act, cruise: what the street's buttons go by (pad-street-rules.js)
export const pad={on:false,xbox:false,room:'',mode:'foot',act:'',cruise:false}
// B2140: a line of the phone about the ride, in the pad's words: K there is the seat's own button.
export const seated=text=>pad.on?forStreet(text,'seat',pad):text
// The mark of the wheel (or its key), for a line about a key that has no button of its own.
export const onWheel=key=>pad.on?mark(B.l1,pad.xbox)+'-ratas':key
const first=()=>[...(globalThis.navigator?.getGamepads?.()||[])].find(g=>g&&g.connected&&g.mapping==='standard')||null
export function rumble(strength=.5,ms=120){
  if(!pad.on)return
  try{const s=Math.max(0,Math.min(1,strength));first()?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:s,weakMagnitude:s*.6})}catch{}
}
// The button for a keyboard key (gamepad-rules.js keyOf), PlayStation or Xbox marks; the key itself without a pad.
const base={E:B.square,Space:B.cross,X:B.circle,O:B.create,Shift:B.l3,Esc:B.options,Tab:B.options,Weapon:B.l1}
export const glyph=key=>pad.on&&typeof key==='string'?roomMark(pad.room,key,pad.xbox)??(pad.room?null:streetMark(pad.mode,key,pad))??(base[key]!==undefined?mark(base[key],pad.xbox):restMark(key,pad.xbox,pad.mode,pad.room))??key:key
