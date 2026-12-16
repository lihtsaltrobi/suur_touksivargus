import test from 'node:test'
import assert from 'node:assert/strict'
import {pursuit,grabbed,grabTime,crimes,threatAngle,response,maxWanted} from '../public/chase.js'

test('the response grows with the stars: patrol, K-komando in a van, then KAPO',()=>{
  assert.deepEqual([response(5).label,response(5).officers,response(5).van],['POLITSEI',1,false])
  assert.equal(response(15).officers,2)
  const squad=response(25)
  assert.ok(squad.label==='K-KOMANDO'&&squad.officers===3&&squad.van&&squad.hp>response(5).hp)
  const top=response(maxWanted)
  assert.ok(top.label==='KAPO'&&top.officers===4&&top.hp>squad.hp)
})

// A player with a=0 faces -z and has +x on the right.
test('the threat arrow points ahead, right or behind according to where the shooter stands',()=>{
  const player={x:0,z:0,a:0}
  assert.ok(Math.abs(threatAngle(player,{x:0,z:-5}))<1e-9)
  assert.ok(Math.abs(threatAngle(player,{x:5,z:0})-Math.PI/2)<1e-9)
  assert.ok(Math.abs(Math.abs(threatAngle(player,{x:0,z:5}))-Math.PI)<1e-9)
  assert.ok(Math.abs(threatAngle({x:0,z:0,a:Math.PI/2},{x:-5,z:0}))<1e-9)
})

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
