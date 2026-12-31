import test from 'node:test'
import assert from 'node:assert/strict'
import {pursuit,grabbed,grabTime,crimes,threatAngle,response,escalate,maxWanted} from '../public/chase.js'

test('the response grows with the stars: patrol up to three, K-komando in a van at four, KAPO at five, all there is at six',()=>{
  assert.deepEqual([response(5).label,response(5).officers,response(5).van],['POLITSEI',1,false])
  assert.equal(response(15).officers,2)
  assert.deepEqual([response(25).label,response(25).officers,response(25).van],['POLITSEI',3,false])
  const squad=response(35)
  assert.ok(squad.label==='K-KOMANDO'&&squad.officers===3&&squad.van&&squad.hp>response(5).hp)
  const top=response(maxWanted)
  assert.ok(top.label==='KAPO'&&top.officers===6&&top.hp>squad.hp)
})

test('the first crime is a full star and repeating it adds less than a new kind of crime',()=>{
  assert.equal(escalate(0,crimes.shooting,''),10)
  const repeated=escalate(10,crimes.shooting,crimes.shooting)
  const switched=escalate(10,crimes.theft,crimes.shooting)
  assert.ok(repeated<switched&&switched<20)
  assert.equal(escalate(maxWanted-1,crimes.theft,crimes.shooting),maxWanted)
})

test('it takes a long run of shooting before K-komando and KAPO answer',()=>{
  let wanted=0,shots=0
  while(response(wanted).label==='POLITSEI'){wanted=escalate(wanted,crimes.shooting,shots?crimes.shooting:'');shots++}
  assert.ok(shots>=6,'K-komando came after '+shots+' shots')
  while(response(wanted).label!=='KAPO'){wanted=escalate(wanted,crimes.shooting,crimes.shooting);shots++}
  assert.ok(shots>=9,'KAPO came after '+shots+' shots')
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
  assert.equal(pursuit(17.2,crimes.shooting,null,0),'Tulistamine')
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
