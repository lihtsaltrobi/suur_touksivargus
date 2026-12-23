// B1134: the , key swaps first and third person (first-person-rules.js); view.js places the camera. B1135: and then
// the cinematic camera (cinema.js), round again. Kept in this browser.
import {label,next,views} from './first-person-rules.js'
import {toast} from './hud.js'
import {onKey,ui,testApi} from './game.js'

let view='third'
try{const kept=localStorage.getItem('cameraView');view=views.includes(kept)?kept:localStorage.getItem('firstPerson')==='1'?'first':'third'}catch{}
// B1958: with the phone in the hand (phone-view.js) one looks through the eyes; the chosen view waits, is not kept anew
// and comes back by itself.
let eyes=false
export const throughEyes=on=>{eyes=!!on}
export const lent=()=>eyes&&view!=='first'
export const firstPerson=()=>view==='first'||eyes
export const cinematic=()=>view==='cine'&&!eyes
export function toggleView(){
  view=next(view)
  try{localStorage.setItem('cameraView',view)}catch{}
  toast(label(view))
  return true
}
onKey(177,e=>{if(e.code==='Comma'&&!ui.modal)return toggleView()})
testApi({firstPerson:{get on(){return view==='first'},get view(){return view},get lent(){return lent()},toggle:toggleView}})
