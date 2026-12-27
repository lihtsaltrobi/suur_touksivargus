// B1591: the connected game controller (gamepad.js) as other modules need it, importing only tables, so any
// module can use it: a short rumble, and the pad's own mark for a key in the prompts.
import {roomMark} from './pad-rules.js'
import {streetMark} from './pad-street-rules.js'
// room: the mini-game the player is in; mode, act, cruise: what the street's buttons go by (pad-street-rules.js)
export const pad={on:false,xbox:false,room:'',mode:'foot',act:'',cruise:false}
const first=()=>[...(globalThis.navigator?.getGamepads?.()||[])].find(g=>g&&g.connected&&g.mapping==='standard')||null
export function rumble(strength=.5,ms=120){
  if(!pad.on)return
  try{const s=Math.max(0,Math.min(1,strength));first()?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:s,weakMagnitude:s*.6})}catch{}
}
// The button for a keyboard key (gamepad-rules.js keyOf), PlayStation or Xbox marks; the key itself without a pad.
const ps={E:'□',Space:'✕',X:'○',M:'Touchpad',O:'Create',Shift:'L3',Esc:'Options',Tab:'Options',Weapon:'L1'}
const xbox={E:'X',Space:'A',X:'B',M:'View',O:'View',Shift:'LS',Esc:'Menu',Tab:'☰',Weapon:'LB'}
export const glyph=key=>pad.on&&typeof key==='string'?roomMark(pad.room,key,pad.xbox)??(pad.room?null:streetMark(pad.mode,key,pad))??(pad.xbox?xbox:ps)[key]??key:key
