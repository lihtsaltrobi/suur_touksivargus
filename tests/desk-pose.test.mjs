import test from 'node:test'
import assert from 'node:assert/strict'
import {busy,turn} from '../public/desk-pose.js'

test('B1056: Kadri types for a while, stops to read and starts again without a jump',()=>{
  assert.equal(busy(4),1);assert.equal(busy(9.5),0);assert.equal(busy(4+11*7),1)
  for(let t=0;t<33;t+=.05)assert.ok(Math.abs(busy(t+.05)-busy(t))<=.11,String(t))
})
test('B1056: she looks round at a visitor, only as far as a neck goes, and back at the screen',()=>{
  assert.equal(turn(null),0);assert.equal(turn(.5),.5);assert.equal(turn(3),1.1);assert.equal(turn(-3),-1.1)
  assert.ok(Math.abs(turn(2*Math.PI+.4)-.4)<1e-9)
})
