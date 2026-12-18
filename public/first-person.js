// B1134: the , key swaps first and third person (first-person-rules.js); view.js places the camera. B1135: and then
// the cinematic camera (cinema.js), round again. Kept in this browser.
import {label,next,views} from './first-person-rules.js'
import {toast} from './hud.js'
import {onKey,ui,testApi} from './game.js'

let view='third'
try{const kept=localStorage.getItem('cameraView');view=views.includes(kept)?kept:localStorage.getItem('firstPerson')==='1'?'first':'third'}catch{}
export const firstPerson=()=>view==='first'
export const cinematic=()=>view==='cine'
export function toggleView(){
  view=next(view)
  try{localStorage.setItem('cameraView',view)}catch{}
  toast(label(view))
  return true
}
onKey(177,e=>{if(e.code==='Comma'&&!ui.modal)return toggleView()})
testApi({firstPerson:{get on(){return view==='first'},get view(){return view},toggle:toggleView}})
