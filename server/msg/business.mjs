// B2086: a business of one's own (server/business.mjs). {firm:{view:true}} answers with {firm:{view, firms}}: the state (null: none)
// and a few names for the board at the hall. {firm:{op, key, …}}: buy {name,colour,sign,price,card} · look {name,colour,sign} ·
// go {place} · end · pick {i} · van · fix {how} · more · wake · hire {n,less} · fire, free, bonus,
// praise {n} · kit, sell {id} · meet {id,way} · put {n} · take {n} · close {least}; key: the page's own mark of the
// act. {firm:{ready:true}}: the page's player has their hands free: somebody may turn up. The answer goes to the sender with did or error, the new state also to the identity's other tabs and the purse to every tab.
// B2091: {yard:{…}} is the same for the submarine yard: its own word, so that a page from before it never takes a yard for its rental. Its acts:
// order {n} · buy {what,from,price} · next · pace {pace} · weld · check · launch {party} · trial · mend · hand · drop · found (the
// purchase of the yard itself; 'buy' is steel and engines). A launch or a trial is told to everybody as {yard:{show}}, one at a time.
// B2088: {cafe:{…}}: menu {g,level} · plan {g,n} · soon {g,n,price} · more · serve {n,goods} · found, and eat {of,g,price,card}: another player
// buys something at the café of (shops[].k); its owner hears of it. {cafe:{view:true,of}}: whose café one has walked into; shops: the ones there are.
// B2213: {baar:{…}} is the bar's, with eat, of and shops as the café's: eve {n,night,act} · tap {i,g} · loud, full, door {to} · intro {k} · more.
// Whoever is in the room of a place gets the new state when its owner has changed something, and the owner's words from the stage ({intro,by}).
// B2106: {sahk:{…}} is the clearing firm's: sign {p,terms} · drop {p} · terms {p,terms} · who {p,n} · pace {to} · help {p} · rent {type} · give, part,
// drive {m} · own {m,price} · park · found. Without a firm skill says how far one has come with the shovel. The ground is {pind:{…}} (plough.mjs).
import {tell} from './money.mjs'
import {hall} from '../../public/business-rules.js'
import {yard as place,room,showLong} from '../../public/yard-rules.js'
import {cafe as cafeAt,room as cafeRoom} from '../../public/cafe-rules.js'
import {baar as barAt,room as barRoom} from '../../public/bar-rules.js'
import {yard as ploughYard} from '../../public/plough-rules.js'
import {rideOut,ridesIn} from './plough.mjs'

