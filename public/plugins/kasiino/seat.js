// B2070: sitting at a table or a machine, for every game of the casino (docs/casino.md, "The base"). A game says what is its own:
//
//   addTable('rulett',{
//     label(place)            the words of E at a free seat (default: "Istu · Rulett")
//     begin?(t), end?(t,answer) sat down, stood up
//     tick(t,dt,now)          every picture while one sits: the line at the top
//     key?(t,code)            a key while one sits; X and walking away stand up by themselves
//     stay?(t)                words why one cannot walk away now, else nothing (X always leaves)
//     felt?(place,g,common)   what lies on one table, drawn for everybody in the room: {update(t), tick?(dt,now), free()}. g: its own group; common: one for
//                             all tables of the kind, drawn while any of them is
//     alone                   true: the house's guests leave the whole table as soon as a player sits there
//     bots?(t)                seat numbers taken by the game's own players
//     hands                   true: the arrows, W, A, S and D are the game's; only X stands up. Every key comes to key, which says true if it was one of its own
//     view?(t,camera,k)       its own camera, k: 0 still the player's, 1 all its own; it says true, or 'close': so near that one's own figure is not drawn
//     always                  true: felt is there for every table of the kind also while nobody plays
//   })
//
// t: {id, place, g (the game as this player may see it), seats:{number:{id,key,name}}, mine (own seat's number or -1), ask(what)}. t.g is the server's
// word and new with every change. ask gives the server's answer ({ok}, or {ok:false, why} already told to the player).
import {p,G,net,w,onKey,ui} from '../../game.js'
import {releaseMouse} from '../../input.js'
import {toast} from '../../hud.js'
import {group} from '../../art.js'
import {heading} from '../../bench-rules.js'
import {words} from '../../casino-rules.js'
import {addGame,placeOf,places} from './places.js'
import {zoneOf} from './plan.js'
import {till,request,waiting} from './till.js'
import {aim} from './cashier.js'

