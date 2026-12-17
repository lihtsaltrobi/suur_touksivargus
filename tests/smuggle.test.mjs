import test from 'node:test'
import assert from 'node:assert/strict'
import {halt,market,goods,towns,load,dealerAt,day,buyPrice,sellPrice,quote,minutes,left,fresh,revive,knows,canKnock,start,settle,deliver,euro} from '../public/smuggle-rules.js'
import {stops} from '../public/rail.js'
import {dayMs} from '../public/clock.js'

const ms=m=>m*dayMs/1440,t0=1.8e12,d=day(t0)

test('prices are fictional, deterministic per day and drift at most 15%',()=>{
  for(const g in goods){
    assert.equal(buyPrice(g,d),buyPrice(g,d))
    for(let k=0;k<30;k++){
      const b=buyPrice(g,d+k)
      assert.ok(b>=Math.floor(goods[g].base*.85)&&b<=Math.ceil(goods[g].base*1.15),g+' '+b)
      for(const t in towns)assert.ok(sellPrice(g,t,d+k)>0)
    }
  }
  // Each town pays best for one good, and somewhere every good beats Tamsalu.
  for(const g in goods)assert.ok(Object.keys(towns).some(t=>quote(g,t,d).profit>0),g)
})

test('the quote shows cost, sale, possible profit and the time limit before anything moves',()=>{
  const q=quote('koogid','Tartu',d)
  assert.equal(q.qty,load)
  assert.equal(q.cost,buyPrice('koogid',d)*load)
  assert.equal(q.sale,sellPrice('koogid','Tartu',d)*load)
  assert.equal(q.profit,q.sale-q.cost)
  assert.equal(q.limit,towns.Tartu.limit)
  assert.equal(q.dealer,'Porgandi-Paul')
})

test('start takes the money once and only with enough of it',()=>{
  const s=fresh(),q=quote('noobid','Narva',d)
  assert.equal(start(s,'noobid','Narva',t0,q.cost-1),0)
  assert.equal(s.run,null)
  assert.equal(start(s,'noobid','Narva',t0,q.cost),q.cost)
  assert.equal(s.run.town,'Narva')
  assert.equal(start(s,'kanad','Valga',t0,1e6),0,'one load at a time')
  assert.equal(start(fresh(),'kuld','Narva',t0,1e6),0)
})

test('on time the actual profit equals the quote, and the dealer pays exactly once',()=>{
  const s=fresh(),cost=start(s,'kanad','Valga',t0,1e6),q=quote('kanad','Valga',d)
  assert.equal(deliver(s,'Tartu',t0+ms(10)),null,'wrong dealer')
  assert.ok(s.run)
  const r=deliver(s,'Valga',t0+ms(q.limit-1))
  assert.deepEqual([r.paid,r.profit,r.quoted,r.late,r.hot],[q.sale,q.profit,q.profit,false,false])
  assert.equal(r.paid-cost,r.profit)
  assert.equal(deliver(s,'Valga',t0+ms(20)),null)
  assert.deepEqual([s.trips,s.earned,s.run],[1,q.profit,null])
})

test('late loads spoil to 40%, a wanted courier gets 25% less on top',()=>{
  const run={...quote('koogid','Tartu',d),start:t0}
  assert.equal(Math.round(left(run,t0+ms(20))),run.limit-20)
  const late=settle(run,t0+ms(run.limit+1))
  assert.ok(late.late);assert.equal(late.paid,Math.round(run.sale*.4));assert.equal(late.profit,late.paid-run.cost)
  assert.ok(late.profit<late.quoted)
  const hot=settle(run,t0,3)
  assert.ok(hot.hot&&!hot.late);assert.equal(hot.paid,Math.round(run.sale*.75))
  assert.equal(settle(run,t0+ms(run.limit+5),1).paid,Math.round(run.sale*.3))
  assert.equal(minutes(dayMs),1440)
})

test('the market is found by tip or right at the door; state survives a reload',()=>{
  const s=fresh()
  assert.ok(!knows(s)&&!canKnock(s,1.5)&&canKnock(s,.8))
  s.known=true
  assert.ok(canKnock(s,2))
  start(s,'noobid','Narva',t0,1e6)
  const back=revive(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(back.run,s.run)
  assert.equal(revive({run:{good:'kuld',town:'Narva'}}).run,null)
  assert.deepEqual(revive('x'),fresh())
  assert.equal(euro(-12),'−€12')
})

test('the Tamsalu halt sits on the track and the dealers stand off the platform near their stop',()=>{
  assert.ok(!stops.some(s=>s.name==='Tamsalu'),'not one of the 18 OSM-checked stops')
  assert.ok(Math.hypot(market.x-halt.x,market.z-halt.z)<40)
  assert.ok(Math.hypot(market.door.x-halt.x,market.door.z-halt.z)<Math.hypot(market.x-halt.x,market.z-halt.z),'door faces the halt')
  for(const t in towns){
    const s=stops.find(s=>s.name===t),p=dealerAt(t,stops),dist=Math.hypot(p.x-s.x,p.z-s.z)
    assert.ok(dist>10&&dist<60,t+' '+dist)
  }
})
