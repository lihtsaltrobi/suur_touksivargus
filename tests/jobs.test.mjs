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
  const speed=turbo=>{
    const p={ride:'Car',turbo,speed:0}
    controls(p,1,0,false,.05)
    return p.speed
  }
  assert.ok(Math.abs(speed(true)/speed(false)-1.35)<.001)
  const parked=turbo=>validState('city',{'ride:t':{id:'t',type:'Car',x:1,z:2,a:1,turbo}})
  assert.equal(parked(true),true)
  assert.equal(parked('yes'),false)
})