const kinds={
  firm:{of:w=>w.firms,look:'nextFirmLook',act:'nextFirm',found:'buy',near:q=>q.room==='city'&&Math.hypot(q.x-hall.x,q.z-hall.z)<60},
  yard:{of:w=>w.firms.yard,look:'nextYardLook',act:'nextYard',found:'found',near:q=>q.room===room||q.room==='city'&&Math.hypot(q.x-place.x,q.z-place.z)<60},
  // room: a place one walks into, of which there may be several at one address.
  cafe:{of:w=>w.firms.cafe,look:'nextCafeLook',act:'nextCafe',found:'found',room:cafeRoom,near:q=>q.room===cafeRoom||q.room==='city'&&Math.hypot(q.x-cafeAt.x,q.z-cafeAt.z)<60},
  baar:{of:w=>w.firms.baar,look:'nextBarLook',act:'nextBar',found:'found',room:barRoom,near:q=>q.room===barRoom||q.room==='city'&&Math.hypot(q.x-barAt.x,q.z-barAt.z)<60},
  sahk:{of:w=>w.firms.sahk,look:'nextPloughLook',act:'nextPlough',found:'found',near:q=>q.room==='city'&&Math.hypot(q.x-ploughYard.x,q.z-ploughYard.z)<80}
}
// Whoever has no firm sees another's at the hall: that of an owner standing there, else the one looked after last.
function front(w,k,now){
  const there=[],{of,near}=kinds[k];for(const q of w.peers.values())if(q.uid&&near(q)&&!there.includes(q.uid))there.push(q.uid)
  return of(w).front([...there,...of(w).last()],now)
}
const running=(w,now)=>w.yardShow&&now<w.yardShow.at+showLong[w.yardShow.kind]*1000?w.yardShow:null
function show(w,k,p,now,more){
  const {of,room}=kinds[k],f=of(w),view=f.view(p.uid,now)
  return {[k]:{view,firms:f.list(),now,...view||room?{}:{front:front(w,k,now)},...room?venues(w,k,p,view,now):{},...k==='sahk'&&!view?{skill:w.lumi?.skill(p.uid)}:{},...k==='yard'&&running(w,now)?{show:running(w,now)}:{},...more}}
}
// Every café (or bar) there is, and the one the player has chosen to look at (their own when they have one, else that of an owner who is there, else the one looked after last).
function venues(w,k,p,view,now){
  const {room}=kinds[k],f=kinds[k].of(w),shops=f.shops(p.uid),there=new Set(),asked=p.venueOf?.[k];let of=shops.some(q=>q.k===asked&&!q.mine)?asked:undefined
  if(of===undefined&&!view){for(const q of w.peers.values())if(q.uid&&q.room===room)there.add(q.uid);of=(shops.find(q=>there.has(f.ownerOf(q.k)))||shops[0])?.k}
  const front=of!==undefined?f.front([f.ownerOf(of)],now):null
  return {shops,front:front||undefined,of:front?of:undefined}
}
function handle(k,m,{s,p,now,c,w}){
  const o=m[k],{firms}=w,q=kinds[k]
  if(!o||typeof o!=='object'||!firms||!p.uid)return
  const f=q.of(w),slot=o.view===true||o.ready===true?q.look:q.act
  if(now<(c[slot]||0))return o.op&&w.send(s,{[k]:{error:'Oota hetk'}})
  c[slot]=now+100
  if(q.room&&'of' in o&&(o.of===null||Number.isSafeInteger(o.of)))(p.venueOf??={})[k]=o.of??undefined
  if(o.open===true)f.visit(p.uid,now)
  if(o.view===true)return w.send(s,show(w,k,p,now))
  if(o.hurry&&w.testState&&Number.isFinite(o.hurry)){f.hurry(p.uid,Math.min(4e8,Math.max(0,o.hurry)));return w.send(s,show(w,k,p,now))}
  if(o.ready===true)return void(f.ready(p.uid,now)&&w.send(s,show(w,k,p,now,{news:'chance'})))
  if(typeof o.op!=='string')return
  const public_=k==='yard'&&(o.op==='launch'||o.op==='trial')
  if(public_&&running(w,now))return w.send(s,show(w,k,p,now,{error:'Kail on praegu teise laeva kord. Proovi minuti pärast.'}))
  if(q.room&&o.op==='eat'){
    const r=f.guest(p.uid,p,o,o.key,now);if(r.money)tell(w,p.uid,r.money)
    w.send(s,show(w,k,p,now,{did:r.did,error:r.error,g:r.did&&o.g}))
    if(r.did)for(const [t,q] of w.peers)if(q.uid===r.owner)w.send(t,show(w,k,q,now,{news:'guest',by:p.name,g:o.g,price:r.price}))
    return
  }
  const r=o.op===q.found?f.buy(p.uid,p,o,o.key,now):o.op==='look'?f.look(p.uid,o,now):f.act(p.uid,p,o.op,o,o.key,now)
  if(r.money)tell(w,p.uid,r.money)
  // B2106: the machine the owner takes stands before the yard, ready to be got into; brought back or given away it is gone from the street.
  let ride;if(r.did&&k==='sahk'){if(o.op==='drive')ride=rideOut(w,p,r.m,r.type)||undefined;else if(['park','close'].includes(o.op))ridesIn(w,p.uid)}
  if(r.did&&public_){
    const v=f.view(p.uid,now),b=v?.ship
    if(b){w.yardShow={kind:o.op,at:now,by:p.id,name:v.name,colour:v.colour,sign:v.sign,model:b.model,client:b.client,party:!!r.party,leaks:r.leaks||0,motor:r.motor||0};w.all({yard:{show:w.yardShow}})}
  }
  w.send(s,show(w,k,p,now,{did:r.did&&o.op,error:r.error,left:r.left,got:r.got,n:r.n,no:r.no,way:r.way,right:r.right,found:r.found,leaks:r.leaks,motor:r.motor,ride}))
  if(!r.did)return
  const more=o.op==='intro'?{intro:o.k,by:p.id}:{}
  for(const [t,u] of w.peers)if(t!==s&&(u.uid===p.uid||q.room&&u.uid&&u.room===q.room))w.send(t,show(w,k,u,now,more))
}
export const business={firm:(m,o)=>handle('firm',m,o),yard:(m,o)=>handle('yard',m,o),cafe:(m,o)=>handle('cafe',m,o),baar:(m,o)=>handle('baar',m,o),sahk:(m,o)=>handle('sahk',m,o)}
// B2106: what the server did with a firm of its own accord, to the owner's pages.
export function refresh(w,k,uid,now,more){for(const [t,q] of w.peers)if(q.uid===uid)w.send(t,show(w,k,q,now,more))}
// The owners in the game hear of it when something has happened that wants them.
export function businessTick(w,now){
  for(const k of Object.keys(kinds)){
    const seen=new Map(),f=kinds[k].of(w)
    for(const [s,p] of w.peers){
      if(!p.uid)continue
      if(!seen.has(p.uid))seen.set(p.uid,f.news(p.uid,now))
      const news=seen.get(p.uid);if(news)w.send(s,show(w,k,p,now,{news}))
    }
  }
}
