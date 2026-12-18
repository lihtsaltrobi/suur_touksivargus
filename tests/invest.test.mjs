// B1569: the Börs: the share, its dividend, and a coin's pump and dump.
import test from 'node:test'
import assert from 'node:assert/strict'
import {priceCents,dividend,coin,buyCost,sellPay,coinsFor,coinPrice,share} from '../public/invest-rules.js'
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
