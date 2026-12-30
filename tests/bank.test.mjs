import test from 'node:test'
import assert from 'node:assert/strict'
import {banks,fresh,revive,deposit,withdraw,choose,accrue,withdrawable,wealthOf,validWealth,ranking,before} from '../public/bank-rules.js'
import {wealthBoard} from '../server/state.mjs'

const open=(id,balance=0)=>Object.assign(fresh(),{bank:id,balance})
test('fees match the terms and come out of the deposit or on top of the withdrawal',()=>{
  const a=open('veski'),s={money:1000}
  assert.equal(deposit(a,s,500).fee,10)
  assert.deepEqual([s.money,a.balance],[500,490])
  const r=withdraw(a,s,100)
  assert.equal(r.fee,1);assert.deepEqual([s.money,a.balance],[600,389])
  assert.equal(withdraw(a,s,1001).ok,false) // over the 1000 limit
  const k=open('kalev',100),t={money:0}
  assert.equal(withdraw(k,t,96).ok,false) // 96 + €5 fee > 100
  assert.equal(withdrawable(k),95)
  assert.equal(withdraw(k,t,95).ok,true);assert.equal(k.balance,0)
})
test('bad amounts change nothing, and no bank means no account',()=>{
  const a=open('toomas',50),s={money:20}
  for(const n of [0,-5,1.5,NaN,'10',21])assert.equal(deposit(a,s,n).ok,false)
  assert.equal(withdraw(a,s,51).ok,false)
  assert.deepEqual([s.money,a.balance],[20,50])
  assert.equal(deposit(fresh(),s,10).ok,false)
  assert.equal(deposit(open('toomas'),{money:1},1).ok,false) // €1 does not cover the 1% fee
})
test('no sequence of deposits, withdrawals and moves ever raises cash + account',()=>{
  let seed=7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647
  for(let run=0;run<200;run++){
    const a=open(banks[run%3].id),s={money:Math.floor(r()*5000)}
    let total=s.money
    for(let i=0;i<40;i++){
      const n=Math.floor(r()*3000)-50,k=r()
      if(k<.45)deposit(a,s,n);else if(k<.9)withdraw(a,s,n);else choose(a,banks[Math.floor(r()*3)].id)
      assert.ok(s.money>=0&&a.balance>=0&&Number.isInteger(s.money)&&Number.isInteger(a.balance))
      assert.ok(s.money+a.balance<=total);total=s.money+a.balance
    }
  }
})
test('moving to another bank costs a share kept by the old bank, the first choice is free',()=>{
  const a=fresh()
  assert.equal(choose(a,'kalev').fee,0)
  a.balance=1000
  assert.equal(choose(a,'veski').fee,30)
  assert.deepEqual([a.bank,a.balance],['veski',970])
  assert.equal(choose(a,'veski').ok,false)
  assert.equal(choose(a,'nope').ok,false)
})
test('interest is per real hour on the first euros, carries fractions and stops after a day',()=>{
  const old={from:1e15},a=Object.assign(open('veski',100),old);a.at=1 // the terms from before B2247; the new ones: bank-interest.test.mjs
  assert.equal(accrue(a,1+1800e3),1) // 2%/h of 100 for half an hour
  assert.equal(accrue(a,1+3600e3),1)
  assert.equal(a.balance,102)
  const rich=Object.assign(open('kalev',1e6),old);rich.at=1
  assert.equal(accrue(rich,1+3600e3),before.cap*.005)
  const away=Object.assign(open('kalev',1000),old);away.at=1
  assert.equal(accrue(away,1+100*3600e3),120) // 24 h at .5%
})
test('saved accounts and reports outside the ranges are dropped',()=>{
  assert.deepEqual(revive({bank:'x',balance:-1}),fresh())
  assert.equal(revive({bank:'kalev',balance:5,cheat:true}).cheat,true)
  assert.equal(validWealth({cash:1e10,bank:0}),undefined)
  assert.equal(validWealth({cash:5,bank:1.5}),undefined)
  assert.deepEqual(validWealth({cash:5,bank:6,at:'kalev',cheat:1}),{cash:5,bank:6,at:'kalev',cheat:false})
})
test('money from a cheat marks the account until it is emptied',()=>{
  const a=open('toomas'),s={money:100000}
  deposit(a,s,1000,true)
  assert.equal(wealthOf(a,s,false).cheat,true)
  withdraw(a,s,a.balance)
  assert.equal(wealthOf(a,s,false).cheat,false)
  assert.equal(wealthOf(a,s,true).cheat,true)
})
test('the board ranks by cash + account, keeps one row per identity and forgets after an hour',()=>{
  const b=wealthBoard(3600e3,3)
  b.report('id:a','A',{cash:10,bank:100},0);b.report('id:b','B',{cash:500,bank:0,cheat:true},0);b.report('id:c','C',{cash:110,bank:0},0)
  assert.equal(b.report('id:d','D',{cash:-1,bank:0},0),false)
  assert.equal(b.report('','D',{cash:1,bank:0},0),false) // no identity, no row
  b.report('id:a','A',{cash:10,bank:200},1)
  assert.deepEqual(b.top(2,new Set(['id:a']),10,'id:a').map(r=>[r.name,r.cash+r.bank,r.cheat,r.online,!!r.me]),[['B',500,true,false,false],['A',210,false,true,true],['C',110,false,false,false]])
  assert.equal(b.leader(2),'id:b')
  b.report('id:e','E',{cash:1,bank:0},3)
  assert.equal(b.top(3).length,3) // the oldest row made room
  assert.deepEqual(b.top(3600e3+2).map(r=>r.name),['E'])
  // B1622: two players called Mari are two rows; a rename moves the identity's row to the new name.
  const m=wealthBoard()
  m.report('id:1','Mari',{cash:5,bank:0},0);m.report('id:2','Mari',{cash:7,bank:0},0)
  assert.deepEqual(m.top(1,new Set(),10,'id:1').map(r=>[r.name,r.cash,!!r.me]),[['Mari',7,false],['Mari',5,true]])
  m.report('id:1','Kati',{cash:5,bank:0},2)
  assert.deepEqual(m.top(3).map(r=>r.name),['Mari','Kati'])
  assert.deepEqual(ranking([{name:'b',cash:1,bank:0},{name:'a',cash:0,bank:1}]).map(r=>r.name),['a','b'])
})
