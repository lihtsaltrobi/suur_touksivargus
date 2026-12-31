// B2254: what owning things costs (public/costs-rules.js, server/costs.mjs), and the simulation the numbers were chosen with.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {moneyStore} from '../server/money.mjs'
import {costStore} from '../server/costs.mjs'
import {taxStore} from '../server/tax.mjs'
import {autodStore} from '../server/autod.mjs'
import {reasons} from '../server/economy.mjs'
import * as C from '../public/costs-rules.js'
import {goods,catalogue,crafts,recovery,colors,craftKey} from '../public/autod-rules.js'
import {listings} from '../public/plugins/maakler/rules.js'
import {guestPrice} from '../public/repair-rules.js'
import {play,players} from '../dev/costs-sim.mjs'
import {costsField,costsTick,costsGone} from '../server/msg/costs.mjs'
import {autod} from '../server/msg/autod.mjs'
import {businessStore} from '../server/business.mjs'
import {world as cityMsg} from '../server/msg/world.mjs'

const T0=Date.parse('2027-02-01T10:00:00Z'),DAY=864e5,TAB='tab-1234abcd'
// The stores with invented things: cars [{id,type}], homes [id]. from: when the costs begin.
function world({path=':memory:',cars=[],homes=[],from=T0,cash=5000,bank=0,let_=[]}={}){
  const money=moneyStore(path,{},true,{now:T0-7*DAY}),row=c=>({...c,price:goods(c.type).price})
  const own={list:()=>cars.filter(c=>goods(c.type)&&!C_(c.type)).map(row),crafts:()=>cars.filter(c=>C_(c.type)).map(row)}
  const costs=costStore(money,{cars:own,homes:{owned:()=>homes},rents:{tenant:(who,id)=>let_.includes(id)?{name:'x'}:null},from})
  if(!money.has('me')){
    money.open('me',TAB,T0-DAY);money.adjust('me',cash-250,T0,'cash','bourse','test')
    if(bank){money.adjust('me',bank,T0,'cash','bourse','test');money.bank('me',TAB,1,{choose:'kalev'},T0);money.bank('me',TAB,2,{deposit:bank},T0)}
  }
  return {money,costs,cash:(now=T0)=>money.state('me',now).cash,bank:(now=T0)=>money.state('me',now).bank.balance}
}
const C_=type=>crafts.some(c=>c.type===type)
// n city days of play from t on, five seconds at a time; what the bills were.
function days(x,n,t=T0){const out=[];for(let i=0;i<n*C.dayMs/5000;i++){const r=x.costs.play('me',5000,t+=5000);if(r)out.push(r)}return {out,t}}

