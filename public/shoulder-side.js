// B1123, B1124: the shoulder the on-foot camera looks over (shoulder-side-rules.js). The middle mouse button or the
// full stop key swaps it; view.js moves the camera there and over the other shoulder when a wall is in the way.
import {swap,label} from './shoulder-side-rules.js'
import {toast} from './hud.js'
import {G,onKey,onSetup,canvas,p,ui,testApi} from './game.js'

let chosen=1
try{chosen=localStorage.getItem('shoulder')==='-1'?-1:1}catch{}
export const shoulderSide=()=>chosen
export function swapShoulder(){
  if(p.ride||G.passenger||p.seat)return false
  chosen=swap(chosen)
  try{localStorage.setItem('shoulder',String(chosen))}catch{}
  toast(label(chosen))
  return true
}
onKey(176,e=>{if(e.code==='Period'&&!ui.modal)return swapShoulder()})
onSetup(()=>canvas.addEventListener('mousedown',e=>{if(e.button===1&&!ui.modal){e.preventDefault();swapShoulder()}}))
testApi({shoulder:{get chosen(){return chosen},swap:swapShoulder,get used(){return G.shoulderUsed}}})
