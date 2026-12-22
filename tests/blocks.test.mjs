import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeBlocks} from '../public/city.js'

const square=(x,z,s=10,h=9)=>({line:[[x,z],[x+s,z],[x+s,z+s],[x,z+s],[x,z]],h})
const bundled=[square(0,0),square(30,0),square(60,0)]

test('a sparse live response replaces only the buildings it overlaps',()=>{
  const live=[square(31,1,8,20)]
  const merged=mergeBlocks(bundled,live)
  assert.equal(merged.length,3)
  assert.ok(merged.includes(live[0]))
  assert.ok(!merged.includes(bundled[1]))
})

test('an empty or missing later response keeps the buildings already there',()=>{
  assert.deepEqual(mergeBlocks(bundled,[]),bundled)
  assert.equal(mergeBlocks(bundled,undefined),bundled)
  assert.deepEqual(mergeBlocks(mergeBlocks(bundled,[square(31,1,8)]),[]).length,3)
})

test('a larger footprint replaces the smaller ones inside it',()=>{
  const merged=mergeBlocks(bundled,[square(-5,-5,90,30)])
  assert.equal(merged.length,1)
})

test('without bundled buildings the new source is used as is',()=>{
  const live=[square(0,0)]
  assert.equal(mergeBlocks(undefined,live),live)
})

// B1791: a tower across a tile seam: the map's copy starts at a corner in this tile, the LoD2 one in the next.
test('a house of the next tile that reaches in takes the place of the map\'s copy and is not drawn here',()=>{
  const mine=square(31,1,8,20),beyond={...square(1,1,9,0),beyond:true}
  assert.deepEqual(mergeBlocks(bundled,[mine,beyond]),[mine,bundled[2]])
  assert.deepEqual(mergeBlocks(undefined,[mine,beyond]),[mine])
})
test('an L-shaped house, whose middle is outside its walls, stands once (B1791)',()=>{
  const L=(d,h)=>({line:[[0+d,0],[40+d,0],[40+d,8],[8+d,8],[8+d,40],[0+d,40],[0+d,0]],h}),yard=square(24,24,10)
  assert.deepEqual(mergeBlocks([L(0,16),yard],[L(.3,15.9)]),[L(.3,15.9),yard],'and what stands in its corner stays')
  // A neighbour wall to wall with it is another house.
  const beside=square(40.2,0,8)
  assert.deepEqual(mergeBlocks([beside],[L(.3,15.9)]),[L(.3,15.9),beside])
})
