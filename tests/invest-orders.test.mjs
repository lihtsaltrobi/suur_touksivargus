// B2037: the portfolio, orders at a price, alerts and the price a trade makes (server/invest-book.mjs, invest-orders.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {firms,firmOf} from '../public/firms.js'
import {books} from '../server/market-model.mjs'
import {trade,dealPrice,moveOf,moveMost,centsIn,tally,addUp,affordable,mostOrders,mostAlerts} from '../public/invest-rules.js'
import {investStore} from '../server/invest.mjs'
import {moneyStore} from '../server/money.mjs'
import {invest as msg,bourseRound} from '../server/msg/invest.mjs'
import {tradesKept} from '../server/invest-book.mjs'

const M=60000,H=60*M,t0=Date.UTC(2026,11,28,12,3),still=()=>.75 // a market that stands still: no bell, no story
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
function open({path=':memory:',rand=still,now=t0,who=['me'],cash=100000,bank=0,env={},free=true}={}){
  const money=moneyStore(path,env,free),b=investStore(money,{rand,now})
  for(const w of who)if(!money.has(w)){
    money.open(w,'tab-'+w+'-00001',now);money.adjust(w,cash-250,now)
    if(bank){money.bank(w,'tab-'+w+'-00001',1,{choose:'kalev'},now);money.adjust(w,bank,now,'bank')}
  }
  const m=b.market,set=(id,cents)=>money.db.prepare('UPDATE invest_firm SET x=?,cents=?,push=0 WHERE id=?').run(Math.log(cents/books[id].base),cents,id)
  const has=(w='me',t=now)=>{const s=money.state(w,t);return s.cash+s.bank.balance},buy=(w,id,n,t=now,from='cash')=>b.buyShare(w,id,n,t,m.price(id),from),sell=(w,id,n,t=now)=>b.sellShare(w,id,n,t,m.price(id))
  const qty=(w,id)=>b.view(w,now).firms.find(f=>f.id===id).qty,held=()=>b.orders.all().reduce((n,o)=>n+o.held,0)
  return {money,b,m,set,has,buy,sell,qty,held,o:b.orders}
}
const ok=r=>{assert.ok(!r.error,r.error);return r}
const file=()=>{const dir=mkdtempSync(join(tmpdir(),'bourse-'));return {path:join(dir,'g.sqlite'),done:()=>rmSync(dir,{recursive:true})}}

