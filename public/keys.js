// The keyboard: cheat codes, then the onKey hooks in order (game.js). Each
// feature registers its own keys; the ones here are shared by many of them.
import {watchCheats,applyCheat,applyMotherlode} from './cheat.js'
import {toast} from './hud.js'
import {skiing} from './ski.js'
import {G,onSetup,onKey,runKey,p,stats,w,net,ui,cab,help,jobs,fares,phoneApp,slope,down} from './game.js'
import {exit} from './rooms.js'
import {dismount,pickup} from './rides.js'
import {locked,releaseMouse} from './input.js'
const {keys}=G

onSetup(()=>{
  // B902: 'cheat' on w.events marks the leaderboard entry (bank.js).
  const cheated=code=>w.events.dispatchEvent(new CustomEvent('cheat',{detail:code}))
  const takeCheat=watchCheats({
    hesoyam:()=>{applyCheat(stats,p);toast('HESOYAM · +€250 000');cheated('hesoyam')},
    motherlode:()=>{applyMotherlode(stats);toast('MOTHERLODE · +€100 000');cheated('motherlode')}
  })
  window.onkeydown=e=>{
    if(e.repeat||e.target.matches?.('input,textarea,select'))return
    if(e.code==='Escape'&&locked()){releaseMouse();return}
    const plain=!ui.modal&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches?.('input,textarea,select')
    if(plain&&takeCheat(e.key.toLowerCase(),()=>runKey(e),e.timeStamp))return
    runKey(e)
  }
  window.onkeyup=e=>{keys.delete(e.code);w.game?.release?.(e.code)}
})
onKey(10,e=>phoneApp.key(e))
onKey(20,e=>{ui.key(e.code);if(ui.modal){releaseMouse();return true}})
onKey(30,()=>down())
// City errands: skis off, courier jobs, taxi fares, the airlift, the turbo prompt's E.
onKey(50,e=>{
  if(w.game||G.rescue)return
  if(e.code==='KeyX'&&skiing(p.ride)){slope.off();return true}
  if(e.code==='KeyJ'){jobs.press();return true}
  if(e.code==='KeyL'){fares.press();return true}
  if(e.code==='KeyY'&&!p.ride&&!p.seat&&!p.carry&&!G.passenger&&!p.swimming){help.call();return true}
  if(e.code==='KeyX'&&!cab.riding)jobs.cancel()
  if(e.code==='KeyE'&&p.ride&&G.action?.key==='U'){dismount();return true}
})
onKey(60,e=>{
  if(e.code!=='KeyP'||w.game)return
  if(!net.online)toast('Ühendus puudub')
  else if(!p.changing)net.send({toggleChill:true})
  return true
})
// From here on the key counts as held.
onKey(80,e=>{keys.add(e.code)})
onKey(90,e=>{if(e.code==='KeyX')cab.riding?cab.leave():exit()})
// The prompt's key, else F for crates, else the room's own key handler.
onKey(1000,e=>{
  if(G.action&&e.code==='Key'+G.action.key){e.preventDefault();G.action.fn()}
  else if(!w.game&&e.code==='KeyF')pickup()
  else w.game?.key?.(e.code)
})
