// B1144, B1145: the driving aids (ABS, traction and stability control) as a row in the Controls panel (H), like the
// aim assist: off, normal (the car as it always drove) or strong. Kept in this browser; motion.js reads aid.level.
import {levels,labels,known} from './driving-aids-rules.js'
import {aid} from './motion.js'
import {toast} from './hud.js'
import {onSetup,testApi} from './game.js'

try{aid.level=known(localStorage.getItem('aids'))}catch{}
export function choose(l){
  aid.level=known(l)
  try{localStorage.setItem('aids',aid.level)}catch{}
  mark()
}
const row=()=>'<p class=aids>Sõiduabi (ABS, veojõu- ja stabiilsuskontroll): '+levels.map(l=>'<button data-aids='+l+'>'+labels[l]+'</button>').join(' ')+'</p>'
function mark(){for(const b of document.querySelectorAll('[data-aids]'))b.setAttribute('aria-pressed',String(b.dataset.aids===aid.level))}
onSetup(()=>{
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-aids]')
    if(b){choose(b.dataset.aids);toast('Sõiduabi: '+labels[aid.level])}
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&!box.querySelector('.aids'))box.insertAdjacentHTML('beforeend',row())
    mark()
  }))
})
testApi({aids:{get level(){return aid.level},choose}})
