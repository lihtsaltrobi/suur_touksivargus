import test from 'node:test'
import assert from 'node:assert/strict'
import {carefulTrip,parkedAside} from '../public/courtesy.js'
import {distance} from '../public/city.js'

test('a thank-you requires one calm trip followed by a full stop off the road',()=>{
  const t=carefulTrip()
  t.move(34,5,0)
  assert.ok(!t.qualifies(0,true))
  t.move(1,1,0)
  assert.ok(t.qualifies(0,true))
  assert.ok(!t.qualifies(2,true))
  assert.ok(!t.qualifies(0,false))
  t.contact()
  assert.ok(!t.qualifies(0,true))
  for(const [speed,impact] of [[7.1,0],[1,.1]]){
    const t=carefulTrip();t.move(45,speed,impact)
    assert.ok(!t.qualifies(0,true))
  }
})

test('parking clears the road, tracks and water',()=>{
  const tile={built:true,ways:[{line:[[30,0],[100,0]],width:6}],rails:[]}
  const town={current:()=>tile,water:()=>false}
  const parked=z=>parkedAside({x:60,z},town,distance)
  assert.equal(parked(0),false)
  assert.equal(parked(4),true)
  assert.equal(parked(11),false)
  tile.rails.push([[30,4],[100,4]])
  assert.equal(parked(4),false)
  town.water=()=>true
  assert.equal(parked(-4),false)
})