// B1163 (M095): aim assist (assist-rules.js) for a finger or a gamepad stick, on foot with a gun. input.js asks
// lookAssist for each look step from those; the setting is a row in the Controls panel (H), like the hit effects.
import {levels,labels,known,bearing,closeness,assist} from './assist-rules.js'
import {targetsNow,gun} from './weapons-play.js'
import {toast} from './hud.js'
import {onSetup,p,w,copter,G,testApi} from './game.js'

let level='weak'
try{level=known(localStorage.getItem('assist'))}catch{}
export function choose(l){
  level=known(l)
  try{localStorage.setItem('assist',level)}catch{}
  mark()
}
const row=()=>'<p class=assist>Sihtimisabi (puude ja puldiga): '+levels.map(l=>'<button data-assist='+l+'>'+labels[l]+'</button>').join(' ')+'</p>'
function mark(){for(const b of document.querySelectorAll('[data-assist]'))b.setAttribute('aria-pressed',String(b.dataset.assist===level))}
onSetup(()=>{
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-assist]')
    if(b){choose(b.dataset.assist);toast('Sihtimisabi: '+labels[level])}
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&!box.querySelector('.assist'))box.insertAdjacentHTML('beforeend',row())
    mark()
  }))
})
// The target nearest the crosshair: how far off it is and how much it pulls.
export function nearest(){
  const range=gun().range
  let best={off:0,c:0}
  for(const t of targetsNow(range)){
    const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz)
    if(d<1)continue
    const off=bearing(p.a,dx,dz),c=closeness(off,d,range)
    if(c>best.c)best={off,c,d}
  }
  return best
}
// One look step from a finger or a stick: unit is radians per step unit (input.js turns p.a by dx*unit).
export function lookAssist(dx,unit){
  // Only in a fight: aiming, or within two seconds of a shot, so looking round the street does not stick to people.
  if(!(G.aimHeld||G.elapsed-G.lastShot<2))return dx
  if(level==='off'||!dx||p.ride||p.seat||G.passenger||G.heli||G.boat||copter.flying||w.fists&&!w.game)return dx
  const {off,c}=nearest()
  return c?assist(level,dx,off,c,unit):dx
}
testApi({assist:{get level(){return level},choose,nearest,lookAssist}})
