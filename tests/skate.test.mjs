import test from 'node:test'
import assert from 'node:assert/strict'
import {jump,rider,ride,trick,floor} from '../public/plugins/skate/run.js'

function land(s,dt=1/60){
  for(let i=0;i<120;i++){
    const result=ride(s,dt,0,0)
    if(result)return result
  }
  assert.fail('did not land')
}

test('two distinct tricks double the score once on landing',()=>{
  const s=rider(0)
  assert.equal(trick(s.flight,'KeyF'),false)
  jump(s)
  assert.ok(trick(s.flight,'KeyQ'))
  assert.equal(trick(s.flight,'KeyQ'),false)
  assert.ok(trick(s.flight,'KeyF'))
  assert.equal(land(s).points,500)
  assert.equal(ride(s,.05,0,0),undefined)
  assert.equal(s.y,floor(s.z))
})

test('a late flip or a collision loses the combo',()=>{
  const s=rider(0)
  jump(s)
  for(let i=0;i<10;i++)ride(s,.07,0,0)
  jump(s)
  trick(s.flight,'KeyQ')
  assert.equal(land(s).points,0)
  s.z=-21;s.speed=8
  jump(s)
  assert.equal(land(s).points,0)
  assert.equal(s.z,-21.4)
})

test('the ramp launches in either direction at speed, including on slow frames',()=>{
  for(const d of [1,-1]){
    const s=rider(2)
    s.z*=d
    for(let i=0;i<50&&!s.flight;i++)ride(s,.075,d===1?0:Math.PI,1)
    assert.ok(s.flight?.ramp)
    assert.ok(s.y>floor(0))
    trick(s.flight,'KeyF')
    trick(s.flight,'KeyQ')
    assert.equal(land(s,.075).points,600)
  }
})