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
