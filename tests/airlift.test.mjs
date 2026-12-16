import test from 'node:test'
import assert from 'node:assert/strict'
import {pickupAllowed,inReach} from '../public/air-rules.js'

test('the rooftop call has a cooldown and only helps players near the drop',()=>{
  const p={x:0,z:0,y:16,room:'city'}
  assert.equal(pickupAllowed(p,500,500),true)
  assert.equal(pickupAllowed({...p,y:0},500,0),false)
  assert.equal(pickupAllowed(p,500,501),false)
  assert.equal(pickupAllowed({...p,ride:'Bolt'},500,0),false)
  assert.equal(inReach({...p,z:4},p),true)
  assert.equal(inReach({...p,room:'arena'},p),false)
  assert.equal(inReach({...p,y:0},p),false)
})