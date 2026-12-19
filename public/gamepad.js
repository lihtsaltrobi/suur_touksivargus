// B1587: play with a game controller (gamepad-rules.js). The left stick moves like the touch stick (pad), the right
// stick looks round, R2 fires and L2 aims on foot (with fists: punch and kick), in a vehicle R2 is the throttle and
// L2 the brake, and R1/L1 change the weapon. Every other button holds the key the keyboard would, sent the way the
// touch buttons send theirs. A short rumble on a hit, where the pad can.
import {B,keyOf,stick,turn,drive} from './gamepad-rules.js'
import {inertia} from './camera-follow-rules.js'
import {deadZone} from './camera-settings.js'
import {look,trigger,aim,nextWeapon} from './input.js'
import {toast} from './hud.js'
import {pad as connected,rumble} from './rumble.js'
import {onFrame,onSetup,testApi,pad,p,w,ui,G} from './game.js'

const held=new Map() // button index -> key code held for it
let was=[],using=false,name='',fired=false,aimed=false
const swing=[0,0] // B1127: the eased turn of the right stick, per second
// B1614: with a menu or panel open the key goes to its focused element, so the dialog's own key handler hears it
// (one on document.body would never reach it). A synthetic Enter or E does not press a button by itself, so the
// focused button is clicked; a synthetic Escape does not cancel a dialog, so one still open afterwards is closed.
function send(code,type){
  const dialog=document.querySelector('dialog[open]')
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
function release(){
  for(const [,code] of held)send(code,'keyup')
  held.clear()
  if(fired){trigger(false);fired=false}
  if(aimed){aim(false);aimed=false}
  if(using){pad.on=false;pad.forward=pad.side=pad.amount=0;pad.sprint=false;using=false}
}
onFrame(165,dt=>{
  const g=first()
  connected.on=!!g;connected.xbox=!!g&&/xbox|xinput|045e/i.test(g.id)
  if(!g){if(using||held.size)release();was=[];return}
  if(g.id!==name){name=g.id;toast('🎮 Pult ühendatud')}
  const down=g.buttons.map(b=>b.pressed),value=i=>g.buttons[i]?.value||0,[lx,ly,rx,ry]=g.axes
  const edge=i=>down[i]&&!was[i],up=i=>!down[i]&&was[i]
  // Movement: the touch stick's pad, or the triggers in a vehicle.
  const riding=!!(p.ride&&!G.passenger)
  const zone=deadZone() // B1175
  const m=riding?{...drive(value(B.r2),value(B.l2),lx||0,zone),amount:1,sprint:false}:stick(lx||0,ly||0,zone)
  const moving=Math.abs(m.forward)+Math.abs(m.side)>0
  if(moving){pad.on=true;pad.forward=m.forward;pad.side=m.side;pad.amount=m.amount;pad.sprint=m.sprint;using=true}
  else if(using){pad.on=false;pad.forward=pad.side=pad.amount=0;pad.sprint=false;using=false}
  // The view.
  // B1127: with a little weight: the turn gathers speed and coasts briefly to a stop.
  const [sx,sy]=ui.modal?[0,0]:turn(rx||0,ry||0,1,zone)
  swing[0]=inertia(swing[0],sx,dt);swing[1]=inertia(swing[1],sy,dt)
  if(!ui.modal&&(swing[0]||swing[1]))look(swing[0]*dt,swing[1]*dt,'pad')
  // Fire and aim on foot.
  if(!riding){
    if(edge(B.r2)){trigger(true);fired=true}else if(up(B.r2)&&fired){trigger(false);fired=false}
    if(edge(B.l2)){aim(true);aimed=true}else if(up(B.l2)&&aimed){aim(false);aimed=false}
    if(edge(B.r1)&&!w.game)nextWeapon(1)
    if(edge(B.l1)&&!w.game)nextWeapon(-1)
  }
  // Every other button holds its key.
  for(let i=0;i<down.length;i++){
    if(edge(i)){const code=keyOf(i,{modal:!!ui.modal});if(code){held.set(i,code);send(code,'keydown')}}
    else if(up(i)&&held.has(i)){send(held.get(i),'keyup');held.delete(i)}
  }
  was=down
})
onSetup(()=>{
  addEventListener('gamepaddisconnected',()=>{release();name='';toast('🎮 Pult lahti ühendatud')})
})
testApi({gamepad:{get using(){return using},get held(){return [...held.values()]},rumble}})