test('a cost is a share of the thing’s own price: many things in one purse cost what they cost in many',()=>{
  for(const c of catalogue)assert.equal(C.dayCost('car',c.price),Math.round(c.price*C.rates.car*100))
  const all=catalogue.map(c=>({id:c.type,kind:'car',cents:C.dayCost('car',c.price)})),one=C.bill(all,1e6),each=all.map(o=>C.bill([o],1e6))
  assert.equal(one.car*100+one.carry.car,each.reduce((n,b)=>n+b.car*100+b.carry.car,0),'two accounts, or fifty-one, save nothing')
})
test('a bill never takes more than there is, and what is not taken is owed by nobody',()=>{
  const things=[{id:'h',kind:'home',cents:510},{id:'a',kind:'car',cents:675},{id:'b',kind:'car',cents:24}]
  assert.deepEqual(C.bill(things,100),{home:5,car:6,carry:{home:10,car:99},missed:[]})
  const b=C.bill(things,6,{home:0,car:50});assert.equal(b.home,5);assert.equal(b.car,0);assert.deepEqual(b.missed.map(o=>o.id),['a'],'the homes first, then the cheapest')
  assert.deepEqual(C.bill(things,0),{home:0,car:0,carry:{home:0,car:0},missed:[things[0],things[2],things[1]]})
  let seed=5;const int=n=>(seed=seed*48271%2147483647)%n
  for(let i=0;i<3000;i++){
    const have=int(40),carry={home:int(100),car:int(100)},b=C.bill(Array.from({length:int(6)},(_,k)=>({id:'t'+k,kind:int(2)?'home':'car',cents:int(1500)})),have,carry)
    assert.ok(b.home+b.car<=have&&b.home>=0&&b.car>=0);assert.ok(b.carry.home>=0&&b.carry.home<100&&b.carry.car>=0&&b.carry.car<100)
  }
})
test('care costs less than leaving it, wear by neglect ends before a wreck, and cheap things are let off',()=>{
  for(const c of [...catalogue,...crafts]){
    const kind=c.kind||'car',o={id:'x',kind,cents:C.dayCost(kind,c.price)};let wear=0,saved=0
    while(C.worn(o,wear)>wear&&wear<C.worst){wear=C.worn(o,wear);saved+=o.cents/100;assert.ok(C.mendCost(c.price,wear)>saved*.99,c.type+' '+wear)}
    assert.ok(wear<=C.worst);assert.equal(wear>0,o.cents>=C.small)
  }
  assert.equal(C.mendCost(5000,0),0);assert.ok(C.mendCost(45000,3)<goods('Fantoom').price*.04,'going to the wreck costs less than having it brought')
  // The workshops of the players stay the cheaper way for everything but the cheapest cars.
  for(const c of catalogue)if(c.price>=4000)assert.ok(guestPrice({},1)<=C.mendCost(c.price,1),c.type)
})
test('30 days: a beginner pays under 5 % of the income, more riches a larger part, and never most of it',()=>{
  const r=Object.fromEntries(Object.entries(players).map(([k,P])=>[k,play(P)]))
  assert.ok(r.beginner.costs>0&&r.beginner.share<.05,'beginner '+r.beginner.share)
  assert.ok(r.middling.share>r.beginner.share&&r.middling.share<.12,'middling '+r.middling.share)
  assert.ok(r.rich.share>r.middling.share*2&&r.rich.share<.3,'rich '+r.rich.share)
  assert.ok(r.rich.costs/60<players.rich.hour()/2,'an hour of play still pays');assert.equal(r.rich.missed,0)
  assert.ok((r.beginner.costs+r.beginner.tax)/r.beginner.income<.05)
})

