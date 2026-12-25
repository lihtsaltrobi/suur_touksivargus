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

test('B1342 an evenly moving walker advances on every draw, without moving the collision point',()=>{
  for(const fps of [30,60,90,120,144,240]){
    const clock=footClock(),p={room:'city',x:0,y:0,z:0,a:0}
    for(let i=1;i<=fps;i++){
      const n=clock.ticks(1/fps)
      for(let j=0;j<n;j++){
        clock.before(p)
        p.x+=step*6;p.a+=step
        clock.after(p,false)
      }
      const x=p.x,at=clock.pose(p),expected=Math.max(0,i/fps-step)
      assert.ok(Math.abs(at.x-expected*6)<1e-8)
      assert.ok(Math.abs(at.a-expected)<1e-8)
      assert.equal(p.x,x)
    }
  }
})

test('B1342 aiming, taps, teleporting, changing rooms or taking a ride bypass the interpolated pose',()=>{
  const clock=footClock(),p={room:'city',x:0,y:0,z:0,a:0}
  clock.before(p);p.x=.04;clock.after(p,true)
  assert.equal(clock.pose(p),p)
  clock.before(p);p.x=.08;clock.after(p,false)
  assert.equal(clock.pose(p).x,.04)
  for(const change of [{aim:true},{room:'inside'},{ride:'Car'},{seat:{}},{x:600},{a:1}]){
    const q={...p,...change}
    assert.equal(clock.pose(q),q)
  }
  clock.before(p);p.z=200;clock.after(p,false)
  assert.equal(clock.pose(p),p)
  clock.reset()
  assert.equal(clock.pose(p),p)
})

test('B1341 a sub-tick tap responds now without adding time, and pauses stay bounded',()=>{
  const clock=footClock()
  assert.equal(clock.ticks(step/2,true),1)
  assert.equal(clock.ticks(step/2),0)
  assert.equal(clock.ticks(step/2),0)
  assert.equal(clock.ticks(step/2),1)
  assert.equal(clock.ticks(20),12)
  clock.ticks(step*.9)
  clock.reset()
  assert.equal(clock.ticks(step*.2),0)
})
