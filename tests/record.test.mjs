// B2124: the police file. Its crimes are the reputation's; time, the fine, the court, a friend and giving oneself up make it lighter.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/record-rules.js'
import {crimes,response} from '../public/chase.js'
import {done} from '../public/fame-rules.js'
import {fineOf,plan} from '../public/arrest-rules.js'
import {looks} from '../public/known-rules.js'
import {fameStore} from '../server/fame.mjs'
import {recordStore} from '../server/record.mjs'
import {record,recordTick} from '../server/msg/record.mjs'
import {moneyStore} from '../server/money.mjs'
import {wantedKeeper} from '../server/wanted.mjs'
import {arrestKeeper} from '../server/arrest.mjs'
const T=1.8e12,DAY=864e5,who='a'.repeat(32)
const many=(k,n,b={},at=T)=>{for(let i=0;i<n;i++)b=done(b,k,at);return b}
function world(rand=()=>.5,cash=3000){
  const money=moneyStore(':memory:',{}),fame=fameStore(':memory:'),records=recordStore(':memory:',{fame,money,area:()=>'Kesklinn',rand})
  money.open(who,'t',T);const d=cash-money.state(who,T).cash;money.adjust(who,d,T,'cash','bourse','test')
  return {money,fame,records,cash:()=>money.state(who,T).cash}
}
const p=(o={})=>({uid:who,x:0,z:0,room:'city',look:1,profile:{},ride:'Saloon',color:0x111216,...o})
const act=(w,k,n,at=T)=>{for(let i=0;i<n;i++)w.fame.act(who,k,at)}

