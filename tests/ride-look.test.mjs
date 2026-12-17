import test from 'node:test'
import assert from 'node:assert/strict'
import {wrap,turn,settle,blend,back,hold} from '../public/ride-look.js'

test('passengers and drivers turn the view all the way round',()=>{
  let look=0
  for(let i=0;i<40;i++)look=turn(look,.2)
  assert.ok(Math.abs(look)<=Math.PI+1e-9)
  assert.ok(Math.abs(wrap(look-8))<1e-9)
})
test('a driver\'s side view stays for a while and then swings back behind the car without a jerk',()=>{
  assert.equal(back(1.5,0,.1),1.5);assert.equal(back(1.5,hold,.1),1.5)
  let look=-1.5,last=look,step=0,most=0,t=0
  for(;t<12&&look;t+=1/60){look=back(look,t,1/60);step=look-last;most=Math.max(most,step);last=look;if(t<hold)assert.equal(look,-1.5)}
  assert.equal(look,0);assert.ok(t>hold+2&&t<hold+6,String(t));assert.ok(most<.03,String(most))
  // From straight ahead of the car it goes back the shorter way.
  assert.ok(back(wrap(3.5),9,.1)<0&&back(3,9,.1)>0)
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
