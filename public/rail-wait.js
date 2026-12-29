// B2161: K on a railway platform skips the wait: this page's trains run ahead to the moment the next one stands there with
// open doors, and the player is put down beside them. The rest of the way is an ordinary one: E gets on. As with the ride's
// own skip (busride.js hurry(), whose dark and put-down it uses) the shared timetable never moves, nor does anybody else's
// world. The trains fall back into it unseen: with the ride's skip, on the ticket's way, or when none is near. Rules:
// rail-wait-rules.js. The station's window (station-window.js) and its ticket (rides.js) offer it too.
import {G,w,p,stats,town,down,onKey,onPrompt,onFrame,ask,testApi,seldom} from './game.js'
import {toast} from './hud.js'
import {offer} from './pad-extras.js'
import {dark,putDown} from './busride.js'
import {trainSets} from './trainride-rules.js'
import {stops,second} from './rail-stops.js'
import {standAt} from './platform-rules.js'
import {awaited,waitFor,hint,said,none,quiet} from './rail-wait-rules.js'

const labels=new Map([...stops,...second].map(s=>[s.name,s.label]))
const now=()=>town.transit.clock(true),routes=()=>town.transit.network.routes
// The station whose platform the player stands on, or ''.
function here(){
  if(p.room!=='city')return ''
  for(const d of town.current(p.x,p.z)?.decks||[]){
    const y=standAt(d,p.x,p.z);if(y!=null&&Math.abs(p.y-y)<1)return d.id.startsWith('Balti ')?stops[0].label:labels.get(d.id)||''
  }
  return ''
}
const free=()=>!(w.game||G.passenger||p.ride||p.seat||p.carry||p.swimming||down()||G.rescue)
// The train waited for from here, looked up once a second: {q, from, wait}, or null.
let found=null,asked=-1,last=''
function look(force){
  const from=free()&&town?.transit?.clock?here():''
  if(!force&&from===last&&G.elapsed-asked<1&&G.elapsed>=asked)return found
  last=from;asked=G.elapsed
  const q=from&&awaited(routes(),from,now(),G.trainAim?.to,G.trainAim?.line)
  return found=from?{from,q,wait:q?waitFor(q,now()):0}:null
}
// What one waits for (G.trainAim): {to: the station, change} of a ticket, or {line, from: the station} of a row in the window.
// to: the station; '' the next train, whichever; left out: what was chosen before. False when one is on no platform.
export function skipWait(to){
  if(to!==undefined)G.trainAim=to?{to,change:''}:null
  const f=look(true);if(!f)return false
  if(!f.q){toast(none(G.trainAim?.to));return true}
  dark(()=>{
    // Asked again: a train may have gone while the window stood open.
    const f=look(true);if(!f?.q)return
    const {q}=f,wait=waitFor(q,now())
    town.transit.lead+=wait
    if(G.trainAim?.to)G.trainAim.change=q.change
    putDown(q.r,q.i,trainSets[q.r.mode].length,0,(q.r.sides?.[q.i]??1)*Math.PI/2)
    toast(said(q,wait,undefined,town.transit.lead));look(true)
  })
  return true
}
// In a fight K stays the fists' kick (melee.js), for a while after the last blow given or taken too.
let fought=-99,health=null
function calm(){
  if(p.act||G.aimHeld||G.fireHeld||health!==null&&stats.health<health)fought=G.elapsed
  health=stats.health;return G.elapsed-fought>8||G.elapsed<fought
}
const can=()=>{const f=look();return calm()&&f?.q&&f.wait>3?f:null}
onKey(44.6,e=>{if(e.code==='KeyK'&&!e.repeat&&look()&&calm())return skipWait()})
// G.trainWait: it stands there, for the phone's button (input.js) and before the word on a train that ended (trainride.js).
onPrompt(261.7,()=>{const f=can();return !!f&&ask('K',hint(f.q),()=>skipWait())})
offer('KeyK',()=>{const f=can();return f&&hint(f.q)})
let beat=0,off=0
onFrame(109.5,()=>{
  if(G.elapsed-beat<.5&&G.elapsed>=beat)return
  beat=G.elapsed;G.trainWait=!!can()
  // The station one waited for is reached, or one went elsewhere.
  if(G.trainAim&&!G.passenger){const at=here();off=at?0:off+1;if(off>240||at&&(G.trainAim.line?at!==G.trainAim.from:at===G.trainAim.to))G.trainAim=null}else off=0
  const lead=town?.transit?.lead
  if(!lead)return last||G.trainAim?undefined:seldom
  if(G.passenger)return
  if(p.room!=='city'||w.game||quiet(routes(),p.x,p.z,now())&&quiet(routes(),p.x,p.z,now()-lead))town.transit.lead=0
})
testApi({railWait:{here,skipWait,look:()=>look(true),get lead(){return town.transit.lead},get aim(){return G.trainAim}}})
