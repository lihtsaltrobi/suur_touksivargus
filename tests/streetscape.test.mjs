import test from 'node:test'
import assert from 'node:assert/strict'
import {separate,clearance,travelSpeed,sidestep} from '../public/spacing.js'
import {forecast} from '../public/weather.js'

test('traffic brakes before a pedestrian at different frame rates, then resumes',()=>{
  for(const dt of [.016,.075,.29,1.3]){
    const car={x:0,y:0,z:13},person={x:.42,y:0,z:0}
    let speed=7
    for(let i=0;i<500;i++){
      const gap=clearance(car,0,false,[person])
      speed=travelSpeed(speed,dt,gap);car.z-=speed*dt
      assert.ok(car.z>=3.24)
    }
    assert.ok(speed<.01&&car.z<3.26)
    person.x=3
    assert.ok(travelSpeed(speed,dt,clearance(car,0,false,[person]))>0)
  }
})
test('vehicles queue behind other cars, ignore overhead and passing pedestrians',()=>{
  const car={x:0,y:0,z:0}
  assert.equal(clearance(car,0,true,[{x:0,y:0,z:-5,ride:'Car'}]),0)
  assert.equal(clearance(car,0,false,[{x:0,y:3,z:-2},{x:0,y:0,z:1}]),Infinity)
})
test('coincident walkers separate without moving a remote player or crossing a wall',()=>{
  const p={x:0,y:0,z:0},q={...p}
  separate(p,q,()=>true)
  assert.equal(p.x,0)
  separate(p,q,()=>false)
  assert.equal(p.x,.72)
  assert.equal(q.x,0)
  p.x=.1;p.y=2;separate(p,q,()=>false)
  assert.equal(p.x,.1)
})
test('city weather uses shared time and thunder follows lightning',()=>{
  assert.equal(forecast(0).cloud,0)
  assert.equal(forecast(63).name,'Pilves')
  assert.ok(forecast(130).rain>0)
  assert.equal(forecast(185).flash,1)
  assert.equal(forecast(185).thunder,null)
  assert.ok(forecast(186.1).thunder)
  assert.equal(forecast(186.1).thunder,forecast(187).thunder)
  assert.deepEqual(forecast(360),forecast(0))
})
test('a traffic car pulls over for an oncoming bus and lets only traffic push it',()=>{
  // Heading -z at yaw 0, so its right is +x.
  const me={x:0,y:0,z:0},bus=(x,z,a=Math.PI)=>({x,y:0,z,a,ride:true,flow:true})
  assert.equal(sidestep(me,0,[bus(-3.3,-8)]),0)
  const right=sidestep(me,0,[bus(-.5,-8)]);assert.ok(Math.abs(right-1.65)<1e-9)
  assert.ok(sidestep(me,0,[bus(1.2,-8)])<0)
  // After the move neither blocks the other any more.
  assert.equal(clearance({x:right,y:0,z:0},0,false,[bus(-.5,-8)]),Infinity)
  assert.equal(sidestep(me,0,[bus(-.5,-8,0)]),0)
  assert.equal(sidestep(me,0,[bus(-.5,-30)]),0)
  assert.equal(sidestep(me,0,[{...bus(-.5,-8),flow:false}]),0)
})
