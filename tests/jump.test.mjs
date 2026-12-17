import test from 'node:test'
import assert from 'node:assert/strict'
import {T,person} from '../public/art.js'
import {jumpPose} from '../public/jump.js'

function frame(ms,props={}){
  const actor=person(new T.Group())
  actor.userData.animate(.5,false,false,props.carry)
  jumpPose(actor,{jump:1000,...props},1000+ms)
  const {legs,shins,forearms}=actor.userData.joints
  return [actor.position.y,legs[1].rotation.x,shins[1].rotation.x,forearms[0].rotation.x]
}

test('a jump tucks the leading knee, extends on descent and lands on actual contact',()=>{
  const idle=frame(-1),up=frame(300),down=frame(760)
  assert.deepEqual(frame(0),idle)
  assert.ok(up[1]>.95&&up[2]<-1&&up[3]>.5)
  assert.ok(down[1]<up[1]&&down[2]>up[2])
  for(const landed of [1450,1800,2300]){
    assert.ok(frame(landed-1000+65,{landed})[0]<-.1)
    assert.deepEqual(frame(landed-1000+230,{landed}),idle)
  }
})

test('a crate keeps both hands occupied and other poses override the jump',()=>{
  const idle=frame(-1)
  assert.equal(frame(300,{carry:true})[3],idle[3])
  for(const flag of ['ride','bench','seat','climb','swimming','boat','bus','heli'])
    assert.deepEqual(frame(300,{[flag]:true}),idle)
  assert.deepEqual(frame(4000),idle)
})
