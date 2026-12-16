import test from 'node:test'
import assert from 'node:assert/strict'
import {validState} from '../server/state.mjs'

test('apartment checks rotation, walls, spawn clearance and expanded bounds',()=>{
  const valid=(items,level=0)=>validState('home',{items,level})
  const bed={x:0,z:1,type:0},wall={x:2,z:1,type:3}
  assert.ok(valid([bed,wall]))
  assert.ok(!valid([bed,{...wall,x:1.5}]))
  assert.ok(valid([bed,{...wall,x:1.5,turn:1}]))
  assert.ok(!valid([{...bed,z:3}]))
  assert.ok(!valid([{...wall,x:8}]))
  assert.ok(valid([{...wall,x:8}],1))
  assert.ok(!valid([bed],4))
  assert.ok(!valid([{...bed,type:7}]))
  assert.ok(!valid([{...bed,turn:99}]))
})