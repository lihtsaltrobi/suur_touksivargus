// B1587: play with a game controller. What the buttons, the sticks and the triggers do goes by what the player is doing
// (pad-street-rules.js, gamepad-rules.js): on foot R2 fires and L2 aims, at a wheel they are the pedals, in the air up and
// down. The right stick looks round. A button holds the key the keyboard would, sent the way the touch buttons send theirs. A short rumble on a hit, where the pad can.
import {skiing} from './ski.js'
import {B,keyOf,stick,turn,sticks,menuMove,menuPress,stickDir,steps,nearest} from './gamepad-rules.js'
import {modeOf,firstLine} from './pad-street-rules.js'
import {onHorse} from './riding-rules.js'
import {tank} from './tank-rules.js'
import {roomKey,MAP_HOLD} from './pad-rules.js'
import {inertia} from './camera-follow-rules.js'
import {deadZone} from './camera-settings.js'
import {look,trigger,aim,nextWeapon} from './input.js'
import {toast} from './hud.js'
import {write as letters,writes,quick} from './pad-write.js'
import {asking,key as answerKey,move as move1} from './question.js'
import {pad as connected,rumble} from './rumble.js'
import {active as scene} from './cutscene.js' // B2013: a question left open under a scene does not take its ✕
import {onFrame,onSetup,testApi,pad,p,w,ui,G,cab,copter,phoneApp} from './game.js'

