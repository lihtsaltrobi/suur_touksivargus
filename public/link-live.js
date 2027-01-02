// B2008: what a running game does when its player's other device has something to say (server/msg/link.mjs, by net.js):
//   {linked}    another device was tied to this player: said at once
//   {taken}     another device plays now: send what is on its way, stop, and offer to take the game back
//   {reload}    another device has played since this page last heard: what it holds is old, so it starts again
//   {unlinked}  this device was removed from the player
import {OFF,SWITCH} from './link-rules.js'
import {purse} from './purse.js'
import {progress} from './progress.js'
import {toast} from './hud.js'
import {deed} from './game.js'
import {windowFrame,note,actions,action} from './window-ui.js'

const wait=ms=>new Promise(r=>setTimeout(r,ms))
// The next page takes everything from the server, not from this tab's snapshot (link-rules.js settle).
const forget=()=>{try{sessionStorage.setItem(OFF,'1')}catch{}}
async function settled(full){
  if(full)progress.flush()
  for(let i=0;i<25&&(!purse.ready||purse.pending||full&&Object.keys(progress.state.unacked).length);i++)await wait(100)
}
let over=false
export async function device(m,net){
  if(m.linked)deed('linked') // B2457
  if(m.linked)return toast('📲 Uus seade seoti sinu mängijaga: '+m.linked+' · kui see polnud sina, ava ☰ „Seo teine seade“')
  if(over)return
  over=true
  if(m.unlinked){
    net.leave()
    try{localStorage.setItem(SWITCH,'{"gone":true}')}catch{}
    return location.reload()
  }
  forget()
  if(m.reload){await settled(false);return location.reload()}
  show(m.taken.by)
  await settled(true)
  net.leave()
}
function show(by){
  for(const d of document.querySelectorAll('dialog[open]'))d.close()
  // Nothing under it is played any more, so it does not close.
  const d=windowFrame({id:'taken',title:'Mängid teises seadmes',small:true,locked:true,draw:()=>[
    note('Sinu mängijaga mängitakse nüüd seadmes „'+by+'“. Siin jäi mäng seisma. Midagi ei läinud kaotsi: raha, varustus ja koht on alles.'),
    actions(action('Mängi siin edasi',()=>location.reload(),'go'))]})
  document.exitPointerLock?.()
  d.win.open()
}
