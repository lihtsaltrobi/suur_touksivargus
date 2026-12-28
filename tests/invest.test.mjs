// B1569: the Börs: the share, its dividend, and a coin's pump and dump.
import test from 'node:test'
import assert from 'node:assert/strict'
import {coin,buyCost,sellPay,coinsFor,coinPrice,trade,tradeCost as cost,tradeGain as gain,dealPrice,affordable as able,newest,dumpAt} from '../public/invest-rules.js'
import {investStore as store} from '../server/invest.mjs'
import {moneyStore} from '../server/money.mjs'
import {firms} from '../public/firms.js'

const H=3600000
// These are about Kraanivee; the other firms and how prices move: market.test.mjs. The price stands still without tick().
let P=0
const most=1000,priceCents=()=>P,accrual=(n,from,to)=>n*P/100*.004*Math.min(24*H,to-from)/H,affordable=(c,e,have)=>able(firms[0],c,e,most-have)
// What n shares cost and bring at the firm's price c, with the gap and the trade's own move (B2037).
const tradeCost=(c,n)=>cost(dealPrice(firms[0],'buy',c,n),n),tradeGain=(c,n)=>gain(dealPrice(firms[0],'sell',c,n),n)
const now=b=>P=b.market.price('KRAAN')
function investStore(money,t0=at27,rand){
  const b=store(money,{now:t0,...rand&&{rand}});P=b.market.price('KRAAN')
  return {...b,buyShare:(who,n,t,_,from)=>b.buyShare(who,'KRAAN',n,t,now(b),from),sellShare:(who,n,t)=>b.sellShare(who,'KRAAN',n,t,now(b))}
}
test('the dividend is 0.4% an hour and counts at most a day',()=>{
  const t=Date.UTC(2026,11,18),money=moneyStore(':memory:',{},true);money.open('cid','tab-cid-001',t);money.adjust('cid',20000,t)
  const b=investStore(money,t),due=k=>b.view('cid',t+k*H).share.dueCents
  b.buyShare('cid',1000,t)
  assert.ok(Math.abs(due(1)-1000*now(b)*.004)<2,String(due(1)));assert.equal(due(0),0)
  assert.ok(Math.abs(due(240)-due(24))<=1);assert.ok(due(24)>due(23))
})
test('the curve: buying raises the price, selling back never pays more than was paid in',()=>{
  const s=coin.premine,cost=buyCost(s,20000)
  assert.ok(coinPrice(s+20000)>coinPrice(s))
  assert.ok(sellPay(s+20000,20000,cost)<=cost)
  assert.ok(buyCost(s,coinsFor(s,100))<=100&&buyCost(s,coinsFor(s,100)+1)>100)
})
test('pump and dump: the creator takes the pool, the late buyer is left with little',()=>{
  const t0=Date.UTC(2026,11,18,10),money=moneyStore(':memory:',{},true)
  for(const who of ['ann','bob'])money.open(who,'tab-'+who+'-1',t0)
  money.adjust('ann',5000,t0);money.adjust('bob',5000,t0)
  const b=investStore(money,t0,()=>.5)
  assert.ok(b.make('ann','Ann','Tõuksimünt','TOUK',t0).text)
  assert.ok(b.make('bob','Bob','x','KRAAN',t0).error)
  assert.ok(b.pump('ann',100,t0).text)
  for(let i=1;i<=20;i++)b.tick(t0+i*30000)
  const bobBuy=b.buyCoin('bob','TOUK',1000,t0+11*60000)
  assert.ok(bobBuy.text,bobBuy.error)
  const annBefore=money.state('ann',t0).cash
  const dump=b.sellCoin('ann','TOUK',coin.premine,t0+12*60000)
  assert.ok(dump.dump&&dump.dump.pay>1000,JSON.stringify(dump))
  assert.ok(money.state('ann',t0).cash-annBefore>1000)
  const bobHas=b.view('bob',t0).hold.TOUK
  const bobBack=b.sellCoin('bob','TOUK',bobHas,t0+13*60000)
  assert.ok(+bobBack.text.match(/€(\d+)/)[1]<200,bobBack.text)
  assert.equal(b.view('ann',t0).coins[0].dumped,true)
})
test('share trades go through the purse and the dividend is paid on claim',()=>{
  const t0=Date.UTC(2026,11,18,10),money=moneyStore(':memory:',{},true)
  money.open('cid','tab-cid-001',t0)
  const b=investStore(money,t0)
  const cash=money.state('cid',t0).cash
  assert.ok(b.buyShare('cid',10,t0).text)
  assert.ok(money.state('cid',t0).cash<cash)
  assert.ok(b.buyShare('cid',100000,t0).error)
  const r=b.claim('cid',t0+5*H)
  assert.ok(r.paid>0,JSON.stringify(r))
  assert.equal(b.view('cid',t0+5*H).share.qty,10)
  assert.equal(b.view('cid',t0+5*H).share.id,'KRAAN')
})
// B2029: the fee is 0.5% or €1, whichever is larger; what is shown is what moves.
test('the fee is the larger of 0.5% and €1, for one share and for a hundred, bought and sold',()=>{
  assert.deepEqual(trade(1290,1),{value:1290,fee:100,cost:14,gain:11}) // 13.90 up, 11.90 down
  assert.deepEqual(trade(1290,10),{value:12900,fee:100,cost:130,gain:128})
  assert.deepEqual(trade(1290,100),{value:129000,fee:645,cost:1297,gain:1283}) // 1296.45 up, 1283.55 down
  assert.deepEqual(trade(1000,20),{value:20000,fee:100,cost:201,gain:199}) // both the same: €1, not €2
  assert.equal(tradeCost(1290,0),0);assert.equal(tradeGain(1290,0),0)
})
test('selling back at once never gives more than was paid, whole or in small parts',()=>{
  for(let c=700;c<=1700;c+=7)for(const n of [1,2,3,7,15,16,99,100,999,1000]){
    const {cost,gain}=trade(c,n)
    assert.ok(gain<cost,c+' '+n)
    for(const k of [1,2,7,50]){
      const parts=Array(Math.floor(n/k)).fill(k);if(n%k)parts.push(n%k)
      const sum=f=>parts.reduce((s,q)=>s+f(c,q),0)
      assert.ok(sum(tradeGain)<=gain,'sold in parts');assert.ok(sum(tradeCost)>=cost,'bought in parts')
    }
  }
})
test('the purse moves by the total shown with the price, and another price is refused with nothing moved',()=>{
  const t0=Date.UTC(2026,11,18,10),money=moneyStore(':memory:',{},true)
  money.open('cid','tab-cid-001',t0);money.adjust('cid',5000,t0)
  const b=store(money,{now:t0}),cash=()=>money.state('cid',t0).cash,c=b.market.price('KRAAN')
  for(const n of [1,100]){
    const shown=trade(dealPrice(firms[0],'buy',c,n),n),was=cash()
    const r=b.buyShare('cid','KRAAN',n,t0,c)
    assert.equal(was-cash(),shown.cost);assert.match(r.text,new RegExp('€'+shown.cost+' '))
    const c2=b.market.price('KRAAN'),had=cash(),s=b.sellShare('cid','KRAAN',n,t0,c2),{gain}=trade(dealPrice(firms[0],'sell',c2,n),n)
    assert.equal(cash()-had,gain);assert.match(s.text,new RegExp('€'+gain+' '));assert.equal(b.market.price('KRAAN'),c)
    assert.ok(cash()<was)
  }
  const was=cash()
  for(const other of [c-1,c+1,0,NaN,String(c),null])assert.match(b.buyShare('cid','KRAAN',1,t0,other).error,/^Hind on vahepeal muutunud/)
  // A page from before B2035 sends no price: it is told to load again.
  assert.match(b.buyShare('cid','KRAAN',1,t0,undefined).error,/^Laadi leht uuesti/);assert.match(b.sellShare('cid','KRAAN',1,t0).error,/^Laadi leht uuesti/)
  assert.equal(cash(),was);assert.equal(b.view('cid',t0).share.qty,0)
})
// B2030: a trade pays the dividend first; what it cannot pay (the cents, a full hourly cap) is kept, not lost.
test('a trade keeps the dividend it cannot pay yet and says what it paid',()=>{
  const t0=Date.UTC(2026,11,18,10),money=moneyStore(':memory:',{},true)
  money.open('cid','tab-cid-001',t0)
  const b=investStore(money,t0)
  assert.ok(money.adjust('cid',3000,t0))
  b.buyShare('cid',10,t0)
  // 10 shares earn well under €1 in ten minutes: many small trades must not throw the cents away.
  let t=t0,paid=0
  for(let i=0;i<30;i++){t+=10*60000;const r=b.buyShare('cid',1,t);assert.ok(r.text);paid+=+(r.text.match(/dividend €(\d+)/)?.[1]||0)}
  // The same holdings without the trades: 10 shares from t0, one more every ten minutes.
  let ref=0
  for(let i=0;i<30;i++)ref+=accrual(10+i,t0+i*10*60000,t0+(i+1)*10*60000)
  assert.ok(ref>5,String(ref))
  const left=b.view('cid',t).share.due
  assert.ok(paid>=5,'the cents added up to euros: '+paid)
  assert.ok(Math.abs(paid+left-Math.floor(ref))<=1,paid+'+'+left+' vs '+ref)
})
test('a trade with the hourly cap full keeps the whole dividend for later',()=>{
  const t0=Date.UTC(2026,11,18,10),money=moneyStore(':memory:',{},true)
  money.open('cid','tab-cid-001',t0)
  const b=investStore(money,t0)
  assert.ok(money.adjust('cid',3000,t0))
  assert.ok(b.buyShare('cid',200,t0).text)
  const t1=t0+10*H,due=b.view('cid',t1).share.due
  assert.ok(due>1,String(due))
  const earn=money.earn
  money.earn=()=>null // the cap is full
  const r=b.sellShare('cid',50,t1)
  assert.match(r.text,/dividend ootab/)
  assert.ok(b.claim('cid',t1).error)
  assert.ok(b.view('cid',t1).share.due>=due-1,'kept: '+b.view('cid',t1).share.due)
  money.earn=earn
  const c=b.claim('cid',t1+1000)
  assert.ok(c.paid>=due-1,JSON.stringify(c.paid))
  assert.equal(b.view('cid',t1+1000).share.due,0)
})
test('selling every share still pays the dividend that waited',()=>{
  const t0=Date.UTC(2026,11,18,10),money=moneyStore(':memory:',{},true)
  money.open('cid','tab-cid-001',t0)
  const b=investStore(money,t0)
  assert.ok(money.adjust('cid',3000,t0))
  assert.ok(b.buyShare('cid',200,t0).text)
  const earn=money.earn;money.earn=()=>null
  b.sellShare('cid',200,t0+5*H)
  money.earn=earn
  const v=b.view('cid',t0+5*H)
  assert.equal(v.share.qty,0)
  assert.ok(v.share.due>0)
  assert.ok(b.claim('cid',t0+5*H).paid>0)
})
test('a buy refused for lack of money loses neither shares nor dividend',()=>{
  const t0=Date.UTC(2026,11,18,10),money=moneyStore(':memory:',{},true)
  money.open('cid','tab-cid-001',t0)
  const b=investStore(money,t0)
  assert.ok(b.buyShare('cid',15,t0).text)
  const t1=t0+3*H,before=b.view('cid',t1).share,cash=money.state('cid',t1).cash
  assert.ok(b.buyShare('cid',900,t1).error)
  const after=b.view('cid',t1).share
  assert.equal(after.qty,15)
  assert.equal(money.state('cid',t1).cash+after.due,cash+before.due)
})
// B2027: paid from the account or the pocket; every sale and dividend goes to the account of who has one.
const at27=Date.UTC(2026,11,18,10,20)
function client({cash=0,balance=0,bank='kalev',env={},free=true}={}){
  const money=moneyStore(':memory:',env,free);money.open('me','tab-me-0001',at27)
  const b=investStore(money,at27),add=(who,cash,balance,bank)=>{
    money.open(who,'tab-'+who+'-0001',at27);money.adjust(who,-money.state(who,at27).cash+cash,at27)
    if(bank){money.bank(who,'tab-'+who+'-0001',1,{choose:bank},at27);money.adjust(who,balance,at27,'bank')}
  }
  add('me',cash,balance,bank)
  const now=(t=at27,who='me')=>{const s=money.state(who,t);return [s.cash,s.bank.balance]}
  const held=()=>money.db.prepare('SELECT * FROM invest_hold ORDER BY who,asset').all().map(r=>({...r}))
  return {money,b,now,add,held}
}
test('with no cash the account buys, and the sale comes back to the account',()=>{
  const {b,now,money}=client({balance:500}),c=priceCents(at27)
  const r=b.buyShare('me',10,at27,at27,'bank');assert.match(r.text,/pangakontolt/)
  assert.deepEqual(now(),[0,500-tradeCost(c,10)])
  const s=b.sellShare('me',10,at27,at27);assert.match(s.text,/pangakontole/)
  assert.deepEqual(now(),[0,500-tradeCost(c,10)+tradeGain(c,10)])
  assert.deepEqual(money.state('me',at27).bank.log.slice(-2).map(e=>[e.k,e.n]),[['bourse',-tradeCost(c,10)],['bourse',tradeGain(c,10)]])
})
test('cash buys leave the account alone, and what they bring goes to the account',()=>{
  const {b,now}=client({cash:500,balance:70}),c=priceCents(at27)
  b.buyShare('me',10,at27,at27,'cash');assert.deepEqual(now(),[500-tradeCost(c,10),70])
  b.sellShare('me',4,at27,at27);assert.deepEqual(now(),[500-tradeCost(c,10),70+tradeGain(c,4)])
})
test('the dividend goes to the account under the hourly limit, and what waits is not lost',()=>{
  const a=client({cash:20000,env:{MONEY_EARN_BURST:'0',MONEY_EARN_PER_HOUR:'0'},free:false})
  a.b.buyShare('me',500,at27,at27,'cash')
  const t=at27+5*H,due=a.b.view('me',t).share.due,was=a.now(t)
  assert.ok(due>50);assert.ok(a.b.claim('me',t).error)
  const s=a.b.sellShare('me',500,t);assert.match(s.text,/ootab/)
  assert.deepEqual(a.now(t),[was[0],tradeGain(priceCents(t),500)]);assert.equal(a.b.view('me',t).share.due,due)
  const c=client({cash:20000});c.b.buyShare('me',500,at27,at27,'cash');const w=c.now(t),r=c.b.claim('me',t)
  assert.equal(r.paid,due);assert.match(r.text,/pangakontole/);assert.deepEqual(c.now(t),[w[0],due])
  assert.equal(c.money.state('me',t).bank.log.at(-1).k,'dividend')
  assert.ok(c.money.log('me').some(e=>e.why==='dividend'&&e.d===due&&e.ok))
})
test('without an account: cash in and out, the account cannot pay, and later sales go to the new account',()=>{
  const {b,now,money}=client({cash:1000,bank:''}),c=priceCents(at27)
  assert.match(b.buyShare('me',10,at27,at27,'bank').error,/pole pangakontot/);assert.deepEqual(now(),[1000,0])
  b.buyShare('me',10,at27,at27,'cash');assert.match(b.sellShare('me',5,at27,at27).text,/rahakotti/)
  const cash=1000-tradeCost(c,10)+tradeGain(c,5);assert.deepEqual(now(),[cash,0])
  assert.match(b.claim('me',at27+6*H).text,/rahakotti/);const [k]=now(at27+6*H)
  money.bank('me','tab-me-0001',1,{choose:'veski'},at27+6*H)
  assert.match(b.sellShare('me',5,at27+6*H).text,/pangakontole/);assert.equal(now(at27+6*H)[0],k)
})
test('too little in the chosen place: a clear word and nothing moves, the dividend neither',()=>{
  const {b,now,held,money}=client({cash:3000,balance:5})
  b.buyShare('me',200,at27,at27,'cash');b.make('me','Me','Minu münt','MINU',at27,'cash')
  const t=at27+3*H,was=now(t),had=held()
  for(const r of [b.buyShare('me',700,t,t,'bank'),b.buyShare('me',700,t,t,'cash'),b.buyCoin('me','MINU',500,t,'bank'),b.buyCoin('me','MINU',5000,t,'cash'),b.pump('me',100,t,'bank'),
    b.buyShare('me',1,t,t,'pocket'),b.buyShare('me',1,t,t,null),b.sellShare('me',201,t)])assert.ok(r.error,JSON.stringify(r))
  assert.match(b.buyShare('me',700,t,t,'bank').error,/^Pangakontol on €5 · vaja €\d+$/)
  assert.deepEqual(now(t),was);assert.deepEqual(held(),had);assert.equal(money.state('me',t).bank.log.filter(e=>e.k==='bourse').length,1)
})
test('coins, a new coin and its adverts are paid from either place and sold to the account',()=>{
  const {b,now,add}=client({balance:1000});add('ann',900,0,'toomas')
  assert.ok(b.make('me','Me','Minu münt','MINU',at27,'bank').text);assert.deepEqual(now(),[0,800])
  assert.ok(b.pump('me',100,at27,'bank').text);assert.deepEqual(now(),[0,700])
  assert.match(b.buyCoin('ann','MINU',600,at27,'cash').text,/sularahas/);const [left]=now(at27,'ann');assert.equal(left,300)
  const half=b.view('ann',at27).hold.MINU>>1;assert.match(b.sellCoin('ann','MINU',half,at27).text,/pangakontole/)
  assert.equal(now(at27,'ann')[0],300);assert.ok(now(at27,'ann')[1]>200)
  const d=b.sellCoin('me','MINU',coin.premine,at27);assert.deepEqual(now(),[0,700+d.dump.pay])
})
test('whatever one player with an account trades, the cash never grows and the whole never either',()=>{
  const {b,now}=client({cash:3000,balance:3000});b.make('me','Me','Minu münt','MINU',at27,'bank')
  let seed=7;const rnd=n=>(seed=seed*48271%2147483647)%n
  let [cash,bank]=now(),whole=cash+bank
  for(let i=0;i<600;i++){
    const from=rnd(2)?'bank':'cash',k=rnd(5)
    if(k===0)b.buyShare('me',1+rnd(60),at27,at27,from)
    else if(k===1)b.sellShare('me',1+rnd(60),at27,at27)
    else if(k===2)b.buyCoin('me','MINU',1+rnd(300),at27,from)
    else if(k===3)b.sellCoin('me','MINU',1+rnd(9000),at27)
    else b.claim('me',at27)
    const [c]=now();assert.ok(c<=cash,'step '+i);cash=c
  }
  for(let n;(n=b.view('me',at27).share.qty);)b.sellShare('me',n,at27,at27)
  while(b.view('me',at27).hold.MINU>0)b.sellCoin('me','MINU',Math.min(40000,b.view('me',at27).hold.MINU),at27)
  const end=now();assert.ok(end[0]<=cash);assert.ok(end[0]+end[1]<=whole,end+' of '+whole)
})
test('moving the account to another bank keeps it an account; it cannot be closed',()=>{
  const {b,money,now}=client({balance:2000});b.buyShare('me',50,at27,at27,'bank')
  assert.ok(!money.bank('me','tab-me-0001',2,{choose:''},at27).result.ok)
  assert.ok(money.bank('me','tab-me-0001',3,{choose:'veski'},at27).result.ok)
  assert.match(b.sellShare('me',50,at27,at27).text,/pangakontole/);assert.equal(now()[0],0)
})
test('a page from before the choice pays in cash as it shows, and is told where a sale went',()=>{
  const {b,now}=client({cash:500,balance:500}),c=priceCents(at27)
  assert.match(b.buyShare('me',10,at27).text,/sularahas/);assert.deepEqual(now(),[500-tradeCost(c,10),500])
  assert.match(b.sellShare('me',10,at27).text,/pangakontole/);assert.ok(b.make('me','Me','Minu münt','MINU',at27).text);assert.ok(b.pump('me',20,at27).text)
  assert.equal(now()[1],500+tradeGain(c,10))
})
test('a trade that breaks off half way takes back the euros and the dividend',()=>{
  const {b,money,now,held}=client({cash:9000,balance:9000});b.buyShare('me',300,at27,at27,'cash');b.make('me','Me','Minu münt','MINU',at27,'cash')
  const t=at27+5*H,was=now(t),had=held()
  money.db.exec("CREATE TRIGGER broken BEFORE UPDATE ON invest_hold BEGIN SELECT RAISE(ABORT,'disk'); END")
  for(const f of [()=>b.buyShare('me',9,t,t,'bank'),()=>b.sellShare('me',9,t),()=>b.claim('me',t),()=>b.buyCoin('me','MINU',50,t,'bank'),()=>b.sellCoin('me','MINU',50,t)])assert.throws(f)
  assert.deepEqual(now(t),was);assert.deepEqual(held(),had)
})
test('a running loan and the deposits are left alone',()=>{
  const {b,money}=client({cash:500,balance:900})
  money.bank('me','tab-me-0001',2,{term:{n:100,hours:6}},at27);money.bank('me','tab-me-0001',3,{borrow:200},at27)
  const s=money.state('me',at27).bank;b.buyShare('me',20,at27,at27,'bank');b.sellShare('me',20,at27,at27)
  const e=money.state('me',at27).bank;assert.deepEqual(e.loan,s.loan);assert.deepEqual(e.terms,s.terms);assert.equal(e.loan.owed,200)
})
// B2028: what the app shows of the limits comes from here.
test('the most shares one can pay for is what the server lets through, and one more is not',()=>{
  for(const c of [864,1290,1555])for(const e of [0,9,14,100,1999,20000])for(const have of [0,400,1000]){
    const n=affordable(c,e,have);assert.ok(n>=0&&have+n<=most);assert.ok(n===0||tradeCost(c,n)<=e)
    if(have+n<most)assert.ok(tradeCost(c,n+1)>e,[c,e,have,n].join())
  }
})
test('the view tells how much of the hourly limit is used, and a dividend over it is paid in part',()=>{
  const {b,money}=client({cash:20000,env:{MONEY_EARN_BURST:'50',MONEY_EARN_PER_HOUR:'50'},free:false})
  assert.deepEqual(b.view('me',at27).earn,{of:50,left:50,hour:50,each:2000})
  b.buyShare('me',500,at27,at27,'cash')
  const t=at27+5*H,due=b.view('me',t).share.due;assert.ok(due>100)
  assert.ok(money.earn('me',20,t,'race'));assert.equal(b.view('me',t).earn.left,30)
  const r=b.claim('me',t);assert.equal(r.paid,30);assert.match(r.text,new RegExp('^💧 Dividend €30 pangakontole · €'+(due-30)+' ootab'))
  assert.equal(b.view('me',t).share.due,due-30);assert.equal(b.view('me',t).earn.left,0);assert.ok(b.claim('me',t).error)
})
test('a coin one holds stays on the list when thirty newer ones came',()=>{
  const {b,add}=client({cash:900});add('ann',900,0,'')
  b.make('ann','Ann','Vana münt','VANA',at27,'cash');assert.ok(b.buyCoin('me','VANA',50,at27,'cash').text)
  for(let i=0;i<newest;i++){const w='p'+i;add(w,300,0,'');assert.ok(b.make(w,w,'Uus münt','UU'+'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i%26]+'AB'[i/26|0],at27+1+i,'cash').text)}
  assert.ok(b.view('me',at27).coins.some(c=>c.sym==='VANA'));assert.equal(b.view('p0',at27).coins.length,newest)
})
test('selling half of the premine at once is a dump, one coin less is not',()=>{
  const {b}=client({cash:900});b.make('me','Me','Minu münt','MINU',at27,'cash')
  assert.equal(b.sellCoin('me','MINU',dumpAt-1,at27).dump,null);assert.equal(b.view('me',at27).own,'MINU')
  assert.ok(b.sellCoin('me','MINU',dumpAt,at27).dump);assert.ok(b.view('me',at27).coins[0].dumped);assert.ok(b.buyCoin('me','MINU',50,at27,'cash').error)
})
