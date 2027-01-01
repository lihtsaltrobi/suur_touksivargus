import {actionHint,spare,showSpare} from './actions.js'
// Mouse, pointer lock, touch controls and looking around.
import {zoomed} from './aim.js'
import {roundsOf,cycle} from './weapons.js'
import {touchControls} from './touch.js'
import {canHurry} from './busride-rules.js'
import {turn} from './ride-look.js'
import {G,onSetup,onFrame,onUi,share,runKey,pad,touch,p,stats,w,canvas,ui,cab,copter} from './game.js'
import {tiltTo,armed,gun,shoot,sightFov} from './weapons-play.js'
import {lookAssist} from './assist.js'
import {lockLook,locked as lockedOn} from './lockon.js'
import {lookSpeed,invertY} from './camera-settings.js'
import {scaled} from './camera-settings-rules.js'
import {attack,blow} from './melee.js'
import {locked,releaseMouse,onRelease} from './pointer.js'
import {aimShown} from './hud-rules.js'
import {skiing} from './ski.js'
import {wheelDoes} from './camera-zoom-rules.js'
import {wheelView,pinchView,pinchDone} from './camera-zoom.js'
export {locked,releaseMouse}
const {keys}=G

export const mouseHint=document.querySelector('#mouseHint')
let drag=null,fallback,everLocked=false
// B1780: fingers on the view, and the distance between two of them while they pinch.
const fingers=new Map()
let pinch=null
const spread=()=>{const [a,b]=[...fingers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
const zoomWhere=()=>p.ride||p.seat||G.passenger?'ride':'foot'
// B1574: only while the mouse is free; the first minutes' hint line (menu.js) tells about Esc.
export function updateHint(){
  mouseHint.textContent=locked()?'':fallback?'Lohista vaate pööramiseks':'Klõpsa vaatamiseks'
}
// Browsers refuse a lock request for a moment after Esc. That is not a reason to
// switch to dragging for good, where a click fires a shot. Only a browser that
// has never locked the pointer falls back.
export function lockFailed(){
  if(everLocked)updateHint()
  else useDrag()
}
onRelease(()=>{drag=null})
// source: 'mouse', or 'touch' and 'pad', which get the aim assist (B1163, assist.js).
export function look(dx,dy,source='mouse'){
  [dx,dy]=scaled(dx,dy,lookSpeed(),invertY()) // B1132: the settings' view settings
  if(copter.flying)return copter.look(-dx*.004,dy*.004)
  const slow=1-(1-zoomed.look*sightFov()/zoomed.fov)*G.zoom
  dx*=slow;dy*=slow
  // B1164: locked on, a flick switches the target and a hard lock keeps the sideways turn; no aim assist on top.
  if(lockedOn()&&!(p.ride||p.seat||G.heli||G.boat||G.wheel||G.passenger))dx=lockLook(dx)
  else if(source!=='mouse'){const k=lookAssist(dx,.005);dy*=dx?Math.min(1,Math.abs(k/dx)):1;dx=k}
  if(G.bino){dx*=.2;dy*=.2} // B889: a steady hand through the binoculars
  // B943, B1380: passengers and drivers look the whole way round.
  if(p.ride||p.seat||G.heli||G.boat||G.wheel||G.passenger){G.vehicleLook=turn(G.vehicleLook,-dx*.005);G.lookedAt=G.elapsed}
  else p.a-=dx*.005
  G.pitch=tiltTo(G.pitch+dy*.004)
}
// A finger or button held on the view keeps it there.
export const looking=()=>!!drag
export const aboard=()=>!!(G.passenger||cab.riding||p.seat)
export function useDrag(){
  fallback=true
  updateHint()
}
onSetup(()=>{
  fallback=!canvas.requestPointerLock
  document.addEventListener('pointerlockerror',lockFailed)
  document.addEventListener('pointerlockchange',()=>{
    drag=null
    if(locked())everLocked=true
    if(locked()&&(ui.still||document.hidden))releaseMouse()
    updateHint()
  })
  window.addEventListener('blur',releaseMouse)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseMouse()})
  document.addEventListener('mousemove',e=>{
    if(locked()&&!ui.still)look(e.movementX,e.movementY)
  })
  canvas.onmousedown=e=>{
    if(ui.modal)return // B938: no shot or aim through an open phone or menu
    if(e.button===2&&(locked()||fallback))aim(true)
    if(e.button===0&&(locked()||fallback&&G.aimHeld))trigger(true)
  }
  canvas.addEventListener('wheel',e=>{
    // Shift turns a wheel into a sideways scroll in some browsers: deltaX then.
    const dy=e.deltaY||(e.shiftKey?e.deltaX:0)
    if(!locked()||w.game||ui.modal||!dy)return
    // B1780: the wheel zooms the view; while aiming or with Shift it changes the weapon as before.
    if(wheelDoes({aiming:G.aimHeld||G.zoom>.5,shift:e.shiftKey})==='view')return wheelView(zoomWhere(),dy,e.deltaMode)
    if(G.elapsed<nextWheel)return
    nextWheel=G.elapsed+.15
    if(G.scopeWheel?.(-Math.sign(dy)))return // B1511: the tower rifle's zoom levels
    nextWeapon(Math.sign(dy))
  },{passive:true})
  window.addEventListener('mouseup',e=>{if(e.button===2)G.aimHeld=false;if(e.button===0)G.fireHeld=false})
  // Unlocked clicks capture the mouse. Dragging remains available on touch and without Pointer Lock.
  // A finger on the touch stick or a button is not on the canvas, so any free
  // finger may look; one look drag at a time.
  canvas.onpointerdown=e=>{
    if(e.pointerType==='touch'&&!locked()&&!ui.still&&!w.game){
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      // B1780: a second finger on the view pinches it nearer or further instead of looking.
      if(fingers.size===2){drag=null;pinch=spread();canvas.setPointerCapture(e.pointerId);return}
    }
    if(locked()||ui.still||drag||pinch||e.pointerType==='mouse'&&!e.isPrimary)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    const finger=fingers.get(e.pointerId)
    if(finger){finger.x=e.clientX;finger.y=e.clientY}
    if(pinch&&finger){const now=spread();pinchView(zoomWhere(),pinch,now);pinch=now;return}
    if(locked()||ui.still||drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag.x=e.clientX;drag.y=e.clientY
    drag.distance+=Math.abs(dx)+Math.abs(dy)
    look(dx,dy,e.pointerType==='mouse'?'mouse':'touch')
  }
  const lift=e=>{if(fingers.delete(e.pointerId)&&pinch&&fingers.size<2){pinch=null;pinchDone()}}
  canvas.onpointercancel=e=>{drag=null;lift(e)}
  canvas.onpointerup=async e=>{
    lift(e)
    if(drag?.id!==e.pointerId)return
    const tap=drag.distance<5&&e.button===0
    drag=null
    if(!tap||ui.still||locked())return
    // The touch controls have a fire button, so a tap to look around does not shoot.
    if(e.pointerType!=='mouse'&&touch.on)return
    if(e.pointerType!=='mouse'||fallback)return ui.modal?undefined:G.fence&&!w.game?G.fence.cut():attack()
    try{await canvas.requestPointerLock()}catch{lockFailed()}
  }
  updateHint()
  share({pad:{on:false,forward:0,side:0,amount:0,sprint:false}})
  share({touch:touchControls({pad,fire:trigger,aim:()=>aim(!G.aimHeld),next:()=>{if(!w.game)weaponStep()},rest:showSpare})})
  canvas.oncontextmenu=e=>e.preventDefault()
})
// The mouse buttons and the touch buttons share these. With fists the trigger
// punches and the aim button kicks.
export function trigger(on){
  if(!on){G.fireHeld=false;return}
  if(ui.modal)return // B938: the touch fire button stays quiet while the phone or a menu is open
  if(!w.game&&G.fence)return G.fence.cut() // B2034: a sword in the hand (turniir.js)
  if(!w.game&&G.grabThrow?.())return // B1159: fire while carrying a thing throws it (grab.js)
  if(copter.flying)return copter.drop()
  if(G.heli||G.boat)return
  if(w.fists&&!w.game)blow('punch')
  else{G.fireHeld=true;shoot()}
}
export function aim(on){
  if(on&&ui.modal)return
  if(copter.flying||G.heli||G.boat)return
  if(!w.game&&G.fence)return G.fence.aim(on) // B2034: the shield
  if(w.fists&&!w.game){if(on)blow('kick')}
  else G.aimHeld=on
}
export function nextWeapon(step){if(copter.flying)return;G.selected=cycle(stats,G.selected,step);w.fists=false}
// B1574: the touch weapon chip: the next weapon, after the last one fists, then the first weapon again.
// 0 (melee.js) swaps fists and the gun, with its toast (B1910; it was B).
export function weaponStep(){
  if(copter.flying)return
  const {owned}=stats,last=owned.indexOf(G.selected)===owned.length-1
  if(w.fists&&owned.length&&G.selected!==owned[0])G.selected=owned[0]
  if(w.fists||last||!owned.length){runKey(new KeyboardEvent('keydown',{code:'Digit0'}));G.keys.delete('Digit0')}
  else nextWeapon(1)
}
let nextWheel=0
// Rooms read WASD from w.keys themselves (the skateboard), so the stick holds those keys too.
export const stickKeys=new Set()
export function stickToKeys(){
  stickKey('KeyW',pad.forward>.35);stickKey('KeyS',pad.forward<-.35);stickKey('KeyD',pad.side>.35);stickKey('KeyA',pad.side<-.35)
}
function stickKey(code,on){
  if(on&&pad.on){if(!stickKeys.has(code)){stickKeys.add(code);keys.add(code)}}
  else if(stickKeys.delete(code))keys.delete(code)
}
// B1574: the situation the touch buttons follow (touch-rules.js decides which show).
let hitAt=-99,fell=0
// A fist fight: a blow given or taken a moment ago.
function fighting(){
  if(G.fireHeld||stats.health<fell-1)hitAt=G.elapsed
  fell=stats.health;return G.elapsed-hitAt<8
}
export function touchState(){
  const city=!w.game,foot=!p.ride&&!p.seat&&!G.passenger&&!cab.riding,fists=!!w.fists&&city
  const below=G.sub?.places()
  const mode=copter.flying?'drone':G.heli?'craft':G.boat?.dive||below?.rider?'sub':G.boat||G.wheel?'boat':skiing(p.ride)?'ski':p.ride?'drive':foot?'foot':'seat'
  // Only something to do here shows the yellow button.
  const prompt=actionHint()
  return {mode,spare:city&&touch.on&&spare().length>0,fence:city&&foot&&!!G.fence,deep:G.boat?.dive?.depth>5||!!below?.deep,post:below?.post,next:below?.next,rider:!!below?.rider,room:w.game?p.room:'',court:city&&G.courtKeys||null,fists:fists&&!G.fence,aiming:G.aimHeld,
    armed:!w.game?.manifest.peaceful&&!p.carry,
    weapon:fists?stats.owned.length?'Võta relv':'':city&&stats.owned.length?gun().name:'',
    rounds:w.rounds, // B2289: what the weapon's button says is left
    wreck:!!p.ride&&p.wear===3,fight:fists&&fighting(),
    grenades:city&&!copter.flying?stats.grenades|0:0,drone:city&&!copter.flying&&!!stats.drone,
    empty:city&&!fists&&!G.rifle&&!roundsOf(stats,armed()),snack:!!stats.snack,passenger:!!G.passenger,
    exit:(p.ride&&G.action?.key!=='U'&&!p.cab)||p.seat?'KeyE':w.game||cab.riding||copter.flying||!!G.objective&&(G.goalId==='courier'||G.goalId==='run'||G.goalId==='errand'||G.goalId==='turniir'&&!!G.fence)?'KeyX':null,
    // B1490: ⏩ presses K, the fast-forward of a bus, tram, train or coach ride and of an ordered taxi.
    umbrella:city?G.umbrella||null:null, // B1787 (umbrella.js)
    birds:city&&foot&&(!!G.bino||!!G.birdsNear?.()), // B2100: something to raise the binoculars for (birds.js)
    tool:city&&!!p.ride&&G.tool||'', // B2106: what the button of the plough does now (plough-street.js)
    song:city&&p.ride&&G.carSong||'', // B2291 (tyre-song.js)
    lorry:city&&G.cab?.at?G.cab.touch():null, // B2114 (cab.js)
    voice:!!G.voiceNear, // B1518: someone to talk to (voicechat.js)
    skip:city&&(cab.riding||canHurry(G.passenger)||!!G.sailing||!!G.flight||!!G.trainWait), // B1512: also on a ferry at sea; B1581: on a holiday flight; B2161: waiting for a train
    prompt}
}
onFrame(180,()=>stickToKeys())
onUi(400,()=>{
  const s=touchState(),show=aimShown({...s,touch:touch.on,peaceful:!!w.game?.manifest.peaceful,holding:!!G.holding})
  // B1650: the crosshair, its ring and the rounds show only while they mean something (hud-rules.js).
  for(const [k,on] of Object.entries(show))document.body.classList.toggle('no-'+k,!on)
  if(touch.on)touch.update(s)
})
