import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {distance,inside,solid} from '../public/city.js'
import {services,shelterLots,shelters,healthPoint} from '../public/service-places.js'
import {spots} from '../public/spots.js'

for(const site of [...services,healthPoint])test(site.name+' has a clear lot and a reachable pavement pin',async()=>{
  const {name,cx,cz,angle,w,d,h,x,z,door}=site
  assert.ok(Math.hypot(x,z)>300)
  const pin=spots([]).find(s=>s.name===name)
  assert.deepEqual([pin.x,pin.z],[x,z])
  assert.ok(Math.abs(Math.hypot(door.x-x,door.z-z)-2.6)<.01)
  assert.ok(!inside(solid(cx,cz,w,d,h,angle),x,z))
  const r=Math.hypot(w,d)/2
  // The mapped building can start on the other side of a tile boundary.
  for(let i=Math.round(cx/300)-1;i<=Math.round(cx/300)+1;i++)for(let j=Math.round(cz/300)-1;j<=Math.round(cz/300)+1;j++){
    const t=await data('tile',i,j)
    for(const block of shelterLots(t.blocks,i*300,j*300)||[]){
      assert.ok(!inside(block,cx,cz,r))
      assert.ok(!inside(block,x,z,1))
    }
    for(const way of t.ways){
      assert.ok(distance(way.line,cx,cz)>r+way.width/2)
      assert.ok(distance(way.line,x,z)>way.width/2)
    }
  }
})

test('B997: replace only the address building, including across tiles',()=>{
  assert.equal(new Set(shelters.map(s=>s.address)).size,9)
  const {cx,cz}=shelters[0]
  const ring=(x,r)=>[[x-r,cz-r],[x+r,cz-r],[x+r,cz+r],[x-r,cz+r],[x-r,cz-r]]
  const own={line:ring(cx,5)},next={line:ring(cx+14,6)},yard={line:ring(cx,18),holes:[ring(cx,8)]}
  const blocks=[own,next,yard]
  assert.deepEqual(shelterLots(blocks,cx,cz-300),[next,yard])
  assert.equal(blocks.length,3)
  assert.equal(shelterLots(undefined,cx,cz),undefined)
})
