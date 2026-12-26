// B1164 (M096): lock-on to a target (lockon-rules.js). Ö (Semicolon), or R3 on a pad, locks on to the best target near
// the crosshair, on foot, with a gun or fists; again lets go. A frame marker sits on the target and the view follows
// it as strongly as chosen in Controls (H). A mouse or stick flick moves the lock to the next target that way.
// While a menu, the phone or a dialog is open the lock waits (no follow, no marker), and opening one lets go of a held
// trigger, so closing it fires nothing by itself.
import {levels,labels,known,reachOf,letGo,cone,pick,next,track,broken,why,follow,followPitch,pitchTo,flick,lookThrough} from './lockon-rules.js'
import {bearing} from './assist-rules.js'
import {targetsNow,gun,tiltTo} from './weapons-play.js'
import {lineOfSight} from './police.js'
import {toast} from './hud.js'
import {G,onSetup,onKey,onFrame,onDrawn,testApi,p,w,ui,camera,copter,down,distance} from './game.js'
import {T} from './art.js'

export const key='Semicolon'
let level='soft'
try{level=known(localStorage.getItem('lockon'))}catch{}
export function choose(l){
  level=known(l)
  try{localStorage.setItem('lockon',level)}catch{}
  if(level==='off'&&lock)end('self',true)
  mark()
}
const row=()=>'<p class=lockon>Sihtmärgile lukustumine (Ö, puldil R3): '+levels.map(l=>'<button data-lockon='+l+'>'+labels[l]+'</button>').join(' ')+'</p>'
function mark(){for(const b of document.querySelectorAll('[data-lockon]'))b.setAttribute('aria-pressed',String(b.dataset.lockon===level))}

