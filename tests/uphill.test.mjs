import test from 'node:test'
import assert from 'node:assert/strict'
import {climb,rest,slope,climbed,rested,pace,weary} from '../public/uphill-rules.js'

test('only a real rise of the ground is uphill',()=>{
  assert.equal(slope(1.5,.15),'up')
  assert.equal(slope(1.5,-.15),'down')
  assert.equal(slope(1.5,.02),'flat')
  assert.equal(slope(0,1),'flat')
})
test('the Vanemuise hill (13.5 m in 145 m) tires a walker and spends a runner',()=>{
  let walk=1,run=1
  for(let m=0;m<13.5;m+=.15){walk=climbed(walk,.15,false,false);run=climbed(run,.15,true,false)}
  assert.ok(weary(walk)&&walk>0,String(walk));assert.equal(run,0)
  assert.ok(pace(walk)<.85&&pace(run)<pace(walk)&&pace(run)>.5)
  assert.ok(climbed(1,5,true,true)>climbed(1,5,true,false),'a boost drink halves the effort')
})
test('flat ground, downhill and above all a rest bring the legs back, never over full',()=>{
  for(const how of Object.keys(rest)){
    assert.ok(rested(.2,1,how)>.2);assert.equal(rested(.99,60,how),1)
  }
  assert.ok(rested(0,2,'bench')>rested(0,2,'still')&&rested(0,2,'still')>rested(0,2,'walk')&&rested(0,2,'walk')>rested(0,2,'sprint'))
  assert.equal(pace(1),1);assert.equal(pace(.5),1);assert.ok(climb.sprint<climb.walk)
})
