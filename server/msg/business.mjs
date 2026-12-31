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
// B2232: {remont:{…}} is the car workshop's: lift {car} · away {car,how} · check {car,place} · think {car,fault} · offer {car,level,part,due,price} · redo {car,part} ·
// refund, begin, drop, hear, again, keys, over {car} · hand {car,q} · stock {k,n} · rule {k,to} · more · found. {op:'fix',of,price,card}: another player's
// own car, which they sit in before the gate, is repaired: the server reads its wear in the city's state and makes it whole there.
// B2108: {jaatmed:{…}} is the waste firm's: sign {p,price} · drop, match, talk, raise, help {p} · lorry {p,m} · load {to} · sort, open {on} · buy {type,price} ·
// part {m} · trade {k,price} · found. The owner's own rounds, and a friend's, are {prygi:{own}} (waste.mjs); what everybody sees of it is {jaat:{…}} (waste-firm.mjs).
// B2115: {veod:{…}} is the haulage firm's: sign {p,price} · drop, raise, help {p} · care {to} · service, part {m} · buy {type,price,home} · move {m,home} ·
// garage {home,price} · found. Without a firm skill says what driving has taught ({exp}, server/haul.mjs).
import {tell} from './money.mjs'
import {isOwn} from '../../public/own-id-rules.js'
import {remont as repairAt,room as repairRoom} from '../../public/repair-rules.js'
import {hall} from '../../public/business-rules.js'
import {yard as place,room,showLong,berths,berthOf} from '../../public/yard-rules.js'
import {mostCrafts} from '../../public/autod-rules.js'
import {stand} from './autod.mjs'
import {clear} from './costs.mjs'
import {afloat} from './salon.mjs'
import {cafe as cafeAt,room as cafeRoom} from '../../public/cafe-rules.js'
import {baar as barAt,room as barRoom} from '../../public/bar-rules.js'
import {yard as ploughYard} from '../../public/plough-rules.js'
import {yard as wasteYard} from '../../public/waste-firm-places.js'
import {atPlace as atGarage} from '../../public/haul-firm-rules.js'
import {rideOut,ridesIn} from './plough.mjs'

