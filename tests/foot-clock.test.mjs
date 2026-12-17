import test from 'node:test'
import assert from 'node:assert/strict'
import {footClock} from '../public/foot-clock.js'
import {step} from '../public/motion.js'

test('B1341 the same second takes the same 120 ticks at different frame rates',()=>{
  for(const fps of [30,60,90,120,144,240]){
    const clock=footClock()
    let n=0
    for(let i=0;i<fps;i++)n+=clock.ticks(1/fps)
    assert.equal(n,120)
    assert.equal(n*step,1)
  }
})

test('B1341 a sub-tick tap responds now without adding time, and pauses stay bounded',()=>{
  const clock=footClock()
  assert.equal(clock.ticks(step/2,true),1)
  assert.equal(clock.ticks(step/2),0)
  assert.equal(clock.ticks(step/2),0)
  assert.equal(clock.ticks(step/2),1)
  assert.equal(clock.ticks(20),9)
  clock.ticks(step*.9)
  clock.reset()
  assert.equal(clock.ticks(step*.2),0)
})