const kinds=new Map(),felts=new Map(),common=new Map(),STOOL=.74,LOW=.55
let me=null,lean=0,off=0,up=0,root=null // me: {t, seat}; off: seconds of walking away; up: stood up, the server has not said so yet (till this time)
const posture=s=>s.stand?{y:.09,bench:undefined}:{y:s.low?LOW:STOOL,bench:heading(s.a)} // B2082: at the wheel of fortune one stands
const mineOf=t=>{for(const n in t.seats)if(t.seats[n].id===net.id)return +n;return -1}
export function addTable(kind,game){kinds.set(kind,game);addGame(kind,{label:place=>game.label?.(place)||'Istu · '+place.name,start:sit})}
// The house's guests who sit now (people.js), for games they play along in: seat number at a place -> true.
export const crowd={list:null}
export function guestsAt(place){
  const on=[];if(crowd.list)for(const f of crowd.list)if(f.kind==='guest'&&f.how==='sit'&&Math.abs(f.x-place.x)<4&&Math.abs(f.z-place.z)<4)place.seats.forEach((s,i)=>{if(Math.hypot(s.x-f.x,s.z-f.z)<.2)on.push(i)})
  return on
}
export const seated=()=>me?.t||null
const wrap=t=>Object.assign(t,{place:placeOf(t.id),mine:mineOf(t),ask:async what=>{const r=await request({ask:what});if(!r.ok&&w.game)toast(words(r.why,till));return r}})
async function sit(place,seat){
  if(me||waiting())return
  const r=await request({sit:place.id,seat});if(w.game?.id!=='kasiino')return
  if(!r.ok)return toast(words(r.why,till))
  up=0
}
function down(t){
  const s=t.place.seats[t.mine];me={t,seat:t.mine};lean=0;off=0;releaseMouse()
  Object.assign(p,{x:s.x,z:s.z,a:s.a,...posture(s),moving:false});G.vy=0;kinds.get(t.place.kind)?.begin?.(t);net.update()
}
function stood(answer){
  if(!me)return
  const {t,seat}=me,s=t.place.seats[seat];me=null;delete p.bench
  p.x=s.x+Math.sin(s.a)*.8;p.z=s.z+Math.cos(s.a)*.8;p.y=.09;kinds.get(t.place.kind)?.end?.(t,answer);net.update()
}
export async function rise(walked=false){
  if(!me||up>Date.now())return
  const no=walked&&kinds.get(me.t.place.kind)?.stay?.(me.t);if(no)return void toast(no)
  up=Date.now()+4000;const asked=request({leave:true}),was=me.t;const r=await asked
  if(w.game?.id!=='kasiino')return
  if(!r.ok&&r.why!=='room'){up=0;return toast(words(r.why,till))}
  up=Date.now()+1500;if(me?.t.id===was.id)stood(r)
}
// X at a table is standing up, before it is leaving the room (keys.js).
onKey(23,e=>{
  const g=me&&!ui.modal&&kinds.get(me.t.place.kind);if(!g?.hands||e.ctrlKey||e.metaKey)return
  if(e.repeat||g.key(me.t,e.code)){e.preventDefault?.();return true}
})
onKey(88,e=>{if(e.code!=='KeyX'||!me||ui.modal)return;rise();return true})
export function openSeats(r){root=r;me=null;up=0;till.onTable=heard;for(const q of places)if(!q.vip&&kinds.get(q.kind)?.always)feltOf(q)}
// B2234: the VIP floor's, a table a step, once its room stands.
export function* seatsBelow(){for(const q of places)if(q.vip&&kinds.get(q.kind)?.always){if(root)feltOf(q);yield}}
function feltOf(place){
  let f=felts.get(place.id);const make=kinds.get(place.kind)?.felt
  if(!f&&make){const g=group(root);let c=common.get(place.kind);if(!c)common.set(place.kind,c=group(root));f=make(place,g,c);f.g=g;f.zone=zoneOf(place.x,place.z);felts.set(place.id,f)}
  return f
}
function heard(t){
  wrap(t);if(me?.t.id===t.id)me.t=t
  feltOf(t.place)?.update(t)
}
// shown: which rooms are drawn (life.js).
export function tickSeats(dt,now,shown){
  for(const c of common.values())c.visible=false
  for(const [id,f] of felts){f.g.visible=!!shown[f.zone];if(f.g.visible)common.get(placeOf(id).kind).visible=true}
  for(const f of felts.values())if(f.g.visible)f.tick?.(dt,now)
  let mine=null;for(const t of till.tables.values())if((t.mine=mineOf(t))>=0)mine=t
  if(!mine){if(me&&till.known&&net.online&&!waiting())stood(null);if(!me)return null}
  else if(!me){if(up>Date.now())return null;down(mine)}
  const {t,seat}=me,s=t.place.seats[seat];lean=Math.min(1,lean+dt*1.8)
  Object.assign(p,{x:s.x,z:s.z,...posture(s),moving:false});G.vy=0;G.grounded=true
  // Walking backwards out of the chair for a moment.
  const back=G.goX*Math.sin(s.a)+G.goZ*Math.cos(s.a);if(back>.5&&!kinds.get(t.place.kind)?.hands){const was=off;off+=dt;if(was<.35&&off>=.35)rise(true)}else off=0
  return kinds.get(t.place.kind)?.tick(t,dt,now)||t.place.name
}
export const keySeat=code=>{if(!me)return false;kinds.get(me.t.place.kind)?.key?.(me.t,code);return true}
// From a little over the own head to the middle of the table; at a machine and the wheel the place's own camera.
export function viewSeat(camera){
  if(!me)return false
  const {place}=me.t,s=place.seats[me.seat],k=lean*lean*(3-2*lean)
  const own=kinds.get(place.kind)?.view?.(me.t,camera,k);if(own)return own
  if(!place.dealer)aim(camera,place.camera.from,place.camera.to,k)
  else{const tall=camera.aspect<1,b=tall?-.12:-.2,x=Math.sin(s.a),z=Math.cos(s.a),far=place.bets||place;aim(camera,[s.x+x*b,tall?2.5:2.12,s.z+z*b],[(far.x+place.x)/2,.92,(far.z+place.z)/2],k)}
  return true
}
// Which chairs the house's guests leave: a player's (or a game's own figure's), and the whole table where that is the game's wish.
export function taken(x,z){
  for(const t of till.tables.values()){
    const {place}=t;if(!place||Math.abs(place.x-x)>4||Math.abs(place.z-z)>4)continue
    const some=Object.keys(t.seats).length>0,game=kinds.get(place.kind);if(!some&&!game?.bots?.(t).length)continue
    for(let i=0;i<place.seats.length;i++)if((game?.alone||t.seats[i]||game?.bots?.(t).includes(i))&&Math.hypot(place.seats[i].x-x,place.seats[i].z-z)<.95)return place.seats[i]
  }
  return null
}
export function shutSeats(){
  if(me){const {t}=me;me=null;delete p.bench;net.send({casino:{op:'lahku-'+Date.now().toString(36),leave:true}});kinds.get(t.place.kind)?.end?.(t,null)}
  for(const f of felts.values()){f.free();f.g.removeFromParent()}for(const c of common.values())c.removeFromParent();common.clear();felts.clear();root=null
}
