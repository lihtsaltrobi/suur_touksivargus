import test from 'node:test'
import assert from 'node:assert/strict'
import {outline,frame,world,local,main,porch,annex,door,gate,yard,barriers,bottle,front,middle,gap,replaced} from '../public/rita-rules.js'
import {shopOf,buy} from '../public/shop-rules.js'
import {within} from '../public/busstation-rules.js'

test('B1402: Rita pood stands on its OSM outline in Varbola',()=>{
  // Varbola as the row gives it (?at=-15718.9,43935.7); the shop is on the village's west side.
  assert.ok(Math.hypot(middle.x+15718.9,middle.z-43935.7)<200)
  const q=local(...Object.values(world(3,7)));assert.ok(Math.abs(q.u-3)<1e-9&&Math.abs(q.v-7)<1e-9)
  for(const [u,v] of [[main.u0+.5,main.v0+.5],[main.u1-.5,main.v1-.5],[annex.u0+.5,annex.v1-.5]]){const p=world(u,v);assert.ok(within(outline,p.x,p.z),u+','+v)}
  // The front is outside the house, a step or two from the door, and the door's own point is on the wall.
  const d=world(door.u,door.v);assert.ok(gap(d.x,d.z)<.3)
  assert.ok(gap(front.x,front.z)>1&&Math.hypot(front.x-d.x,front.z-d.z)<2)
  assert.ok(Math.abs(frame.a-Math.atan2(-(outline[1][1]-outline[0][1]),outline[1][0]-outline[0][0]))<1e-9)
})
test('B1485: the porch and its door face the Rapla–Varbola road, the prompt stands at that door',()=>{
  // The porch is the bump OSM maps on the house's +u side; the road runs past that side (north-north-east).
  const bump=outline.map(([x,z])=>local(x,z)).filter(q=>q.u>main.u1+1)
  assert.ok(bump.length===2&&bump.every(q=>Math.abs(q.u-porch.u1)<.05&&q.v>porch.v0-.05&&q.v<porch.v1+.05))
  const o=world(0,0),n=world(1,0),bearing=(Math.atan2(n.x-o.x,-(n.z-o.z))*180/Math.PI+360)%360
  assert.ok(bearing>15&&bearing<45,'door faces '+bearing)
  // The door is on the porch's front wall, the prompt in front of it on the road side, the annex gate set back.
  assert.equal(door.u,porch.u1);assert.ok(door.v-door.w/2>porch.v0&&door.v+door.w/2<porch.v1)
  const f=local(front.x,front.z);assert.ok(f.u>door.u+1&&Math.abs(f.v-door.v)<1e-9&&f.u<yard.u1)
  assert.ok(gap(front.x,front.z)>1)
  // The prompt faces the door as B1402's did: local +z of front.a points from the road at the door.
  const away={x:Math.sin(front.a),z:Math.cos(front.a)},U=[n.x-o.x,n.z-o.z];assert.ok(away.x*U[0]+away.z*U[1]<-.99)
  assert.ok(gate.u===annex.u1&&gate.v-gate.w/2>annex.v0&&gate.v+gate.w/2<annex.v1)
  // Barriers and the gas bottle stand on the yard, clear of the house; the bottle on the right corner seen from the road.
  for(const [u,v] of [...barriers,bottle]){const p=world(u,v);assert.ok(gap(p.x,p.z)>1&&u<yard.u1&&v>yard.v0)}
  assert.ok(bottle[1]<main.v0)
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