test('a day played is paid once, from the account first, under reasons of its own',()=>{
  const x=world({cars:[{id:'own-a',type:'Fantoom'},{id:'own-b',type:'kotkas'}],homes:['tormilind'],cash:1000,bank:900})
  assert.equal(days(x,.99).out.length,0);assert.equal(x.cash(),1000)
  const {out}=days(x,.02,T0+DAY);assert.equal(out.length,1)
  const home=26000*C.rates.home,car=45000*C.rates.car+68000*C.rates.craft
  assert.equal(out[0].home,Math.floor(home));assert.equal(out[0].car,Math.floor(car));assert.equal(x.cash(T0+DAY),1000)
  const paid=k=>x.money.books.rows('0000','9999').find(r=>r.why===k)?.down||0
  assert.equal(paid('home-bills'),Math.floor(home));assert.equal(paid('car-care'),Math.floor(car));assert.equal(x.money.books.audit().off,0)
  days(x,9,T0+DAY);assert.equal(paid('home-bills'),Math.floor(home*10+1e-9),'the cents are carried, not lost');assert.equal(paid('car-care'),Math.floor(car*10+1e-9))
  assert.ok(x.money.state('me',T0+DAY).bank.log.filter(l=>l.k==='bill').length<=2,'one line of the statement a day')
  for(const k of ['home-bills','car-care','car-repair'])assert.equal(reasons[k].kind,'out')
})
test('nothing before the day it begins, and a week away changes nothing',()=>{
  const x=world({cars:[{id:'own-a',type:'Fantoom'}],from:T0+7*DAY})
  assert.equal(days(x,20).out.length,0);assert.equal(x.cash(),5000);assert.equal(x.costs.hurt('me','own-a',1,T0),false);assert.equal(x.costs.wearOf('own-a'),0)
  assert.equal(x.costs.view('me',T0).on,false);assert.equal(x.costs.view('me',T0).left,C.dayMs)
  const y=world({cars:[{id:'own-a',type:'Fantoom'}]});days(y,1.5);y.costs.leave('me',T0+DAY)
  const was=y.costs.view('me',T0+DAY),cash=y.cash(T0+DAY)
  assert.deepEqual(y.costs.view('me',T0+8*DAY),was);assert.equal(y.cash(T0+8*DAY),cash)
  assert.equal(y.costs.play('me',7*DAY,T0+8*DAY),null,'one look counts seconds, however long ago the last was')
})
test('the last money stays, nobody owes; what was not cared for wears and is repaired, never lost',()=>{
  const x=world({cars:[{id:'own-a',type:'Fantoom'},{id:'own-m',type:'Moskiito'},{id:'own-y',type:'merineitsi'}],homes:['tormilind'],cash:204})
  const {out}=days(x,30);assert.ok(out[0].home+out[0].car<=4);const left=x.cash();assert.ok(left>=C.keep&&left<=204)
  assert.equal(out[1].missed,3,'the villa, the dear car and the yacht; the cheap car is let off')
  assert.equal(x.costs.wearOf('own-a'),C.worst);assert.equal(x.costs.wearOf('own-m'),0);assert.ok(x.costs.wearOf('own-y')>.5)
  x.money.adjust('me',5000,T0,'cash','bourse','test')
  const cost=C.mendCost(45000,1),a={id:'own-a',price:45000}
  assert.match(x.costs.mend('me',a,cost-1,T0).error,/nüüd/);assert.equal(x.costs.wearOf('own-a'),C.worst)
  assert.equal(x.costs.mend('me',a,cost,T0).paid,cost);assert.equal(x.costs.wearOf('own-a'),0);assert.equal(x.cash(),left+5000-cost)
  assert.match(x.costs.mend('me',a,cost,T0).error,/ei ole/,'said twice it is paid once');assert.equal(x.cash(),left+5000-cost)
})
test('a loan is no money to pay with',()=>{
  const x=world({cars:[{id:'own-a',type:'Fantoom'}],cash:300,bank:500});x.money.bank('me',TAB,3,{borrow:400},T0)
  const loan=x.money.state('me',T0).bank.loan
  if(loan){const w=x.money.wealth('me',T0),{out}=days(x,1);assert.ok(out[0].car<=Math.max(0,w.cash+w.bank-C.keep))}
})
test('a home that is let costs its owner nothing, and a car that is driven into a wall is the owner’s to repair',()=>{
  const x=world({homes:['tormilind','kalamaja'],let_:['kalamaja'],cars:[{id:'own-a',type:'Coupe'}]}),v=x.costs.view('me',T0)
  assert.equal(v.day.home,C.dayCost('home',26000));assert.equal(v.things.find(o=>o.id==='kalamaja').let,true)
  assert.ok(x.costs.hurt('me','own-a',.4,T0));x.costs.hurt('me','own-a',5,T0);assert.equal(x.costs.wearOf('own-a'),3)
  x.costs.clear('own-a');assert.equal(x.costs.wearOf('own-a'),0)
})
test('a restart in the middle neither takes twice nor forgets; an old database keeps working',()=>{
  const dir=mkdtempSync(tmpdir()+'/touks-costs-'),path=dir+'/m.db',cars=[{id:'own-a',type:'Fantoom'}]
  try{
    const old=moneyStore(path,{},true,{now:T0-9*DAY});old.open('me',TAB,T0-9*DAY);old.adjust('me',4750,T0-9*DAY,'cash','bourse','test')
    old.db.exec("DELETE FROM money_notice WHERE id='costs'");old.close() // a file from before
    let x=world({path,cars}),t=T0;assert.equal(x.costs.told,T0-7*DAY)
    let bills=0
    // Five minutes at a time, and after each the server is gone: now and then without a word (a crash).
    for(let i=0;i<28;i++){const r=days(x,5/45,t);bills+=r.out.length;t=r.t;if(i%9<8)x.costs.close();x.money.close();x=world({path,cars})}
    assert.equal(bills,3);assert.equal(x.cash(),5000-Math.floor(3*45000*C.rates.car+1e-9))
    // A crash: what was played in the last half minute is forgotten, a paid day is not asked for again.
    const r=days(x,1,t);assert.equal(r.out.length,1);const cash=x.cash();x.money.close();x=world({path,cars});assert.equal(x.cash(),cash);assert.equal(days(x,.8,r.t).out.length,0)
    x.money.close()
    const db=new DatabaseSync(path);assert.equal(db.prepare("SELECT step FROM schema_steps WHERE store='costs'").get().step,1);db.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('two servers on the file, as during a deploy: the day is paid once',()=>{
  const dir=mkdtempSync(tmpdir()+'/touks-costs-'),path=dir+'/m.db',cars=[{id:'own-a',type:'Fantoom'}]
  try{
    const a=world({path,cars});const r=days(a,.9);const b=world({path,cars})
    a.costs.leave('me',r.t);const s=days(b,.2,r.t);assert.equal(s.out.length,1);assert.equal(b.cash(),5000-6);assert.equal(a.cash(),5000-6)
    a.money.close();b.money.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('a repair that fails half way leaves the money and the wear as they were',()=>{
  const x=world({cars:[{id:'own-a',type:'Fantoom'}]});x.costs.hurt('me','own-a',1,T0)
  assert.throws(()=>x.money.batch(()=>{x.costs.mend('me',{id:'own-a',price:45000},C.mendCost(45000,1),T0);throw Error('power cut')}))
  assert.equal(x.cash(),5000);assert.equal(x.costs.wearOf('own-a'),1)
})
test('the tax does not count what was paid, and no cost is named that e-Laks takes already',()=>{
  const x=world({cars:[{id:'own-a',type:'Fantoom'}]}),tax=taxStore(x.money);x.money.books.hear(tax.earned)
  x.money.earn('me',1000,T0,'pickup');days(x,2);assert.equal(tax.view('me',T0).running,1000)
  assert.deepEqual(Object.keys(C.rates).sort(),['car','craft','home'],'no share of a firm or of a sale here')
})
test('listed homes and things all have a price to reckon by',()=>{
  for(const l of listings)assert.ok(C.dayCost('home',l.price)>0,l.id)
  assert.equal(C.costText('car',45000),'Hooldus €6,75 mängupäevas');assert.equal(C.costText('home',20000),'Kommunaalkulud €3 mängupäevas')
  const s=autodStore(':memory:',moneyStore(':memory:',{},true));assert.deepEqual(s.list('nobody'),[]);s.close()
})

// ---- The messages, with the real handlers of the city's state and of the cars.
function city({types=['Car'],cash=9000,from=T0}={}){
  const money=moneyStore(':memory:',{},true,{now:T0-7*DAY});money.open('me',TAB,T0-DAY);money.open('you',TAB+'2',T0-DAY);money.adjust('me',cash-250,T0-DAY,'cash','bourse','test')
  const cars=autodStore(':memory:',money),costs=costStore(money,{cars,from}),state={values:{},rev:0},sent=[]
  const p={id:1,uid:'me',room:'city',x:100,z:100,a:0,wear:0,active:T0},q={id:2,uid:'you',room:'city',x:100,z:101,a:0,wear:0,active:0},s={money:{tab:TAB}},t={}
  const w={money,autod:cars,costs,peers:new Map([[s,p],[t,q]]),send:(to,m)=>sent.push([to,m]),inRoom:()=>{},all:()=>{},some:()=>{},room:()=>state,rides:null,awayAfter:3*6e4}
  let now=T0,seq=0
  const x={money,cars,costs,p,q,w,s,t,state,sent,cash:()=>money.state('me',now).cash,get now(){return now},pass:ms=>{now+=ms},
    say:o=>{now+=1000;sent.length=0;costsField.kulud({kulud:o},{s,p,now,c:x.c,w});return sent.find(m=>m[1].kulud)?.[1].kulud},c:{credits:1e9},
    car:o=>{now+=1000;sent.length=0;autod.autod({autod:o},{s,p,now,c:x.c,w});return sent.filter(m=>m[1].autod).at(-1)?.[1].autod},
    change(who,change){now+=1000;const r=state.rev;cityMsg.change({change,rev:state.rev,seq:++seq},{s:who===p?s:t,p:who,id:who.id,c:{credits:1e9},w,now});return state.rev!==r},
    ride:id=>state.values['ride:'+id]}
  x.ids=types.map(type=>cars.buy('me',type,crafts.find(c=>c.type===type)?.paints?.[0]??colors[0],T0-DAY).car.id)
  return x
}

test('what its owner does to a car stays on it wherever it stands; what others do to it does not',()=>{
  const x=city({types:['Fantoom'],cash:60000}),[id]=x.ids;x.car({call:{id,x:104,z:100,a:0}});assert.equal(x.ride(id).wear,0)
  const go=(who,more)=>x.change(who,{['ride:'+id]:{...x.ride(id),...more}})
  assert.ok(go(x.p,{owner:1}));assert.ok(go(x.p,{owner:undefined,wear:1.2}));assert.equal(x.costs.wearOf(id),1.2)
  assert.ok(go(x.q,{owner:2}));assert.ok(go(x.q,{owner:undefined,wear:2}));assert.equal(x.costs.wearOf(id),1.2,'a thief’s dents are not the owner’s bill')
  x.car({call:{id,x:104,z:100,a:0}});assert.equal(x.ride(id).wear,1.2,'brought again it is as its owner left it')
  const cost=C.mendCost(45000,1.2),was=x.cash();assert.equal(x.say({view:true}).things[0].mend,cost)
  const r=x.say({mend:{id,price:cost}});assert.equal(r.mended,id);assert.equal(x.cash(),was-cost);assert.equal(x.ride(id).wear,0);assert.equal(x.costs.wearOf(id),0)
  assert.match(x.say({mend:{id,price:cost}}).error,/ei ole midagi/);assert.equal(x.cash(),was-cost)
})
test('a wreck: €15 in the street is no more for a car of one’s own, beside it the repair costs less than to have it brought',()=>{
  const x=city({cash:20000}),[id]=x.ids,k='ride:'+id;x.car({call:{id,x:104,z:100,a:0}})
  x.change(x.p,{[k]:{...x.ride(id),owner:1}});x.change(x.p,{[k]:{...x.ride(id),owner:undefined,wear:3}});assert.equal(x.costs.wearOf(id),3)
  assert.equal(x.change(x.p,{[k]:{...x.ride(id),wear:0,tyres:0}}),false);assert.equal(x.change(x.q,{[k]:{...x.ride(id),wear:0,tyres:0}}),false)
  const price=goods('Car').price,cost=C.mendCost(price,3);x.p.x=300;assert.match(x.say({mend:{id,price:cost}}).error,/kohapeal/)
  assert.equal(x.car({view:true}).cars[0].fee,recovery({type:'Car'}));x.p.x=104
  const was=x.cash();assert.equal(x.say({mend:{id,price:cost}}).mended,id);assert.equal(x.cash(),was-cost);assert.ok(cost<recovery({type:'Car'}));assert.equal(x.ride(id).wear,0)
  // The city forgot it (it had emptied): it is repaired and brought for the price of the repair.
  x.costs.hurt('me',id,3,x.now);x.state.values={};assert.match(x.car({move:{id,to:'garaaz'}}).error,/pole sinu|Romu/)
  const r=x.car({call:{id,x:106,z:100,a:0}});assert.equal(r.fee,cost);assert.equal(x.costs.wearOf(id),0);assert.equal(x.ride(id).wear,0)
  // Sold: what comes after it with the same name starts whole.
  x.costs.hurt('me',id,1,x.now);assert.equal(x.car({sell:id}).sold,id);assert.equal(x.costs.wearOf(id),0)
})
test('before the day it begins everything is as it was',()=>{
  const x=city({from:T0+7*DAY}),[id]=x.ids,k='ride:'+id;x.car({call:{id,x:104,z:100,a:0}})
  x.change(x.p,{[k]:{...x.ride(id),owner:1}});x.change(x.p,{[k]:{...x.ride(id),owner:undefined,wear:3}});assert.equal(x.costs.wearOf(id),0)
  assert.equal(x.say({mend:{id,price:1}}),undefined);assert.equal(x.say({view:true}).on,false)
  assert.ok(x.change(x.p,{[k]:{...x.ride(id),wear:0,tyres:0}}))
})
test('a helicopter that was not kept waits for its repair; a wreck is brought for what it cost before',()=>{
  const type='kotkas',x=city({types:[type],cash:90000}),[id]=x.ids;x.costs.hurt('me',id,1,x.now)
  const call={call:{id,x:110,y:0,z:100,a:0}},price=goods(type).price
  assert.match(x.car(call).error,/remonti/);assert.equal(x.say({mend:{id,price:C.mendCost(price,1)}}).mended,id);assert.equal(x.car(call).called,id)
  const k=craftKey(id);x.state.values={[k]:{...x.state.values[k],wear:3}};x.costs.hurt('me',id,3,x.now)
  assert.match(x.say({mend:{id,price:C.mendCost(price,3)}}).error,/Autod/)
  const was=x.cash(),r=x.car(call);assert.equal(r.fee,recovery({type}));assert.equal(x.cash(),was-r.fee);assert.equal(x.costs.wearOf(id),0)
})
test('the clock of the game day: once for two tabs, not for who is away; a driver whose line is cut keeps the dents',()=>{
  const x=city({types:['Fantoom'],cash:60000}),[id]=x.ids,p2={...x.p,id:3},s2={money:{tab:TAB+'3'}};x.w.peers.set(s2,p2)
  for(let i=0;i<C.dayMs/5000;i++){x.pass(5000);x.p.active=p2.active=x.now;x.sent.length=0;costsTick(x.w,x.now,5000);if(i<C.dayMs/5000-1)assert.equal(x.sent.length,0)}
  const bills=x.sent.filter(m=>m[1].kulud);assert.equal(bills.length,2,'both tabs hear of it');assert.equal(bills[0][1].kulud.bill.car,6);assert.ok(x.sent.some(m=>m[1].money))
  for(let i=0;i<2*C.dayMs/5000;i++){x.pass(5000);costsTick(x.w,x.now,5000)}
  assert.equal(x.costs.view('me',x.now).log.length,1,'three minutes of standing still at most')
  x.car({call:{id,x:104,z:100,a:0}});x.change(x.p,{['ride:'+id]:{...x.ride(id),owner:1}});Object.assign(x.p,{ride:'Fantoom',wear:.7});costsGone(x.w,x.p,x.now);assert.equal(x.costs.wearOf(id),.7)
})
test('a stranger learns and changes nothing',()=>{
  const x=city(),[id]=x.ids;x.costs.hurt('me',id,1,x.now);x.p.uid='you'
  const v=x.say({view:true});assert.deepEqual(v.things,[]);assert.match(x.say({mend:{id,price:C.mendCost(goods('Car').price,1)}}).error,/pole sinu/)
  for(const o of [{mend:null},{mend:{id:7}},{mend:{id:'own-x'}},[],'x',{hurry:1e9}])x.say(o);assert.equal(x.costs.wearOf(id),1)
})
test('the rents of one’s firms stand beside, from their tills',()=>{
  const money=moneyStore(':memory:',{},true,{now:T0}),firms=businessStore(money,{});assert.deepEqual(firms.dues('me',T0),[])
})
