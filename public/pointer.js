// Pointer lock, kept apart from input.js (B984): menus, the bus and the train only let go of the mouse, so they need
// not import input.js, which imports the weapons and through them the rides.
import {G,canvas} from './game.js'

export const locked=()=>document.pointerLockElement===canvas
const released=[]
// input.js forgets its look drag here.
export const onRelease=fn=>released.push(fn)
// B1967: the lock goes at the end of this turn, so a question asked in the world right after (question.js) can keep it.
let leaving=false
export function releaseMouse(){
  for(const fn of released)fn()
  G.aimHeld=G.fireHeld=false
  G.keys.clear()
  if(leaving||!locked())return
  leaving=true
  queueMicrotask(()=>{if(leaving&&locked())document.exitPointerLock();leaving=false})
}
export const keepMouse=()=>{leaving=false}
