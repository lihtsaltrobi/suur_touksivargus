// B2113: {vedu:{look: true | take: which offer | click: {v} | hand: 'hoses'|'legs'|'lamps' | harm: {k, n} | over: side | crane: true |
// skip: true | dock: {v} | fetch: true | quit: true | tunnel: true | deal: buy, sell, payoff, fuel, service, kit, paint, use, with {type, loan,
// color, price, id, who}, life: {id, way}, rest: 'uinak'|'kohv'|'supp', near: true, join: row, leave: true, cb: which call}} (B2115,
// haul-career-rules.js deals; B2116, haul-life-rules.js): the long-haul driver (server/haul.mjs, public/haul-rules.js). The driver hears
// {vedu:{me: how it stands, did, error, hop, over}}, everybody near a trailer {vedu:{trailers:[…]}}. The pay is the server's.
import {tell} from './money.mjs'
import {rideOf,ofRide} from '../haul.mjs'
import {firm} from '../../public/haul-rules.js'
import {fromPay} from '../../public/haul-career-rules.js' // B2115
import {caps} from '../../public/earn-rules.js'
import {calls} from '../../public/haul-life-lines.js' // B2116

const SEE=700,colour=0x1f6f78
const cityRides=w=>w.room('city').values
export function driving(w,p,k){return p.ride==='Rig'&&p.room==='city'&&cityRides(w)['ride:'+rideOf(k)]?.owner===p.id}
// The firm's lorry in the city's state, standing at `at`; null takes it away.
function put(w,k,at){
  const id=rideOf(k),key='ride:'+id,state=w.room('city'),was=state.values[key];if(!was&&!at)return
  const values={...state.values};if(was)w.rides?.gone(id)
  if(at){const {owner,...rest}=was||{};values[key]={type:'Rig',id,wear:0,tyres:0,color:colour,turbo:false,...rest,color:w.haul.paint(k)||colour,x:at.x,z:at.z,a:at.a}}else delete values[key]
  state.values=values;state.rev++;w.inRoom('city',{key:'city',state})
}
const nameOf=(w,uid)=>[...w.peers.values()].find(q=>q.uid===uid)?.name||'Rekkajuht'
const online=(w,id)=>[...w.peers.values()].some(q=>q.id===id)
// The lorry stands where its driver left it, unless somebody sits in it.
function stand(w,d,fresh=false){const v=cityRides(w)['ride:'+rideOf(d.k)];if(d.lorry&&(!v||fresh)&&!(v?.owner&&online(w,v.owner)))put(w,d.k,d.lorry)}
const mine=(w,s,p,now,o={})=>w.send(s,{vedu:{...o,me:w.haul.view(p.uid,now)}})
function settle(w,uid,over,now){
  if(over.pay&&w.fame)over={...over,pay:w.fame.pay({uid},over.pay,'haul',now)} // B2119
  // B2115: what the hour lets through; a part of the lorry's loan that is late comes out of it first.
  if(over.pay)over={...over,pay:Math.min(over.pay,caps.haul.each,w.money.room(uid,over.pay,now,'haul'))}
  let state=over.pay?w.money.earn(uid,over.pay,now,'haul'):null
  if(state){const d=w.haul.of(uid),{took}=fromPay(d,over.pay);if(took){state=w.money.adjust(uid,-took,now,'cash','bourse','car-buy')||state;over={...over,took};w.haul.save(now)}}
  if(state)tell(w,uid,state)
  if(over.how==='done'&&!state)over={...over,pay:0}
  if(over.how==='done'&&w.scores){const d=w.haul.of(uid),name=[...w.peers.values()].find(q=>q.uid===uid)?.name;for(const [game,v] of [['rekka-km',Math.round(d.km)],['rekka-terve',d.best]])if(v>=1&&w.scores.put(game,uid,name,v,now).first)w.all?.({scores:{firsts:w.scores.firsts()}})}
  for(const [t,q] of w.peers)if(q.uid===uid)mine(w,t,q,now,{over})
}
// B2115: euros from the pocket, else from the account; less than nothing is paid out. Gives the purse, or null.
const moves=(w,uid,n,why,now)=>!n?w.money.state(uid,now):w.money.adjust(uid,-n,now,'cash','bourse',why)||(n>0?w.money.adjust(uid,-n,now,'bank','card',why):null)
const loanDay=(w,uid,now)=>w.haul.day(uid,now,n=>{const st=moves(w,uid,n,n<0?'car-sell':'car-buy',now);if(st)tell(w,uid,st);return !!st})
// The game's own list of cars says the same as the haulier's book (server/autod.mjs).
const listed=(w,d,now)=>w.autod?.keepLorry?.(d.who,d.own,now)
export const haul={
  vedu(m,{s,p,now,c,w}){
    const o=m.vedu,h=w.haul;if(!o||typeof o!=='object'||!h||!p.uid)return
    if(w.testState&&o.test&&typeof o.test==='object'){h.set(p.uid,o.test);const d=h.of(p.uid);if(o.test.lorry)stand(w,d,true);return mine(w,s,p,now)}
    c.vedu=Math.min(12,(c.vedu??12)+(now-(c.veduAt||now))/250);c.veduAt=now;if(c.vedu<1)return;c.vedu--
    const d=h.look(p,now)
    const fell=loanDay(w,p.uid,now)
    if(fell==='lost'&&d.lorry)stand(w,d,true)
    if(o.look===true||fell)listed(w,d,now)
    if(typeof o.deal==='string'){
      const r=h.deal(p,o.deal,o,now);if(r.error)return mine(w,s,p,now,{error:r.error})
      const st=moves(w,p.uid,r.cost,r.why,now);if(!st)return mine(w,s,p,now,{error:'Raha ei jätku · vaja €'+r.cost})
      r.done();listed(w,d,now);if(r.cost)tell(w,p.uid,st);if(d.lorry&&['buy','sell','use','paint'].includes(o.deal))stand(w,d,true)
      return mine(w,s,p,now,{deal:o.deal,cost:r.cost})
    }
    if(o.look===true){if(d.job||d.lorry)stand(w,d);if(fell)return mine(w,s,p,now,{firm:firm.name,loan:fell});return mine(w,s,p,now,{firm:firm.name})}
    if(Number.isInteger(o.take)){
      const r=h.take(p,o.take,now);if(r.fresh)stand(w,d,true)
      return mine(w,s,p,now,r)
    }
    // B2116: the others in this yard with an order one can share, joining one of them, the radio of a column.
    if(o.near===true)return w.send(s,{vedu:{along:h.along(p).map(({who,...r})=>({...r,name:nameOf(w,who)}))}})
    if(Number.isInteger(o.join)){
      const r=h.join(p,o.join,now);if(r.fresh){stand(w,d,true);const host=r.joined;delete r.joined;for(const [t,q] of w.peers)if(q.uid===host)w.send(t,{vedu:{note:(p.name||'Keegi')+' sõidab sinu kolonnis kaasa'}})}
      return mine(w,s,p,now,r)
    }
    if(o.leave===true)return mine(w,s,p,now,h.leave(p)||{})
    if(Number.isInteger(o.cb)){
      if(!calls[o.cb]||now-(c.cbAt||0)<1500)return
      c.cbAt=now;const to=new Set(h.mates(p.uid).map(q=>q.who));for(const [t,q] of w.peers)if(to.has(q.uid))w.send(t,{vedu:{cb:{by:p.id,name:p.name||'',i:o.cb}}})
      return
    }
    if(o.life&&typeof o.life==='object'||typeof o.rest==='string'){
      const r=o.life?h.life(p,o.life,now):h.rest(p,o,now);if(!r)return mine(w,s,p,now);if(r.error)return mine(w,s,p,now,{error:r.error})
      const st=moves(w,p.uid,r.cost,'haul-cost',now);if(!st&&!r.must)return mine(w,s,p,now,{error:'Raha ei jätku · vaja €'+r.cost})
      const q=r.done();if(st&&r.cost)tell(w,p.uid,st)
      const bad=h.spoilt(p.uid);if(bad)return settle(w,p.uid,bad.over,now)
      return mine(w,s,p,now,{...q,cost:st?r.cost:0,...!st&&{waived:true}})
    }
    if(o.quit===true){const r=h.quit(p,now);return r?settle(w,p.uid,r.over,now):mine(w,s,p,now)}
    if(o.fetch===true){
      const r=h.fetch(p,now);if(!r)return mine(w,s,p,now)
      if(r.hop){stand(w,d);(c.leap??={}).haul={x:r.hop.x,z:r.hop.z,until:now+15000}}
      return mine(w,s,p,now,r)
    }
    if(w.leaps?.calm(c.leap,now))return // not straight after a jump
    const r=o.click&&typeof o.click==='object'?h.click(p,o.click,now):typeof o.hand==='string'&&['hoses','legs','lamps'].includes(o.hand)?h.hand(p,o.hand,now):
      o.harm&&typeof o.harm==='object'?h.harm(p,o.harm,now):o.over?h.over(p,+o.over,now):o.crane===true?h.crane(p,now):o.tunnel===true?h.tunnel(p):o.skip===true?h.skip(p,now):o.dock&&typeof o.dock==='object'?h.dock(p,o.dock,now):null
    if(!r)return mine(w,s,p,now)
    if(r.hop)(c.leap??={}).haul={x:r.hop.x,z:r.hop.z,until:now+15000}
    if(r.over)return settle(w,p.uid,r.over,now)
    mine(w,s,p,now,r)
  }
}
const told=new WeakMap(),mated=new WeakMap()
export function haulTick(w,now){
  const {over,back,away,news}=w.haul.tick(now,[...w.peers.values()].filter(q=>q.room==='city'),(p,k)=>driving(w,p,k))
  for(const k of back)put(w,k,w.haul.lorry(k))
  for(const k of away){const v=cityRides(w)['ride:'+rideOf(k)];if(v&&!(v.owner&&online(w,v.owner)))put(w,k,null)}
  for(const {who,over:o} of over)settle(w,who,o,now)
  for(const who of news)for(const [s,q] of w.peers)if(q.uid===who)mine(w,s,q,now,{did:'event'}) // B2116
  for(const [s,q] of w.peers){ // B2116: who drives in one's column, told when that changes; col: their voices carry to each other (voicechat-rules.js)
    const l=q.uid?w.haul.mates(q.uid):[],col=l.length>1?l[0].job.col:0;if(col)q.col=col;else if(q.col)delete q.col
    const list=l.length>1?l.map(d=>({k:d.k,id:d.live?.id||0,name:nameOf(w,d.who),step:d.job.step})):[],key=JSON.stringify(list);if(key===(mated.get(s)??'[]'))continue
    mated.set(s,key);w.send(s,{vedu:{column:list}})
  }
  const all=w.haul.trailers(),bars=w.haul.looks()
  for(const [s,q] of w.peers){
    if(q.room!=='city')continue
    const list=all.length?all.filter(t=>Math.hypot(t.x-q.x,t.z-q.z)<SEE):all,key=JSON.stringify(list.map(t=>t.by?[t.k,t.load,t.by,t.lie]:t)) // one on the road is told by its driver's snapshots
    const lamps=bars.filter(b=>Math.hypot(b.x-q.x,b.z-q.z)<SEE).map(b=>b.k),both=key+(lamps.length?lamps:'')
    if(both===(told.get(s)??'[]'))continue
    told.set(s,both);w.send(s,{vedu:{trailers:list,bars:lamps}})
  }
}
export function haulGone(w,p){const k=w.haul?.gone(p);if(k)put(w,k,w.haul.lorry(k))}
export {ofRide}
