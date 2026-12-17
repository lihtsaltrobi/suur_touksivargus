import test from 'node:test'
import assert from 'node:assert/strict'
import {open,square,goods,stalls,reach,nearest,fine,buy,take,settle,mostDebt} from '../public/market-rules.js'
import {snapshot,validate} from '../public/resume.js'

test('the market is open from 20 November to 7 January by Estonian time',()=>{
  for(const [date,yes] of [['2026-11-19T21:59Z',false],['2026-11-19T22:00Z',true],['2026-12-17T10:00Z',true],['2027-01-07T21:59Z',true],['2027-01-07T22:00Z',false],['2026-07-01T10:00Z',false],['2026-10-25T10:00Z',false]])
    assert.equal(open(Date.parse(date)),yes,date)
})
test('every stall has its own customer spot on the inside of the ring',()=>{
  for(const s of stalls){
    assert.equal(nearest(s.front),s)
    assert.ok(Math.hypot(s.front.x-square.x,s.front.z-square.z)<square.r)
    for(const o of stalls)if(o!==s)assert.ok(Math.hypot(o.front.x-s.front.x,o.front.z-s.front.z)>2*reach)
    // The counter side (-z of the stall) points at the tree.
    assert.ok(Math.hypot(s.x-Math.sin(s.a)-square.x,s.z-Math.cos(s.a)-square.z)<square.r)
  }
  assert.equal(nearest(square),undefined)
})
test('buying costs the price and restores health up to 100',()=>{
  // B1008: a mug of glögi costs what it does on the real square, about €6 to €8.
  assert.equal(goods[0].price,7)
  const stats={money:20,health:70}
  assert.ok(buy(stats,goods[0]).ok);assert.deepEqual(stats,{money:13,health:90})
  assert.ok(buy(stats,goods[0]).ok);assert.deepEqual(stats,{money:6,health:100})
  assert.equal(buy(stats,goods[0]).ok,false);assert.deepEqual(stats,{money:6,health:100})
})
test('unpaid goods cost twice the price, and until then nobody sells or is robbed again',()=>{
  const stats={money:40,health:50}
  assert.ok(take(stats,goods[2]).ok);assert.deepEqual(stats,{money:40,health:80,debt:fine(goods[2])})
  for(const deal of [buy,take])assert.equal(deal(stats,goods[0]).ok,false)
  assert.deepEqual(stats,{money:40,health:80,debt:28})
  assert.ok(settle(stats).ok);assert.deepEqual(stats,{money:12,health:80,debt:0})
  assert.equal(settle(stats).ok,false);assert.ok(buy(stats,goods[0]).ok)
  const poor={money:1,health:50,debt:6};assert.equal(settle(poor).ok,false);assert.deepEqual(poor,{money:1,health:50,debt:6})
})
test('reloading the page does not clear the debt, and a broken saved debt is ignored',()=>{
  const saved=debt=>validate(snapshot({p:{x:0,y:0,z:0,a:0},stats:{health:100,money:5,ammo:1,owned:[0],rounds:[0],grenades:0,debt},w:{}})).debt
  assert.equal(saved(8),8);assert.equal(saved(undefined),0)
  for(const bad of [-1,1.5,'8',mostDebt+1,NaN])assert.equal(saved(bad),0,String(bad))
})
