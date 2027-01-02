// B2453: E beside a car that stands empty: the player runs to its door, opens it and sits in (board-rules.js). Whoever begins writes getin:<the ride's id> into the
// city's state, one wins, and every page shows the door by the shared clock. Moving off, a blow or somebody else in the car breaks it off.
import {doorFor,doorAt,soonOpen} from './acts.js'
import * as B from './board-rules.js'
import * as R from './carjack-rules.js'
import {blocked,carAt,reaching} from './carjack.js'
import {hulls} from './thing-rules.js'
import {getIn} from './rides.js'
import {enclosed} from './physics.js'
import {drawable} from './precompile.js'
import {sharedList} from './shared-list.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,p,w,net,acts,onFrame,onPrompt,testApi,down,playerOf,seldom} from './game.js'

const scenes=new Map(),listed=sharedList('getin:'),key=id=>'getin:'+id
let own=null // {s, moved, ours, taking}
const now=()=>net.now(),age=s=>(now()-s.o.at)/1000
// What its door and its looks go by (acts.js).
export const viewOf=v=>({ride:v.type,color:v.color,cab:!!v.taxi,patrol:!!v.police,mupo:v.mupo,glass:v.glass,wear:v.wear,crush:v.crush})
// It is about to be offered: its doors are cut meanwhile.
let warm=''
export function near(v){if(warm!==v.id&&G.parked.has(v.id)&&enclosed(v.type)){warm=v.id;soonOpen(G.parked.get(v.id),viewOf(v))}}
// Into the vehicle v of the room state. One that has no doors, lies, sails or is hemmed in is taken at once.
export function board(v){
  if(own)return
  const size=hulls[v.type]?.size,there=net.state[key(v.id)]
  if(there&&there.by!==net.id&&!B.stale(there,now()))return toast('Keegi jõudis ette')
  if(!size||!enclosed(v.type)||v.deck||v.fell||w.game||!net.online||!G.parked.has(v.id))return getIn(v)
  const d=doorFor(viewOf(v)),car={x:v.x,z:v.z,a:v.a},at=(x,z)=>R.toWorld(car,{x,z})
  const to=B.choose(R.toLocal(car,p),d,size,(x,z)=>{const q=at(x,z);return blocked(q.x,q.z,p.y,.22)||carAt(q.x,q.z,v)})
  if(!to)return getIn(v)
  const o={id:v.id,type:v.type,x:v.x,z:v.z,a:v.a,at:Math.round(now()),by:net.id,side:to.side,from:[+p.x.toFixed(2),+p.z.toFixed(2),+p.a.toFixed(3)],wide:to.wide}
  own={s:scene(o),moved:p.moving}
  // The server refuses a word written over an older state, whatever in the city it was that changed: that is no loss yet, one asks again.
  const claim=n=>net.change({[key(v.id)]:o},()=>{if(own?.s.o===o)own.ours=true;else forget(v.id,o.at)},()=>{
    if(own?.s.o!==o)return
    const q=net.state[key(v.id)]
    if(n>1&&net.online&&(!q||q.by===net.id||B.stale(q,now())))return setTimeout(()=>claim(n-1),90)
    own.lost=true;drop('Keegi jõudis ette')
  })
  claim(5)
}
// The word of this player about a car, taken back.
function forget(id,at,n=5){if(net.state[key(id)]?.by===net.id&&net.state[key(id)].at===at)net.change({[key(id)]:null},null,()=>{if(n>1)setTimeout(()=>forget(id,at,n-1),150)})}
function scene(o){
  const v=net.state['ride:'+o.id]||G.rides.find(v=>v.id===o.id)||o,view=viewOf(v),size=hulls[o.type].size,d=B.fit(doorFor(view),size),way=R.wayTo(R.toLocal(o,{x:o.from[0],z:o.from[1]}),d,o.side,size)
  const s={o,view,d,way,T:B.timesOf(way),on:null,leaf:null,u:0};scenes.set(o.id,s);waking()
  // Somebody's car is drawn otherwise than a parked one (arrival-fade.js): that is made now, or the car would be gone while the driver makes it.
  const pairs=[];G.parked.get(o.id)?.traverse(m=>{if(m.isMesh&&m.material?.like)pairs.push([m,m.material.like])});if(pairs.length)drawable(pairs)
  return s
}
function drop(text){
  if(!own)return
  const {s,lost}=own;own=null;if(text)toast(text)
  s.back??=age(s);if(!lost)forget(s.o.id,s.o.at)
}
function end(s){s.leaf?.end();if(scenes.get(s.o.id)===s)scenes.delete(s.o.id);if(own?.s===s)own=null}
function play(s,dt){
  const {o,T}=s,t=age(s),ride=net.state['ride:'+o.id],rec=net.state[key(o.id)],by=ride?.owner
  if(rec&&rec.at!==o.at)return end(s)
  if(rec)s.seen=true;else if(s.seen&&by!==o.by)s.back??=t
  if(by===o.by&&!s.taken){s.taken=t}
  // In their hands: the door is acts.js's from here on.
  if(s.taken!==undefined){
    if(playerOf(o.by===net.id?'me':o.by)?.ride||t>s.taken+1.5)return end(s)
  }else if(by&&G.actors.has(by===net.id?'me':by)||t>T.take+4)s.back??=t
  if(t>T.opened-.1&&s.back===undefined)acts.theft(o.by,G.elapsed,o.wide)
  const want=s.back===undefined?R.doorNow(t,T)*o.wide:0
  s.u=s.back===undefined?want:Math.max(0,s.u-dt*3)
  const car=G.parked.get(o.id)
  if(car!==s.on){s.leaf?.end();s.on=car;s.leaf=car?doorAt(car,s.view,o.side):null}
  s.leaf?.swing(s.u)
  if(t>=T.open&&!s.told&&s.back===undefined){s.told=true;if(Math.hypot(o.x-p.x,o.z-p.z)<30)sound.tick()}
  if(s.back!==undefined&&s.u===0)end(s)
}
// 109.5: beside the thefts (109).
const waking=onFrame(109.5,dt=>{
  const list=listed(net.state)
  if(w.game||p.room!=='city'){for(const s of [...scenes.values()])end(s);return seldom}
  for(const o of list){
    if(B.stale(o,now())){if(!scenes.has(o.id)&&G.elapsed>tidied){tidied=G.elapsed+3;net.change({[key(o.id)]:null},null,()=>{})}}
    else if(o.by!==net.id&&scenes.get(o.id)?.o.at!==o.at){const old=scenes.get(o.id);if(old)end(old);scene(o)}
  }
  for(const s of [...scenes.values()])play(s,dt)
  if(!scenes.size&&!list.length)return seldom
})
let tidied=0
// 221: where the player is meanwhile, after the walking (220) has had its say.
onFrame(221,()=>{
  if(!own)return seldom
  const {s}=own,{o,T}=s,t=age(s),v=net.state['ride:'+o.id]||G.rides.find(v=>v.id===o.id)
  if(p.ride){own=null;return}
  if(p.room!=='city'||!net.online||down()||G.push||p.seat||G.rescue||w.game)return drop('Jäi pooleli')
  if(s.back!==undefined)return drop()
  if(p.moving&&!own.moved)return drop()
  own.moved=own.moved&&p.moving
  if(!v||v.owner&&v.owner!==net.id||Math.hypot(v.x-o.x,v.z-o.z)>.4)return drop('Auto läks eest ära')
  const at=R.taker(Math.min(t,T.end),T,s.way,o.side),q=R.toWorld(o,at)
  p.x=q.x;p.z=q.z;p.a=Math.atan2(Math.sin(o.a+at.a),Math.cos(o.a+at.a));p.moving=at.walking;p.speed=0
  if(t>=T.take&&own.ours&&!own.taking){
    const mine=own;own.taking=true
    getIn(v,{[key(o.id)]:null},()=>setTimeout(()=>{
      if(own!==mine)return
      const q=net.state['ride:'+o.id];if(q?.owner&&q.owner!==net.id||(mine.tries=(mine.tries||0)+1)>5)drop('Keegi jõudis ette');else mine.taking=false
    },90))
  }
})
// 472.6: the hand on the handle, once every player has their pose.
onFrame(472.6,()=>{
  if(!scenes.size)return seldom
  for(const s of scenes.values()){
    const a=G.actors.get(s.o.by===net.id?'me':s.o.by)
    if(s.back===undefined&&s.taken===undefined&&!playerOf(s.o.by===net.id?'me':s.o.by)?.ride)reaching(a,R.taker(age(s),s.T,s.way,s.o.side),s.o.side)
  }
})
onPrompt(29.5,()=>own?true:false)
// The car stays in sight where it stood until the page has its new driver in it.
G.boarding=v=>{const s=scenes.get(v.id);return !!s&&s.o.by===v.owner&&s.taken===undefined||!!s&&s.taken!==undefined&&!playerOf(s.o.by)?.ride&&s.o.by!==net.id}
G.board=board;G.boardSoon=near
testApi({board:{scenes,board:id=>{const v=G.rides.find(v=>v.id===id);if(v)board(v)},get own(){return own},
  // For pictures (dev/board-film.mjs): a door of a parked one held open by u.
  hold(id,side,u,rear){const o=G.parked.get(id),v=G.rides.find(v=>v.id===id);if(!o||!v)return false;const d=doorFor(viewOf(v)),l=doorAt(o,viewOf(v),side,rear?R.rearDoor(d):null);l.swing(u);return l.has?.()??true}}})