let lock=null // {ref, id, x, y, z, d, off, blind, looked}
let suspended=false,lastEnd=null,count=0,wasModal=false
const swipe={sum:0,at:-9,ready:0}
let marker=null
const v=new T.Vector3()
// On foot in the city or a game, standing, not flying the drone.
const able=()=>!p.ride&&!p.seat&&!G.passenger&&!G.heli&&!G.boat&&!copter.flying&&!down()&&!G.rescue&&!p.carry&&!w.game?.manifest.peaceful
const fists=()=>!!w.fists&&!w.game
const reach=()=>reachOf(gun().range,fists())
// The candidates as the rules see them: where each is, how far off the crosshair and how far away; seen only for the
// ones that could be chosen (within `wide` of the crosshair), since a sight line costs a walk along it.
function candidates(within,wide){
  const list=[]
  for(const q of targetsNow(within)){
    if(!q)continue
    const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)
    if(d<1||d>within)continue
    const off=bearing(p.a,dx,dz)
    const t={ref:q,id:q.id??null,x:q.x,y:q.y,z:q.z,d,off}
    if(wide&&Math.abs(off)<=wide(d))t.seen=lineOfSight(p,q,G.walls)
    list.push(t)
  }
  return list
}
const hold=t=>({ref:t.ref,id:t.id,x:t.x,y:t.y,z:t.z,d:t.d,off:t.off,blind:0,looked:G.elapsed})
export function start(){
  if(level==='off'){toast('Lukustumine on väljas · H → Juhtimine');return false}
  if(!able())return false
  const list=candidates(reach(),cone),i=pick(list,reach())
  if(i<0){toast('🎯 Pole kedagi, keda lukustada');return false}
  lock=hold(list[i]);count++;lastEnd=null
  toast('🎯 Lukus · '+labels[level])
  return true
}
export function end(reason='key',quiet=false){
  if(!lock)return
  lock=null;lastEnd=reason
  if(marker)marker.hidden=true
  if(!quiet)toast('🎯 '+(why[reason]||'lahti'))
}
export function toggle(){return lock?(end('key'),false):start()}
// One flick: the next target that way, if there is one.
function switchTo(dir){
  const r=reach(),list=candidates(r,()=>Math.PI/2),i=track(list,lock)
  const j=next(list,i>=0?list[i].off:lock.off,dir,r,i)
  if(j<0)return false
  lock=hold(list[j]);count++
  return true
}
// input.js: a look step while locked. A flick switches; hard keeps the sideways turn for itself.
export function lockLook(dx){
  if(!lock||ui.modal)return dx
  const dir=flick(swipe,dx,G.elapsed,level)
  if(dir)switchTo(dir)
  return lookThrough(level,dx)
}
export const locked=()=>!!lock
onFrame(166,dt=>{
  // B1164: a window coming up lets go of a held trigger, so its closing key or button does not set off a shot.
  if(ui.modal&&!wasModal)G.fireHeld=false
  wasModal=!!ui.modal
  if(!lock)return
  if(ui.modal){suspended=true;return}
  suspended=false
  if(level==='off'||!able())return end('self',true)
  const r=reach(),list=candidates(letGo(r)),i=track(list,lock),t=list[i]
  if(t){Object.assign(lock,{ref:t.ref,id:t.id,x:t.x,y:t.y,z:t.z,d:t.d,off:t.off})}
  // The sight line about seven times a second.
  if(t&&G.elapsed-lock.looked>.15){
    const seen=lineOfSight(p,t.ref,G.walls)
    lock.blind=seen?0:lock.blind+(G.elapsed-lock.looked);lock.looked=G.elapsed
  }
  // Not among the candidates: too far if it is still there past the reach (its position is live), else gone.
  const d=t?t.d:Math.hypot(lock.ref.x-p.x,lock.ref.z-p.z)
  const reason=broken({gone:!t&&!(d>letGo(r)),d,reach:r,blind:lock.blind,off:t?.off,level})
  if(reason)return end(reason)
  p.a-=follow(level,t.off,dt)
  G.pitch=tiltTo(G.pitch+followPitch(level,pitchTo(p.y,t.y,t.d)-G.pitch,dt))
})
// The marker: four corners round the target's chest, drawn after the frame so it sits where the target is drawn.
onDrawn(520,()=>{
  if(!marker)return
  if(!lock||suspended||ui.modal){if(!marker.hidden)marker.hidden=true;return}
  v.set(lock.x,lock.y+1.1,lock.z).project(camera)
  if(v.z>1){if(!marker.hidden)marker.hidden=true;return}
  if(marker.hidden)marker.hidden=false
  marker.dataset.level=level
  const size=Math.max(22,Math.min(64,900/Math.max(lock.d,1)))
  marker.style.width=marker.style.height=size.toFixed(0)+'px'
  marker.style.transform='translate('+((v.x+1)/2*innerWidth).toFixed(1)+'px,'+((1-v.y)/2*innerHeight).toFixed(1)+'px) translate(-50%,-50%)'
})
onKey(115,e=>{
  if(e.code!==key)return
  toggle()
  return true
})
onSetup(()=>{
  marker=document.createElement('div')
  marker.id='lockMark';marker.hidden=true;marker.setAttribute('aria-hidden','true')
  document.body.append(marker)
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-lockon]')
    if(b){choose(b.dataset.lockon);toast('Lukustumine: '+labels[level])}
  })
  document.getElementById('keys')?.addEventListener('click',()=>queueMicrotask(()=>{
    const box=document.querySelector('#panel[open] #controlsSettings')
    if(box&&!box.querySelector('.lockon'))box.insertAdjacentHTML('beforeend',row())
    mark()
  }))
})
testApi({lockon:{get level(){return level},choose,toggle,start,end,get locked(){return !!lock},get suspended(){return suspended},
  get target(){return lock&&{x:lock.x,z:lock.z,d:lock.d,off:lock.off,id:lock.id}},get ref(){return lock?.ref},
  get lastEnd(){return lastEnd},get count(){return count},get marker(){return marker&&!marker.hidden},distance:()=>lock?distance(lock):null}})
