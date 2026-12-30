// B2106: the clearing firm: what a blade does to the snow, the contracts, machines and people by the clock, months of it with every sort of
// owner, the store and its messages, the ground the server keeps, the way from the shovel to a firm.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import * as G from '../public/plough-ground-rules.js'
import * as P from '../public/plough-rules.js'
import {R,rates,H,DAY,fresh,settle,acts,offers,fallOf,payOf,dayPay,helpOf,priceOf,jobAt,dealAt,begins,handOver,closing,inTrouble,whereIs,todo,seen,mayFound,MINE,places,byId,dayNumber} from '../public/plough-rules.js'
import {voiced,surprises,chanceLooks,customers,stuff,sorts} from '../public/plough-lines.js'
import * as Staff from '../public/business-staff.js'
import {dayOf} from '../public/business-rules.js'
import {run,owners,holes,choices,weigh} from '../dev/plough-year.mjs'
import {businessStore} from '../server/business.mjs'
import {business as handler,refresh} from '../server/msg/business.mjs'
import {pind,ploughTick,crewsNow} from '../server/msg/plough.mjs'
import {ploughKeeper,rideOf,ofRide} from '../server/plough.mjs'
import {lumiKeeper} from '../server/lumi.mjs'
import {moneyStore} from '../server/money.mjs'

const T0=Date.UTC(2027,0,12,6),N=dayNumber(dayOf(T0)),half=()=>.5,when=()=>'winter',look={name:'Mari Sahk',colour:2,sign:'kass'} // eight in the morning
const full={paths:R.skill.paths,regulars:R.skill.regulars},yard={room:'city',x:P.yard.x,z:P.yard.z}
const open=(path=':memory:',skill=()=>full)=>{const money=moneyStore(path,{},true);money.open('mari','tab-aaaaaaa1',T0);money.open('teine','tab-aaaaaaa2',T0);return {money,firms:businessStore(money,{luck:half,season:when,skill})}}
const worker=(b,good='quick',bad='rain')=>{let n=b.seed;while(!(Staff.personOf(b.seed,n).good===good&&Staff.personOf(b.seed,n).bad===bad)||b.people.some(q=>q.n===n))n++;b.people.push({n,wage:rates.wage,less:false,mood:80,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0});return n}
const rich=(now=T0)=>{const b=fresh(now);b.till=1e6;b.fell=dayNumber(dayOf(now));return b}
const wanted=(b,kind,now=T0)=>offers(b,dayNumber(dayOf(now))).find(p=>byId[p].kind===kind)
const dryFrom=(k,least=3)=>{for(let n=N;;n++)if([...Array(least).keys()].every(i=>!fallOf(n+i,k).amount))return n}

