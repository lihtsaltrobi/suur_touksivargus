import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {animalKind,animal,kinds,flee,perch,scare,flightTime} from '../public/animals.js'

test('the seed cycles through every kind of animal',()=>{
  const seen=new Set()
  for(let seed=0;seed<8;seed++)seen.add(animalKind(seed))
  assert.deepEqual([...seen].sort(),Object.keys(kinds).sort())
})

test('every animal builds, stands on its legs and animates',()=>{
  for(const kind of Object.keys(kinds)){
    const o=animal(new T.Group(),kind)
    assert.ok(o.children.length>=6,kind+' has too few parts')
    o.userData.animate(1.2)
    assert.ok(o.position.y>=0)
  }
})

test('a pigeon takes off only when a player comes close, and lands eight metres away',()=>{
  const resting={x:0,z:0}
  assert.equal(flee(resting,{x:10,z:0},5),resting)
  const flight=flee(resting,{x:scare-1,z:0},5)
  assert.ok(Math.abs(flight.x+8)<1e-9,'flew to '+flight.x)
  assert.equal(flight.until,5+flightTime)
  assert.equal(flee(flight,{x:flight.x,z:0},6),flight)
})

test('during the flight the pigeon rises along an arc and is down when it lands',()=>{
  const flight=flee({x:0,z:0},{x:1,z:0},0)
  const mid=perch(flight,flightTime/2),end=perch(flight,flightTime)
  assert.ok(mid.flying&&mid.y>2)
  assert.ok(!end.flying&&end.y===0&&Math.abs(end.x-flight.x)<1e-9)
})
