// B1557: Christmas panic shoppers.
import test from 'node:test'
import assert from 'node:assert/strict'
import {season,lines,lineOf,loop} from '../public/xmas-panic-rules.js'

test('only in December, Tallinn time',()=>{
  assert.equal(season(new Date('2026-12-18T12:00:00Z')),true)
  assert.equal(season(new Date('2026-11-30T12:00:00Z')),false)
  assert.equal(season(new Date('2026-11-30T22:30:00Z')),true) // already 1 December in Tallinn
})
test('runners loop round their place at their own radius, and every line is about presents',()=>{
  const place={x:10,z:20}
  for(const k of [0,1])for(const t of [0,1.3,7]){const q=loop(place,k,t);assert.ok(Math.abs(Math.hypot(q.x-10,q.z-20)-(6.5+k*1.6))<1e-9)}
  assert.notDeepEqual(loop(place,0,0),loop(place,0,1))
  // At a shop they stay on the shopfront line through the door spot, within 3 m of it.
  const shop={x:0,z:0,a:.7}
  for(const t of [0,.4,1.9,5]){const q=loop(shop,1,t);assert.ok(Math.hypot(q.x,q.z)<=3+1e-9);assert.ok(Math.abs(q.x*Math.sin(.7)+q.z*Math.cos(.7))<1e-9)}
  assert.ok(lines.includes(lineOf(3,5)))
  assert.ok(lines.every(l=>/[!?…]$/.test(l)))
})
