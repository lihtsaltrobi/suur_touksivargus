// B1628 (docs/architecture-review.md step 9): the page's side of the wanted level the server keeps (server/wanted.mjs).
// The police chase itself stays here (police-play.js, police-sight.js); the rules are shared (wanted-rules.js).
// - Every crime that raises this page's level is told to the server ({crime:{k,how}}), and so is an arrest the page
//   made itself (an arrest the server makes, B1629 arrest.js, ends the chase there); a death
//   goes with the snapshot's dead stamp and a friend's favour is the server's own.
// - The snapshot says the level (pos.wanted) and what the police see (pos.sight, 'game' in a minigame), so the server
//   runs its level down at the same rate and compares.
// - With WANTED_SERVER=on and this page's who wanted:1 the server says {wanted:{on}}: from then on its {wanted:{lv,k,
//   armed}} is this page's level (a crime it saw itself, a reload, a correction). Other players' stars come with the
//   snapshot (q.stars, sync.js). An older server: nothing changes.
import {onFrame,onSetup,p,w,net,testApi} from './game.js'
import {crimes} from './chase.js'
import {keyOf,maxWanted} from './wanted-rules.js'
import {toast} from './hud.js'

// Whether the server's word is this page's level now (minigames keep their own).
export const serverStars=()=>!!net.wantedOn&&!w.game
// A crime that raised this page's level (police-play.js offend, witness.js, accident.js, breakables.js, speeding.js,
// signals-play.js): its name in chase.js crimes and how it reached the police (wanted-rules.js hows).
export function tell(name,how){
  if(w.game||!net.online)return
  const k=keyOf(name)
  if(k)net.send({crime:{k,how}})
}
// Caught (police-play.js arrest, made by this page): the server ends its chase too. B1629: an arrest the server made
// (ARREST_SERVER=on, arrest.js) ended it there already, so this is not sent then.
export function arrested(){if(net.online&&!w.game)net.send({crime:{arrest:true}})}
// The server's level for this page ({wanted:{lv,k,armed}}).
export function serverWanted(o){
  if(!serverStars()||!o||!Number.isFinite(o.lv))return
  w.wanted=Math.max(0,Math.min(maxWanted,o.lv))
  w.crime=w.wanted>0?crimes[o.k]||w.crime||'':''
  if(o.armed===true&&w.wanted>0&&!w.armed){w.armed=true;toast('Relvastatud politsei · nad tulistavad')}
}
onSetup(()=>{net.onWanted=serverWanted})
// After police() (400) has run the level down this frame: what the next snapshot tells the server.
onFrame(405,()=>{
  p.wanted=Math.round((w.wanted||0)*100)/100
  p.sight=w.game&&w.sight!=='hidden'?'game':w.wanted>0&&w.sight||undefined // B2123: the search outside goes on (police-sight.js)
})
testApi({wanted:{get on(){return serverStars()},get level(){return w.wanted},set level(v){w.wanted=v},tell,serverWanted}})