test('a buy costs more than the price and a sale brings less; a large trade moves it',()=>{
  for(const f of firms)for(const c of [300,books[f.id].base,9001])for(const n of [1,10,f.most]){
    const up=dealPrice(f,'buy',c,n),down=dealPrice(f,'sell',c,n);assert.ok(up>c&&down<c&&Number.isSafeInteger(up)&&Number.isSafeInteger(down));assert.ok(up<c*1.02+2&&down>c*.98-2)
  }
  const {m,buy}=open(),c=m.price('PRAAMI');ok(buy('me','PRAAMI',1));assert.equal(m.price('PRAAMI'),c);ok(buy('me','PRAAMI',499));assert.ok(m.price('PRAAMI')>=c*1.009)
  let t=t0;for(let i=0;i<600;i++)m.tick(t+=30000);assert.ok(m.price('PRAAMI')<c*1.002,'it wears off')
})
test('there and back loses at least the fees, whatever the parts, the pauses, the orders and the accounts',()=>{
  const names=['a','b','c','d'],rand=dice(11);let trips=0
  for(let run=0;run<40;run++){
    const e=open({who:names,cash:500000}),id=firms[run%firms.length].id,f=firmOf(id),r=n=>Math.floor(rand()*n);let t=t0,fees=0
    const fee=w=>{for(const x of e.b.book.trades(w).list.slice(0,1))fees+=trade(x.cents,x.qty).fee},start=names.reduce((n,w)=>n+e.has(w,t),0)
    // Up together, down together, in any order and size; some of it by orders.
    for(let i=0;i<60;i++){
      const w=names[r(4)],n=1+r(run%2?f.most:Math.ceil(f.most/20)),c=e.m.price(id),k=r(6)
      let done
      if(k<2)done=e.buy(w,id,n,t);else if(k<4)done=e.sell(w,id,n,t)
      else if(k===4){const had=e.b.book.trades(w).list[0]?.n;ok({});done=e.o.place(w,id,rand()<.5?'buy':'sell',n,Math.max(1,c+r(21)-10),t,'cash');if(e.b.book.trades(w).list[0]?.n===had)done={error:1}}
      else{t+=r(20)*30000;e.m.tick(t);for(const x of e.b.fill(t))fee(x.who);continue}
      if(!done.error)fee(w)
    }
    for(const w of names){for(const o of e.o.of(w))ok(e.o.cancel(w,o.n,t));const n=e.b.view(w,t).firms.find(x=>x.id===id).qty;if(n){ok(e.sell(w,id,n,t));fee(w)}}
    const divi=names.reduce((n,w)=>n+(e.b.book.of(w,t)[id]?.divi||0)/100,0),end=names.reduce((n,w)=>n+e.has(w,t),0)
    if(fees){trips++;assert.ok(end-divi<=start-fees/100,id+' '+(end-divi-start)+' fees '+fees/100)}
  }
  assert.ok(trips>30)
})
test('pushing the price up with one account and selling with another, or past the most it can move, brings nothing',()=>{
  const names=Array.from({length:14},(_,i)=>'p'+i)
  for(const order of [1,-1])for(const f of firms){
    const e=open({who:names,cash:200000}),all=()=>names.reduce((n,w)=>n+e.has(w),0),start=all()
    for(const w of names)ok(e.buy(w,f.id,f.most));assert.ok(e.m.price(f.id)<=Math.ceil(books[f.id].base*2)&&e.m.price(f.id)<=e.m.base(f.id)*Math.exp(moveMost)+1)
    for(const w of order>0?names:[...names].reverse())ok(e.sell(w,f.id,f.most))
    assert.ok(all()<start*.999,f.id)
  }
  assert.ok(moveOf(firms[0],firms[0].most)===.01)
})
test('a limit buy: the euros are put aside, it is filled once at the limit or better, and the rest comes back',()=>{
  const {b,o,m,set,has,qty,money}=open({cash:0,bank:2000});set('KRAAN',1200)
  const r=ok(o.place('me','KRAAN','buy',100,1100,t0,'bank')),held=trade(1100,100).cost;assert.match(r.text,/ootel/)
  assert.equal(has(),2000-held);assert.deepEqual(b.fill(t0),[]);set('KRAAN',1101);assert.deepEqual(b.fill(t0),[]);set('KRAAN',1099);assert.deepEqual(b.fill(t0),[],'the gap is not passed by')
  set('KRAAN',1050);const [d]=b.fill(t0),p=dealPrice(firms[0],'buy',1050,100);assert.equal(d.who,'me');assert.ok(p<=1100)
  assert.equal(has(),2000-trade(p,100).cost);assert.equal(qty('me','KRAAN'),100);assert.deepEqual(b.fill(t0),[]);assert.equal(o.all().length,0)
  assert.match(b.view('me',t0).notes[0].text,/^Ostsid 100 KRAAN/);o.seen('me',b.view('me',t0).notes[0].n);assert.equal(b.view('me',t0).notes.length,0);assert.equal(money.state('me',t0).cash,0)
})
test('limit sale never lower, stop at the price of the moment, both on the shares put aside',()=>{
  const {b,o,set,has,qty,buy,sell}=open();set('TÕUKUR',900);const f=firmOf('TÕUKUR');ok(buy('me','TÕUKUR',300));set('TÕUKUR',900)
  ok(o.place('me','TÕUKUR','sell',100,1000,t0));ok(o.place('me','TÕUKUR','stop',150,800,t0));assert.match(o.place('me','TÕUKUR','sell',51,1000,t0).error,/50/);assert.match(sell('me','TÕUKUR',51).error,/250 ootel/)
  assert.match(o.place('me','TÕUKUR','stop',10,900,t0).error,/juba/)
  let was=has();set('TÕUKUR',1000);assert.equal(b.fill(t0).length,0);set('TÕUKUR',1030);assert.equal(b.fill(t0).length,1);assert.ok(dealPrice(f,'sell',1030,100)>=1000);assert.equal(has()-was,trade(dealPrice(f,'sell',1030,100),100).gain)
  was=has();set('TÕUKUR',700);assert.equal(b.fill(t0).length,1);assert.equal(has()-was,trade(dealPrice(f,'sell',700,150),150).gain);assert.equal(qty('me','TÕUKUR'),50)
})
test('selling to push the price down sets off nobody\'s stop',()=>{
  const names=['me','a','b','c','d','e'],{b,o,m,buy,sell,qty}=open({who:names,cash:200000});for(const w of names)ok(buy(w,'KRINGEL',900))
  let t=t0;for(let i=0;i<2000;i++)m.tick(t+=30000)
  const c=m.price('KRINGEL');ok(o.place('me','KRINGEL','stop',900,c-5,t));for(const w of names.slice(1))ok(sell(w,'KRINGEL',900,t))
  assert.ok(m.price('KRINGEL')<c-20);assert.deepEqual(b.fill(t),[]);assert.equal(qty('me','KRINGEL'),900)
})
test('an order lives through a restart, is filled once by two servers on one file, and a crash takes back all of it',()=>{
  const f=file()
  try{
    let e=open({path:f.path,bank:5000});e.set('KRAAN',1200);ok(e.o.place('me','KRAAN','buy',50,1000,t0,'bank'));const after=e.has();e.money.close()
    e=open({path:f.path});const two=open({path:f.path});assert.equal(e.has(),after);assert.equal(e.o.all().length,1);e.set('KRAAN',950)
    e.money.db.exec("CREATE TRIGGER broken BEFORE INSERT ON invest_trade BEGIN SELECT RAISE(ABORT,'disk'); END");const log=console.error;console.error=()=>{}
    try{assert.deepEqual(e.b.fill(t0),[])}finally{console.error=log}
    assert.equal(e.has(),after);assert.equal(e.o.all().length,1);assert.equal(e.qty('me','KRAAN'),0);e.money.db.exec('DROP TRIGGER broken')
    assert.equal(two.b.fill(t0).length+e.b.fill(t0).length+two.b.fill(t0).length,1);assert.equal(e.qty('me','KRAAN'),50)
    assert.equal(e.has(),after+trade(1000,50).cost-trade(dealPrice(firms[0],'buy',950,50),50).cost);assert.equal(two.o.cancel('me',1,t0).error,'Korraldus on juba täidetud või tühistatud');e.money.close();two.money.close()
  }finally{f.done()}
})
test('money put aside is out of reach of a card, a robber, a knockout and a collector, and comes back to where it was',()=>{
  const {money,o,b}=open({who:['me','thief'],cash:1000,bank:800});const tab='tab-me-00001',at=n=>money.state(n,t0)
  ok(o.place('me','KRAAN','buy',50,1000,t0,'cash'));ok(o.place('me','KRAAN','buy',60,1000,t0,'bank'));const [c,k]=o.of('me').map(x=>x.held)
  assert.equal(at('me').cash,1000-c);assert.equal(at('me').bank.balance,800-k)
  assert.equal(money.change('me',tab,2,-(801-k),t0,{card:true}).result.ok,false)
  money.rob('thief','me',t0);money.respawn('me',tab,3,t0);money.bank('me',tab,4,{choose:'toomas'},t0);money.fine('me',1e6,t0)
  const cash=at('me').cash,bank=at('me').bank.balance;assert.equal(cash,0)
  assert.match(o.cancel('me',1,t0).text,/rahakotti/);assert.match(o.cancel('me',2,t0).text,/pangakontole/);assert.equal(at('me').cash,c);assert.equal(at('me').bank.balance,bank+k)
  assert.ok(o.cancel('me',1,t0).error);assert.equal(at('me').cash,c)
  // An account that is no more: to the pocket.
  ok(o.place('me','KRAAN','buy',10,1000,t0,'bank'));const h=o.of('me')[0].held,a=JSON.parse(money.db.prepare("SELECT account a FROM money WHERE who='me'").get().a);a.bank='';a.balance=0
  money.db.prepare("UPDATE money SET account=? WHERE who='me'").run(JSON.stringify(a));ok(o.cancel('me',o.of('me')[0].n,t0));assert.equal(at('me').cash,c+h);assert.equal(b.view('me',t0).orders.length,0)
})
test('the hourly earning limit has no say in money that comes back or in a sale',()=>{
  const {o,b,buy,set,has}=open({env:{MONEY_EARN_BURST:'0',MONEY_EARN_PER_HOUR:'0'},free:false});set('KRAAN',1200);const all=has()
  ok(o.place('me','KRAAN','buy',900,1100,t0,'cash'));ok(o.cancel('me',1,t0));assert.equal(has(),all)
  ok(buy('me','KRAAN',500));const was=has();ok(o.place('me','KRAAN','sell',500,1300,t0));set('KRAAN',1400);assert.equal(b.fill(t0).length,1);assert.ok(has()-was>=trade(1300,500).gain)
})
test('orders that wait count towards the shares one may hold, and others stop at a number',()=>{
  const {o,buy,b,set}=open({cash:900000});set('TOOMAS',4000);ok(buy('me','TOOMAS',200));ok(o.place('me','TOOMAS','buy',60,3000,t0,'cash'))
  assert.match(buy('me','TOOMAS',41).error,/Kuni 300/);assert.match(o.place('me','TOOMAS','buy',41,3000,t0,'cash').error,/Kuni 300/);ok(buy('me','TOOMAS',40))
  for(let i=1;i<mostOrders;i++)ok(o.place('me','KRAAN','buy',1,100,t0,'cash'));assert.match(o.place('me','KRAAN','buy',1,100,t0,'cash').error,/Korraga/)
  for(const bad of [[1.5,100],[0,100],[-1,100],[1,0],[1,1.5],[1,1e9],[NaN,5]])assert.ok(o.place('me','KRAAN','sell',...bad,t0).error);assert.ok(o.place('me','NOPE','buy',1,1,t0,'cash').error);assert.ok(o.place('me','KRAAN','x',1,1,t0,'cash').error);assert.ok(o.place('me','KRAAN','buy',1,1,t0,'sock').error)
  assert.ok(o.cancel('other',1,t0).error);assert.equal(b.view('me',t0).firms.find(f=>f.id==='TOOMAS').coming,60)
})
test('two pages at once, cancels between fills, direct trades beside orders: euros and shares always add up',()=>{
  const rand=dice(5),e=open({who:['me','two'],cash:30000,bank:30000,rand:dice(6)}),r=n=>Math.floor(rand()*n);let t=t0;const whole=60000
  for(let i=0;i<1500;i++){
    const w=rand()<.5?'me':'two',f=firms[r(4)],c=e.m.price(f.id),from=rand()<.5?'bank':'cash',n=1+r(f.most/3)
    const k=r(7);if(k===0)e.buy(w,f.id,n,t,from);else if(k===1)e.sell(w,f.id,n,t);else if(k<4)e.o.place(w,f.id,['buy','sell','stop'][r(3)],n,Math.round(c*(.97+rand()*.06)),t,from)
    else if(k===4){const l=e.o.of(w);if(l.length){const x=l[r(l.length)].n;e.o.cancel(w,x,t);assert.ok(e.o.cancel(w,x,t).error)}}else if(k===5)e.b.claim(w,t);else{t+=30000;e.m.tick(t);e.b.fill(t)}
    if(i%25===0)for(const w of ['me','two']){
      const v=e.b.view(w,t),st=e.money.state(w,t),held=v.orders.reduce((n,o)=>n+o.held,0),b=v.firms.filter(f=>f.book).map(f=>f.book)
      assert.ok(st.cash>=0&&st.bank.balance>=0);for(const f of v.firms){assert.ok(f.qty>=f.held&&f.qty+f.coming<=firmOf(f.id).most);assert.equal(f.book?.qty||0,f.qty)}
      const interest=st.bank.log.length?st.cash+st.bank.balance+held-(whole+b.reduce((n,x)=>n+x.got+x.divi-x.spent,0)/100):0
      assert.ok(interest>=0&&interest<=50*(t-t0)/H*2+1,'nothing but the bank\'s interest is over: '+interest)
    }
  }
})
test('the profit is every trade added up and the value of what is left',()=>{
  const e=open({rand:dice(9),cash:200000}),rand=dice(2);let t=t0
  for(let i=0;i<300;i++){const f=firms[Math.floor(rand()*5)];(rand()<.55?e.buy:e.sell)('me',f.id,1+Math.floor(rand()*40),t);t+=10*M;e.m.tick(t);if(i%40===0)e.b.claim('me',t)}
  const v=e.b.view('me',t),all=addUp(v.firms.filter(f=>f.book).map(f=>tally(f.book,f.cents))),rows=e.money.db.prepare("SELECT sum(sum) s FROM invest_trade WHERE who='me'").get().s
  assert.equal(all.total,rows+all.value);assert.equal(all.total,all.open+all.sold+all.divi);assert.ok(Math.abs(all.total/100-(e.has('me',t)-200000+all.value/100))<1e-6);assert.ok(all.divi>0)
  for(const r of [1,7,30,0]){const g=e.b.portfolio('me',r,t).graph;assert.equal(g.values.at(-1),all.value);assert.ok(g.values.every(x=>x>=0)&&g.from>=t0)}
  assert.equal(e.b.portfolio('me',5,t),null);assert.equal(e.b.portfolio('nobody',1,t).graph,null)
  const l=e.b.book.trades('me');assert.equal(l.list.length,20);assert.ok(l.more);assert.ok(e.b.book.trades('me',l.list.at(-1).n).list[0].n<l.list.at(-1).n)
})
test('shares from before, and trades of an older release, stand in the book with what is not known said',()=>{
  const f=file()
  try{
    let e=open({path:f.path});ok(e.buy('me','KRAAN',100));e.money.db.exec('DELETE FROM invest_book;DELETE FROM invest_trade');const c=e.m.price('KRAAN');e.money.close()
    e=open({path:f.path});let b=e.b.view('me',t0).firms[0].book;assert.deepEqual([b.qty,b.old,b.oldCents,b.cost,b.oldAt],[100,100,c,100*c,t0]);assert.equal(e.b.book.trades('me').list[0].side,'start')
    ok(e.buy('me','KRAAN',10));b=e.b.view('me',t0).firms[0].book;assert.equal(b.old,100);assert.equal(b.qty,110)
    // The older release sells 60 and buys 5 with no book.
    e.money.db.exec("UPDATE invest_hold SET qty=50 WHERE asset='KRAAN'");b=e.b.view('me',t0).firms[0].book;assert.equal(b.qty,50);assert.equal(b.old,40);assert.equal(e.b.book.trades('me').list[0].side,'gone')
    e.money.db.exec("UPDATE invest_hold SET qty=55 WHERE asset='KRAAN'");ok(e.sell('me','KRAAN',55));b=e.b.view('me',t0).firms[0].book;assert.equal(b.qty,0);assert.equal(b.cost,0)
    const s=tally(b,1);assert.equal(s.total,e.money.db.prepare('SELECT sum(sum) s FROM invest_trade').get().s)
    // It also sold the shares of an order: the order goes, nothing else.
    ok(e.buy('me','KRAAN',20));ok(e.o.place('me','KRAAN','sell',20,5000,t0));e.money.db.exec("UPDATE invest_hold SET qty=5 WHERE asset='KRAAN'");const was=e.has();e.set('KRAAN',6000);assert.match(e.b.fill(t0)[0].text,/tühistati/);assert.equal(e.has(),was);assert.equal(e.o.all().length,0);e.money.close()
  }finally{f.done()}
})
test('returnAll gives every euro back',()=>{const {o,has,held}=open({bank:3000});ok(o.place('me','KRAAN','buy',20,900,t0,'bank'));ok(o.place('me','KRAAN','buy',30,900,t0,'cash'));assert.ok(held()>0);o.returnAll(t0);assert.equal(held(),0);assert.equal(has(),103000)})
test('an alert rings once, the watch list keeps, and both have an end',()=>{
  const {b,o,set}=open();set('VILDAK',1000);ok(o.watch('me','VILDAK',true));ok(o.watch('me','VILDAK',true));assert.equal(b.view('me',t0).firms.find(f=>f.id==='VILDAK').watch,true);o.watch('me','VILDAK',false);assert.deepEqual(o.watched('me'),[])
  assert.ok(o.alert('me','VILDAK',1000,t0).error);assert.match(o.alert('me','VILDAK',1100,t0).text,/tõuseb/);assert.match(o.alert('me','VILDAK',900,t0).text,/langeb/);assert.deepEqual(b.fill(t0),[])
  set('VILDAK',1120);assert.match(b.fill(t0)[0].text,/tõusis hinnani €11,00 · nüüd €11,20/);assert.deepEqual(b.fill(t0),[]);o.unalert('other',2);assert.equal(o.alerts('me').length,1);o.unalert('me',2);assert.equal(o.alerts('me').length,0)
  for(let i=0;i<mostAlerts;i++)ok(o.alert('me','VILDAK',2000+i,t0));assert.ok(o.alert('me','VILDAK',2500,t0).error)
})
test('the page and the server agree on a price, and a page from before is asked to load again',()=>{
  const e=open({who:['me']}),sent=[],s={},w={bourse:e.b,money:e.money,peers:new Map([[s,{uid:'me'}]]),send:(t,o)=>sent.push(o),all(){}},c={},p={uid:'me',name:'Me'},say=(o,now=t0)=>{sent.length=0;msg.invest({invest:o},{s,p,now,c,w});return sent.at(-1)?.invest}
  const cents=e.m.price('KRAAN'),price=dealPrice(firms[0],'buy',cents,5)
  assert.match(say({buy:{asset:'KRAAN',n:5,cents,from:'cash'}}).error,/^Laadi leht uuesti/);assert.match(say({buy:{asset:'KRAAN',n:5,cents,price:cents,from:'cash'}},t0+300).error,/^Laadi/)
  const r=say({buy:{asset:'KRAAN',n:5,cents,price,from:'cash'},book:1},t0+600);assert.match(r.text,/^Ostsid 5/);assert.equal(r.book.list.length,1)
  assert.ok(say({view:true,book:30},t0+601).view,'a look does not wait for a press');assert.equal(say({trades:2},t0+900).trades.list[0].n,1)
  say({order:{asset:'KRAAN',kind:'buy',n:3,cents:500,from:'cash'}},t0+1200);e.set('KRAAN',400);sent.length=0;bourseRound(w,t0+2000);assert.ok(sent.some(m=>m.invest?.notes?.length===1));assert.ok(say({view:true},t0+2300).view.notes.length===1)
  let later=t0+9000;for(const junk of [{order:1},{order:{}},{order:{asset:'KRAAN',kind:'buy',n:'5',cents:{}}},{cancel:'x'},{cancel:null},{watch:{asset:5}},{alert:{asset:{},cents:1}},{seen:-1},{trades:'x'},{unalert:{}},{view:true,book:99}])assert.doesNotThrow(()=>say(junk,later+=1000),JSON.stringify(junk))
})
test('prices as people write them; what one can pay for',()=>{
  assert.deepEqual(['11','11,5','11.50',' €9,05 ','0','','-3','1e3','11,555','abc'].map(centsIn),[1100,1150,1150,905,0,0,0,0,0,0])
  for(const f of firms.slice(0,4))for(const e of [0,9,100,5000]){const n=affordable(f,1200,e,f.most);assert.ok(!n||trade(dealPrice(f,'buy',1200,n),n).cost<=e);if(n<f.most)assert.ok(trade(dealPrice(f,'buy',1200,n+1),n+1).cost>e)}
})
test('a thousand orders that wait cost next to nothing, and the trades kept have an end',()=>{
  const e=open({cash:1e6}),add=e.money.db.prepare('INSERT INTO invest_order(who,asset,kind,qty,cents,place,held,at) VALUES (?,?,?,?,?,?,?,?)')
  for(let i=0;i<1000;i++){const f=firms[i%12];add.run('w'+i,f.id,['buy','sell','stop'][i%3],10,Math.round(books[f.id].base*[.5,2,.5][i%3]),'cash',500,t0)}
  const a=performance.now();for(let i=0;i<50;i++)assert.equal(e.b.fill(t0).length,0);const ms=(performance.now()-a)/50;assert.ok(ms<20,ms+' ms')
  const put=e.money.db.prepare("INSERT INTO invest_trade(who,at,asset,side,qty,cents,sum,how) VALUES ('me',1,'KRAAN','dividend',0,0,1,'')");e.money.batch(()=>{for(let i=0;i<tradesKept+200;i++)put.run()})
  for(let i=0;i<60;i++)ok(e.buy('me','KRAAN',1));assert.ok(e.money.db.prepare("SELECT count(*) n FROM invest_trade WHERE who='me'").get().n<=tradesKept+50)
})
