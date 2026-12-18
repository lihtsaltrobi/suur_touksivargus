import test from 'node:test'
import assert from 'node:assert/strict'
import {outline,shelterOutline,frame,world,local,house,veranda,deck,shelter,door,front,gap,replaced,roadAt,edge,onLot,lot} from '../public/puhvet-rules.js'
import {shopOf,buy,offer,priceOf} from '../public/shop-rules.js'
import {foodOf} from '../public/foods.js'
import {moneyStore} from '../server/money.mjs'
import {within} from '../public/busstation-rules.js'

test('B1403: Puhvet 24h stands on its OSM outline at Vaimõisa, east of the E67',()=>{
  // Vaimõisa as the row gives it (?at=-14855.1,49878.2), and the café's mapped node 1807523900 inside the house.
  const m=world(house.u1/2,house.v1/2);assert.ok(Math.hypot(m.x+14855.1,m.z-49878.2)<40)
  assert.ok(gap(-14836.1,49888.85)===0)
  const q=local(...Object.values(world(3,7)));assert.ok(Math.abs(q.u-3)<1e-9&&Math.abs(q.v-7)<1e-9)
  for(const [u,v] of [[.5,.5],[house.u1-.5,house.v1-.5],[3,12]]){const p=world(u,v);assert.ok(within(outline,p.x,p.z),u+','+v)}
  // u runs north along the road, v away from it: the road is west of the house, 15–25 m off.
  const n=world(0,0),s=world(10,0);assert.ok(s.z<n.z)
  assert.ok(roadAt(0)<-15&&roadAt(0)>-25&&edge(0)<veranda.v0-10)
  assert.ok(Math.abs(frame.a-Math.atan2(-(outline[6][1]-outline[5][1]),outline[6][0]-outline[5][0]))<1e-9)
  // The shelter on its own outline south-east of the house, the deck between, clear of each other.
  const c=world((shelter.u0+shelter.u1)/2,(shelter.v0+shelter.v1)/2);assert.ok(within(shelterOutline,c.x,c.z))
  assert.ok(deck.u1<veranda.u0&&deck.v1<shelter.v0)
})
test('B1403: the door is on the veranda towards the car park, the front a step outside it',()=>{
  const d=world(door.u,door.v);assert.ok(gap(d.x,d.z)<.05)
  assert.ok(gap(front.x,front.z)>1&&Math.hypot(front.x-d.x,front.z-d.z)<2&&onLot(front.x,front.z))
})
test('B1403: generic houses on the house and shelter give way, the neighbours stay; the lot ends at the road',()=>{
  assert.ok(replaced(outline)&&replaced(shelterOutline))
  const box=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],m=world(6,4)
  assert.ok(replaced(box(m.x,m.z,5)))
  assert.ok(!replaced(box(m.x+40,m.z,5)))
  assert.equal(gap(0,0),60)
  const r=world(0,roadAt(0));assert.ok(!onLot(r.x,r.z)&&onLot(...Object.values(world(-20,-8))))
  assert.ok(!onLot(...Object.values(world(lot.u1+5,0))))
})
test('B1403: the café sells food and drink round the clock through the usual counter',()=>{
  const s=shopOf('puhvet')
  assert.ok(s.room&&s.house==='puhvet'&&Math.hypot(s.x-front.x,s.z-front.z)<1e-9)
  assert.ok(s.menu.some(i=>i.heal)&&s.menu.some(i=>i.boost&&!i.heal))
  const stats={money:20,health:50},r=buy(stats,s,'seljanka')
  assert.ok(r.ok&&r.food==='puhvet:seljanka'&&stats.money<20)
})
test('B1579: Kati putka sells a burger: the counter offers it, the purse pays it, it goes into the hand and heals',()=>{
  const s=shopOf('puhvet'),i=s.menu.find(i=>i.id==='burks')
  assert.ok(i&&i.look==='burger'&&i.heal>=20&&i.price===5)
  assert.ok(s.menu.filter(m=>m.look==='burger').length===1)
  // The menu button: priced, not greyed out for a player with money and nothing in the hand.
  const stats={money:10,health:40},o=offer(stats,i)
  assert.equal(o.why,'');assert.ok(Number.isSafeInteger(o.price)&&o.price<=stats.money)
  const r=buy(stats,s,'burks')
  assert.ok(r.ok&&r.food==='puhvet:burks');assert.equal(stats.money,10-priceOf(i))
  const f=foodOf(r.food);assert.ok(f&&f.look==='burger'&&f.heal===i.heal&&!f.drink)
  // The server's purse takes the debit as the client's stats.money setter sends it (purse.js).
  const m=moneyStore(':memory:',{},true);m.open('u1','tab-abcdefgh',0,null)
  const d=m.change('u1','tab-abcdefgh',1,-priceOf(i),1)
  assert.ok(d.result.ok,JSON.stringify(d));assert.equal(d.state.cash,250-priceOf(i));m.close()
  // Short of money or with food still in the hand, nothing is taken.
  const poor={money:3,health:40};assert.equal(buy(poor,s,'burks').ok,false);assert.equal(poor.money,3)
  const full={money:10,health:40,snack:'puhvet:seljanka'};assert.equal(buy(full,s,'burks').ok,false);assert.equal(full.money,10)
})
test('B1605: Kati putka sells fries with pork: offered, paid and in the hand',()=>{
  const s=shopOf('puhvet'),i=s.menu.find(i=>i.id==='friisealiha')
  assert.ok(i&&i.name==='Friikad sealihaga'&&i.look==='fries'&&i.heal>0)
  const stats={money:20,health:40},r=buy(stats,s,'friisealiha')
  assert.ok(r.ok&&r.food==='puhvet:friisealiha');assert.equal(stats.money,20-priceOf(i))
  const f=foodOf(r.food);assert.ok(f&&f.look==='fries'&&f.heal===i.heal)
})