const held=new Map() // button index -> key code held for it
let viewAt=null // B1982: since when View (Create) is down, until it has opened something
let before='foot',was=[],using=false,name='',fired=false,aimed=false
const swing=[0,0] // B1127: the eased turn of the right stick, per second
// B1614: with a menu or panel open the key goes to its focused element, so the dialog's own key handler hears it
// (one on document.body would never reach it). A synthetic Enter or E does not press a button by itself, so the
// focused button is clicked; a synthetic Escape does not cancel a dialog, so one still open afterwards is closed.
function send(code,type){
  const dialog=top() // the window on top, not the first open one in the page (the phone under a panel)
  if(!dialog)return document.body.dispatchEvent(new KeyboardEvent(type,{code,key:'',bubbles:true}))
  const at=dialog.contains(document.activeElement)?document.activeElement:dialog
  if(type==='keydown'&&(code==='ArrowUp'||code==='ArrowDown')&&!dialog.contains(document.activeElement))dialog.querySelector('button:not(.close)')?.focus()
  const e=new KeyboardEvent(type,{code,key:code.startsWith('Arrow')?code:'',bubbles:true,cancelable:true})
  at.dispatchEvent(e)
  if(type!=='keydown'||e.defaultPrevented)return
  if((code==='Enter'||code==='KeyE')&&at instanceof HTMLButtonElement)at.click()
  else if(code==='Escape'&&dialog.open)dialog.close()
}
const first=()=>[...(navigator.getGamepads?.()||[])].find(g=>g&&g.connected&&g.mapping==='standard')||null
// B1614: menus. The window on top: a modal one (showModal) before the phone (show), the one holding the focus first.
function top(){
  const open=[...document.querySelectorAll('dialog[open]')],modal=open.filter(d=>d.matches(':modal'))
  const list=modal.length?modal:open
  return list.find(d=>d.contains(document.activeElement))||list.at(-1)||null
}
const focusable='button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])'
// The choices of a window, the ×, the phone's back arrow and its home bar left out (○ is all three), unless nothing else is there.
const shut='.close,[aria-label^="Sulge"],#phoneBack,#phoneHome'
function choices(d){
  const all=[...d.querySelectorAll(focusable)].filter(e=>!e.disabled&&e.getClientRects().length&&!e.closest('[hidden],[inert]')&&getComputedStyle(e).visibility!=='hidden')
  const real=all.filter(e=>!e.matches(shut))
  return real.length?real:all
}
function show(e){document.body.classList.add('padmenu');e.focus();e.scrollIntoView?.({block:'nearest'})}
function move(dir){
  const d=top(),a=document.activeElement;if(!d)return
  // A slider under the focus takes left and right itself.
  if(d.contains(a)&&a.matches('input[type=range]')&&(dir==='left'||dir==='right')){
    dir==='right'?a.stepUp():a.stepDown();a.dispatchEvent(new Event('input',{bubbles:true}));a.dispatchEvent(new Event('change',{bubbles:true}));return
  }
  const list=choices(d),box=e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}},at=list.indexOf(a)
  // B2024: from the map itself down to the points of the way, or to the kinds of places.
  if(at<0&&d.id==='atlas'){const one=list.find(e=>e.closest('#tripPoints'))||list.find(e=>e.closest('#tripKinds'));if(one)return show(one)}
  const i=nearest(at>=0?box(a):null,list.map(box),dir)
  if(i>=0)show(list[i])
}
function take(){
  const d=top(),a=document.activeElement;if(!d)return
  if(a===d||!d.contains(a)){const one=choices(d)[0];if(one)show(one);return}
  if(a.matches('select')){a.selectedIndex=(a.selectedIndex+1)%a.options.length;a.dispatchEvent(new Event('change',{bubbles:true}));return}
  if(writes(a))return letters(a,connected.xbox) // B1982: no keyboard on a console
  a.click()
}
function back(){
  const d=top();if(!d)return
  // The phone goes back a level on Esc itself (phone.js); any other window shuts the way its × shuts it.
  if(d.id==='phone'){send('Escape','keydown');send('Escape','keyup');return}
  const x=[...d.querySelectorAll(':scope>.close,[aria-label="Sulge"]')].find(b=>!b.disabled&&b.getClientRects().length)
  if(x)return x.click()
  if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close()
}
const way={dir:null,t:0} // the direction held in a menu and for how long
let shown=null // the window on top when the pad last looked
// B2035: the right stick scrolls what is read: the part round the focus that scrolls, or the window's first that does.
function scroller(d){
  const can=e=>e.scrollHeight>e.clientHeight+2&&/auto|scroll/.test(getComputedStyle(e).overflowY)
  for(let e=d.contains(document.activeElement)?document.activeElement:null;e;e=e===d?null:e.parentElement)if(can(e))return e
  return [...d.querySelectorAll('.app,main,section,div,ol,ul')].find(e=>e.getClientRects().length&&can(e))
}
function menu(g,down,dt){
  // A window that came up while the pad is in use (its last press was the pad's) starts on its first choice.
  const d=top()
  if(d!==shown){shown=d;if(d&&document.body.classList.contains('padmenu')&&!d.contains(document.activeElement)){const one=choices(d)[0];if(one)show(one)}}
  const dir=[B.up,B.down,B.left,B.right].map(i=>down[i]&&menuMove(i)).find(Boolean)||stickDir(g.axes[0],g.axes[1])
  if(dir!==way.dir){way.dir=dir;way.t=0;if(dir)move(dir);return}
  if(!dir)return
  const before=steps(way.t);way.t+=dt
  if(steps(way.t)>before)move(dir)
}
function release(){
  for(const [,code] of held)send(code,'keyup')
  held.clear()
  if(fired){trigger(false);fired=false}
  if(aimed){aim(false);aimed=false}
  if(using){pad.on=false;pad.forward=pad.side=pad.amount=pad.rise=0;pad.sprint=false;using=false}
}
const told=new Set() // the situations whose buttons were said this session
const situation=()=>modeOf({drone:copter.flying,craft:G.heli?p.heli?.k===3?'jet':p.heli?.k?'plane':'heli':'',boat:G.boat,seat:G.passenger||cab.riding||G.action?.key==='K',ride:p.ride,ski:skiing(p.ride),horse:onHorse(p.ride)})
onFrame(165,dt=>{
  const g=first()
  connected.on=!!g;connected.room=w.game?.manifest.id||'';connected.xbox=!!g&&/xbox|xinput|045e/i.test(g.id)
  if(!g){if(using||held.size)release();was=[];return}
  if(g.id!==name){name=g.id;toast('🎮 Pult ühendatud')}
  const down=g.buttons.map(b=>b.pressed),value=i=>g.buttons[i]?.value||0,[lx,ly,rx,ry]=g.axes
  const edge=i=>down[i]&&!was[i],up=i=>!down[i]&&was[i]
  // Movement: the touch stick's pad, or the triggers in a vehicle.
  const mode=connected.mode;connected.act=G.action?.key||'';connected.cruise=!!G.cruise
  const foot=mode==='foot',armed=foot||mode==='horse'
  // Another button fires now: what the old one held is let go.
  if(mode!==before){before=mode;if(fired){trigger(false);fired=false}if(aimed){aim(false);aimed=false}}
  const zone=deadZone() // B1175
  // B1614: in a menu the left stick moves the focus (menu), so it neither walks nor drives.
  const modal=!!ui.still,onMap=modal&&!!w.map&&top()?.id==='atlas',asked=!modal&&!scene()&&asking(),none={forward:0,side:0,amount:0,sprint:false,rise:0}
  const m=modal?none:sticks(mode,{r2:value(B.r2),l2:value(B.l2),x:lx||0,y:ly||0,zone})
  const moving=Math.abs(m.forward)+Math.abs(m.side)+Math.abs(m.rise)>0
  if(moving){pad.on=true;pad.forward=m.forward;pad.side=m.side;pad.amount=m.amount;pad.sprint=m.sprint;pad.rise=m.rise;using=true}
  else if(using){pad.on=false;pad.forward=pad.side=pad.amount=pad.rise=0;pad.sprint=false;using=false}
  // The view.
  // B1127: with a little weight: the turn gathers speed and coasts briefly to a stop.
  const [sx,sy]=modal?[0,0]:turn(rx||0,ry||0,1,zone)
  swing[0]=inertia(swing[0],sx,dt);swing[1]=inertia(swing[1],sy,dt)
  if(!modal&&(swing[0]||swing[1]))look(swing[0]*dt,swing[1]*dt,'pad')
  if(!modal&&!w.game&&!told.has(mode)&&document.body.classList.contains('padmenu')){told.add(mode);const line=firstLine(mode,connected.xbox);if(line)toast(line)}
  // Fire and aim on foot; at a wheel R2 is the throttle, so R1 fires and ▶ changes the weapon.
  if(mode==='drive'&&!modal&&!asked&&!w.game){
    if(edge(B.r1)){trigger(true);fired=true}else if(up(B.r1)&&fired){trigger(false);fired=false}
    if(edge(B.right))nextWeapon(1)
  }else if(armed&&!modal&&!asked){
    const own=i=>!!roomKey(connected.room,i) // a room may use the triggers as keys
    if(edge(B.r2)&&!own(B.r2)){trigger(true);fired=true}else if(up(B.r2)&&fired){trigger(false);fired=false}
    if(foot&&edge(B.l2)&&!own(B.l2)){aim(true);aimed=true}else if(up(B.l2)&&aimed){aim(false);aimed=false}
    if(edge(B.l1)&&!w.game)nextWeapon(1) // B1170: R1 takes cover (gamepad-rules.js)
  }
  // In a menu: the D-pad and the stick move the focus, ✕ and □ take, ○ goes back.
  if(down.some((b,i)=>b&&!was[i]))document.body.classList.add('padmenu') // the pad is in use: its focus ring shows
  if(modal){
    viewAt=null
    // B1164: a window lets go of R2 and L2, so neither shoots nor aims by itself once it closes.
    if(fired){trigger(false);fired=false}
    if(aimed){aim(false);aimed=false}
    if(down.some((b,i)=>edge(i)&&quick(i))){was=down;return} // B1982: the letters
    // B2138: a favour's yellow hint stays by the open phone and says X: then □ (X) does it, and ✕ goes on choosing in the phone.
    if(edge(B.square)&&top()?.id==='phone'&&!writes(document.activeElement)&&phoneApp.handy?.(false)){was=down;return}
    menu(g,down,dt)
    // B2024: on the big map the right stick moves it, the triggers zoom, △ puts the destination in the middle and R1 adds a point.
    if(onMap){
      const s=stick(rx||0,ry||0,zone);w.map.push(s.side,-s.forward,value(B.r2)-value(B.l2),dt)
      if(edge(B.triangle))w.map.mark(false);if(edge(B.r1))w.map.mark(true)
    }
    else{const s=stick(rx||0,ry||0,zone),d=s.forward&&top();if(d)scroller(d)?.scrollBy(0,-s.forward*900*dt)}
    for(const i of [B.cross,B.square,B.circle])if(edge(i))menuPress(i)==='take'?take():back()
  }else{way.dir=null;shown=null}
  // B1967: asked something in the world: up and down mark an answer, ✕ or □ takes it, ○ is a no; the sticks walk and look.
  if(asked){
    if(edge(B.up))move1(-1);if(edge(B.down))move1(1)
    if(edge(B.cross)||edge(B.square))answerKey('KeyE');if(edge(B.circle))answerKey('KeyX')
    for(let i=0;i<down.length;i++)if(up(i)&&held.has(i)){send(held.get(i),'keyup');held.delete(i)}
    was=down;return
  }
  // Every other button holds its key.
  for(let i=0;i<down.length;i++){
    if(i===B.create&&!modal){
      // B1982: a short press is the phone, a long one the map.
      if(edge(i))viewAt=0
      else if(viewAt!=null&&down[i]&&(viewAt+=dt)>=MAP_HOLD){viewAt=null;send('KeyM','keydown');send('KeyM','keyup')}
      else if(up(i)&&viewAt!=null){viewAt=null;send('KeyO','keydown');send('KeyO','keyup')}
      continue
    }
    if(edge(i)){const code=(modal?null:roomKey(connected.room,i))||keyOf(i,{modal,map:onMap,mode:modal?'foot':mode,act:modal?'':connected.act,cruise:connected.cruise,tank:p.ride===tank.type});if(code){held.set(i,code);send(code,'keydown')}}
    else if(up(i)&&held.has(i)){send(held.get(i),'keyup');held.delete(i)}
  }
  was=down
})
onSetup(()=>{
  Object.defineProperty(connected,'mode',{get:situation}) // live: a craft says its buttons the moment one gets in
  addEventListener('gamepaddisconnected',()=>{release();name='';toast('🎮 Pult lahti ühendatud')})
  // B1614: the pad's focus ring stays only until the mouse, a finger or a real key takes over.
  const plain=e=>{if(e.isTrusted)document.body.classList.remove('padmenu')}
  addEventListener('pointerdown',plain,true);addEventListener('keydown',plain,true)
})
testApi({gamepad:{get using(){return using},get held(){return [...held.values()]},rumble,get top(){return top()?.id||null}}})