const kinds={
  firm:{of:w=>w.firms,look:'nextFirmLook',act:'nextFirm',found:'buy',near:q=>q.room==='city'&&Math.hypot(q.x-hall.x,q.z-hall.z)<60},
  yard:{of:w=>w.firms.yard,look:'nextYardLook',act:'nextYard',found:'found',near:q=>q.room===room||q.room==='city'&&Math.hypot(q.x-place.x,q.z-place.z)<60},
  // room: a place one walks into, of which there may be several at one address.
  cafe:{of:w=>w.firms.cafe,look:'nextCafeLook',act:'nextCafe',found:'found',room:cafeRoom,near:q=>q.room===cafeRoom||q.room==='city'&&Math.hypot(q.x-cafeAt.x,q.z-cafeAt.z)<60},
  baar:{of:w=>w.firms.baar,look:'nextBarLook',act:'nextBar',found:'found',room:barRoom,near:q=>q.room===barRoom||q.room==='city'&&Math.hypot(q.x-barAt.x,q.z-barAt.z)<60},
  remont:{of:w=>w.firms.remont,look:'nextRepairLook',act:'nextRepair',found:'found',room:repairRoom,near:q=>q.room===repairRoom||q.room==='city'&&Math.hypot(q.x-repairAt.x,q.z-repairAt.z)<60},
  sahk:{of:w=>w.firms.sahk,look:'nextPloughLook',act:'nextPlough',found:'found',near:q=>q.room==='city'&&Math.hypot(q.x-ploughYard.x,q.z-ploughYard.z)<80},
  jaatmed:{of:w=>w.firms.jaatmed,look:'nextWasteLook',act:'nextWaste',found:'found',near:q=>q.room==='city'&&Math.hypot(q.x-wasteYard.x,q.z-wasteYard.z)<80},
  veod:{of:w=>w.firms.veod,look:'nextHaulLook',act:'nextHaul',found:'found',near:atGarage}
}
// What a job has taught comes before some kinds.
const skills={sahk:(w,uid)=>w.lumi?.skill(uid),jaatmed:(w,uid)=>w.waste?.skill(uid),veod:(w,uid)=>w.haul?.skill(uid)}
// Whoever has no firm sees another's at the hall: that of an owner standing there, else the one looked after last.
function front(w,k,now){
  const there=[],{of,near}=kinds[k];for(const q of w.peers.values())if(q.uid&&near(q)&&!there.includes(q.uid))there.push(q.uid)
  return of(w).front([...there,...of(w).last()],now)
}
const running=(w,now)=>w.yardShow&&now<w.yardShow.at+showLong[w.yardShow.kind]*1000?w.yardShow:null
function show(w,k,p,now,more){
  const {of,room}=kinds[k],f=of(w),view=f.view(p.uid,now)
  return {[k]:{view,firms:f.list(),now,...view||room?{}:{front:front(w,k,now)},...room?venues(w,k,p,view,now):{},...skills[k]&&!view?{skill:skills[k](w,p.uid)}:{},...k==='yard'&&running(w,now)?{show:running(w,now)}:{},...more}}
}
// Every café (or bar) there is, and the one the player has chosen to look at (their own when they have one, else that of an owner who is there, else the one looked after last).
function venues(w,k,p,view,now){
  const {room}=kinds[k],f=kinds[k].of(w),shops=f.shops(p.uid),there=new Set(),asked=p.venueOf?.[k];let of=shops.some(q=>q.k===asked&&!q.mine)?asked:undefined
  if(of===undefined&&!view){for(const q of w.peers.values())if(q.uid&&q.room===room)there.add(q.uid);of=(shops.find(q=>there.has(f.ownerOf(q.k)))||shops[0])?.k}
  const front=of!==undefined?f.front([f.ownerOf(of)],now):null
  return {shops,front:front||undefined,of:front?of:undefined}
}
// B2212: the ship the owner keeps becomes a boat of theirs, at a berth of the yard; when all are taken the phone brings it. The till's
// store and that of the boats are two: what is kept waits in the firm until it has been made, so nothing is lost between them or made twice.
function toQuay(w,f,uid,now){
  const q=f.view(uid,now)?.kept;if(!q||!w.autod?.build)return
  const own=w.autod.build(uid,q.model,q.colour,q.price,now,q.key);if(!own)return
  const craft=w.autod.craft(own.id),city=Object.values(w.room('city').values).filter(v=>v?.id&&v.x!=null)
  const at=craft&&craft.x==null&&berths.map((v,i)=>berthOf(i,q.model)).find(a=>!city.some(v=>v.id!==own.id&&Math.hypot(v.x-a.x,v.z-a.z)<5))
  if(at&&stand(w,craft,{...at,y:afloat}))w.autod.place(own.id,{...at,y:afloat})
  f.does(uid,b=>{b.kept=null;return {ok:true}},now);return {id:own.id,at:!!at}
}
function handle(k,m,{s,p,now,c,w}){
  const o=m[k],{firms}=w,q=kinds[k]
  if(!o||typeof o!=='object'||!firms||!p.uid)return
  const f=q.of(w),slot=o.view===true||o.ready===true?q.look:q.act
  if(now<(c[slot]||0))return o.op&&w.send(s,{[k]:{error:'Oota hetk'}})
  c[slot]=now+100
  if(q.room&&'of' in o&&(o.of===null||Number.isSafeInteger(o.of)))(p.venueOf??={})[k]=o.of??undefined
  if(o.open===true)f.visit(p.uid,now)
  if(o.view===true){if(k==='yard')toQuay(w,f,p.uid,now);return w.send(s,show(w,k,p,now))}
  if(o.hurry&&w.testState&&Number.isFinite(o.hurry)){f.hurry(p.uid,Math.min(4e8,Math.max(0,o.hurry)),o.bid);return w.send(s,show(w,k,p,now))}
  if(o.ready===true)return void(f.ready(p.uid,now)&&w.send(s,show(w,k,p,now,{news:'chance'})))
  if(typeof o.op!=='string')return
  if(k==='yard'&&o.op==='keep'&&w.autod?.crafts(p.uid).length>=mostCrafts)return w.send(s,show(w,k,p,now,{error:'Sul on juba '+mostCrafts+' kopterit ja paati · müü mõni enne ära'}))
  const public_=k==='yard'&&(o.op==='launch'||o.op==='trial')
  if(public_&&running(w,now))return w.send(s,show(w,k,p,now,{error:'Kail on praegu teise laeva kord. Proovi minuti pärast.'}))
  if(k==='remont'&&o.op==='fix')return fix(m[k],{s,p,now,w},q)
  if(q.room&&o.op==='eat'){
    const r=f.guest(p.uid,p,o,o.key,now);if(r.money)tell(w,p.uid,r.money)
    w.send(s,show(w,k,p,now,{did:r.did,error:r.error,g:r.did&&o.g}))
    if(r.did)for(const [t,q] of w.peers)if(q.uid===r.owner)w.send(t,show(w,k,q,now,{news:'guest',by:p.name,g:o.g,price:r.price}))
    return
  }
  const r=o.op===q.found?f.buy(p.uid,p,o,o.key,now):o.op==='look'?f.look(p.uid,o,now):f.act(p.uid,p,o.op,o,o.key,now)
  if(r.money)tell(w,p.uid,r.money)
  const kept=r.did==='keep'?toQuay(w,f,p.uid,now):undefined
  // B2106: the machine the owner takes stands before the yard, ready to be got into; brought back or given away it is gone from the street.
  let ride;if(r.did&&k==='sahk'){if(o.op==='drive')ride=rideOut(w,p,r.m,r.type)||undefined;else if(['park','close'].includes(o.op))ridesIn(w,p.uid)}
  if(r.did&&public_){
    const v=f.view(p.uid,now),b=v?.ship
    if(b){w.yardShow={kind:o.op,at:now,by:p.id,name:v.name,colour:v.colour,sign:v.sign,model:b.model,client:b.client,party:!!r.party,leaks:r.leaks||0,motor:r.motor||0};w.all({yard:{show:w.yardShow}})}
  }
  w.send(s,show(w,k,p,now,{did:r.did&&o.op,error:r.error,left:r.left,got:r.got,n:r.n,no:r.no,way:r.way,right:r.right,found:r.found,leaks:r.leaks,motor:r.motor,ride,kept}))
  if(!r.did)return
  const more=o.op==='intro'?{intro:o.k,by:p.id}:{}
  for(const [t,u] of w.peers)if(t!==s&&(u.uid===p.uid||q.room&&u.uid&&u.room===q.room))w.send(t,show(w,k,u,now,more))
}
// B2232: another player's own car made whole: the money first, in one write with the till, then the car in the city, for everybody to see.
function fix(o,{s,p,now,w},q){
  const f=q.of(w),city=w.room('city'),key=p.room==='city'&&p.ride?Object.keys(city.values).find(n=>n.startsWith('ride:')&&city.values[n]?.owner===p.id):'',v=key&&city.values[key],own=!!v&&isOwn(v.id)&&w.autod?.get(v.id)?.who===p.uid
  const wear=Math.min(3,Math.max(0,v?.wear||0,v?p.wear||0:0)) // B2254: what its driver has done since getting in is in their position first
  const hurt=v&&(wear>0||v.tyres||v.glass||v.lamps||v.crush),say=more=>w.send(s,show(w,'remont',p,now,more))
  if(!own)return say({error:'Siin parandatakse sinu enda autot'})
  if(!hurt)return say({error:'Sellel autol ei ole midagi viga'})
  if(Math.abs(p.speed||0)>1)return say({error:'Peata auto'})
  const r=f.guest(p.uid,p,{...o,wear},o.key,now)
  if(r.money)tell(w,p.uid,r.money)
  if(r.did){
    const {crush,glass,lamps,...rest}=v;void crush;void glass;void lamps
    city.values={...city.values,[key]:{...rest,wear:0,tyres:0}};city.rev++;clear(w,v.id);w.inRoom('city',{key:'city',state:city})
    for(const [t,u] of w.peers)if(u.uid===r.owner)w.send(t,show(w,'remont',u,now,{news:'guest',by:p.name,price:r.price}))
  }
  say({did:r.did&&'fix',error:r.error,price:r.price})
}
export const business={firm:(m,o)=>handle('firm',m,o),yard:(m,o)=>handle('yard',m,o),cafe:(m,o)=>handle('cafe',m,o),baar:(m,o)=>handle('baar',m,o),sahk:(m,o)=>handle('sahk',m,o),remont:(m,o)=>handle('remont',m,o),jaatmed:(m,o)=>handle('jaatmed',m,o),veod:(m,o)=>handle('veod',m,o)}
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
