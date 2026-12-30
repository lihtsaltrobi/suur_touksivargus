// B2107: {prygi:{look | take | join: round's id | grab, bag, up, kick, lid, oil: bin's number | drop: {x,z,a,fell} | dock: {x,z,a} | lift: 1|0 | lift: 2, v: how fast it fell |
// knock, caught: stop's number | odd: jata|press|boss | weigh | empty | quit}} of the bin lorry's crew (server/waste.mjs). A round that
// changed goes whole to its crew and to those near its lorry or bins ({run}); its people hear their own ({you}); {gone: id} when it is over.
import {tell} from './money.mjs'
import {rideOf} from '../waste.mjs'
import * as R from '../../public/waste-rules.js'
import {type,colour} from '../../public/waste-lorry-rules.js'

const rides=w=>w.room('city').values
function put(w,id,v){
  const state=w.room('city'),values={...state.values},key='ride:'+id
  if(values[key])w.rides?.gone(id)
  if(v)values[key]=v;else if(values[key])delete values[key];else return
  state.values=values;state.rev++;w.inRoom('city',{key:'city',state})
}
const lorryFor=(id,q)=>({type,id,x:q.x,z:q.z,a:q.a,wear:0,tyres:0,color:colour,turbo:false})
// The first place in the yard where nothing stands.
const freeBay=w=>R.bays.find(q=>!Object.entries(rides(w)).some(([k,v])=>k.startsWith('ride:')&&v&&Math.hypot(v.x-q.x,v.z-q.z)<3&&!v.owner))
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
function settle(w,o,now){
  const state=o.pay?w.money.earn(o.uid,o.pay,now,'waste'):null
  if(state)tell(w,o.uid,state)
  for(const [t,q] of w.peers)if(q.uid===o.uid)you(w,t,q,{over:{...o,uid:undefined,pay:state?o.pay:0}})
}
const fallen=(w,f)=>show(w,f.id,{fell:{bin:f.bin,spill:f.spill,good:f.good,odd:!!f.odd}})
function askers(w,id){const r=w.waste.get(id);if(r?.ask)for(const [t,q] of w.peers)if(q.uid===r.ask.uid)you(w,t,q,{})}
export const prygi={
  prygi(m,{s,p,now,c,w}){
    const o=m.prygi,d=w.waste
    if(!o||typeof o!=='object'||!d||!p.uid)return
    if(w.testState&&o.test&&typeof o.test==='object'){d.set(o.test,now);for(const r of d.all())show(w,r.id);return}
    c.prygi=Math.min(16,(c.prygi??16)+(now-(c.prygiAt||now))/110);c.prygiAt=now
    if(c.prygi<1)return
    c.prygi--
    if(o.look===true){
      for(const r of d.all())if(hears(w,r,p,lorryOf(w,r))){(p.wasteSeen??=new Set()).add(r.id);w.send(s,{prygi:{run:d.view(r)}})}
      return you(w,s,p,{crews:crews(w),log:d.finds(p.uid)})
    }
    if(o.quit===true){
      const r=d.quit(p,now);if(!r)return you(w,s,p,{})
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
      if(r.made)put(w,r.ride,lorryFor(r.ride,bay))
      if(r.did)show(w,r.id);return you(w,s,p,r)
    }
    if(Number.isInteger(o.join)){const r=d.join(p,o.join,now,lorryOf(w,d.get(o.join)));if(r.did)show(w,r.id);return you(w,s,p,r)}
    if('lift' in o){const r=d.lift(p,o.lift,v,now,o.v);if(r?.bin!==undefined){fallen(w,r);askers(w,r.id)}else if(r)show(w,r.id);return}
    const id='grab' in o?d.grab(p,o.grab,now):o.drop?d.drop(p,o.drop,now):'bag' in o?d.bag(p,o.bag,now):'up' in o?d.up(p,o.up,now):'kick' in o?d.kick(p,o.kick,now):'lid' in o?d.lid(p,o.lid,now)
      :'oil' in o?d.oil(p,o.oil,now):'knock' in o?d.knock(p,o.knock,now):'caught' in o?d.caught(p,o.caught,v,now):o.dock?d.dock(p,o.dock,v,now):o.weigh===true?d.weigh(p,v,now):o.empty===true?d.empty(p,v,now):null
    if(id)return show(w,id)
    // Refused: the page takes the server's round back.
    if(mine)w.send(s,{prygi:{run:d.view(mine),no:true}})
  }
}
// Crews one could join at the yard: [round's id, whose].
const crews=w=>w.waste.all().filter(r=>r.crew.length<R.crewMost).map(r=>[r.id,r.names[r.crew[0]]||'',R.round(r.seed).name])
export function wasteTick(w,now){
  const d=w.waste,{changed,fell,over,ended:gone}=d.tick(now,w.peers.values())
  for(const f of fell){fallen(w,f);askers(w,f.id)}
  for(const o of over)settle(w,o,now)
  for(const id of gone)ended(w,id)
  for(const id of changed)show(w,id)
  for(const r of d.all()){
    const v=lorryOf(w,r)
    // A lorry that was lost stands in the yard again, or where it was last seen.
    if(!v){put(w,r.ride,lorryFor(r.ride,r.seen||freeBay(w)||R.bays[0]));continue}
    r.seen={x:v.x,z:v.z,a:v.a}
    for(const [t,q] of w.peers)if(!q.wasteSeen?.has(r.id)&&hears(w,r,q,v)){(q.wasteSeen??=new Set()).add(r.id);w.send(t,{prygi:{run:d.view(r)}})}
  }
  const used=id=>{const v=rides(w)['ride:'+id];return !v||!(v.owner&&[...w.peers.values()].some(q=>q.id===v.owner))}
  for(const id of d.leave(now,used))put(w,id,null)
}
export {rideOf}
