import test from 'node:test'
import assert from 'node:assert/strict'
import {nearbyTraffic,clearance,sidestep} from '../public/spacing.js'
import {sampler} from '../public/traffic.js'

test('B1338 a route can be sampled out of order across a pause, a turn and a wrap',()=>{
  const points=[[0,0],[4,0],[4,0],[4,6,1],[0,6],[0,0]]
  const path=sampler(points,2,1)
  assert.equal(path.seconds,15)
  for(const [t,x,z] of [[1,2,0],[2,4,0],[6,4,4],[12,0,6],[30,0,0],[-2,0,4],[8,4,6],[1,2,0]]){
    const p=path.at(t)
    assert.equal(p.x,x)
    assert.equal(p.z,z)
    assert.deepEqual(p,sampler(points,2,1).at(t))
  }
})

test('B1338 narrowing traffic preserves braking and steering when pushed away from the lane',()=>{
  const obstacles=Array.from({length:500},(_,i)=>({x:i%21*3-30,z:Math.floor(i/21)*2-25,y:i%8===0?2:0,ride:i%2===0,flow:i%3===0,a:i*.7}))
  const out=[]
  for(let i=0;i<60;i++){
    const car={x:i-30,z:i%17,y:0},lane={x:car.x+5,z:car.z-2},yaw=i*.15
    const near=nearbyTraffic(obstacles,car,lane,out)
    assert.ok(near.length<obstacles.length)
    assert.equal(clearance(car,yaw,true,near),clearance(car,yaw,true,obstacles))
    assert.equal(sidestep(lane,yaw,near),sidestep(lane,yaw,obstacles))
  }
  const car={x:0,z:0},lane={x:-5,z:1}
  const edges=[{x:14,z:0},{x:-19,z:1},{x:0,z:15},{x:0,z:-14}]
  assert.deepEqual(nearbyTraffic(edges,car,lane,out),edges)
})