test('every crime of the game has its row in the file, and no row is for something else',()=>{
  assert.deepEqual([...R.kinds].sort(),Object.keys(crimes).sort())
})
test('a new player and a small mistake leave a clean page; a habit does not; time alone clears it',()=>{
  assert.equal(R.rankOf({},T),'puhas')
  for(const k of ['theft','speeding','redLight','crash','vandalism','assault','shoplifting','pedestrian','shooting','cropTheft'])assert.equal(R.rankOf(many(k,1),T),'puhas',k)
  for(const k of R.kinds)if(k!=='hijack'){const b=many(k,1);assert.ok(['puhas','tuttav'].includes(R.rankOf(b,T)),k);assert.ok(R.daysLeft(b,T)<=14,k)}
  assert.equal(R.rankOf(many('robbery',1),T),'tuttav');assert.equal(R.rankOf(many('theft',8),T),'varas')
  const b=many('robbery',4);assert.equal(R.rankOf(b,T),'ohtlik')
  const n=R.daysLeft(b,T);assert.ok(n>10&&n<40,String(n));assert.ok(R.daysLeft(many('robbery',1),T)<=14);assert.equal(R.rankOf(b,T+n*DAY),'puhas')
})
test('the car and the clothes stand on the list when they come again and again, and nobody knows one in a mask',()=>{
  const q=p(),l=looks(q,{plate:'car:7'});let f=R.none();f=R.filed(f,q,l,'Kesklinn',T);assert.deepEqual(R.recalls(f,'tuttav',q,l,T),[])
  f=R.filed(f,q,l,'Kesklinn',T+1);assert.deepEqual(R.recalls(f,'tuttav',q,l,T+2).sort(),['car','clothes','plate'])
  const painted=looks({...q,color:0xff0000},{plate:'car:7'});assert.ok(!R.recalls(f,'tuttav',q,painted,T+2).includes('car'))
  assert.ok(R.recalls({...f,photo:T},'tuttav',q,l,T+2).includes('face'));assert.ok(!R.recalls({...f,photo:T},'tuttav',p({profile:{mask:1}}),l,T+2).includes('face'))
  assert.equal(R.filed(f,p({profile:{mask:1}}),l,'Kesklinn',T+3),f);assert.deepEqual(R.recalls(f,'tuttav',q,l,T+40*DAY),[])
  let many_=f;for(let i=0;i<20;i++)many_=R.filed(many_,{...q,color:i},looks({...q,color:i},{}),'k'+i,T+i);assert.ok(Object.keys(many_.cars).length<=R.kept)
})
test('they come armed for a dangerous one, but not in the traffic and not for a mask; a thief gets the patrol',()=>{
  assert.ok(R.armedFor('ohtlik',p(),'theft'));assert.ok(!R.armedFor('ohtlik',p(),'speeding'));assert.ok(!R.armedFor('varas',p(),'theft'));assert.ok(!R.armedFor('ohtlik',p({profile:{mask:1}}),'theft'))
  assert.equal(response(35,false).van,false);assert.equal(response(35).van,true);assert.equal(response(55,false).van,true)
})
test('the server: a chase of an old acquaintance begins with what the file says',()=>{
  const w=world(),told=[],k=wantedKeeper({mode:'on',send:(q,o)=>told.push(o),around:()=>({plate:'car:7'})}),q=p({ride:'Saloon'})
  k.heard=(q,c,now)=>{w.fame.crime(q,c,now);w.records.crime(q,c,looks(q,{plate:'car:7'}),now)};k.file=(q,c,l,now)=>w.records.begins(q,c,l,now)
  act(w,'robbery',4);w.records.caught(q,false,[],T)
  k.hello(q,true,T);k.crime(q,{k:'theft',how:'seen'},T+10)
  assert.equal(k.level(q,T+10).armed,true);assert.equal(k.known(q).face?.by,'toimik');assert.deepEqual(k.deeds(q),['theft'])
})
test('the fine clears everything but violence and takes the money once; without the money nothing happens',()=>{
  const w=world();act(w,'theft',8);act(w,'robbery',2);const n=R.fineOf(w.fame.book(who,T),T),law=w.fame.view(who,T).s.law
  const r=w.records.pay(p(),T);assert.ok(r.ok);assert.equal(w.cash(),3000-n);const v=w.records.view(p(),T)
  assert.ok(v.open.find(e=>e[0]==='robbery')[1]>.3);assert.ok(!v.open.some(e=>e[0]==='theft'&&e[1]>.05));assert.ok(w.fame.view(who,T).s.law>law)
  assert.ok(v.fine<=20);const poor=world(()=>.5,3);act(poor,'theft',8);assert.equal(poor.records.pay(p(),T).why,'raha');assert.equal(poor.records.rank(who,T),'varas')
})
test('the court: owning up is certain, denying is drawn, a lawyer and a good name help, and it sits seldom',()=>{
  const a=world();act(a,'robbery',5);assert.ok(a.records.court(p(),{plea:true},T).ok);assert.equal(a.records.rank(who,T),'puhas');assert.equal(a.records.court(p(),{plea:true},T+60e3).ok,false)
  const won=world(()=>.01);act(won,'robbery',5);assert.equal(won.records.court(p(),{},T).did,'õigeks');assert.equal(won.cash(),3000);assert.equal(won.records.rank(who,T),'puhas')
  const lost=world(()=>.99);act(lost,'robbery',5);const l=lost.records.court(p(),{lawyer:true},T);assert.equal(l.did,'süüdi');assert.equal(lost.cash(),3000-R.LAWYER-l.n);assert.ok(l.n>0)
  const b=many('robbery',5);assert.ok(R.chance(b,R.none(),40,false,T)>R.chance(b,R.none(),-40,false,T));assert.ok(R.chance(b,R.none(),0,true,T)>R.chance(b,R.none(),0,false,T)+.2)
  // Denying is not a way round paying: on the average it does not cost less than half of owning up.
  const c=R.chance(b,R.none(),-20,false,T);assert.ok((1-c)*R.lostOf(b,T)>R.pleaOf(b,T)*.5)
})
test('giving oneself up costs half, keeps the ammunition and weighs less; the arrest takes a picture',()=>{
  assert.equal(fineOf(1000,true)*2,fineOf(1000));const g={ammo:20,rounds:[0,5,0,0,0,0],grenades:1,bombs:0}
  assert.deepEqual(plan({lv:10,cash:100,gear:g,gave:true}).took,[]);assert.equal(plan({lv:0,cash:9,gave:true}).ok,false)
  const run=gave=>{const w=world(),k=wantedKeeper({mode:'on',around:()=>({})}),q=p(),a=arrestKeeper({mode:'on',wanted:k,money:w.money})
    k.heard=(q,c,now)=>w.fame.act(who,c,now);a.caught=(q,g,now)=>w.records.caught(q,g,k.deeds(q),now);a.hello(q,true);k.hello(q,true,T)
    for(let i=0;i<6;i++)k.crime(q,{k:'assault',how:'seen'},T+i*200)
    const r=a.ask({},q,{seq:1,...gave&&{gave:true}},T+2000);assert.ok(r.reply.ok);return {bail:r.reply.bail,v:w.records.view(q,T+2000),law:w.fame.view(who,T+2000).s.law}}
  const soft=run(true),hard=run(false);assert.equal(soft.bail*2,hard.bail);assert.ok(soft.v.open[0][1]<hard.v.open[0][1]*.6);assert.ok(soft.law>hard.law);assert.ok(soft.v.photo&&hard.v.photo)
})
test('a friend loses the heaviest case that is not violence',()=>{
  const w=world();act(w,'robbery',2);act(w,'theft',5);act(w,'speeding',5);assert.equal(w.records.favour(who,T),'theft');assert.ok(w.records.view(p(),T).open.some(e=>e[0]==='robbery'))
  const none=world();act(none,'robbery',2);assert.equal(none.records.favour(who,T),'')
})
test('the message: nothing is settled during a chase, a page cannot say a case is gone, and every page hears a change',()=>{
  const w=world(),out=[],q=p(),lv={lv:12},W={...w,records:w.records,wanted:{level:()=>lv},send:(s,o)=>out.push(o),peers:new Map([['s',q],['t',q]])};act(w,'theft',8)
  const say=(o,now)=>record.toimik({toimik:o},{s:'s',p:q,now,c:{},w:W})
  say({pay:true},T);assert.equal(out.at(-1).toimik.did.why,'otsitav');lv.lv=0;say({open:[],rank:'puhas'},T+1e3);assert.equal(out.at(-1).toimik.rank,'varas')
  say({pay:true},T+2e3);assert.equal(out.at(-1).toimik.did.did,'trahv');out.length=0;recordTick(W,T+3e3);assert.equal(out.length,2)
})
