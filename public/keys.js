// The keyboard: the onKey hooks in order (game.js). Each
// feature registers its own keys; the ones here are shared by many of them.
import {toast} from './hud.js'
import {setting} from './settings-list.js'
import {skiing} from './ski.js'
import {G,onSetup,onKey,runKey,doHint,p,w,net,ui,cab,copter,help,jobs,fares,phoneApp,slope,down} from './game.js'
import {exit} from './rooms.js'
import {pickup} from './rides.js'
import {getOut} from './dismount.js'
import {press as grabPress} from './grab.js'
import {locked,releaseMouse} from './input.js'
const {keys}=G

onSetup(()=>{
  w.changeOutfit=()=>{releaseMouse();ui.key('KeyC')}
  // B935: no typed cheat codes any more, so every letter goes straight to the game.
  window.onkeydown=e=>{
    if(e.repeat||e.target.matches?.('input,textarea,select'))return
    if(e.code==='Escape'&&locked()){releaseMouse();return}
    runKey(e)
  }
  window.onkeyup=e=>{keys.delete(e.code);w.game?.release?.(e.code)}
})
onKey(10,e=>phoneApp.key(e))
// B1155: a key the open list used up (an answer taken with E) goes no further, so it never opens the same list again.
onKey(20,e=>{if(ui.key(e.code))return true;if(ui.modal){releaseMouse();return true}})
onKey(30,()=>down())
// City errands: skis off, courier jobs, taxi fares, the airlift, the turbo prompt's E.
onKey(50,function errands(e){
  if(w.game||G.rescue)return
  if(e.code==='KeyX'&&skiing(p.ride)){slope.off();return true}
  if(e.code==='KeyJ'){jobs.press();return true}
  if(e.code==='KeyL'){fares.press();return true}
  if(e.code==='KeyY'&&!p.ride&&!p.seat&&!p.carry&&!G.passenger&&!p.swimming){help.call();return true}
  if(e.code==='KeyX'&&!cab.riding)jobs.cancel()
  if(e.code==='KeyE'&&p.ride&&G.action?.key==='U'){getOut();return true}
})
onKey(60,e=>{
  if(e.code!=='KeyP'||w.game)return
  calm();return true
})
function calm(){
  if(!net.online)toast('Ühendus puudub')
  else if(!p.changing)net.send({toggleChill:true})
}
setting({id:'calm',tab:'mang',order:10,name:'Rahurežiim',help:'Keegi ei saa sulle viga teha ja sina teistele ka mitte. Lülitub viie sekundiga. Sama teeb klahv P.',now:()=>!!p.chill,pick:calm})
// From here on the key counts as held.
onKey(80,e=>{
  if(w.game||G.passenger||G.heli||G.boat||copter.flying||p.seat||G.rescue)keys.add(e.code)
  else keys.press(e.code,p.ride)
})
// B1887: on skis Q and F are the grabs of a trick (movement.js), no grenade and no crate.
onKey(85,e=>(e.code==='KeyQ'||e.code==='KeyF')&&!w.game&&skiing(p.ride))
onKey(90,function leaveRide(e){if(e.code==='KeyX')cab.riding?cab.leave():exit()})
// The prompt's key, else F for crates or (B1159) to grab a loose thing, else the room's own key handler.
onKey(1000,e=>{
  if(G.action&&e.code==='Key'+G.action.key){e.preventDefault();doHint()}
  else if(!w.game&&e.code==='KeyF'){if(!grabPress())pickup()}
  else w.game?.key?.(e.code)
})
