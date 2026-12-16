import test from 'node:test'
import assert from 'node:assert/strict'
import {stride} from '../public/physics.js'

test('a diagonal stride is as long as a straight one',()=>{
  const [f,s]=stride(1,1)
  assert.ok(Math.abs(Math.hypot(f,s)-1)<1e-9)
  assert.deepEqual(stride(1,0),[1,0])
  assert.deepEqual(stride(0,-1),[0,-1])
})

test('standing still has no stride',()=>{
  assert.deepEqual(stride(0,0),[0,0])
})
