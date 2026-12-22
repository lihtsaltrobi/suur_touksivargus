// B1476: foreign visit motorcades in Tallinn's centre.
import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../public/projection.js'
import {inCentre,order,flags,flagOf,fight,places,gap,due} from '../public/motorcade-rules.js'

test('motorcades drive in the centre of Tallinn only',()=>{
  assert.ok(inCentre(...project([24.7453,59.4372])))
  assert.ok(inCentre(...project([24.7536,59.4329])))
  assert.equal(inCentre(...project([24.85,59.40])),false)
  assert.equal(inCentre(...project([26.72,58.38])),false)
})
test('police lead and close the line, the black SUVs ride in between, each a gap apart',()=>{
  assert.deepEqual(order,['police','suv','suv','police'])
  assert.deepEqual(places(100).map(c=>c.s),[100,100-gap,100-2*gap,100-3*gap])
})
test('every guest has a flag in two or three colours',()=>{
  for(const [name,kind,c] of flags){assert.ok(name&&['h','v','cross'].includes(kind));assert.ok(c.length>=2&&c.length<=3)}
  assert.ok(flags.includes(flagOf(123456)))
})
test('the guards are beaten more often by an armed player, and a lost fight hurts more',()=>{
  assert.equal(fight(.4).won,false);assert.equal(fight(.4,true).won,true)
  assert.ok(fight(.9).health>fight(.1).health)
})

test('B1754: one motorcade a visit, at most one in 45 minutes',()=>{
  assert.ok(due({day:3},null));assert.ok(!due({day:3},3));assert.ok(due({day:4},3));assert.ok(!due(null,3))
})
