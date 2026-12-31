// B2107: {prygi:{look | take | join: round's id | grab, bag, up, kick, lid, oil: bin's number | drop: {x,z,a,fell} | dock: {x,z,a} | lift: 1|0 | lift: 2, v: how fast it fell |
// own: true, or a firm's number (B2108: a round of a player's own firm, with m: its lorry, ids: the customers) | knock, caught: stop's number | odd: jata|press|boss | weigh | empty | quit}} of the bin lorry's crew (server/waste.mjs). A round that
// changed goes whole to its crew and to those near its lorry or bins ({run}); its people hear their own ({you}); {gone: id} when it is over.
import {tell} from './money.mjs'
import {rideOf} from '../waste.mjs'
import {put} from '../ride-put.mjs'
import * as R from '../../public/waste-rules.js'
import {type,colour} from '../../public/waste-lorry-rules.js'
import {colours} from '../../public/crew-rules.js'
import {MINE,FRIEND,takes,emptied,brings,letGo,mineAt} from '../../public/waste-firm-rules.js'
import {bayAt,yard as ownYard} from '../../public/waste-firm-places.js'

const rides=w=>w.room('city').values
// The lorry of a round where it stands in its yard: Kolm Kotti's orange, or the colour of the player's firm it belongs to (B2108).
const lorryFor=(r,q)=>({type,id:r.ride,x:q.x,z:q.z,a:q.a,wear:0,tyres:0,color:r.own?parseInt((colours[r.own.colour]||colours[0]).slice(1),16):colour,turbo:false})
// The first place in the yard where nothing stands.
const freeBay=(w,bays=R.bays)=>bays.find(q=>!Object.entries(rides(w)).some(([k,v])=>k.startsWith('ride:')&&v&&Math.hypot(v.x-q.x,v.z-q.z)<3&&!v.owner))
// Where a round's lorry is now: with who drives it, or where it was left.
export function lorryOf(w,r){
  const v=r&&rides(w)['ride:'+r.ride];if(!v)return null
  if(v.owner)for(const q of w.peers.values())if(q.id===v.owner&&q.ride===type)return {x:q.x,z:q.z,a:q.a,speed:q.speed||0,owner:q.id}
  return {x:v.x,z:v.z,a:v.a,speed:0,owner:0}
}
function hears(w,r,q,v){
  if(r.crew.includes(q.uid))return true
  if(q.room!=='city')return false
  return v&&Math.hypot(q.x-v.x,q.z-v.z)<R.reach.see||r.stops.some(s=>Math.hypot(q.x-s.x,q.z-s.z)<R.reach.see)
}
function show(w,id,o){
  const r=w.waste.get(id);if(!r)return
  const run=w.waste.view(r),v=lorryOf(w,r)
  for(const [t,q] of w.peers)if(hears(w,r,q,v)){(q.wasteSeen??=new Set()).add(id);w.send(t,{prygi:{run,...o}})}
}
const you=(w,s,p,o)=>w.send(s,{prygi:{...o,you:w.waste.you(p)}})
const ended=(w,id)=>{for(const [t,q] of w.peers)if(q.wasteSeen?.delete(id))w.send(t,{prygi:{gone:id}})}
// ---- B2108: a round of a player's own firm (public/waste-firm-rules.js, server/business.mjs): the firm says which bins, its customers pay the till.
const ownBays=[0,1,2,3].map(bayAt),firmOf=w=>w.firms?.jaatmed
function ownRound(w,p,o,now){
  const f=firmOf(w),d=w.waste,mine=o.own===true;if(!f)return {error:'Seda ei saa'}
  const who=mine?p.uid:f.ownerOf(o.own),b=who&&f.view(who,now);if(!b)return {error:'Seda firmat enam ei ole'}
  if(d.mine(p.uid))return {error:'Sul on ring pooleli'}
  if(p.ride||p.room!=='city'||Math.hypot(p.x-ownYard.x,p.z-ownYard.z)>ownYard.reach)return {error:'Auto seisab firma õues'}
  if(who!==p.uid&&!b.open)return {error:'See firma täna abilisi ei otsi'}
  if(!freeBay(w,ownBays))return {error:'Õues ei ole autole ruumi, oota veidi'}
  const q=f.does(who,b=>takes(b,who===p.uid?{m:o.m,ids:o.ids,who:MINE}:{who:FRIEND,name:String(p.name||'').slice(0,24)},now),now)
  if(!q?.ok)return {error:q?.error||'Seda firmat enam ei ole'}
  // The lorry stands where it stood in the yard, if nobody else's is there.
  const {round:t}=q,home=ownBays[b.lorries.findIndex(l=>l.i===t.m)],bay=home&&freeBay(w,[home])||freeBay(w,ownBays),r=d.take(p,now,{own:{k:f.rowOf(who),i:t.i,ids:t.ids,bins:t.bins,name:b.name,colour:b.colour,sign:b.sign,did:[]}})
  if(r.did){put(w,r.ride,lorryFor(d.get(r.id),bay));w.refresh?.('jaatmed',who,now)}else f.does(who,(b,note)=>{letGo(b,mineAt(b,t.i),note);return {ok:true}},now)
  return r
}
// Every bin of a customer is out: they pay the till at once.
function credit(w,r,now){
  if(!r?.own)return
  const o=r.own,f=firmOf(w),who=f?.ownerOf(o.k);let got=0,last=''
  o.ids.forEach((p,k)=>{
    if(o.did.includes(p)||r.bins.some(b=>b.stop===k&&!b.out))return
    o.did.push(p);const q=who&&f.does(who,(b,note)=>emptied(b,o.i,p,now,note),now);if(q?.ok){got+=q.pay;last=p}
  })
  if(!last)return
  w.refresh?.('jaatmed',who,now);for(const [t,q] of w.peers)if(r.crew.includes(q.uid))w.send(t,{prygi:{paid:{p:last,cents:got}}})
}
// The round is over: the firm pays the tip and whoever of the crew is not its owner.
function closeOwn(w,list,now){
  const o=list[0].own,f=firmOf(w),who=f?.ownerOf(o.k),done=list[0].how==='done',friends=list.filter(q=>q.uid!==who&&q.worked)
  const q=who&&f.does(who,(b,note)=>{const t=mineAt(b,o.i);if(!t)return null;if(done)return brings(b,o.i,now,note,friends.length,list[0].worth);letGo(b,t,note);return {ok:true}},now)
  for(const l of list)Object.assign(l,{pay:q?.share&&friends.includes(l)?q.share:0,firm:{name:o.name,till:who===l.uid?q?.paid||0:0,broke:!!q?.broke,gone:!q}})
  if(who)w.refresh?.('jaatmed',who,now)
}
function settle(w,o,now){
  if(o.pay&&w.fame)o.pay=w.fame.pay({uid:o.uid},o.pay,'waste',now) // B2119
  const state=o.pay?w.money.earn(o.uid,o.pay,now,'waste'):null
  if(state)tell(w,o.uid,state)
  for(const [t,q] of w.peers)if(q.uid===o.uid)you(w,t,q,{over:{...o,uid:undefined,own:undefined,pay:state?o.pay:0}})
}
const fallen=(w,f,now)=>{show(w,f.id,{fell:{bin:f.bin,spill:f.spill,good:f.good,odd:!!f.odd}});credit(w,w.waste.get(f.id),now)}
function askers(w,id){const r=w.waste.get(id);if(r?.ask)for(const [t,q] of w.peers)if(q.uid===r.ask.uid)you(w,t,q,{})}
export const prygi={
  prygi(m,{s,p,now,c,w}){
    const o=m.prygi,d=w.waste
    if(!o||typeof o!=='object'||!d||!p.uid)return
    if(w.testState&&o.test&&typeof o.test==='object'){d.set({...o.test,uid:p.uid},now);for(const r of d.all())show(w,r.id);return}
    c.prygi=Math.min(16,(c.prygi??16)+(now-(c.prygiAt||now))/110);c.prygiAt=now
    if(c.prygi<1)return
    c.prygi--
    if(o.look===true){
      for(const r of d.all())if(hears(w,r,p,lorryOf(w,r))){(p.wasteSeen??=new Set()).add(r.id);w.send(s,{prygi:{run:d.view(r)}})}
      return you(w,s,p,{crews:crews(w),log:d.finds(p.uid)})
    }
    if(o.quit===true){
      const r=d.quit(p,now);if(!r)return you(w,s,p,{})
      if(r.over.own&&r.ended)closeOwn(w,[r.over],now)
      settle(w,r.over,now);if(r.ended)ended(w,r.over.id);else show(w,r.over.id);return
    }
    if(o.odd!==undefined){const r=d.choose(p,o.odd,now);return you(w,s,p,r?{chose:r,log:d.finds(p.uid)}:{})}
    if(w.leaps?.calm(c.leap,now))return // not straight after a jump
    const mine=d.mine(p.uid),v=lorryOf(w,mine)
    if(o.take===true){
      // Over the radio at the tip: the lorry one came with goes on to the next round.
      const near=Object.entries(rides(w)).filter(([k,q])=>k.startsWith('ride:prygi-')&&d.rides().includes(q.id)&&!d.all().some(r=>r.ride===q.id)).map(([,q])=>({ride:q.id,v:lorryOf(w,{ride:q.id})})).sort((a,b)=>Math.hypot(a.v.x-p.x,a.v.z-p.z)-Math.hypot(b.v.x-p.x,b.v.z-p.z))[0]
      const kept=near&&Math.hypot(near.v.x-p.x,near.v.z-p.z)<25&&Math.hypot(p.x-R.tip.x,p.z-R.tip.z)<80?near:null,bay=freeBay(w)
      if(!kept&&!bay)return you(w,s,p,{error:'Kõik autod on ringil, oota veidi'})
      const r=d.take(p,now,kept||{})
      if(r.made)put(w,r.ride,lorryFor(d.get(r.id),bay))
      if(r.did)show(w,r.id);return you(w,s,p,r)
    }
    if(o.own===true||Number.isInteger(o.own)){const r=ownRound(w,p,o,now);if(r.did)show(w,r.id);return you(w,s,p,r)}
    if(Number.isInteger(o.join)){
      const own=d.get(o.join)?.own,f=own&&firmOf(w),who=f&&f.ownerOf(own.k);if(own&&who!==p.uid&&!f?.view(who,now)?.open)return you(w,s,p,{error:'See firma täna abilisi ei otsi'})
      const r=d.join(p,o.join,now,lorryOf(w,d.get(o.join)));if(r.did)show(w,r.id);return you(w,s,p,r)
    }
    if('lift' in o){const r=d.lift(p,o.lift,v,now,o.v);if(r?.bin!==undefined){fallen(w,r,now);askers(w,r.id)}else if(r)show(w,r.id);return}
    const id='grab' in o?d.grab(p,o.grab,now):o.drop?d.drop(p,o.drop,now):'bag' in o?d.bag(p,o.bag,now):'up' in o?d.up(p,o.up,now):'kick' in o?d.kick(p,o.kick,now):'lid' in o?d.lid(p,o.lid,now)
      :'oil' in o?d.oil(p,o.oil,now):'knock' in o?d.knock(p,o.knock,now):'caught' in o?d.caught(p,o.caught,v,now):o.dock?d.dock(p,o.dock,v,now):o.weigh===true?d.weigh(p,v,now):o.empty===true?d.empty(p,v,now):null
    if(id)return show(w,id)
    // Refused: the page takes the server's round back.
    if(mine)w.send(s,{prygi:{run:d.view(mine),no:true}})
  }
}
// Crews one could join at the yard: [round's id, whose].
const crews=w=>w.waste.all().filter(r=>r.crew.length<R.crewMost).map(r=>[r.id,r.names[r.crew[0]]||'',r.own?.name||R.round(r.seed).name,r.own?.k||0])
export function wasteTick(w,now){
  const d=w.waste,{changed,fell,over,ended:gone}=d.tick(now,w.peers.values())
  for(const f of fell){fallen(w,f,now);askers(w,f.id)}
  for(const id of new Set(over.filter(o=>o.own).map(o=>o.id)))closeOwn(w,over.filter(o=>o.id===id),now)
  for(const o of over)settle(w,o,now)
  for(const id of gone)ended(w,id)
  for(const id of changed)show(w,id)
  for(const r of d.all()){
    const v=lorryOf(w,r)
    // A lorry that was lost stands in the yard again, or where it was last seen.
    if(!v){const bays=r.own?ownBays:R.bays;put(w,r.ride,lorryFor(r,r.seen||freeBay(w,bays)||bays[0]));continue}
    r.seen={x:v.x,z:v.z,a:v.a}
    for(const [t,q] of w.peers)if(!q.wasteSeen?.has(r.id)&&hears(w,r,q,v)){(q.wasteSeen??=new Set()).add(r.id);w.send(t,{prygi:{run:d.view(r)}})}
  }
  const used=id=>{const v=rides(w)['ride:'+id];return !v||!(v.owner&&[...w.peers.values()].some(q=>q.id===v.owner))}
  for(const id of d.leave(now,used))put(w,id,null)
}
export {rideOf}
