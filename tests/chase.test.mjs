import test from 'node:test'
import assert from 'node:assert/strict'
import {pursuit,grabbed,grabTime,crimes} from '../public/chase.js'

test('the pursuit line names the crime and the seconds left, and clears when the chase is over',()=>{
  assert.equal(pursuit(17.2,crimes.shooting),'Shooting · 18 s')
  assert.equal(pursuit(0,crimes.shooting),'')
})

test('an officer in reach for long enough makes the arrest',()=>{
  let held={grab:0,busted:false}
  const steps=Math.round(grabTime/.1)
  for(let i=1;i<steps;i++)held=grabbed(held.grab,.1,true)
  assert.equal(held.busted,false)
  held=grabbed(held.grab,.1,true)
  assert.equal(held.busted,true)
})

test('breaking out of reach resets the grab',()=>{
  const held=grabbed(1,.1,false)
  assert.deepEqual(held,{grab:0,busted:false})
})
