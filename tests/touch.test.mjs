import test from 'node:test'
import assert from 'node:assert/strict'
import {stickVector,keyCode,knob} from '../public/touch.js'

test('the stick rests in its dead zone',()=>{
  assert.deepEqual(stickVector(0,0,56),{forward:0,side:0,amount:0,sprint:false})
  assert.equal(stickVector(5,-5,56).amount,0)
})

test('up on the screen walks forward and right strafes right',()=>{
  const up=stickVector(0,-40,56)
  assert.ok(up.forward>0&&up.side===0&&!up.sprint)
  const right=stickVector(40,0,56)
  assert.ok(right.side>0&&right.forward===0)
  const back=stickVector(0,30,56)
  assert.ok(back.forward<0)
})

test('a slightly crooked push still goes straight ahead',()=>{
  const v=stickVector(6,-50,56)
  assert.equal(v.side,0)
  assert.ok(v.forward>0)
})

test('the push grows with travel and sprints at the rim',()=>{
  const half=stickVector(0,-28,56),rim=stickVector(0,-56,56),beyond=stickVector(0,-90,56)
  assert.ok(half.amount<rim.amount)
  assert.ok(!half.sprint&&rim.sprint)
  assert.equal(rim.amount,1);assert.equal(beyond.amount,1)
  const diagonal=stickVector(40,-40,56)
  assert.ok(Math.abs(Math.hypot(diagonal.forward,diagonal.side)-diagonal.amount)<1e-9)
})

test('the knob stays on the rim and prompt keys map to codes',()=>{
  assert.deepEqual(knob(30,40,25),[15,20])
  assert.deepEqual(knob(3,4,25),[3,4])
  assert.equal(keyCode('E'),'KeyE')
  assert.equal(keyCode('Space'),'Space')
})
