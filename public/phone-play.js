// B938: the phone and the mouse. Opening the phone frees the pointer at once so the cursor can
// reach its buttons; closing it with a click or a key takes the pointer back when it was locked
// before, so play goes on without an extra click. A click on the city while the phone is open
// only closes it (and locks), it never fires; in the camera app with the background blurred it picks the focus (B1312).
import {onSetup,phoneApp,canvas,ui} from './game.js'
import {locked,releaseMouse,lockFailed} from './input.js'
let relock=false
function lock(){
  if(ui.modal||locked())return
  // Some browsers refuse right after an unlock; then the next click on the city locks it (input.js).
  try{canvas.requestPointerLock()?.catch?.(lockFailed)}catch{lockFailed()}
}
onSetup(()=>{
  phoneApp.onOpen=()=>{relock=locked();releaseMouse()}
  // Esc gives no user activation, so only a click or another key can lock again.
  phoneApp.onClose=gesture=>{if(relock&&gesture)lock();relock=false}
  canvas.addEventListener('pointerdown',e=>{
    if(!phoneApp.open)return
    // Cancelling the pointerdown also drops the mousedown that would shoot or punch.
    e.preventDefault();e.stopImmediatePropagation()
    if(phoneApp.onTap?.(e))return // B1312: the camera app's focus
    phoneApp.close(false)
    if(e.pointerType==='mouse'&&e.button===0&&canvas.requestPointerLock)lock()
  },true)
})
