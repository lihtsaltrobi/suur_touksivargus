// B2255: the market of goods: the rules of its prices (public/market-goods-rules.js), the store (server/goods.mjs) and what firms make of it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as M from '../public/market-goods-rules.js'
import * as Cafe from '../public/cafe-rules.js'
import * as Repair from '../public/repair-rules.js'
import * as Yard from '../public/yard-rules.js'
import * as Waste from '../public/waste-firm-rules.js'
import {goodsStore} from '../server/goods.mjs'
import {moneyStore} from '../server/money.mjs'
import {businessStore} from '../server/business.mjs'
import {tradeStore} from '../server/farm-trade.mjs'
import {goodsField,goodsNews,goodsTick} from '../server/msg/goods.mjs'
import {fishing} from '../server/msg/fishing.mjs'
import {middle} from '../public/kapajev-rules.js'

const H=3600e3,DAY=24*H,t0=Date.UTC(2026,11,28,12,3),R=M.R
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const kinds={cafe:Cafe,remont:Repair,yard:Yard,jaatmed:Waste}
let nr=0;const key=()=>'key-'+String(++nr).padStart(8,'0')
function open({path=':memory:',who=['ann','bob'],cash=1000,free=true,now=t0,env={}}={}){
  const money=moneyStore(path,env,free);money.db.exec('PRAGMA synchronous=OFF');const firms=businessStore(money),market=goodsStore(money,{firms})
  for(const w of who)if(!money.has(w)){money.open(w,'tab-'+w+'-00001',now);money.adjust(w,cash-250,now)}
  // A firm that stands as if bought at `now`, at rest: no wages, no baker, so that only the market moves its till.
  const firm=(w,id,o={})=>{const b={...kinds[id].fresh(now),rest:true,...o},{till,seen,...state}=b;money.db.prepare('INSERT INTO business(who,id,name,colour,sign,till,own,made,seen,closed,state) VALUES (?,?,?,1,?,?,0,?,?,NULL,?)').run(w,kinds[id].id,'Firma '+id,'x',till,now,seen,JSON.stringify(state))}
  const act=(w,k,o,at=now,id=key())=>market.act(w,k,o,id,at),ok=(...a)=>{const r=act(...a);assert.ok(r.ok,JSON.stringify(r)+' '+JSON.stringify(a));return r}
  return {money,firms,market,firm,act,ok,cash:w=>money.state(w,now).cash,have:(w,g)=>market.view(w,now).goods[g].have,view:(w,t=now)=>market.view(w,t)}
}
const file=()=>{const dir=mkdtempSync(join(tmpdir(),'goods-'));return {path:join(dir,'g.sqlite'),done:()=>{try{rmSync(dir,{recursive:true,force:true})}catch{}}}}

