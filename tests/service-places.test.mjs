import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {distance,inside,solid} from '../public/city.js'
import {services} from '../public/service-places.js'
import {spots} from '../public/spots.js'

for(const site of services)test('B1058: '+site.name+' has a clear lot and a reachable pavement pin',async()=>{
  const {name,cx,cz,angle,w,d,h,x,z,door}=site
  assert.ok(Math.hypot(x,z)>300)
  const pin=spots([]).find(s=>s.name===name)
  assert.deepEqual([pin.x,pin.z],[x,z])
  assert.ok(Math.abs(Math.hypot(door.x-x,door.z-z)-2.6)<.01)
  assert.ok(!inside(solid(cx,cz,w,d,h,angle),x,z))
  const t=await data('tile',Math.round(cx/300),Math.round(cz/300))
  const r=Math.hypot(w,d)/2
  for(const block of t.blocks){
    assert.ok(!inside(block,cx,cz,r))
    assert.ok(!inside(block,x,z,1))
  }
  for(const way of t.ways){
    assert.ok(distance(way.line,cx,cz)>r+way.width/2)
    assert.ok(distance(way.line,x,z)>way.width/2)
  }
})
