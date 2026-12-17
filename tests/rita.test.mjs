import test from 'node:test'
import assert from 'node:assert/strict'
import {outline,frame,world,local,main,annex,door,front,middle,gap,replaced} from '../public/rita-rules.js'
import {shopOf,buy} from '../public/shop-rules.js'
import {within} from '../public/busstation-rules.js'

test('B1402: Rita pood stands on its OSM outline in Varbola, the door on the annex',()=>{
  // Varbola as the row gives it (?at=-15718.9,43935.7); the shop is on the village's west side.
  assert.ok(Math.hypot(middle.x+15718.9,middle.z-43935.7)<200)
  const q=local(...Object.values(world(3,7)));assert.ok(Math.abs(q.u-3)<1e-9&&Math.abs(q.v-7)<1e-9)
  for(const [u,v] of [[main.u0+.5,main.v0+.5],[main.u1-.5,main.v1-.5],[annex.u0+.5,annex.v1-.5]]){const p=world(u,v);assert.ok(within(outline,p.x,p.z),u+','+v)}
  // The front is outside the house, a step or two from the door, and the door's own point is on the wall.
  const d=world(door.u,door.v);assert.ok(gap(d.x,d.z)<.3)
  assert.ok(gap(front.x,front.z)>1&&Math.hypot(front.x-d.x,front.z-d.z)<2)
  assert.ok(Math.abs(frame.a-Math.atan2(-(outline[1][1]-outline[0][1]),outline[1][0]-outline[0][0]))<1e-9)
})
test('B1402: a generic house on the lot gives way, the neighbours stay',()=>{
  assert.ok(replaced(outline))
  const box=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]]
  assert.ok(replaced(box(middle.x,middle.z,6)))
  assert.ok(!replaced(box(middle.x+30,middle.z,6)))
  assert.equal(gap(0,0),60)
})
test('B1402: the shop sells food and drink through the usual counter',()=>{
  const s=shopOf('rita')
  assert.ok(s.room&&s.house==='rita'&&Math.hypot(s.x-front.x,s.z-front.z)<1e-9)
  assert.ok(s.menu.some(i=>i.heal)&&s.menu.some(i=>i.boost&&!i.heal)&&s.menu.some(i=>i.stock))
  const stats={money:20,health:50},r=buy(stats,s,'pirukas')
  assert.ok(r.ok&&r.food==='rita:pirukas'&&stats.money<20)
})