test('the city buys below and sells above what players may ask, and a business saves no more than the city asks',()=>{
  for(const g of M.goodKeys){
    const q=M.goods[g].quick
    for(let v=-1;v<=1;v+=.05){assert.ok(M.cityBuys(g,v)<=q&&M.cityBuys(g,v)>=Math.floor(q*.7)-1);assert.ok(M.citySells(g,v)>=M.worth(g)&&M.citySells(g,v)<=Math.ceil(q*2.2)+1)}
    assert.ok(M.cityBuys(g,1)<M.lowest(g)&&M.highest(g)<M.citySells(g,-1),g)
    for(const c of M.levels(g)){assert.ok(M.priceOk(g,c));for(const n of [1,2,7,50])assert.ok(c*n-M.fee(c*n)>M.withCity(g,1,n,false).cents,'the seller gets more than from the city at its best')}
    assert.ok(!M.priceOk(g,M.lowest(g)-1)&&!M.priceOk(g,M.highest(g)+1)&&!M.priceOk(g,1.5)&&!M.priceOk(g,'100'))
  }
})
test('round by way of the city always loses, whatever the sizes, the order and the push',()=>{
  const rand=dice(5)
  for(const g of M.goodKeys)for(let run=0;run<200;run++){
    let v=rand()*2-1,n=0,cents=0;const lots=[]
    for(let i=0;i<30;i++){const up=rand()<.5||!n,k=up?1+Math.floor(rand()*80):1+Math.floor(rand()*n),q=M.withCity(g,v,k,up);v=q.v;n+=up?k:-k;cents+=up?-q.cents:q.cents;lots.push(k);if(rand()<.3)v=M.fade(v,rand()*2*DAY)}
    cents+=M.withCity(g,v,n,false).cents;assert.ok(cents<0,g+' '+cents)
  }
  // A great purchase never empties it and never costs more than the limit.
  const q=M.withCity('kala',0,900,true);assert.ok(q.v===1&&q.cents<=900*M.citySells('kala',1))
})
test('a lot costs the same in one go and in parts',()=>{
  for(const g of M.goodKeys)for(const up of [true,false]){let v=.2,sum=0;for(const n of [1,9,30]){const q=M.withCity(g,v,n,up);v=q.v;sum+=q.cents}const all=M.withCity(g,.2,40,up);assert.equal(all.cents,sum);assert.equal(all.v,v)}
})
test('one offers and leaves, the other buys, the first finds the money and is told',()=>{
  const e=open();e.market.give('ann','kala',20)
  assert.equal(e.ok('ann','offer',{g:'kala',n:20,cents:127}).left,20);assert.equal(e.have('ann','kala'),0)
  const q=M.quote('kala',e.view('bob').goods.kala.offers,0,20,true);assert.equal(q.cents,2540);assert.equal(q.city,0)
  const r=e.ok('bob','buy',{g:'kala',n:20,most:q.cents});assert.equal(r.others[0].who,'ann')
  assert.equal(e.cash('bob'),1000-26);assert.equal(e.view('bob').box.back,60);assert.equal(e.have('bob','kala'),20)
  const net=2540-M.fee(2540);assert.equal(e.cash('ann'),1000+Math.floor(net/100));assert.equal(e.view('ann').box.sold,net%100)
  const [note]=e.view('ann').notes;assert.deepEqual([note.did,note.n,note.cents,note.seen],['muudud',20,net,false]);assert.equal(e.market.brief('ann').fresh,1)
  e.market.seen('ann',note.n);assert.equal(e.market.brief('ann').fresh,0);assert.equal(e.money.books.audit().off,0)
})
test('a wish holds its money, is met at its price, and gives the rest back exactly',()=>{
  const e=open();e.ok('bob','wish',{g:'osa',n:3,cents:400});assert.equal(e.cash('bob'),988)
  e.market.give('ann','osa',2);const q=M.quote('osa',e.view('ann').goods.osa.wishes,0,2,false);assert.equal(q.city,0)
  e.ok('ann','sell',{g:'osa',n:2,least:q.cents});assert.equal(e.have('bob','osa'),2);assert.equal(e.cash('ann'),1007)
  const [o]=e.view('bob').orders;assert.equal(o.qty,1);e.ok('bob','cancel',{n:o.n});assert.equal(e.cash('bob'),992);assert.equal(e.view('bob').orders.length,0)
  assert.ok(e.act('bob','cancel',{n:o.n}).error)
})
test('orders that cross are met at the price of the one that waited, and nobody meets their own',()=>{
  const e=open();e.market.give('ann','kala',10);e.ok('ann','offer',{g:'kala',n:10,cents:110})
  const r=e.ok('bob','wish',{g:'kala',n:15,cents:145});assert.equal(r.left,5);assert.equal(r.cents,1100);assert.equal(e.cash('bob')*100+e.view('bob').box.back,1e5-1100-5*145)
  e.market.give('bob','kala',5);assert.equal(e.ok('bob','offer',{g:'kala',n:5,cents:110}).left,5,'their own wish stands')
  assert.equal(e.view('bob').goods.kala.wishes.length,0);e.market.give('ann','kala',5);assert.equal(e.ok('ann','offer',{g:'kala',n:5,cents:110}).cents,725-M.fee(725))
})
test('a price that has moved since the page showed it takes nothing',()=>{
  const e=open();e.market.give('ann','kala',10);const was=e.cash('ann')
  assert.match(e.act('ann','sell',{g:'kala',n:10,least:900}).error,/muutunud/);assert.match(e.act('ann','buy',{g:'kala',n:10,most:100}).error,/muutunud/)
  for(const o of [{g:'kala',n:0},{g:'kala',n:1.5},{g:'kala',n:-4},{g:'x',n:1},{g:'toString',n:1},{g:'kala',n:1e9},{g:'kala'},{}])for(const k of ['buy','sell','offer','wish','carry','bring','cancel'])assert.ok(e.act('ann',k,{...o,cents:127}).error,k+JSON.stringify(o))
  assert.equal(e.cash('ann'),was);assert.equal(e.have('ann','kala'),10);assert.ok(e.act('ann','give',{}).error);assert.ok(e.act('ann','constructor',{}).error)
})
test('the same act twice counts once, also after a restart',()=>{
  const f=file()
  try{
    let e=open({path:f.path});e.market.give('ann','kala',30);const k1=key(),k2=key()
    e.ok('ann','offer',{g:'kala',n:10,cents:127},t0,k1);assert.deepEqual(e.act('ann','offer',{g:'kala',n:10,cents:127},t0,k1),{again:true})
    e.ok('ann','sell',{g:'kala',n:5,least:0},t0,k2);const cash=e.cash('ann'),box=e.view('ann').box
    e.money.close();e=open({path:f.path})
    assert.deepEqual(e.act('ann','sell',{g:'kala',n:5,least:0},t0,k2),{again:true});assert.equal(e.cash('ann'),cash);assert.deepEqual(e.view('ann').box,box);assert.equal(e.have('ann','kala'),15);assert.equal(e.view('ann').orders[0].qty,10)
    e.money.close()
  }finally{f.done()}
})
test('a write that breaks in the middle leaves everything as it was',()=>{
  let broke=0
  for(const table of ['kaup_have','kaup_order','kaup_box','kaup_note','kaup_done','kaup_sum'])for(const what of ['INSERT','UPDATE','DELETE']){
    const e=open();e.firm('bob','cafe',{till:5e4});e.market.give('ann','kala',30);e.ok('ann','offer',{g:'kala',n:30,cents:127})
    const all=()=>JSON.stringify([e.market.all(),e.cash('ann'),e.cash('bob'),e.money.db.prepare('SELECT * FROM business').all(),e.money.db.prepare('SELECT * FROM business_book').all(),e.market.sums()]),was=all()
    e.money.db.exec(`CREATE TRIGGER broken BEFORE ${what} ON ${table} BEGIN SELECT RAISE(ABORT,'broken'); END`)
    let threw=false;try{e.act('bob','buy',{g:'kala',n:30,most:1e6,at:'cafe'})}catch{threw=true}
    e.money.db.exec('DROP TRIGGER broken');if(threw){broke++;assert.equal(all(),was,table+' '+what)}
  }
  assert.ok(broke>=5,broke+' places to break')
})
test('a business buys with its till into its own stock, and the waste firm sells its metal into its till',()=>{
  const e=open();e.firm('bob','yard',{till:1e5});e.firm('ann','jaatmed',{till:0,store:{paber:0,metall:120.7,taara:0}})
  assert.ok(e.act('ann','offer',{g:'raud',n:121,cents:55,at:'jaatmed'}).error);e.ok('ann','offer',{g:'raud',n:100,cents:55,at:'jaatmed'});assert.equal(e.view('ann').at.jaatmed.heap.raud,20)
  e.ok('bob','buy',{g:'raud',n:100,most:5500,at:'yard'});assert.equal(e.view('bob').at.yard.stock.raud,100);assert.equal(e.view('bob').at.yard.till,1e5-5500);assert.equal(e.view('ann').at.jaatmed.till,5500-275);assert.equal(e.cash('bob'),1000)
  assert.ok(e.act('bob','buy',{g:'raud',n:501,most:1e9,at:'yard'}).error,'no more room');assert.ok(e.act('bob','buy',{g:'kala',n:1,most:1e9,at:'yard'}).error);assert.ok(e.act('bob','wish',{g:'kala',n:1,cents:127,at:'cafe'}).error,'no such firm')
  // Closed while a wish waits: the goods and the money come to the owner.
  e.ok('bob','wish',{g:'raud',n:10,cents:60,at:'yard'});const till=e.view('bob').at.yard.till
  const r=e.firms.yard.act('bob',null,'close',{least:0},key(),t0);assert.ok(r.ok,JSON.stringify(r));assert.equal(e.have('bob','raud'),100);assert.equal(r.got>=Math.floor(till/100),true)
  e.ok('ann','offer',{g:'raud',n:5,cents:60,at:'jaatmed'});assert.equal(e.have('bob','raud'),105);const [o]=e.view('bob').orders,b=e.cash('bob')*100+e.view('bob').box.back;e.ok('bob','cancel',{n:o.n});assert.equal(e.cash('bob')*100+e.view('bob').box.back,b+300)
})
test('what is over the caps waits in the box and is paid later; an order ends by itself',()=>{
  const e=open({free:false,env:{}});e.market.give('ann','osa',300);let t=t0
  e.ok('ann','sell',{g:'osa',n:100,least:0});const got=e.cash('ann')-1000,box=e.view('ann').box.city;assert.equal(got,150);assert.ok(box>5000)
  assert.equal(got*100+box,e.market.sums().cityOut);for(let i=0;i<3;i++)e.market.tick(t+=H)
  assert.equal(e.view('ann').box.city<100,true);assert.equal((e.cash('ann')-1000)*100+e.view('ann').box.city,e.market.sums().cityOut)
  e.ok('ann','offer',{g:'osa',n:200,cents:400},t);e.ok('bob','wish',{g:'aed',n:2,cents:250},t);assert.equal(e.view('bob',t).orders.length,1)
  const told=e.market.tick(t+R.lasts);assert.deepEqual(told.map(q=>q.who).sort(),['ann','bob']);assert.equal(e.have('ann','osa'),200);assert.equal(e.cash('bob'),1000);assert.equal(e.view('bob',t+R.lasts).notes[0].did,'aeg');assert.deepEqual(e.market.tick(t+R.lasts),[])
})
test('a kept catch uses up the pay of its hour, a full store and a full hour pay as before',()=>{
  const e=open({free:false});assert.equal(e.market.take('ann','kala',5,t0,'fishing'),null,'nobody asked to keep it')
  e.ok('ann','keep',{g:'kala',on:true});let n=0,k;while((k=e.market.take('ann','kala',8,t0,'fishing'))!==null)n+=k
  assert.equal(e.have('ann','kala'),n);assert.ok(n>290,'the store is full');assert.equal(e.cash('ann'),1000);e.ok('ann','sell',{g:'kala',n:290,least:0});while((k=e.market.take('ann','kala',8,t0,'fishing'))!==null)n+=k;e.ok('ann','sell',{g:'kala',n:200,least:0})
  while((k=e.market.take('ann','kala',8,t0,'fishing'))!==null)n+=k;e.ok('ann','sell',{g:'kala',n:250,least:0});while((k=e.market.take('ann','kala',8,t0,'fishing'))!==null)n+=k
  assert.equal(n,896,'the hour of fishing is full, taken in goods or in euros');assert.equal(e.money.earn('ann',8,t0,'fishing'),null)
  e.ok('ann','keep',{g:'osa',on:true});const id=key();assert.equal(e.market.take('ann','osa',8,t0,'kapajev',id),2);assert.equal(e.market.take('ann','osa',8,t0,'kapajev',id),0);assert.equal(e.market.take('ann','osa',8,t0,'kapajev'),3,'2 euros were left over')
  e.ok('ann','keep',{g:'kala',on:false});assert.ok(!e.market.keeps('ann','kala'));assert.ok(e.act('ann','keep',{g:'raud',on:true}).error)
})
test('vegetables come out of the farm\'s own count, by their worth',()=>{
  const f=file()
  try{
    const e=open({path:f.path}),farm=tradeStore(f.path,e.money);farm.credit('ann','kartulid',10,t0)
    assert.ok(e.act('ann','bring',{k:'kartulid',n:11}).error);const r=e.ok('ann','bring',{k:'kartulid',n:9});assert.equal(r.n,11);assert.equal(farm.have('ann').kartulid,1);assert.ok(e.act('ann','bring',{k:'piim',n:1}).error)
    e.ok('ann','bring',{k:'kartulid',n:1});assert.equal(e.have('ann','aed'),12);farm.close();e.money.close()
  }finally{f.done()}
})
test('two accounts of one player get no more than the city pays for the goods',()=>{
  for(const g of M.goodKeys)for(const c of M.levels(g)){
    const e=open();e.market.give('ann',g,100);const start=()=>['ann','bob'].reduce((s,w)=>{const b=e.view(w).box;return s+e.cash(w)*100+b.city+b.sold+b.back},0),was=start(),alone=M.withCity(g,0,100,false).cents
    for(let i=0;i<4;i++){const [a,b]=i%2?['bob','ann']:['ann','bob'];e.ok(a,'offer',{g,n:100,cents:c});e.ok(b,'buy',{g,n:100,most:1e9})}
    e.ok('ann','sell',{g,n:100,least:0});assert.ok(start()-was<alone,g+' '+(start()-was)+' '+alone)
  }
})
test('random acts of many, with restarts and messages sent twice: euros and goods come out to the unit',()=>{
  const f=file(),who=['a1','b2','c3','d4','e5'],rand=dice(77),r=n=>Math.floor(rand()*n),ids=Object.keys(M.firms)
  try{
    let e=open({path:f.path,who,free:false}),t=t0,done=0,deals=0;const seen={}
    who.forEach((w,i)=>{for(const id of ids)if(id==='jaatmed'?i<3:(i+ids.indexOf(id))%2)e.firm(w,id,{till:3e5,store:{paber:0,metall:300,taara:0}});e.market.give(w,'kala',150);e.market.give(w,'osa',90);e.market.give(w,'aed',90)})
    const rows=()=>e.money.db.prepare('SELECT * FROM business WHERE closed IS NULL').all().map(b=>({...b,state:JSON.parse(b.state)}))
    const euros=()=>{const {orders,box}=e.market.all();return who.reduce((s,w)=>{const m=e.money.state(w,t);return s+(m.cash+m.bank.balance)*100},0)+rows().reduce((s,b)=>s+b.till,0)+orders.reduce((s,o)=>s+(o.side==='buy'?o.qty*o.cents:0),0)+box.reduce((s,b)=>s+b.city+b.sold+b.back,0)}
    const units=g=>{const {orders,have}=e.market.all();return have.reduce((s,h)=>s+(h.g===g?h.n:0),0)+orders.reduce((s,o)=>s+(o.g===g&&o.side==='sell'?o.qty:0),0)+rows().reduce((s,b)=>s+(b.state.ladu?.[g]||0)+(g==='raud'&&b.id===Waste.id?b.state.store.metall:0),0)}
    const e0=euros(),had=M.goodKeys.map(units),s0=e.market.sums()
    let closed=0
    for(let i=0;i<1600;i++){
      const w=who[r(5)],g=M.goodKeys[r(4)],n=1+r(rand()<.2?120:15),cents=M.lowest(g)+r(M.highest(g)-M.lowest(g)+1),mine=e.market.view(w,t).orders,to=ids.filter(id=>M.takes(id,g))[0],at=rand()<.4?'mina':rand()<.7?to:ids[r(4)]
      const k=['buy','carry','sell','offer','wish','cancel','carry','offer','wish'][r(9)],o={g,n:k==='cancel'?mine.length?mine[r(mine.length)].n:1:n,cents,at,most:1e9,least:0,...k==='carry'&&{at:to,from:g==='raud'&&rand()<.7?'jaatmed':'mina'}},id=key()
      const out=e.act(w,k,o,t,id);if(out.ok){done++;seen[k]=(seen[k]||0)+1;deals+=out.others.length>0}
      if(rand()<.2){const again=e.act(w,k,o,t,id);assert.ok(out.ok?again.again:again.error,k)}
      if(rand()<.1){t+=r(5)*H;e.market.tick(t)}
      if(i%400===399){e.money.close();e=open({path:f.path,who,free:false})}
      if(i===1000){const b=rows().find(b=>b.id===Cafe.id&&b.state.ladu?.kala)||rows().find(b=>b.id===Cafe.id),was=b.till;const c=e.firms.cafe.act(b.who,null,'close',{least:0},key(),t);assert.ok(c.ok);closed=c.got*100-was}
      if(i%50===0||i===1599){
        const s=e.market.sums(),of=k=>(s[k]||0)-(s0[k]||0)
        assert.equal(euros(),e0+of('cityOut')-of('cityIn')-of('fee')+closed,'euros after '+i+' '+k)
        M.goodKeys.forEach((g,j)=>assert.ok(Math.abs(units(g)-had[j]-of('came:'+g)+of('gone:'+g))<1e-6,'units of '+g+' after '+i+' '+k))
        assert.equal(e.money.books.audit().off,0)
      }
    }
    assert.ok(done>600&&deals>100,done+' '+deals+' '+JSON.stringify(seen));for(const k of ['buy','sell','offer','wish','cancel','carry'])assert.ok(seen[k]>20,k+' '+seen[k])
    e.money.close()
  }finally{f.done()}
})
test('a café bakes cheaper with its own fish and vegetables, and as ever without',()=>{
  const day=at=>{const b={...Cafe.fresh(t0),...at},book=[];b.people=[{n:1,wage:4000,mood:80,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0}];Cafe.settle(b,t0+2*DAY,()=>0,(k,c,n)=>book.push([k,c,n]));return {b,goods:book.filter(l=>l[0]==='goods').reduce((s,l)=>s+l[1],0)}}
  const bare=day({till:1e6}),own=day({till:1e6,ladu:{kala:9,aed:4.5}});{const {ladu,...b}=day({till:1e6,ladu:{}}).b;void ladu;assert.deepEqual(b,bare.b)}
  assert.ok(bare.goods<0);assert.equal(own.b.saved,9*M.worth('kala')+4.5*M.worth('aed'));assert.equal(own.goods-bare.goods,own.b.saved);assert.deepEqual(own.b.ladu,{});assert.deepEqual(own.b.stock,bare.b.stock)
})
test('a used part and Vanaraua-Villu\'s steel take the firm\'s own stock against the price',()=>{
  const b={...Repair.fresh(t0)},full=Repair.partCost(b,'mootor'in Repair.faults?'mootor':Repair.faultKeys[0],'vana'),k='mootor'in Repair.faults?'mootor':Repair.faultKeys[0]
  assert.equal(Repair.partDue(b,k,'vana'),full);b.ladu={osa:1000};const {n,save}=M.cover(b,'osa',full);assert.equal(Repair.partDue(b,k,'vana'),full-save);assert.equal(Repair.partDue(b,k,'uus'),Repair.partCost(b,k,'uus'));assert.ok(save<=full&&n>=0)
  const y=()=>{const y=Yard.fresh(t0);y.till=1e6;const [o]=Yard.offers(y,t0);assert.ok(Yard.acts.order(y,{n:o.n},t0,()=>.5,()=>{}).ok);return y}
  const p=y(),q=y(),c=Yard.priceOf(p,'steel','vana',t0);q.ladu={raud:200}
  const till=p.till;for(const z of [p,q])assert.ok(Yard.acts.buy(z,{what:'steel',from:'vana',price:c},t0,()=>.5,()=>{}).ok);assert.equal(till-p.till,c);assert.equal(q.till-p.till,Math.min(200,Math.floor(c/M.worth('raud')))*M.worth('raud'))
  const z=y();z.ladu={raud:200};const l=Yard.priceOf(z,'steel','ladu',t0),was=z.till;Yard.acts.buy(z,{what:'steel',from:'ladu',price:l},t0,()=>.5,()=>{});assert.equal(was-z.till,l);assert.equal(z.ladu.raud,200)
})
test('the messages: who is touched hears at once or when they come back, and a part is taken only in Kapajev\'s box',()=>{
  const e=open({who:['ann','bob']}),out={ann:[],bob:[]},of={},w={goods:e.market,money:e.money,peers:new Map(),testState:true,send:(s,m)=>out[s.id].push(m)}
  const come=id=>{of[id]={id,money:{tab:'tab-'+id+'-00001'}};w.peers.set(of[id],{uid:id,room:'city',x:0,z:0});goodsNews(w,of[id],id);return out[id]}
  const c={ann:{},bob:{}};let t=t0;const send=(id,o)=>{t+=500;out[id].length=0;goodsField.kaup({kaup:o},{s:of[id],p:w.peers.get(of[id]),now:t,c:c[id],w});return out[id].filter(m=>m.kaup).map(m=>m.kaup)}
  assert.deepEqual(come('ann'),[],'an old page hears nothing it does not know');come('bob')
  for(const bad of [null,1,'x',[],{},{op:'buy'},{op:'__proto__',key:key()},{op:5,key:key()},{part:5},{part:1e9,key:key()},{give:['x']},{seen:'x'}])send('ann',bad)
  send('ann',{give:['kala',20]});assert.equal(send('ann',{op:'offer',g:'kala',n:10,cents:110,key:key()})[0].did,'pakkumine')
  const k=key();out.ann.length=0;const r=send('bob',{op:'buy',g:'kala',n:5,most:550,key:k})[0];assert.equal(r.did,'ost');assert.equal(r.key,k);assert.ok(!('others' in r)&&!('state' in r),'nothing of the other goes to the page')
  assert.equal(out.ann.filter(m=>m.money).length,1);assert.equal(out.ann.find(m=>m.kaup).kaup.view.notes[0].n,5);const twice=send('bob',{op:'buy',g:'kala',n:5,most:550,key:k})[0];assert.ok(twice.again&&!twice.did);assert.equal(e.have('bob','kala'),5)
  w.peers.delete(of.ann);out.ann.length=0;send('bob',{op:'buy',g:'kala',n:5,most:550,key:key()});assert.equal(out.ann.length,0);e.market.seen('ann',1);assert.equal(come('ann')[0].kaup.fresh,1)
  send('ann',{op:'keep',g:'osa',on:true,key:key()});assert.deepEqual(send('ann',{part:16,key:k+'a'}),[{part:k+'a',no:true}]);Object.assign(w.peers.get(of.ann),{x:middle.x+4,z:middle.z})
  assert.deepEqual(send('ann',{part:16,key:k+'b'}),[{part:k+'b',n:5}]);assert.deepEqual(send('ann',{part:16,key:k+'b'}),[{part:k+'b',n:0}]);assert.equal(e.have('ann','osa'),5)
  send('ann',{op:'offer',g:'osa',n:5,cents:330,key:key()});out.ann.length=0;goodsTick(w,t+R.lasts+1);assert.equal(out.ann.find(m=>m.kaup).kaup.view.notes[0].did,'aeg')
})
test('a fish is kept instead of paid only when its catcher wants it',()=>{
  const e=open({who:['ann']}),out=[],s={money:{tab:'tab-ann-00001'}},p={uid:'ann',id:1,room:'city',x:0,z:0},w={goods:e.market,money:e.money,peers:new Map([[s,p]]),send:(_,m)=>out.push(m),all(){},fishery:{land:()=>({got:{name:'ahven',kg:1,cm:20,pay:3}}),drop(){},book(){},wish(){}}}
  const land=t=>{out.length=0;fishing.fish({fish:{o:'land'}},{s,p,now:t,c:{},w});return out.find(m=>m.fish)?.fish.got}
  assert.deepEqual([land(t0).pay,e.cash('ann'),e.have('ann','kala')],[3,1003,0]);e.ok('ann','keep',{g:'kala',on:true})
  const g=land(t0+9e4);assert.deepEqual([g.pay,g.kept,e.cash('ann'),e.have('ann','kala')],[0,3,1003,3]);w.goods=null;assert.equal(land(t0+2e5).pay,3,'a server without the market pays')
})
