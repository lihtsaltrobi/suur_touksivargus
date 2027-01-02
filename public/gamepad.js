// B1587: play with a game controller. What the buttons, the sticks and the triggers do goes by what the player is doing
// (pad-street-rules.js, gamepad-rules.js): on foot R2 fires and L2 aims, at a wheel they are the pedals, in the air up and
// down. The right stick looks round. A button holds the key the keyboard would, sent the way the touch buttons send theirs. A short rumble on a hit, where the pad can.
import {skiing} from './ski.js'
import {B,keyOf,stick,turn,sticks,menuMove,menuPress,stickDir,steps,nearest} from './gamepad-rules.js'
import {modeOf,firstLine,wheelIn,WHEEL_HOLD} from './pad-street-rules.js'
import {read,late,between,moved,catcher} from './pad-buttons.js'
import {layerNow,quitting} from './pad-extras.js'
import * as wheel from './pad-wheel.js'
import * as cursor from './pad-cursor.js'
import {caps} from './pad-caps.js'
import {wheelRows,act,bare} from './actions.js'
import {onHorse} from './riding-rules.js'
import {tank} from './tank-rules.js'
import {roomKey,roomHas,layers,MAP_HOLD} from './pad-rules.js'
import {inertia} from './camera-follow-rules.js'
import {deadZone} from './camera-settings.js'
import {look,trigger,aim,nextWeapon,releaseMouse} from './input.js'
import {toast} from './hud.js'
import {write as letters,writes,quick} from './pad-write.js'
import {asking,key as answerKey,move as move1} from './question.js'
import {pad as connected,rumble} from './rumble.js'
import {active as scene} from './cutscene.js' // B2013: a question left open under a scene does not take its ✕
import {onFrame,onSetup,testApi,pad,p,w,ui,G,cab,copter,phoneApp,talk,net} from './game.js'

