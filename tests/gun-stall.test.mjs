import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {data} from '../server/geo.mjs'
import {distance} from '../public/city.js'
import {armory,stall,gunShops} from '../public/service-places.js'
import {gunStall,hall} from '../public/market-front.js'
import {gunStall as name,keep} from '../public/parody-names.js'
import {covered,frames,local} from '../public/balta.js'
import {spots} from '../public/spots.js'

test('B1449: a gun stall at Balti jaama turg, on the map and in search',()=>{
  assert.ok(gunShops.includes(armory)&&gunShops.includes(stall))
  assert.ok(stall.name.startsWith(name)&&!keep.includes(name))
  const pin=spots([]).find(s=>s.name===stall.name)
  assert.deepEqual([pin.kind,pin.x,pin.z,pin.always],['shop',stall.x,stall.z,true])
  // In the market's courtyard, a short walk from the station, far from the Kopli shop.
  const [u,v]=local(frames.turg,stall.x,stall.z)
  assert.ok(Math.abs(u-gunStall.u)<.1&&v>gunStall.v+1.5&&v<gunStall.v+3)
  assert.ok(Math.hypot(stall.x-frames.jaam.x,stall.z-frames.jaam.z)<250)
  assert.ok(Math.hypot(stall.x-armory.x,stall.z-armory.z)>1000)
})

test('B1449: the stall sells the Kopli list through the same counter code',()=>{
  // One prompt serves every gun counter with ui.arms and the weapons.js prices, no menu of its own.
  const src=readFileSync(new URL('../public/prompts.js',import.meta.url),'utf8')
  assert.match(src,/gunShops\.(find|filter)\(/) // B1156: filter, then the faced one (nearest.js)
  assert.doesNotMatch(src,/distance\(armory\)/)
  assert.equal(stall.menu,undefined)
})

test('B1449: the counter is reachable, the stall clear of the hall and the paths',async()=>{
  assert.ok(!covered(stall.x,stall.z,1))
  const t=await data('tile',Math.round(stall.x/300),Math.round(stall.z/300))
  const body=hall.world(gunStall.u,gunStall.v)
  for(const way of t.ways){
    // The stall stands off the footpaths, its counter may be on one but not on a street.
    assert.ok(distance(way.line,body.x,body.z)>way.width/2+1.5)
    if(way.width>3)assert.ok(distance(way.line,stall.x,stall.z)>way.width/2)
  }
})
