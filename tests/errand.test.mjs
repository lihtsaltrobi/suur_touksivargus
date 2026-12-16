import test from 'node:test'
import assert from 'node:assert/strict'
import {goods,errands,fruitDay,errandFor,wednesday,begin,pick,pay,deliver,missing,total,cost,listText,most,shelves,spotAt,tillSpot,till,shop} from '../public/errand-rules.js'

const wed=Date.parse('2026-12-16T12:00Z'),thu=Date.parse('2026-12-17T12:00Z')
test('Wednesday in Estonia brings the fruit round, other days do not',()=>{
  assert.ok(wednesday(wed)&&!wednesday(thu)&&!wednesday(Date.parse('2026-12-16T22:30Z'))&&wednesday(Date.parse('2026-12-15T22:30Z')))
  assert.equal(errandFor(0,wed),fruitDay);assert.equal(errandFor(1,wed),errands[1]);assert.equal(errandFor(2,wed),fruitDay)
  for(let n=0;n<6;n++)assert.equal(errandFor(n,thu),errands[n%3])
  for(const e of [fruitDay,...errands])for(const k of Object.keys(e.list))assert.ok(goods[k])
})
test('the list shows what is still missing, counting the bag and the basket',()=>{
  assert.deepEqual(missing({milk:3,bread:1},{milk:1},{milk:1,cheese:4}),{milk:1,bread:1})
  assert.deepEqual(missing({milk:1},{milk:2}),{});assert.equal(listText({milk:2,coffee:1}),'2 × piim, 1 × kohv')
})
test('goods count only once paid for and handed over, and the office pays once',()=>{
  const e=begin(1,thu),stats={money:20}
  assert.deepEqual(['bread','milk','grapes'].map(k=>pick(e,k)),[2,1,1])
  assert.equal(deliver(e,stats),0);assert.equal(cost(e.basket),10)
  assert.ok(pay(e,stats));assert.equal(stats.money,10);assert.equal(total(e.basket),0);assert.equal(pay(e,stats),false)
  assert.equal(deliver(e,stats),0);assert.deepEqual(missing(e.errand.list,e.bag),{cheese:1})
  pick(e,'cheese');assert.ok(pay(e,stats));assert.equal(stats.money,6)
  // The list cost 10 and the trip pays 25; the extra grapes are not refunded.
  assert.equal(deliver(e,stats),35);assert.equal(stats.money,41)
})
test('nobody can pay without the money or overfill the basket',()=>{
  const e=begin(2,thu),stats={money:5};pick(e,'coffee');assert.equal(pay(e,stats),false);assert.deepEqual([stats.money,e.basket],[5,{coffee:2}])
  for(let i=0;i<most+5;i++)pick(e,'milk');assert.equal(total(e.basket),most);assert.equal(pick(e,'milk'),0)
})
test('every shelf and the till have their own place inside the shop',()=>{
  assert.deepEqual(shelves.map(s=>s.k).sort(),Object.keys(goods).sort())
  const spots=[...shelves.map(spotAt),tillSpot]
  spots.forEach((q,i)=>{
    assert.ok(Math.abs(q.x)<shop.w/2-.4&&q.z<shop.d/2-.4&&q.z>-shop.d/2-.5,JSON.stringify(q))
    assert.ok(Math.abs(q.x-till.x)>1.2||Math.abs(q.z-till.z)>.7,'not in the counter')
    spots.forEach((o,j)=>j>i&&assert.ok(Math.hypot(o.x-q.x,o.z-q.z)>1.2,i+' '+j))
  })
})
