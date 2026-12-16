import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {inPond,inWater} from '../public/sea.js'

// A 40 m pond with a 10 m island, as the server sends it: flat rings, outline first.
const square=(x0,z0,x1,z1)=>[x0,z0,x1,z0,x1,z1,x0,z1]
const pond={x:0,z:0,ways:[],sea:[],ponds:[[square(-20,-20,20,20),square(-5,-5,5,5)]]}

test('a pond is water around its island and dry beyond its shore',()=>{
  assert.equal(inPond(pond,-12,0),true)
  assert.equal(inPond(pond,19.9,19.9),true)
  assert.equal(inPond(pond,0,0),false)
  assert.equal(inPond(pond,20.1,0),false)
  assert.equal(inPond({x:0,z:0},0,0),false)
})

test('a lake split over several polygons and clipped at a seam stays one water body',()=>{
  // The same lake cut at x=10 into two outlines, plus a second island ring.
  const t={...pond,ponds:[[square(-20,-20,10,20),square(-5,-5,5,5)],[square(10,-20,20,20),square(12,12,16,16)]]}
  assert.equal(inPond(t,8,0),true)
  assert.equal(inPond(t,12,0),true)
  assert.equal(inPond(t,0,0),false)
  assert.equal(inPond(t,14,14),false)
})

test('paths and bridges over a pond stay walkable, the water beside them does not',()=>{
  const t={...pond,ways:[{width:2,line:[[-30,10],[30,10]]},{width:3,bridge:true,line:[[10,-30],[10,30]]}]}
  assert.equal(inPond(t,0,10),false)
  assert.equal(inPond(t,0,11.5),false)
  assert.equal(inPond(t,0,12),true)
  assert.equal(inPond(t,10.5,-15),false)
  assert.equal(inPond(t,13,-15),true)
  assert.equal(inWater(t,13,-15),true)
})

test('Šnelli tiik in Toompark is water and its shore path is dry',async()=>{
  const west={x:0,z:0,...await data('tile',0,0)},east={x:300,z:0,...await data('tile',1,0)}
  assert.ok(west.ponds.length&&east.ponds.length)
  assert.equal(inWater(west,90,76),true)
  assert.equal(inWater(east,200,-45),true)
  // The footpath along the east bank of the long arm, 2.3 m from the water.
  assert.equal(inWater(east,183,23),false)
  assert.equal(inWater(west,90,110),false)
  assert.equal(inWater(west,0,0),false)
  // The tiles overlap by 2 m at the seam, so walking east never leaves the water.
  for(const x of [149,151])assert.equal(inWater(west,x,30),true)
  for(const x of [149,151])assert.equal(inWater(east,x,30),true)
})
