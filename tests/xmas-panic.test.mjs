// B1557: Christmas panic shoppers.
import test from 'node:test'
import assert from 'node:assert/strict'
import {season,lines,lineOf,loop,rounds} from '../public/xmas-panic-rules.js'

test('only in December, Tallinn time',()=>{
  assert.equal(season(new Date('2026-12-18T12:00:00Z')),true)
  assert.equal(season(new Date('2026-11-30T12:00:00Z')),false)
  assert.equal(season(new Date('2026-11-30T22:30:00Z')),true) // already 1 December in Tallinn
})
test('runners loop round their place at their own radius, and every line is about presents',()=>{
  const place={x:10,z:20}
  for(const k of [0,1])for(const t of [0,1.3,7]){const q=loop(place,k,t);assert.ok(Math.abs(Math.hypot(q.x-10,q.z-20)-(rounds.from+k*rounds.apart))<1e-9)}
  assert.notDeepEqual(loop(place,0,0),loop(place,0,1))
  // At a shop they stay on the shopfront line through the door spot, within 3 m of it.
  const shop={x:0,z:0,a:.7}
  for(const t of [0,.4,1.9,5]){const q=loop(shop,1,t);assert.ok(Math.hypot(q.x,q.z)<=3+1e-9);assert.ok(Math.abs(q.x*Math.sin(.7)+q.z*Math.cos(.7))<1e-9)}
  assert.ok(lines.includes(lineOf(3,5)))
  assert.ok(lines.every(l=>/[!?…]$/.test(l)))
})

test('B1577: runners face the way they run, round the square and along a shopfront',()=>{
  for(const place of [{x:10,z:20},{x:0,z:0,a:.7},{x:5,z:-3,a:-2.1}])for(const k of [0,1])for(const t of [0,.9,2.6,7.3]){
    const q=loop(place,k,t),r=loop(place,k,t+.02),vx=r.x-q.x,vz=r.z-q.z,v=Math.hypot(vx,vz)
    if(v<1e-6)continue
    // A figure looks along its -z: (-sin a, -cos a).
    const dot=(-Math.sin(q.a)*vx-Math.cos(q.a)*vz)/v
    assert.ok(dot>.95,JSON.stringify({place,k,t,dot}))
  }
})
