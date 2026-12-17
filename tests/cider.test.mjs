import test from 'node:test'
import assert from 'node:assert/strict'
import {apples,pay,brew,rest,fresh,revive,stepOf,text,where,left,begin,ferment,bottle,handOver,quit} from '../public/cider-rules.js'
import {minute} from '../public/garden-rules.js'
import {ingredients} from '../public/bake-rules.js'

const M=n=>n*minute
test('the mission goes apples → kitchen → brewing → bottle → deliver and pays once',()=>{
  const s=fresh(),stats={money:0}
  assert.equal(stepOf(s,0,0),'idle')
  assert.ok(begin(s,0));assert.ok(!begin(s,0),'no second start')
  assert.equal(stepOf(s,apples-1,0),'apples')
  assert.match(text(s,apples-1,0),/1\/4.*5\/6/)
  assert.equal(ferment(s,apples-1,0),0,'not enough apples')
  assert.equal(stepOf(s,apples,0),'kitchen')
  assert.equal(ferment(s,apples,0),apples)
  assert.equal(ferment(s,apples,0),0,'apples are taken once')
  assert.equal(stepOf(s,0,M(brew)-1),'brewing')
  assert.equal(left(s,M(brew-30)),30)
  assert.ok(!bottle(s,M(10)),'not before it is ready')
  assert.equal(stepOf(s,0,M(brew)),'bottle')
  assert.equal(handOver(s,stats,M(brew)),0,'no bottle yet')
  assert.ok(bottle(s,M(brew)));assert.ok(!bottle(s,M(brew)))
  assert.equal(stepOf(s,0,M(brew)),'deliver');assert.equal(where.deliver,'office')
  assert.equal(handOver(s,stats,M(brew)),pay);assert.equal(handOver(s,stats,M(brew)),0)
  assert.equal(stats.money,pay);assert.equal(s.done,1)
  assert.equal(stepOf(s,0,M(brew+rest)-1),'wait');assert.ok(!begin(s,M(brew)))
  assert.equal(stepOf(s,0,M(brew+rest)),'idle');assert.ok(begin(s,M(brew+rest)),'repeatable')
})
test('revive keeps progress across a reload, drops junk and caps far-off times',()=>{
  const s=fresh();begin(s,0);ferment(s,apples,0)
  const back=revive(JSON.parse(JSON.stringify(s)),M(5))
  assert.deepEqual(back,s)
  assert.equal(stepOf(revive(s,M(brew*50)),0,M(brew*50)),'bottle','ferments while offline')
  const odd=revive({on:true,jug:{done:1e15},next:1e15,done:-3,bottle:'x'},0)
  assert.equal(odd.jug.done,M(brew));assert.equal(odd.next,M(rest));assert.equal(odd.done,0);assert.equal(odd.bottle,false)
  assert.deepEqual(revive(null,0),fresh());assert.deepEqual(revive({jug:{done:5}},0),fresh(),'no jug without a mission')
  quit(s);assert.equal(stepOf(s,apples,0),'idle')
})
test('apples are a pantry ingredient the garden grows',()=>{assert.ok(ingredients.õunad)})
