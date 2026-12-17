import test from 'node:test'
import assert from 'node:assert/strict'
import {wrap,turn,settle,blend} from '../public/ride-look.js'

test('a passenger turns the view all the way round, a driver stops at 2.8 rad',()=>{
  let look=0
  for(let i=0;i<40;i++)look=turn(look,.2,true)
  assert.ok(Math.abs(look)<=Math.PI+1e-9)
  assert.ok(Math.abs(wrap(look-8))<1e-9)
  assert.equal(turn(2.7,.5,false),2.8)
  assert.equal(turn(-2.7,-.5,false),-2.8)
})
test('wrapping keeps the shorter way back behind the vehicle',()=>{
  assert.ok(Math.abs(wrap(3*Math.PI/2)+Math.PI/2)<1e-9)
  assert.ok(Math.abs(wrap(-3*Math.PI/2)-Math.PI/2)<1e-9)
})
test('the camera settles from the passenger view to the walking one',()=>{
  let e=1
  for(let t=0;t<2;t+=1/60)e=settle(e,1/60)
  assert.equal(e,0)
  assert.equal(blend(3.79,15,1),15)
  assert.equal(blend(3.79,15,0),3.79)
})
