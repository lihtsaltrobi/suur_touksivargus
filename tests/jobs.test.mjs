import test from 'node:test'
import assert from 'node:assert/strict'
import {controls} from '../public/motion.js'
import {routeFor} from '../public/jobs.js'
import {validState} from '../server/state.mjs'

test('jobs form a repeatable route via Balti jaam and Tartu',()=>{
  for(let i=0;i<3;i++){
    const job=routeFor(i)
    assert.ok(job.seconds>0&&job.pay>0)
    assert.deepEqual(job.to,routeFor(i+1).from)
    assert.notDeepEqual(job.from,job.to)
  }
})
test('turbo changes acceleration and persists as a boolean on parked cars',()=>{
  // Turbo is more engine power, not more tyre grip: it shows once the wheels stop being the limit.
  const seconds=turbo=>{
    const p={ride:'Car',turbo,speed:0}
    let t=0
    // B1450: up to 72 km/h the stronger car is still grip-bound, so time it to 108.
    while(p.speed<30&&t<30){controls(p,1,0,false,.05);t+=.05}
    return t
  }
  assert.ok(seconds(true)<seconds(false)*.9)
  const parked=turbo=>validState('city',{'ride:t':{id:'t',type:'Car',x:1,z:2,a:1,turbo}})
  assert.equal(parked(true),true)
  assert.equal(parked('yes'),false)
})