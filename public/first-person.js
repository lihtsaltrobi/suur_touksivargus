// B1134: the , key swaps first and third person (first-person-rules.js); view.js places the camera. Kept in this
// browser.
import {label} from './first-person-rules.js'
import {toast} from './hud.js'
import {onKey,ui,testApi} from './game.js'

let on=false
try{on=localStorage.getItem('firstPerson')==='1'}catch{}
export const firstPerson=()=>on
export function toggleView(){
  on=!on
  try{localStorage.setItem('firstPerson',on?'1':'0')}catch{}
  toast(label(on))
  return true
}
onKey(177,e=>{if(e.code==='Comma'&&!ui.modal)return toggleView()})
testApi({firstPerson:{get on(){return on},toggle:toggleView}})
