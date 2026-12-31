// B2115: a player's own haulage firm: lines, trips by the clock, wear and service, garages, no money out of nothing, months by the
// simulation, and the same through the server's store and messages.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as F from '../public/haul-firm-rules.js'
import {R,H,DAY,rates,fresh,settle,acts,offers,agrees,payOf,dealAt,dueOn,lines,byId,whereTrip,closing,garagePrice,garageKeys,priceKeys,dayNumber} from '../public/haul-firm-rules.js'
import {voiced,surprises,chanceLooks,clients,garages,kitLines} from '../public/haul-firm-lines.js'
import * as Staff from '../public/business-staff.js'
import {kitsOf} from '../public/business-parts.js'
import {dayOf} from '../public/firm-rules.js'
import {run as months,owners,holes} from '../dev/haul-firm-year.mjs'
import {businessStore} from '../server/business.mjs'
import {moneyStore} from '../server/money.mjs'
import {business as handler} from '../server/msg/business.mjs'

const T0=Date.UTC(2027,3,12,3),N=dayNumber(dayOf(T0)),half=()=>.5 // six in the morning
const rich=()=>{const b=fresh(T0);b.till=1e7;return b},booked=()=>{const book={};return [book,(k,c)=>{book[k]=(book[k]||0)+c}]}
const worker=(b,good='quick',bad='rain')=>{let n=b.seed;while(!(Staff.personOf(b.seed,n).good===good&&Staff.personOf(b.seed,n).bad===bad)||b.people.some(q=>q.n===n))n++;b.people.push({n,wage:rates.wage,less:false,mood:80,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}
const deal=(p,o={})=>({p,price:'tava',due:N,late:0,done:0,...o})
test('lines: from each garage to every other town, a longer one pays more, each town has somebody who waits',()=>{
  assert.equal(lines.length,garageKeys.length*9);for(const l of lines){assert.ok(l.m>1e4,l.id);assert.ok(l.every>=1&&l.every<=3);assert.ok(clients[l.to]&&garages[l.from]);assert.ok(F.lineName(l.id).includes(' – '))}
  assert.ok(payOf('muuga-tartu','tava')>payOf('muuga-juri','tava'));assert.ok(payOf('muuga-tartu','kallis')>payOf('muuga-tartu','odav'))
  for(const k in kitLines)assert.ok(rates[k]?.price,k);assert.deepEqual(kitsOf({kind:'veod'}),kitLines);for(const k in surprises)assert.ok(chanceLooks[k]&&surprises[k].near.length===2)
  for(const {text} of voiced())assert.ok(!/\d/.test(text)&&text.length<160,text)
})
test('a line: signed once, a load goes by the clock, is paid when it is there, the lorry drinks and wears',()=>{
  const b=rich(),p=offers(b,N).find(p=>agrees(b,p,'tava',N));for(const o of [{p:'x',price:'tava'},{p,price:'__proto__'},{}])assert.ok(acts.sign(b,o,T0).error)
  assert.ok(acts.sign(b,{p,price:'tava'},T0).ok);assert.ok(acts.sign(b,{p,price:'tava'},T0).error);assert.deepEqual(dueOn(b,N),[p])
  const c=rich(),d=rich();for(const q of [c,d]){worker(q);q.deals=[deal('muuga-tartu')];q.seen=T0+DAY}const [book,note]=booked();settle(c,T0+14*H,()=>0,note);for(let t=T0;t<=T0+14*H;t+=7*60e3)settle(d,t);settle(d,T0+14*H)
  assert.ok(Math.abs(c.till-d.till)<300,'the same in one go or in many looks');assert.equal(book.sales,payOf('muuga-tartu','tava'));assert.ok(book.fuel<0&&book.wage<0);assert.ok(c.lorries[0].wear>20&&c.lorries[0].km>300);assert.equal(dealAt(c,'muuga-tartu').due,N+byId['muuga-tartu'].every)
  const e=rich();worker(e);e.deals=[deal('muuga-tartu')];settle(e,T0+2*H);const r=e.trips[0];assert.ok(r);assert.equal(whereTrip(r,r.at+1).at,'muuga');assert.equal(whereTrip(r,r.ts[0]+1).to,'tartu');assert.equal(whereTrip(r,r.ts[1]+1).at,'tartu');assert.equal(whereTrip(r,r.ts[2]+1).to,'muuga');assert.equal(whereTrip(r,r.ts[3]+1),null)
  assert.ok(acts.service(e,{m:1},T0+2*H).error);assert.ok(acts.drop(e,{p:'muuga-tartu'},T0+2*H).error);acts.fire(e,{n:e.people[0].n},T0+2*H);assert.equal(e.trips.length,0)
})
test('late: a fine, half the pay, at last the customer goes; dear customers go sooner',()=>{
  const go=price=>{const b=rich();b.deals=[deal('muuga-tartu',{price})];let i=0;while(b.deals.length&&i<9){i++;b.seen=T0+i*DAY;settle(b,T0+i*DAY)}return i};assert.ok(go('kallis')<go('tava'));const b=rich();b.deals=[deal('muuga-tartu')];b.seen=T0+DAY;const [book,note]=booked();settle(b,T0+DAY,()=>0,note);assert.equal(book.fine,-F.fineOf('muuga-tartu'))
})
test('wear: the workshop takes a worn lorry by itself when asked to; one never serviced breaks down, and nobody is told which',()=>{
  const b=rich();b.lorries[0].wear=R.care.varakult+1;settle(b,T0+H);assert.equal(b.lorries[0].wear,0);assert.ok(b.lorries[0].down>T0)
  const own=rich();acts.care(own,{to:'ise'});own.lorries[0].wear=120;settle(own,T0+H);assert.equal(own.lorries[0].wear,120);assert.ok(acts.care(own,{to:'toString'}).error);const till=own.till;assert.ok(acts.service(own,{m:1},T0+H).ok);assert.ok(own.till<till)
  assert.ok(F.riskOf(own,{wear:30},2e5)<.01&&F.riskOf(own,{wear:120},2e5)>.4);const c=rich();c.trips=[{i:1,broke:1}];assert.ok(!('broke' in F.blind(c).trips[0]))
})
test('garages and lorries: room for so many, moved only when at home, nothing gives back more than it cost',()=>{
  const b=rich();assert.ok(acts.buy(b,{type:'uus',home:'tartu',price:R.lorries.uus.price},T0).error);const c=garagePrice(b);assert.ok(acts.garage(b,{home:'tartu',price:c-1},T0).error);assert.ok(acts.garage(b,{home:'tartu',price:c},T0).ok);assert.ok(garagePrice(b)>c);assert.ok(acts.garage(b,{home:'tartu',price:garagePrice(b)},T0).error);assert.equal(Staff.placesOf(b),R.people*2)
  for(let i=0;i<R.slots;i++)assert.ok(acts.buy(b,{type:'vana',home:'tartu',price:R.lorries.vana.price},T0).ok);assert.ok(acts.buy(b,{type:'vana',home:'tartu',price:R.lorries.vana.price},T0).error);assert.ok(acts.move(b,{m:1,home:'tartu'}).error);assert.ok(acts.move(b,{m:2,home:'muuga'}).ok)
  assert.ok(offers(b,N).some(p=>byId[p].from==='tartu'));const till=b.till;assert.ok(acts.part(b,{m:2},T0).ok);assert.ok(b.till-till<R.lorries.vana.price*.5);assert.ok(closing(fresh(T0))<R.price)
})
test('months: who keeps it well grows, who lets it be loses, who looks for holes loses, and the till never owes more than the floor',()=>{
  for(let seed=1;seed<=2;seed++){
    const o=Object.fromEntries(Object.entries(owners).map(([k,q])=>[k,months({...q,days:80,seed,till:300})]));assert.ok(o.good.day>o.phone.day&&o.keen.day>o.good.day&&o.good.day>90,JSON.stringify(Object.entries(o).map(([k,q])=>[k,q.day])))
    assert.ok(o.careless.day<0);assert.ok(o.idle.day<15);assert.ok(o.greedy.day<40);for(const q of Object.values(o)){assert.ok(q.low>=-rates.floor/100);assert.ok(q.day<500)}assert.ok(holes({seed}).net<-R.price)
  }
})
test('the server: founded only with experience, acts once for a mark, the owner alone sees it',()=>{
  let exp=0;const money=moneyStore(':memory:',{},true);money.open('mari','tab-aaaaaaa1',T0);money.adjust('mari',9000,T0,'cash','bourse','bourse');const firms=businessStore(money,{luck:half,skill:()=>({exp})}),look={name:'Mari Veod',colour:2,sign:'kummik',price:R.price}
  const p={uid:'mari',room:'city',x:0,z:0,name:'Mari'};assert.match(firms.veod.buy('mari',p,look,'v1234567',T0).error,/kogemust/);exp=R.skill.exp;assert.ok(firms.veod.buy('mari',p,look,'v1234567',T0).ok);assert.ok(firms.veod.buy('mari',p,look,'v1234567',T0).again)
  const id=offers(firms.veod.view('mari',T0),N).find(q=>agrees({fame:50},q,'odav',N)),sent=[],w={firms,peers:new Map(),send:(s,m)=>sent.push(m),all(){},haul:{skill:()=>({exp})}},s={};w.peers.set(s,p);handler.veod({veod:{op:'sign',p:id,price:'odav',key:'v2345678'}},{s,p,now:T0,c:{},w});assert.equal(sent.at(-1).veod.did,'sign',JSON.stringify(sent.at(-1).veod.error));assert.equal(sent.at(-1).veod.view.deals[0].p,id)
  handler.veod({veod:{view:true}},{s:{},p:{uid:'teine',room:'city',x:0,z:0},now:T0,c:{},w});assert.equal(sent.at(-1).veod.view,null);assert.equal(sent.at(-1).veod.skill.exp,exp);assert.ok(priceKeys.length===3)
})
