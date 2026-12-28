// B1569: the Börs: the share, its dividend, and a coin's pump and dump.
import test from 'node:test'
import assert from 'node:assert/strict'
import {priceCents,dividend,accrual,coin,buyCost,sellPay,coinsFor,coinPrice,share,trade,tradeCost,tradeGain,quoteFor,quoteAhead} from '../public/invest-rules.js'
import {investStore} from '../server/invest.mjs'
import {moneyStore} from '../server/money.mjs'

const H=3600000
test('the share price is the same for everyone at a time, moves smoothly and stays sane',()=>{
  const t=Date.UTC(2026,11,18,12)
  assert.equal(priceCents(t),priceCents(t))
  for(let i=0;i<500;i++){const c=priceCents(t+i*H/3);assert.ok(c>700&&c<1700,String(c));assert.ok(Math.abs(priceCents(t+i*H/3+60000)-c)<20)}
})
test('the dividend is 0.4% an hour and counts at most a day',()=>{
  const t=Date.UTC(2026,11,18),d=dividend(1000,t,t+H)
  assert.ok(Math.abs(d-1000*priceCents(t)/100*.004)<2,String(d))
  assert.equal(dividend(1000,t-10*24*H,t),dividend(1000,t-24*H,t))
  assert.equal(dividend(0,t,t+H),0)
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
  const b=investStore(':memory:',money,()=>.5)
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
  const b=investStore(':memory:',money)
  const cash=money.state('cid',t0).cash
  assert.ok(b.buyShare('cid',10,t0).text)
  assert.ok(money.state('cid',t0).cash<cash)
  assert.ok(b.buyShare('cid',100000,t0).error)
  const r=b.claim('cid',t0+5*H)
  assert.ok(r.paid>0,JSON.stringify(r))
  assert.equal(b.view('cid',t0+5*H).share.qty,10)
  assert.equal(b.view('cid',t0+5*H).share.id,share.id)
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
test('no choice of a moment within the time a price holds makes a round trip pay',()=>{
  const t0=Date.UTC(2026,11,18)
  for(let t=t0;t<t0+6*24*H;t+=17*60000){
    const c=[];for(let k=-quoteFor;k<=quoteAhead;k+=3000)c.push(priceCents(t+k))
    for(const n of [1,100,1000])assert.ok(tradeGain(Math.max(...c),n)<tradeCost(Math.min(...c),n))
  }
})
test('the purse moves by the total shown with the price, and an old price is refused with nothing moved',()=>{
  const t0=Date.UTC(2026,11,18,10),money=moneyStore(':memory:',{},true)
  money.open('cid','tab-cid-001',t0);money.adjust('cid',5000,t0)
  const b=investStore(':memory:',money),cash=()=>money.state('cid',t0).cash
  for(const n of [1,100]){
    const at=t0-20000,shown=trade(priceCents(at),n),was=cash()
    const r=b.buyShare('cid',n,t0,at)
    assert.equal(was-cash(),shown.cost);assert.match(r.text,new RegExp('€'+shown.cost+' '))
    const had=cash(),s=b.sellShare('cid',n,t0,at)
    assert.equal(cash()-had,shown.gain);assert.match(s.text,new RegExp('€'+shown.gain+' '))
    assert.ok(cash()<was)
  }
  const was=cash()
  for(const at of [t0-quoteFor-1,t0+quoteAhead+1,NaN,'1',null])assert.ok(b.buyShare('cid',1,t0,at).error)
  assert.equal(cash(),was);assert.equal(b.view('cid',t0).share.qty,0)
  assert.ok(b.buyShare('cid',1,t0).text,'a page from before sends no moment')
})
// B2030: a trade pays the dividend first; what it cannot pay (the cents, a full hourly cap) is kept, not lost.
test('a trade keeps the dividend it cannot pay yet and says what it paid',()=>{
  const t0=Date.UTC(2026,11,18,10),money=moneyStore(':memory:',{},true)
  money.open('cid','tab-cid-001',t0)
  const b=investStore(':memory:',money)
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
  const b=investStore(':memory:',money)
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
  const b=investStore(':memory:',money)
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
  const b=investStore(':memory:',money)
  assert.ok(b.buyShare('cid',15,t0).text)
  const t1=t0+3*H,before=b.view('cid',t1).share,cash=money.state('cid',t1).cash
  assert.ok(b.buyShare('cid',900,t1).error)
  const after=b.view('cid',t1).share
  assert.equal(after.qty,15)
  assert.equal(money.state('cid',t1).cash+after.due,cash+before.due)
})
