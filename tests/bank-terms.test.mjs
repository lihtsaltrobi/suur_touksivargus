// B1592: term deposits and the statement of the bank account.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,revive,lock,collect,unlock,termPay,deposit,accrue,before,ended} from '../public/bank-rules.js'
import {moneyStore} from '../server/money.mjs'

const H=3600e3
test('a term locks euros and pays them back with interest at its end',()=>{
  const a={...fresh(),bank:'kalev',balance:1000,at:1,from:1e15},t0=Date.UTC(2026,11,18,12)
  assert.equal(lock(a,2000,6,t0).ok,false)
  assert.equal(lock(a,500,5,t0).ok,false)
  const r=lock(a,500,6,t0)
  assert.ok(r.ok,r.text);assert.equal(a.balance,500);assert.equal(a.terms.length,1)
  const pay=termPay(a.terms[0])
  assert.equal(pay,500+Math.floor(500*before.rate.kalev*2/100*6))
  assert.equal(collect(a,t0+H).ok,false)
  assert.ok(collect(a,t0+6*H).ok);assert.equal(a.balance,500+pay);assert.equal(a.terms.length,0)
  assert.deepEqual(a.log.map(e=>e.k),['term','back'])
})
test('breaking a term early gives back the euros only; at most three terms',()=>{
  const a={...fresh(),bank:'veski',balance:1000,at:1},t0=Date.UTC(2026,11,18,12)
  for(let i=0;i<3;i++)assert.ok(lock(a,100,1,t0).ok)
  assert.equal(lock(a,100,1,t0).ok,false)
  assert.ok(unlock(a,0,t0+10*60e3).ok);assert.equal(a.balance,800)
})
test('the statement keeps deposits and folds interest by the hour; revive keeps and checks it',()=>{
  const a={...fresh(),bank:'kalev',from:1e15},stats={money:500}
  deposit(a,stats,200)
  const t=Date.now();a.at=t;accrue(a,t+H);accrue(a,t+H+60e3)
  assert.equal(a.log.filter(e=>e.k==='interest').length,1)
  const b=revive(JSON.parse(JSON.stringify({...a,terms:[{n:5,rate:1,from:1,to:2},{n:-1}],log:[...a.log,{t:1,k:'hack',n:5}]})))
  assert.equal(b.terms.length,1);assert.equal(b.log.length,a.log.length)
})
test('the server runs the phone ops without a branch, cash still needs one',()=>{
  const m=moneyStore(':memory:',{},true),t0=Date.UTC(2026,11,18,12)
  m.open('ann','tab-ann-0001',t0)
  assert.ok(m.bank('ann','tab-ann-0001',1,{choose:'kalev'},t0).result.ok)
  assert.ok(m.bank('ann','tab-ann-0001',2,{deposit:200},t0).result.ok)
  const far=()=>false
  assert.equal(m.bank('ann','tab-ann-0001',3,{deposit:10},t0,far).result.ok,false)
  const r=m.bank('ann','tab-ann-0001',4,{term:{n:100,hours:1}},t0,far)
  assert.ok(r.result.ok,r.result.text);assert.equal(r.state.bank.terms.length,1)
  assert.ok(m.bank('ann','tab-ann-0001',5,{collect:true},t0+H+1,far).result.ok)
})
test('an ended term comes to the account by itself, once, and the statement says when',()=>{
  const m=moneyStore(':memory:',{},true),t0=Date.UTC(2026,11,27,12),far=()=>false
  m.open('rob','tab-rob-0001',t0)
  m.bank('rob','tab-rob-0001',1,{choose:'kalev'},t0);m.bank('rob','tab-rob-0001',2,{deposit:200},t0)
  const left=m.bank('rob','tab-rob-0001',3,{term:{n:100,hours:24}},t0,far).state.bank,pay=termPay(left.terms[0])
  const early=m.bank('rob','tab-rob-0001',4,{collect:true},t0+23*H,far).state.bank
  assert.equal(early.terms.length,1)
  const a=m.open('rob','tab-rob-0002',t0+30*H).bank??m.bank('rob','tab-rob-0002',1,{collect:true},t0+30*H,far).state.bank
  assert.equal(a.terms.length,0)
  const back=a.log.filter(e=>e.k==='back');assert.deepEqual(back,[{t:t0+24*H,k:'back',n:pay}])
  assert.ok(a.balance>=left.balance+pay)
  const again=m.bank('rob','tab-rob-0002',2,{collect:true},t0+31*H,far)
  assert.ok(again.result.ok);assert.equal(again.state.bank.log.filter(e=>e.k==='back').length,1)
  assert.deepEqual(ended(a,t0),{got:pay,last:t0+24*H});assert.equal(ended(a,t0+24*H).got,0)
})