test('the ground: nothing is lost, a blade throws to its right, backwards does nothing, the staff leave a clean place and free gates',()=>{
  for(const s of places)for(const a of [1,2,3]){
    const was=G.amountOf(G.covered(s,a)),g=G.partly(s,a,1),r=G.result(s,g);assert.equal(G.amountOf(g),was,s.id);assert.ok(r.share>.98,s.id+' '+r.share);assert.deepEqual(r.blocked,[],s.id);assert.equal(r.hits,0)
  }
  const s=byId.sooru,g=G.covered(s,1),n=G.amountOf(g);assert.equal(G.sweep(s,g,[0,0,0],[-100,0,0],1.35),0);assert.equal(G.amountOf(g),n)
  assert.ok(G.sweep(s,g,[0,0,0],[1200,0,0],1.35)>50);assert.equal(G.amountOf(g),n);const at=(u,v)=>g.cells[(Math.floor(u/G.C)+G.EDGE)*s.nv+Math.floor((v+s.wide/2)/G.C)+G.EDGE];assert.equal(at(6,0),0);assert.ok(at(6,1.7)>at(6,-1.7),'to the right of +u is +v')
  // Straight past the car: the bank stays before it, and the blade that goes too far strikes it.
  const k=G.covered(s,2);G.sweep(s,k,[0,440,0],[1200,440,0],1.35);assert.ok(G.zoneFull(s,k,s.zones[0]));assert.deepEqual(G.result(s,k).blocked,[0]);const h=G.covered(s,1);G.sweep(s,h,[0,600,0],[800,600,0],1.35);assert.equal(G.result(s,h).hits,1);G.sweep(s,h,[0,600,0],[800,600,0],1.35);assert.equal(G.result(s,h).hits,1,'once')
  // A street all to one side, away from the garages; the other way they are blocked.
  const t=byId.majade,bad=G.covered(t,2);for(const v of [-120,40,150])G.sweep(t,bad,[-300,v,0],[900,v,0],1.35),G.sweep(t,bad,[900,v,0],[2100,v,0],1.35);assert.ok(G.result(t,bad).blocked.includes(0))
  assert.deepEqual([...G.unpack(G.pack(g.cells),G.cells(s))],[...g.cells]);assert.equal(G.unpack('???',4),null);assert.equal(G.unpack(G.pack(g.cells),9),null)
  for(const h of [0,40,64,100,200]){const q=G.placed(s,[500,-200,h]),b=G.poseOf(s,q.x,q.z,q.dx,q.dz);assert.deepEqual(b,[500,-200,h])}
  assert.ok(!G.validPose(s,[1,2]));assert.ok(!G.validPose(s,[1,2,256]));assert.ok(!G.validPose(s,[9e5,2,1]));assert.ok(!G.validPose(s,[1.5,2,1]))
  // The staff's round from the middle of it on is the same as in one go.
  assert.deepEqual([...G.partly(s,2,.8,1.35,G.partly(s,2,.8,1.35)).cells],[...G.partly(s,2,.8).cells])
})
test('the places stand apart from each other and from the yard, each with its words',()=>{
  for(const s of places){assert.ok(customers[s.id]&&sorts[s.kind]);for(const o of places)if(o!==s)assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>60);assert.ok(Math.hypot(s.x-P.yard.x,s.z-P.yard.z)>60)}
  assert.equal(new Set(places.map(s=>s.kind)).size,3);assert.ok(Math.hypot(P.kebab.x-byId.ehitus.x,P.kebab.z-byId.ehitus.z)<40)
})
test('the sky: the same for everybody, no two storms in a row, every season brings something',()=>{
  for(const k of Object.keys(stuff)){const n=[0,0,0,0];for(let i=0;i<2000;i++){const f=fallOf(i,k);n[f.amount]++;assert.ok(f.hour>=4&&f.hour<17);if(f.amount===3)assert.notEqual(fallOf(i+1,k).amount,3)}assert.ok(n.every(v=>v>20),k+n)}
})
test('three months: a good owner earns, whoever looks for holes loses, nothing beats its price within weeks, summer brings less than winter',()=>{
  for(const seed of [1,2]){
    const o=Object.fromEntries(Object.entries(owners).map(([k,q])=>[k,run({...q,days:90,seed,till:300})])),s=run({...owners.good,season:'summer',days:90,seed,till:300}),a=run({...owners.good,season:'autumn',days:90,seed,till:300})
    assert.ok(o.good.day>o.solo.day&&o.good.day>o.phone.day*3&&o.good.day>o.careless.day*2,JSON.stringify([o.good.day,o.solo.day,o.phone.day,o.careless.day]));assert.ok(o.keen.day>o.good.day)
    for(const q of Object.values(o)){assert.ok(q.low>=-rates.floor/100);assert.ok(q.day<700,'under the ceiling of a firm')}
    assert.ok(o.busy.day/o.busy.minutes<30&&o.solo.day/o.solo.minutes<20,'a minute at the wheel '+o.busy.day/o.busy.minutes);assert.ok(s.day>20&&s.day<o.good.day*.75&&a.day>20&&a.day<o.good.day,'summer '+s.day+' autumn '+a.day)
    assert.ok(holes({days:90,seed}).net<-R.price)
  }
})
test('no choice is always right',()=>{for(const c of choices){const q=weigh(c),v=q.values;assert.ok(v[0]>v[1]&&v[2]<v[3],q.question+' '+q.one+'/'+q.other+' '+v)}})
test('it comes out as the book says, however often one looks',()=>{
  const b=rich(),c=structuredClone(b);for(const q of [b,c]){for(const p of offers(q,N).slice(0,3))acts.sign(q,{p,terms:'kord'},T0);acts.rent(q,{type:'traktor'},T0,half);worker(q)}
  const had=b.till;let sum=0;b.seen=c.seen=T0+DAY;const note=(k,n)=>{sum+=n};for(let i=1;i<=300;i++)settle(b,T0+i*9*60e3+i*13,()=>0,note,when);settle(c,T0+300*9*60e3+300*13,()=>0,()=>{},when)
  assert.equal(b.till,had+sum);assert.ok(Math.abs(b.till-c.till)<200,b.till+' '+c.till);assert.equal(b.total,c.total);assert.ok(b.total>=3)
})
test('a contract: work at once, by the time or by the day, a fine when late, gone after three, not to be had again at once',()=>{
  const b=rich(),p=wanted(b,'hoov'),book={},note=(k,c)=>{book[k]=(book[k]||0)+c};assert.ok(acts.sign(b,{p:'x',terms:'kord'},T0).error);assert.ok(acts.sign(b,{p,terms:'toString'},T0).error);assert.ok(acts.sign(b,{p,terms:'kord'},T0).ok);assert.ok(acts.sign(b,{p,terms:'kord'},T0).error)
  const j=jobAt(b,p);assert.equal(j.a,1);assert.equal(j.due,T0+R.sorts.hoov.due);b.seen=T0+9*DAY;settle(b,j.due+11*60e3,()=>0,note,when);assert.equal(book.fine,-R.sorts.hoov.fine);assert.equal(dealAt(b,p).late,1)
  settle(b,j.due+3*H,()=>0,note,when);assert.equal(book.fine,-R.sorts.hoov.fine,'once');dealAt(b,p).late=2;const l=rich();l.deals=[{p,terms:'kord',from:N,until:N+9,who:'',late:2,done:0}];l.jobs=[{p,k:'lumi',a:1,at:T0,due:T0+H,all:1e9,left:1e9,who:0,m:0,late:0}]
  settle(l,T0+2*H,()=>0,note,when);assert.equal(l.deals.length,0);assert.equal(l.lost.p,p);assert.ok(l.fame<rates.fame);assert.ok(!offers(l,N).includes(p));assert.ok(acts.sign(l,{p,terms:'kord'},T0+2*H).error)
  const d=rich(),q=wanted(d,'tanav');d.deals=[{p:q,terms:'paev',from:N,until:N+9,who:'',late:0,done:0}];const f={};d.seen=T0+DAY;settle(d,T0+DAY,()=>0,(k,c)=>{f[k]=(f[k]||0)+c},when);assert.equal(f.fixed,dayPay(d,q,'lumi'));assert.ok(!f.sales)
  const drop=rich();acts.sign(drop,{p,terms:'kord'},T0);const had=drop.till;assert.ok(acts.drop(drop,{p},T0,half).ok);assert.equal(drop.till,had-R.drop);assert.ok(!offers(drop,N).includes(p));assert.equal(drop.jobs.length,0)
  const t=rich();acts.sign(t,{p,terms:'kord'},T0);acts.terms(t,{p,terms:'paev'});assert.equal(dealAt(t,p).terms,'kord','not before its day');t.jobs=[];t.fell=N+99;t.seen=T0+8*DAY;for(let i=1;i<=7;i++){t.seen=T0+i*DAY;settle(t,T0+i*DAY,()=>0,()=>{},when)}assert.equal(dealAt(t,p).terms,'paev')
  assert.ok(helpOf(t,p,'lumi',1)>payOf(t,p,'lumi',1)*.9)
})
test('machines: the rent runs on dry days, half of it comes off the price, no money no machine; an own one breaks now and then',()=>{
  const b=rich(),book={},note=(k,c)=>{book[k]=(book[k]||0)+c},had=b.till;assert.ok(acts.rent(b,{type:'__proto__'},T0,half).error);assert.ok(acts.rent(b,{type:'traktor'},T0,half,note).ok);const q=R.machines.traktor;assert.equal(b.till,had-q.rent)
  for(let i=1;i<=6;i++){b.seen=T0+i*DAY;settle(b,T0+i*DAY,()=>0,note,when)}const m=b.machines[0];assert.equal(book.machine,-7*q.rent);assert.equal(m.paid,Math.round(7*q.rent*R.credit));assert.equal(priceOf(m),q.price-m.paid)
  assert.ok(acts.own(b,{m:m.i,price:1},T0,half).error);const price=priceOf(m),till=b.till;assert.ok(acts.own(b,{m:m.i,price},T0+6*DAY,half,note).ok);assert.equal(b.till,till-price);assert.ok(acts.give(b,{m:m.i}).error);assert.equal(priceOf({type:'traktor',paid:1e9}),q.price*(1-R.creditMost))
  // Renting long, buying and selling back never pays.
  assert.ok(q.price*rates.back<q.price*(1-R.creditMost));const back=b.till;assert.ok(acts.part(b,{m:m.i},T0,half,note).ok);assert.equal(b.till,back+q.price*rates.back)
  const poor=rich();acts.rent(poor,{type:'traktor'},T0,half);poor.till=-14900;poor.seen=T0+DAY;settle(poor,T0+DAY,()=>0,()=>{},when);assert.equal(poor.machines.length,0);assert.ok(poor.till>=-rates.floor)
  for(let i=0;i<R.most;i++)assert.ok(acts.rent(b,{type:'kastiauto'},T0,half).ok);assert.ok(acts.rent(b,{type:'kastiauto'},T0,half).error)
})
test('people: they take what is due first, the one it was given to, and none without a machine; what the owner keeps stays for the owner',()=>{
  const b=rich(),[p,q]=[wanted(b,'hoov'),wanted(b,'parkla')];acts.sign(b,{p,terms:'kord'},T0);acts.sign(b,{p:q,terms:'kord'},T0);const n=worker(b);b.pace='hoolas';b.slips=0;b.seen=T0+DAY
  settle(b,T0+30*60e3,()=>0,()=>{},when);assert.ok(b.jobs.every(j=>!j.who),'no machine');assert.equal(b.people[0].paid,'','no work, no wage');assert.equal(todo(b,T0+30*60e3).k,'machine')
  acts.rent(b,{type:'traktor'},T0+30*60e3,half);settle(b,T0+60*60e3,()=>0,()=>{},when);if(!b.people[0].eat)assert.equal(jobAt(b,q).who,n,'the car park first');assert.ok(acts.drive(b,{m:b.machines[0].i},T0+H).error||b.people[0].eat)
  const o=rich();acts.sign(o,{p,terms:'kord'},T0);worker(o);acts.rent(o,{type:'traktor'},T0,half);acts.who(o,{p,n:MINE});o.seen=T0+DAY;settle(o,T0+3*H,()=>0,()=>{},when);assert.equal(jobAt(o,p).who,0);assert.ok(acts.who(o,{p,n:12345}).error)
  const f=rich();acts.sign(f,{p,terms:'kord'},T0);const w=worker(f);acts.rent(f,{type:'traktor'},T0,half);acts.who(f,{p,n:w});settle(f,T0+20*60e3,()=>0,()=>{},when);acts.fire(f,{n:w});assert.equal(dealAt(f,p).who,'');assert.ok(f.jobs.every(j=>j.who!==w))
})
test('the owner at the wheel: only their own job with their own machine, the pay by how it looks',()=>{
  const b=rich(),p=wanted(b,'hoov');acts.sign(b,{p,terms:'kord'},T0);assert.equal(begins(b,p,T0),null,'no machine');acts.rent(b,{type:'traktor'},T0,half);assert.ok(handOver(b,p,{share:1,blocked:[],hits:0},T0).error);assert.ok(acts.drive(b,{m:1},T0).ok);const w=worker(b);b.seen=T0+DAY
  assert.equal(begins(b,p,T0).who,MINE);settle(b,T0+H,()=>0,()=>{},when);assert.equal(jobAt(b,p).who,MINE);assert.ok(w);assert.ok(handOver(b,p,{share:.5,blocked:0,hits:0},T0+H).error);assert.ok(acts.help(b,{p},T0+H,half).error)
  const c=structuredClone(b),pay=payOf(b,p,'lumi',1),good=handOver(b,p,{share:.95,blocked:0,hits:0},T0+H),bad=handOver(c,p,{share:.95,blocked:2,hits:1},T0+H);assert.equal(good.pay,pay);assert.ok(bad.pay<=pay*.71&&bad.harm===R.own.hit);assert.ok(c.fame<b.fame);assert.ok(handOver(b,p,{share:1,blocked:0,hits:0},T0+H).error,'once')
  acts.drive(b,{m:1},T0+H);assert.ok(P.mayClose(b));b.seen=T0+DAY;settle(b,T0+H+R.own.away+20*60e3,()=>0,()=>{},when);assert.equal(b.mine,null,'left somewhere: back in the yard')
})
test('something silly: hurry brings more of it, it is settled on the spot, by phone or it costs',()=>{
  const go=(pace,kit=[])=>{let n=0;for(let s=0;s<30;s++){const b=rich();b.seed=s*77+5;b.kit=kit;b.pace=pace;for(const p of offers(b,N).slice(0,4))acts.sign(b,{p,terms:'kord'},T0);acts.rent(b,{type:'traktor'},T0,half);acts.rent(b,{type:'traktor'},T0,half);worker(b,'quick');worker(b,'quick');b.seen=T0+DAY;let last=null;for(let i=1;i<80;i++){settle(b,T0+i*10*60e3,()=>0,()=>{},when);if(b.chance&&b.chance.at!==last){last=b.chance.at;n++;b.chance=null;for(const q of b.people)delete q.eat}}}return n}
  const slow=go('hoolas'),fast=go('kiire'),lit=go('kiire',['vilkur']);assert.ok(fast>slow*2,fast+' '+slow);assert.ok(lit<fast*.6)
  const b=rich();b.chance={id:'mattis',until:T0+H,at:T0,n:1,p:'sooru'};const c=structuredClone(b),d=structuredClone(b);assert.ok(inTrouble(b,T0));assert.ok(acts.meet(b,{id:'mattis',way:0},T0,half).ok);assert.ok(b.fame>rates.fame);assert.ok(acts.meet(c,{id:'mattis',way:'far'},T0,half).ok);assert.equal(c.till,1e6-R.paid)
  d.seen=T0+DAY;settle(d,T0+2*H,()=>0,()=>{},when);assert.ok(d.till<=1e6-R.damage&&d.fame<rates.fame);const k=rich(),n=worker(k);k.people[0].eat=T0+R.eats;k.chance={id:'kebab',until:T0+R.eats,at:T0,n,p:'sooru'};assert.equal(whereIs(k,k.people[0],T0).at,'kebab');assert.ok(acts.meet(k,{id:'kebab',way:1},T0,half).ok);assert.ok(!k.people[0].eat)
})
test('long without the owner: what is rented goes back, nothing is fined; it opens again',()=>{
  const b=rich(),p=wanted(b,'hoov');acts.sign(b,{p,terms:'kord'},T0);acts.rent(b,{type:'traktor'},T0,half);worker(b);settle(b,T0+9*DAY,()=>0,()=>{},when);assert.ok(b.rest);assert.equal(b.machines.length,0);assert.equal(b.jobs.length,0);const till=b.till;settle(b,T0+20*DAY,()=>0,()=>{},when);assert.equal(b.till,till)
  assert.ok(acts.wake(b,{},T0+20*DAY).ok);b.seen=T0+20*DAY;assert.equal(b.deals.length,1);settle(b,T0+20*DAY+H,()=>0,()=>{},when);assert.ok(!b.rest);assert.ok(closing(b)>0)
})
test('the store: not without the shovel, the purse pays, a message that comes twice counts once, a restart and an old file keep all',()=>{
  const dir=mkdtempSync(join(tmpdir(),'plough-')),file=join(dir,'g.sqlite')
  try{
    const {money,firms}=open(file,who=>who==='mari'?full:{paths:2,regulars:0}),f=firms.sahk;money.adjust('mari',5000,T0);money.adjust('teine',5000,T0)
    assert.match(f.buy('teine',yard,{...look,price:R.price},'sahk-buy-t',T0).error,/2\/5/);assert.ok(f.buy('mari',yard,{...look,price:1},'sahk-buy-0',T0).error);const had=money.state('mari',T0).cash;assert.ok(f.buy('mari',yard,{...look,price:R.price},'sahk-buy-1',T0).ok);assert.ok(f.buy('mari',yard,{...look,price:R.price},'sahk-buy-1',T0).again);assert.equal(money.state('mari',T0).cash,had-R.price)
    const p=offers(f.view('mari',T0),N)[0];assert.ok(f.act('mari',yard,'sign',{p,terms:'kord'},'sahk-act-1',T0+1).ok);assert.ok(f.act('mari',yard,'rent',{type:'traktor'},'sahk-act-2',T0+2).ok);const till=f.view('mari',T0+3).till;assert.ok(f.act('mari',yard,'rent',{type:'traktor'},'sahk-act-2',T0+3).again);assert.equal(f.view('mari',T0+3).till,till)
    assert.ok(f.act('mari',{room:'city',x:0,z:0},'drive',{m:1},'sahk-act-3',T0+3).error);assert.ok(f.act('mari',yard,'drive',{m:1},'sahk-act-4',T0+3).ok);assert.ok(f.act('mari',yard,'close',{least:0},'sahk-act-5',T0+4).error)
    assert.equal(f.does('mari',()=>null,T0+5),null);assert.ok(f.does('mari',b=>{b.till=5;return {error:'x'}},T0+5).error);assert.equal(f.view('mari',T0+5).till,till);assert.equal(f.does('keegi',()=>({ok:true}),T0),null)
    money.close();const again=open(file),v=again.firms.sahk.view('mari',T0+6);assert.equal(v.deals[0].p,p);assert.equal(v.machines.length,1);assert.equal(v.mine.m,1);assert.equal(v.till,till);assert.equal(again.firms.sahk.ownerOf(again.firms.sahk.rowOf('mari')),'mari')
    // A state from before a field was there.
    again.money.db.prepare("UPDATE business SET state=json_remove(state,'$.slips','$.after','$.mine') WHERE id='sahk'").run();assert.ok(again.firms.sahk.view('mari',T0+7));again.money.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('the app opened is a word from the owner: dry days do not take the rented machine away; what has shut stays shut',()=>{
  const {firms,money}=open();try{
    money.adjust('mari',5000,T0);const f=firms.sahk;f.buy('mari',yard,{...look,price:R.price},'sahk-buy-1',T0);assert.ok(f.act('mari',yard,'rent',{type:'traktor'},'sahk-act-1',T0).ok)
    for(let i=1;i<=4;i++)f.visit('mari',T0+i*DAY);const v=f.view('mari',T0+4*DAY+H);assert.ok(!v.rest);assert.equal(v.machines.length,1);assert.ok(v.machines[0].paid>0)
    const late=T0+4*DAY+rates.rest+H;f.visit('mari',late);assert.ok(f.view('mari',late).rest);assert.equal(f.view('mari',late).machines.length,0);f.visit('keegi',late)
  }finally{money.close()}
})
test('the store by its own clock: an owner with one worker buys the tractor from what the firm earns, not a cent from the purse',()=>{
  const {firms,money}=open();try{
    money.adjust('mari',5000,T0);const f=firms.sahk;let k=0,now=T0;const act=(o,v)=>f.act('mari',yard,o,v||{},'sahk-own-'+String(k++).padStart(6,'0'),now);f.buy('mari',yard,{...look,price:R.price},'sahk-buy-1',now);const purse=money.state('mari',now).cash
    act('rent',{type:'traktor'});let days=0,done=0;const v=()=>f.view('mari',now)
    for(;days<60&&!v().machines.some(m=>m.own);days++)for(const h of [0,6,12]){
      now=T0+days*DAY+h*H;f.visit('mari',now);let b=v();const p=b.deals.length<4&&wanted(b,'hoov',now);if(p)act('sign',{p,terms:'kord'})
      if(!b.people.length&&b.till>rates.hire*3){const c=Staff.candidates(b,now).find(q=>!['late','clumsy'].includes(q.bad));if(c)act('hire',{n:c.n})}
      if(b.chance)act('meet',{id:b.chance.id,way:'far'})
      const j=v().jobs.find(j=>!j.who);if(j&&act('drive',{m:v().machines[0].i}).ok){if(f.does('mari',b=>begins(b,j.p,now)?{ok:true}:null,now)&&f.does('mari',b=>{handOver(b,j.p,{share:.95,blocked:0,hits:0},now,()=>{});return {ok:true}},now))done++;act('park')}
      b=v();if(b.till>priceOf(b.machines[0])+1e4)act('own',{m:b.machines[0].i,price:priceOf(b.machines[0])})
    }
    assert.ok(v().machines.some(m=>m.own),'bought');assert.ok(days>6&&days<45,'after '+days+' days');assert.ok(done>5,done+' places by the owner');assert.equal(money.state('mari',now).cash,purse,'the purse was not touched')
  }finally{money.close()}
})
// A city with one player, as the messages see it.
function city({skill=()=>full}={}){
  const {money,firms}=open(':memory:',skill);money.adjust('mari',5000,T0);const sent=[],s={},t={},rooms={city:{values:{},rev:0}},w={peers:new Map(),firms,money,testState:true,room:k=>rooms[k],inRoom(){},send:(to,o)=>sent.push([to,o]),all(){},lumi:{skill}}
  w.plough=ploughKeeper(':memory:',firms.sahk);w.refresh=(k,u,now)=>refresh(w,k,u,now);const p={id:7,uid:'mari',name:'Mari',...yard},q={id:8,uid:'teine',name:'Teine',...yard};w.peers.set(s,p);w.peers.set(t,q)
  const cs=new Map([[s,{}],[t,{}]]);let k=0;const say=(o,now,who=s)=>{const m=o.op?{sahk:{...o,key:'k-'+String(k++).padStart(8,'0')}}:o,c=cs.get(who);sent.length=0;(m.pind?pind.pind:handler.sahk)(m,{s:who,p:w.peers.get(who),now,c,w});return sent.filter(x=>x[0]===who).map(x=>x[1])}
  return {w,p,q,s,t,say,sent,firms,money,rooms}
}
test('from the yard to a clean place by messages: the machine stands there, the blade moves the snow of everybody, the pay is the server\'s, once',()=>{
  const {w,p,q,t,say,sent,firms,rooms}=city();let now=T0
  say({op:'found',...look,price:R.price},now);const v=()=>firms.sahk.view('mari',now),place=wanted(v(),'hoov'),s=byId[place];say({op:'sign',p:place,terms:'kord'},now+=200);say({op:'rent',type:'traktor'},now+=200);const got=say({op:'drive',m:1},now+=200)[0].sahk;assert.ok(got.ride,JSON.stringify(got.error))
  const ride=rooms.city.values['ride:'+got.ride];assert.equal(ride.type,'Tractor');assert.deepEqual(ofRide(got.ride),{k:firms.sahk.rowOf('mari'),m:1})
  const way=G.laps(s),far=G.along(s,0).pose;ride.owner=p.id;p.ride='Tractor';const stand=h=>{const o=G.placed(s,h);p.x=o.x;p.z=o.z};stand(far);Object.assign(q,{x:s.x+30,z:s.z})
  assert.match(say({pind:{id:place,push:[far,far]}},now+=200,t).length?'x':'none',/none/,'somebody without a machine says nothing');const mine=G.covered(s,1);mine.neat=false;let last=far,seenBy=0
  const steps=Math.ceil(way.len/1.2);for(let i=1;i<=steps;i++){const o=G.along(s,i/steps);stand(o.pose);if(o.down){for(const out of say({pind:{id:place,push:[last,o.pose],sum:0}},now+=300))assert.ok(!out.pind?.error,out.pind?.error);if(sent.some(x=>x[0]===t&&x[1].pind?.s))seenBy++}else now+=300;last=o.pose}
  assert.ok(seenBy>20,'others see it');assert.equal(firms.sahk.view('mari',now).jobs[0].who,MINE);const before=v().till,over=say({pind:{hand:place}},now+=300).find(o=>o.pind?.over)?.pind.over;assert.ok(over?.ok,JSON.stringify(over));assert.ok(over.share>=.9);assert.ok(over.pay>0);assert.equal(v().till,before+over.pay-over.harm-R.fuel);assert.ok(say({pind:{hand:place}},now+=300)[0].pind.error)
  // The next one finds it clean; the machine goes back.
  assert.equal(say({pind:{look:place}},now+=300,t)[0].pind.done,true);say({op:'park'},now+=300);assert.ok(!Object.keys(rooms.city.values).length);p.ride=''
  assert.ok(w.plough.view(place).c)
})
test('the ground: too far, too fast and strange poses do nothing; one at a time; kept over a restart',()=>{
  const dir=mkdtempSync(join(tmpdir(),'plough-')),file=join(dir,'g.sqlite'),{firms,money}=open(':memory:');try{
    money.adjust('mari',5000,T0);const f=firms.sahk;f.buy('mari',yard,{...look,price:R.price},'sahk-buy-1',T0);const place=wanted(f.view('mari',T0),'hoov'),s=byId[place];f.act('mari',yard,'sign',{p:place,terms:'kord'},'sahk-act-1',T0);f.act('mari',yard,'rent',{type:'traktor'},'sahk-act-2',T0)
    const d=ploughKeeper(file,f),p={id:1,uid:'mari',room:'city',x:s.x,z:s.z};assert.ok(d.open(p,place,{k:1,m:1},T0).error,'not taken out');f.act('mari',yard,'drive',{m:1},'sahk-act-3',T0);assert.ok(d.open(p,place,{k:1,m:1},T0).q);assert.ok(d.open({id:2,uid:'teine'},place,{k:1,m:1},T0).error)
    const c=s.len*50;assert.equal(d.push(p,place,[[c,0,0],[c+5000,0,0]],T0+900),null);assert.equal(d.push(p,place,[[c,0,0],['1',0,0]],T0+900),null);assert.equal(d.push(p,place,[[c,0,0]],T0+900),null);assert.equal(d.push({...p,x:s.x+60},place,[[c,0,0],[c+100,0,0]],T0+900),null);assert.ok(d.push(p,place,[[c,0,0],[c+100,0,0]],T0+900,7));assert.equal(d.view(place).n,7,'the page hears which of its strokes are in');assert.equal(d.push(p,place,[[c,0,0]],T0+900,8),null);assert.equal(d.view(place).n,8,'also of one that was not taken: it is not to be done again');const sum=d.sum(place)
    d.close();const e=ploughKeeper(file,f);assert.equal(e.sum(place),sum);assert.ok(e.open({...p,id:9},place,{k:1,m:1},T0+1000).q);e.tick(T0+1000+5*60e3);assert.equal(jobAt(f.view('mari',T0+6*60e3),place).who,0,'left: the staff may go on');e.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('the staff are seen where they work, by those near enough, one machine at a place',()=>{
  const {w,p,q,s,sent,firms,rooms}=city();firms.sahk.buy('mari',yard,{...look,price:R.price},'sahk-buy-1',T0);firms.sahk.act('mari',yard,'put',{n:700},'sahk-put-1',T0)
  const act=(k,o)=>{const r=firms.sahk.act('mari',yard,k,o,'sahk-'+k+'-'+JSON.stringify(o).length+Math.random().toString(36).slice(2),T0+1);assert.ok(r.ok,k+' '+r.error)};act('sign',{p:offers(firms.sahk.view('mari',T0),N)[0],terms:'kord'});act('rent',{type:'traktor'})
  const c=Staff.candidates(firms.sahk.view('mari',T0),T0).find(q=>q.bad!=='late');act('hire',{n:c.n});let l=[],now=T0;for(let i=1;i<12&&!l.some(o=>o.rate);i++)l=crewsNow(w,now=T0+i*10*60e3);const o=l.find(o=>o.rate);assert.ok(o,'at work');assert.ok(o.f>=0&&o.f<1&&o.rate>0&&byId[o.p]);assert.equal(o.name,look.name)
  Object.assign(p,{x:0,z:0});Object.assign(q,{x:0,z:0});sent.length=0;ploughTick(w,now);assert.equal(sent.length,0,'nobody near');Object.assign(p,{x:byId[o.p].x,z:byId[o.p].z});ploughTick(w,now);assert.ok(sent.some(x=>x[0]===s&&x[1].pind.crews.length))
  rooms.city.values['ride:'+rideOf(firms.sahk.rowOf('mari'),1)]={id:rideOf(firms.sahk.rowOf('mari'),1),type:'Tractor',x:0,z:0,a:0};ploughTick(w,now);assert.ok(!Object.keys(rooms.city.values).length,'a machine nobody took out is put away');assert.ok(seen(firms.sahk.view('mari',now),now).machines[0].type)
})
test('the shovel: whole paths and those who have had them twice; told once',()=>{
  const d=lumiKeeper(':memory:',{test:true});assert.deepEqual(d.skill('mari'),{paths:0,regulars:0});d.set({skill:['kalamaja','kalamaja','kadriorg','x']},T0,'mari');assert.deepEqual(d.skill('mari'),{paths:3,regulars:1});assert.ok(!mayFound(d.skill('mari')));d.set({skill:['kadriorg','mustamae']},T0,'mari');assert.ok(mayFound(d.skill('mari')))
  assert.equal(d.told('mari'),false);assert.equal(d.told('mari'),true);assert.deepEqual(d.skill('mari'),{paths:5,regulars:2});assert.deepEqual(d.skill(''),{paths:0,regulars:0});d.close()
})
test('the words: short, no numbers in what is spoken, a look for everybody who turns up',()=>{
  for(const l of voiced()){assert.ok(/^[mw]$/.test(l.voice));assert.ok(l.text.length<130&&!/\d/.test(l.text),l.text)}
  for(const [k,s] of Object.entries(surprises)){assert.ok(s.sahk);assert.equal(s.near.length,2);assert.ok(s.far);if(k!=='kebab')assert.ok(chanceLooks[k],k)}
})