const held=new Map() // button index -> key code held for it
let viewAt=null // B1982: since when View (Create) is down, until it has opened something
let lbAt=null // B2140: since when LB is down; -1: the wheel was up, it waits to be let go
const down=Array(18).fill(false),value=Array(18).fill(0),was=Array(18).fill(false),none={forward:0,side:0,amount:0,sprint:false,rise:0}
let before='foot',using=false,name='',fired=false,aimed=false
const swing=[0,0] // B1127: the eased turn of the right stick, per second
// B1614: with a menu or panel open the key goes to its focused element, so the dialog's own key handler hears it
// (one on document.body would never reach it). A synthetic Enter or E does not press a button by itself, so the
// focused button is clicked; a synthetic Escape does not cancel a dialog, so one still open afterwards is closed.
function send(code,type){
  const dialog=top()?.open?top():null // the window on top, not the first open one in the page (the phone under a panel)
  if(!dialog)return document.body.dispatchEvent(new KeyboardEvent(type,{code,key:'',bubbles:true,cancelable:true}))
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
  if(!list.length)return layerNow()?.el?.()||null // B2140: a panel that is no window of the page (the wardrobe)
  return list.find(d=>d.contains(document.activeElement))||list.at(-1)||null
}
const focusable='button,a[href],input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])'
// B2140: what is chosen from a row of its own: the next or the last of a list, a colour, a day, an hour. False: nothing of the kind.
const colours=['#f6f3ec','#e9dcc6','#c9dfe8','#d6e6cc','#f2c4b4','#ffcf21','#e2574c','#6a4fb3','#2f6fb5','#2f8f5b','#7f5236','#3d4a5c']
function adjust(a,by){
  const say=()=>{a.dispatchEvent(new Event('input',{bubbles:true}));a.dispatchEvent(new Event('change',{bubbles:true}))}
  if(a.matches('select')){
    const n=a.options.length;let i=a.selectedIndex
    for(let k=0;k<n;k++){i=(i+by+n)%n;if(!a.options[i].disabled&&!a.options[i].hidden)break}
    if(i!==a.selectedIndex){a.selectedIndex=i;say()}
    return true
  }
  if(a.matches('input[type=range]')){by>0?a.stepUp(3):a.stepDown(3);say();return true} // ◀ and ▶ go one step
  if(a.matches('input[type=color]')){const i=colours.indexOf(a.value);a.value=colours[(i+by+colours.length)%colours.length];say();return true}
  if(a.matches('input[type=date],input[type=time],input[type=datetime-local]')){
    if(!a.value&&a.type==='date')a.value=a.min||new Date().toISOString().slice(0,10)
    else if(!a.value&&a.type==='time')a.value='12:00'
    else try{const n=a.type==='date'?1:15;by>0?a.stepUp(n):a.stepDown(n)}catch{}
    say();return true
  }
  return false
}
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
  // B2050: a line of a window made of window-ui.js changes itself; up and down go from line to line and round.
  if(d.win){
    if(d.contains(a)&&a.turnBy&&(dir==='left'||dir==='right'))return a.turnBy(dir==='right'?1:-1)
    if((dir==='up'||dir==='down')&&d.win.row(dir==='down'?1:-1))return document.body.classList.add('padmenu')
  }
  const list=choices(d),box=e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}},at=list.indexOf(a)
  if(d.id==='atlas'&&w.map.step?.(dir,true))return document.body.classList.add('padmenu') // B2418: the panel beside the map
  const i=nearest(at>=0?box(a):null,list.map(box),dir)
  if(i>=0)show(list[i])
}
function take(){
  const d=top(),a=document.activeElement;if(!d)return
  if(a===d||!d.contains(a)){const one=choices(d)[0];if(one)show(one);return}
  if(!a.matches('input[type=range]')&&adjust(a,1))return
  if(writes(a))return letters(a,connected.xbox) // B1982: no keyboard on a console
  a.click()
}
function back(){
  const d=top();if(!d)return
  if(!d.open)return layerNow()?.back?.()
  // The phone goes back a level on Esc itself (phone.js); any other window shuts the way its × shuts it.
  if(d.id==='phone'){send('Escape','keydown');send('Escape','keyup');return}
  if(d.id==='atlas'&&w.map.back?.())return // B2418: the card of a start first
  const x=[...d.querySelectorAll(':scope>.close,[aria-label="Sulge"]')].find(b=>!b.disabled&&b.getClientRects().length)
  if(x)return x.click()
  if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close()
}
const way={dir:null,t:0},pick={dir:0,t:0} // the direction held in a menu and for how long; LB and RB there
let shown=null // the window on top when the pad last looked
// B2035: the right stick scrolls what is read: the part round the focus that scrolls, or the window's first that does.
function scroller(d){
  const can=e=>e.scrollHeight>e.clientHeight+2&&/auto|scroll/.test(getComputedStyle(e).overflowY)
  for(let e=d.contains(document.activeElement)?document.activeElement:null;e;e=e===d?null:e.parentElement)if(can(e))return e
  return [...d.querySelectorAll('.app,main,section,div,ol,ul')].find(e=>e.getClientRects().length&&can(e))
}
function menu(g,dt,walks){
  // A window that came up while the pad is in use (its last press was the pad's) starts on its first choice.
  const d=top()
  if(d!==shown){shown=d;if(d&&document.body.classList.contains('padmenu')&&!d.contains(document.activeElement)){const one=choices(d)[0];if(one)show(one)}}
  const by=(down[B.r1]?1:0)-(down[B.l1]?1:0),a=document.activeElement
  if(by!==pick.dir){pick.dir=by;pick.t=0;if(by&&!d?.win?.tab(by)&&!(d?.id==='phone'&&phoneApp.app!=='vilks'&&!a?.matches('select,input')&&phoneApp.turn(by))&&d?.contains(a))adjust(a,by)} // B2050: in a window with tabs, the tab; B2442: on the phone the page beside it
  else if(by&&!(d?.win?.pages)){const n=steps(pick.t);pick.t+=dt;if(steps(pick.t)>n&&d?.contains(a))adjust(a,by)}
  const dir=(down[B.up]?'up':down[B.down]?'down':down[B.left]?'left':down[B.right]?'right':null)||(walks?null:stickDir(g.axes[0],g.axes[1]))
  if(dir!==way.dir){way.dir=dir;way.t=0;if(dir)move(dir);return}
  if(!dir)return
  const before=steps(way.t);way.t+=dt
  if(steps(way.t)>before)move(dir)
}
function hold(i,code){held.set(i,code);send(code,'keydown')}
function drop(i){if(held.has(i)){const c=held.get(i);held.delete(i);send(c,'keyup')}}
const tap=code=>{send(code,'keydown');send(code,'keyup')}
function still(){pad.on=false;pad.forward=pad.side=pad.amount=pad.rise=0;pad.sprint=false;using=false}
function shutWheel(take){const r=wheel.shut(take);if(r)act(r)}
// B2140: something over the game that is no window (pad-extras.js layer): its own buttons, and a pointer where one points.
const ways=[['KeyW',1,-1],['KeyS',1,1],['KeyA',0,-1],['KeyD',0,1]],pushed=new Set()
let layerWas=null
function letLayer(){for(const c of pushed)send(c,'keyup');pushed.clear();cursor.hide();layerWas=null}
function layered(l,g,dt,zone){
  if(layerWas&&layerWas!==l)letLayer()
  layerWas=l
  const s=stick(g.axes[0]||0,g.axes[1]||0,zone),r=stick(g.axes[2]||0,g.axes[3]||0,zone)
  if(l.cursor){cursor.show();cursor.move(s.side,-s.forward,dt)}
  else if(l.walks)for(const [code,axis,sign] of ways){
    const go=(g.axes[axis]||0)*sign>.35
    if(go&&!pushed.has(code)){pushed.add(code);send(code,'keydown')}else if(!go&&pushed.delete(code))send(code,'keyup')
  }
  if(r.side||r.forward)l.turn?.(r.side,r.forward,dt)
  if(l.zoom&&value[B.r2]!==value[B.l2])l.zoom(value[B.r2]-value[B.l2],dt)
  const keys=layers[l.name]
  for(let i=0;i<down.length;i++){
    if(down[i]&&!was[i]){const code=keys[i];if(code)hold(i,code);else if(code===''&&l.cursor)cursor.press(adjust)}
    else if(!down[i]&&was[i]){drop(i);if(keys[i]===''&&l.cursor)cursor.release()}
  }
}
// The letters for a field that is in no window: the chat. ☰ sends the line, ○ shuts it.
let field=null
function write(a){
  field=a
  letters(a,connected.xbox,sent=>{
    const f=field;field=null;if(!f?.isConnected)return
    if(sent)f.form?f.form.requestSubmit():f.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true,cancelable:true}))
    else{f.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true,cancelable:true}));f.blur()}
  })
}
function release(){
  for(const [,code] of held)send(code,'keyup')
  held.clear()
  if(fired){trigger(false);fired=false}
  if(aimed){aim(false);aimed=false}
  if(using)still()
  if(layerWas)letLayer()
  wheel.shut(false);lbAt=null
}
const told=new Set() // the situations whose buttons were said this session
const situation=()=>modeOf({drone:copter.flying,craft:G.heli?p.heli?.k===3?'jet':p.heli?.k?'plane':'heli':'',sub:!!G.boat?.dive||!!G.sub?.places()?.rider,boat:G.boat||G.wheel,seat:G.passenger||cab.riding||G.action?.key==='K',ride:p.ride,ski:skiing(p.ride),horse:onHorse(p.ride)})
// swallow: a press that was not for the game is waited out. So is the ☰ that began it from the start screen: read again here it
// opened the menu, and the next □ (X) then took its first choice, the map.
let capsAt=0,swallow=true
const edge=i=>down[i]&&!was[i],up=i=>!down[i]&&was[i]
const end=()=>{for(let i=0;i<down.length;i++)was[i]=down[i]}
const quiet=()=>{if(fired){trigger(false);fired=false}if(aimed){aim(false);aimed=false}}
// B2088: with pictures further apart than a quick press the pad is looked at in between too; at an even speed this does nothing.
let readAt=0
setInterval(()=>{if(!name||!readAt||performance.now()-readAt<30)return;const g=first();if(g)between(g)},15).unref?.()
onFrame(165,dt=>{
  const g=first()
  connected.on=!!g;connected.room=w.game?.id||'';connected.xbox=!!g&&/xbox|xinput|045e/i.test(g.id)
  if((capsAt-=dt)<=0){capsAt=.5;caps()}
  if(!g){if(using||held.size||layerWas||wheel.wheel.open)release();was.fill(false);if(G.elapsed>1)swallow=false;return}
  if(g.id!==name){name=g.id;toast('🎮 Pult ühendatud')}
  read(g,down,value);late(down,was);readAt=performance.now()
  const lx=g.axes[0],ly=g.axes[1],rx=g.axes[2],ry=g.axes[3]
  let any=false;for(let i=0;i<down.length;i++)if(edge(i))any=true
  if(any||Math.abs(lx)+Math.abs(ly)+Math.abs(rx)+Math.abs(ry)>.6)p.press=Math.round(net.clock()) // B2346: a sign of the player, for the time played
  if(catcher.take&&any){ // B2140: the settings wait for a button (pad-panel.js): this press is its answer, not the game's
    for(let i=0;i<down.length;i++)if(edge(i)){end();for(let j=0;j<down.length;j++)down[j]=false;catcher.take(moved[i]);swallow=true;return}
  }
  if(swallow){swallow=down.includes(true);end();return}
  // Movement: the touch stick's pad, or the triggers in a vehicle.
  const mode=connected.mode;connected.act=G.action?.key||'';connected.cruise=!!G.cruise;connected.tool=!!G.tool;connected.lorry=!!G.cab?.at;connected.gears=!!G.cab?.hand
  const foot=mode==='foot',armed=foot||mode==='horse'
  // Another button fires now: what the old one held is let go.
  if(mode!==before){before=mode;quiet()}
  const zone=deadZone() // B1175
  if(any)document.body.classList.add('padmenu') // the pad is in use: its focus ring shows
  // B2140: something over the game that is no window: with choices in it (el) it is gone over as a window, else it has its own buttons.
  const over=ui.still?null:layerNow(),panel=!!over?.el?.()
  if(over&&!panel){
    quiet();if(using&&!over.foot)still();if(wheel.wheel.open||lbAt!==null){wheel.shut(false);lbAt=null}
    layered(over,g,dt,zone)
    // B2068: one that is done on foot (furnishing a home) has the street's sticks: walking and looking round.
    if(over.foot){
      const m=sticks('foot',{x:lx||0,y:ly||0,zone})
      if(m.forward||m.side){pad.on=true;pad.forward=m.forward;pad.side=m.side;pad.amount=m.amount;pad.sprint=m.sprint;using=true}else if(using)still()
      const [sx,sy]=turn(rx||0,ry||0,1,zone);swing[0]=inertia(swing[0],sx,dt);swing[1]=inertia(swing[1],sy,dt)
      if(swing[0]||swing[1])look(swing[0]*dt,swing[1]*dt,'pad')
    }
    end();return
  }
  if(layerWas)letLayer()
  // B1614: in a menu the left stick moves the focus (menu), so it neither walks nor drives.
  // B2140: with the phone in the hand it walks, as W, A, S and D do; the D-pad goes over the phone.
  const modal=!!ui.still||panel,onMap=modal&&!!w.map&&top()?.id==='atlas',chat=!modal&&!!talk?.busy&&!asking(),asked=!modal&&!scene()&&(chat||asking()),walks=modal&&!!phoneApp?.walks&&top()?.id==='phone'
  const m=modal?walks?sticks('foot',{x:lx||0,y:ly||0,zone}):none:sticks(mode,{r2:value[B.r2],l2:value[B.l2],x:lx||0,y:ly||0,zone})
  const moving=Math.abs(m.forward)+Math.abs(m.side)+Math.abs(m.rise)>0
  if(moving){pad.on=true;pad.forward=m.forward;pad.side=m.side;pad.amount=m.amount;pad.sprint=m.sprint;pad.rise=m.rise;using=true}
  else if(using)still()
  // The view.
  // B1127: with a little weight: the turn gathers speed and coasts briefly to a stop.
  // B2411: with the phone's camera up the right stick turns the view as ever, and R2 is the shutter (✕ too: the focus is on it).
  const framing=modal&&!!phoneApp?.open&&phoneApp.app==='camera'&&top()?.id==='phone'
  const turning=(!modal||framing)&&!wheel.wheel.open
  const [sx,sy]=turning?turn(rx||0,ry||0,1,zone):[0,0]
  swing[0]=inertia(swing[0],sx,dt);swing[1]=inertia(swing[1],sy,dt)
  if(turning&&(swing[0]||swing[1]))look(swing[0]*dt,swing[1]*dt,'pad')
  if(!modal&&!w.game&&!told.has(mode)&&document.body.classList.contains('padmenu')){told.add(mode);const line=firstLine(mode,connected.xbox);if(line)toast(line)}
  // B2140: LB held opens the wheel of what has no button; let go sooner it is what it was.
  if(modal||asked||scene()){if(wheel.wheel.open)wheel.shut(false);if(lbAt!==null)lbAt=-1;if(!down[B.l1])lbAt=null}
  else if(wheelIn(mode,connected.room)){
    if(edge(B.l1))lbAt=0
    else if(down[B.l1]&&lbAt!==null&&lbAt>=0&&!wheel.wheel.open&&(lbAt+=dt)>=WHEEL_HOLD){lbAt=-1;quiet();for(const [i] of held)drop(i);wheel.show(wheelRows(),connected.xbox)}
    else if(up(B.l1)){
      if(lbAt!==null&&lbAt>=0){if(armed)nextWeapon(1);else{const code=keyOf(B.l1,{mode,act:connected.act});if(code)tap(code)}} // B1170: R1 takes cover (gamepad-rules.js)
      lbAt=null
    }
    if(wheel.wheel.open){
      wheel.point(rx,ry)
      if(edge(B.down))wheel.turn(1);if(edge(B.up))wheel.turn(-1)
      if(edge(B.r1)||edge(B.right))wheel.flip(1);if(edge(B.left))wheel.flip(-1)
      if(edge(B.circle))shutWheel(false)
      else if(edge(B.cross)||edge(B.square)||!down[B.l1])shutWheel(true)
      for(let i=0;i<down.length;i++)if(up(i))drop(i)
      end();return
    }
  }else lbAt=null
  // Fire and aim on foot; at a wheel R2 is the throttle, so R1 fires and ▶ changes the weapon.
  if(mode==='drive'&&!modal&&!asked&&!w.game){
    if(edge(B.r1)){trigger(true);fired=true}else if(up(B.r1)&&fired){trigger(false);fired=false}
    if(edge(B.right))nextWeapon(1)
  }else if(armed&&!modal&&!asked){
    const room=connected.room // a room may use the triggers as keys
    if(edge(B.r2)&&!roomKey(room,B.r2)){trigger(true);fired=true}else if(up(B.r2)&&fired){trigger(false);fired=false}
    if(foot&&edge(B.l2)&&!roomKey(room,B.l2)){aim(true);aimed=true}else if(up(B.l2)&&aimed){aim(false);aimed=false}
  }
  // In a menu: the D-pad and the stick move the focus, ✕ and □ take, ○ goes back.
  if(modal){
    viewAt=null
    // B1164: a window lets go of R2 and L2, so neither shoots nor aims by itself once it closes.
    quiet()
    for(let i=0;i<down.length;i++)if(edge(i)&&quick(i)){end();return} // B1982: the letters
    if(framing&&edge(B.r2))document.getElementById('shutter').click()
    // B2138, B2140: a yellow hint stays by the open phone and says X: then □ (X) does it and the phone goes away, and ✕ goes on
    // choosing in the phone (actions.js handy).
    if(edge(B.square)&&top()?.id==='phone'&&!writes(document.activeElement)){const code=phoneApp.handy?.(false);if(code){hold(B.square,code);end();return}}
    // B2140: the clips: LB and RB are the one before and the next, △ stops and goes on.
    const clips=phoneApp?.open&&phoneApp.app==='vilks'&&top()?.id==='phone'&&!document.activeElement?.matches('select,input')
    if(clips){if(edge(B.l1))tap('ArrowUp');if(edge(B.r1))tap('ArrowDown');if(edge(B.triangle))tap('Space')}
    // B2428: on the map itself both sticks move it under the cross and the D-pad goes from sign to sign; in its panel, on a card and in
    // the bar the left stick and the D-pad go over the choices as in every window, and ○ leads back to the map.
    const free=onMap&&w.map.free()
    if(free){
      shown=top();const dir=down[B.up]?'up':down[B.down]?'down':down[B.left]?'left':down[B.right]?'right':null
      if(dir!==way.dir){way.dir=dir;way.t=0;if(dir)w.map.hop(dir)}
      else if(dir){const n=steps(way.t);way.t+=dt;if(steps(way.t)>n)w.map.hop(dir)}
    }else menu(g,dt,walks)
    // B2024: the triggers zoom; ✕ takes what is under the cross, □ adds it to the way, △ goes to the player.
    if(onMap){
      const s=stick(rx||0,ry||0,zone),l=free?stick(lx||0,ly||0,zone):null
      w.map.push(Math.max(-1,Math.min(1,s.side+(l?.side||0))),Math.max(-1,Math.min(1,-s.forward-(l?.forward||0))),value[B.r2]-value[B.l2],dt)
      if(free||edge(B.l1)||edge(B.r1)||edge(B.triangle))document.body.classList.add('padmenu')
      if(edge(B.triangle))w.map.me()
      if(edge(B.l1))w.map.side?.();else if(edge(B.r1))w.map.bar() // B2418: to the panel beside it, to the bar below it, and back
    }
    else if(panel){if(rx||ry)over.turn?.(stick(rx||0,ry||0,zone).side,stick(rx||0,ry||0,zone).forward,dt);if(edge(B.options))tap(layers[over.name][B.options])}
    else if(!framing){const s=stick(rx||0,ry||0,zone),d=(s.forward||s.side)&&top();if(d)scroller(d)?.scrollBy(s.side*900*dt,-s.forward*900*dt)}
    for(const i of [B.cross,B.square,B.circle])if(edge(i)){
      if(free&&menuPress(i)==='take')w.map.mark(i===B.square)
      else menuPress(i)==='take'?take():back()
    }
    if(panel){for(let i=0;i<down.length;i++)if(up(i))drop(i);end();return}
  }else{
    way.dir=null;shown=null
    // B2140: a line to write in outside the windows (the chat): the letters come by themselves, there is no keyboard to go to.
    const a=document.activeElement
    if(a!==document.body&&a!==field&&document.body.classList.contains('padmenu')&&writes(a)){write(a);end();return}
  }
  // B1967: asked something in the world: up and down mark an answer, ✕ or □ takes it, ○ is a no; the sticks walk and look.
  if(asked){
    if(chat){ // B2140: a passer-by's talk (talk.js) has its own answers, which only the keys 1–3 and the mouse gave before
      if(edge(B.up))talk.mark(-1);if(edge(B.down))talk.mark(1)
      if(edge(B.circle))talk.leave();else if(edge(B.cross)||edge(B.square))talk.answer()
    }else{
      if(edge(B.up))move1(-1);if(edge(B.down))move1(1)
      if(edge(B.cross)||edge(B.square))answerKey('KeyE');if(edge(B.circle))answerKey('KeyX')
    }
    for(let i=0;i<down.length;i++)if(up(i))drop(i)
    end();return
  }
  // Every other button holds its key.
  for(let i=0;i<down.length;i++){
    if(i===B.create&&!modal){
      // B1982: a short press is the phone, a long one the map.
      if(edge(i))viewAt=0
      else if(viewAt!=null&&down[i]&&(viewAt+=dt)>=MAP_HOLD){viewAt=null;tap('KeyM')}
      else if(up(i)&&viewAt!=null){viewAt=null;tap('KeyO')}
      continue
    }
    if(i===B.l1&&!modal&&wheelIn(mode,connected.room))continue // above
    if(edge(i)){
      const own=modal?null:roomKey(connected.room,i)
      let code=own
      if(!code){now.modal=modal;now.map=onMap;now.mode=modal?'foot':mode;now.act=modal?'':connected.act;now.cruise=connected.cruise;now.tank=p.ride===tank.type;now.tool=connected.tool;now.lorry=connected.lorry;now.gears=connected.gears;code=keyOf(i,now)}
      if(!own&&!modal&&code&&roomHas(connected.room,code))code=null // the room has it on a button of its own
      if(!modal&&!connected.room){
        // B2140: with no hint on the screen □ (X) does nothing: the general list (which begins with a courier's job) is in ☰ and on the wheel.
        if(i===B.square&&code==='KeyE'&&bare())code=null
        // B2140: ○ (B) that would end a favour, a job or a run asks first.
        if(i===B.circle&&code==='KeyX'&&mode!=='ski'&&mode!=='drone'&&!cab.riding&&leaving())code=null
      }
      if(code)hold(i,code)
    }else if(up(i))drop(i)
  }
  end()
})
const now={modal:false,map:false,mode:'foot',act:'',cruise:false,tank:false,tool:false,lorry:false,gears:false}
function leaving(){
  const what=quitting();if(!what||ui.modal)return false
  releaseMouse()
  ui.choose('Kas jätad pooleli?',what,[['Jätkan',()=>{}],['Jätan pooleli',()=>tap('KeyX')]],{here:true})
  return true
}
onSetup(()=>{
  Object.defineProperty(connected,'mode',{get:situation}) // live: a craft says its buttons the moment one gets in
  addEventListener('gamepaddisconnected',()=>{release();name='';toast('🎮 Pult lahti ühendatud')})
  // B1614: the pad's focus ring stays only until the mouse, a finger or a real key takes over.
  const plain=e=>{if(e.isTrusted)document.body.classList.remove('padmenu')}
  addEventListener('pointerdown',plain,true);addEventListener('keydown',plain,true)
})
testApi({gamepad:{wheel:wheel.wheel,cursor:cursor.cursor,get using(){return using},get held(){return [...held.values()]},rumble,get top(){return top()?.id||null}}})
