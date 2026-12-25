import test from 'node:test'
import assert from 'node:assert/strict'
import {drive} from '../public/physics.js'

function run(car,seconds,options,throttle=0){
  for(let t=0;t<seconds;t+=.05)drive(car,throttle,.05,[],[],options)
  return car
}

test('the handbrake with steering at speed swings the rear out, and letting go straightens up',()=>{
  const car=run({ride:'Car',x:0,y:0,z:0,a:0,speed:20},.8,{steer:1,brake:true})
  assert.ok(car.drift>.4,'drift '+car.drift)
  assert.ok(car.speed>8,'the car should still be moving at '+car.speed)
  assert.ok(car.skid>.5,'the tyres should be sliding')
  run(car,1.5,{steer:0})
  assert.ok(Math.abs(car.drift)<.05,'drift left over '+car.drift)
  assert.ok(car.skid<.1)
})

test('a board never drifts (two-wheelers: cycle-skid.test.mjs, B1997), and neither does a slow car',()=>{
  for(const ride of ['Skate','Quad']){
    const board=run({ride,x:0,y:0,z:0,a:0,speed:6},.5,{steer:1,brake:true})
    assert.ok(Math.abs(board.drift||0)<1e-9,ride+' drifted')
  }
  const slow=run({ride:'Car',x:0,y:0,z:0,a:0,speed:3},.5,{steer:1,brake:true})
  assert.ok(Math.abs(slow.drift||0)<1e-9)
})

test('a drifting car moves sideways relative to its nose',()=>{
  // side is the sideways speed, positive towards increasing heading.
  const car={ride:'Car',x:0,y:0,z:0,a:0,speed:20,side:-20*Math.tan(.6)}
  drive(car,0,.05,[],[],{steer:0})
  const heading=Math.atan2(-Math.sin(car.a),-Math.cos(car.a)),moved=Math.atan2(car.x,car.z)
  assert.ok(Math.abs(moved-heading)>.3,'the car travelled straight along its nose')
})
