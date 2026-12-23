// B1544: a player walled in climbs out to the nearest street.
import test from 'node:test'
import assert from 'node:assert/strict'
import {trapped,wayOut} from '../public/escape-rules.js'

const box=(x0,z0,x1,z1,h)=>({line:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],h,minX:x0,maxX:x1,minZ:z0,maxZ:z1})
test('inside a house below its roof is stuck, on the street is not',()=>{
  const house=box(0,0,10,10,12)
  const road=(x,z)=>x>15
  assert.equal(trapped([house],5,0,5,road),true)
  assert.equal(trapped([house],20,0,5,road),false)
})
test('a closed courtyard with high walls all round is stuck, a low wall is not',()=>{
  const ring=[box(-10,-10,10,-2,12),box(-10,2,10,10,12),box(-10,-10,-2,10,12),box(2,-10,10,10,12)]
  const road=(x,z)=>Math.hypot(x,z)>12
  assert.equal(trapped(ring,0,0,0,road),true)
  const low=ring.map(b=>({...b,h:1.5}))
  assert.equal(trapped(low,0,0,0,road),false)
})
test('B968: at a room door between high walls E goes in, but inside a house it still climbs out',()=>{
  const ring=[box(-10,-10,10,-2,12),box(-10,2,10,10,12),box(-10,-10,-2,10,12),box(2,-10,10,10,12)]
  const road=(x,z)=>Math.hypot(x,z)>12
  assert.equal(trapped(ring,0,0,0,road,true),false)
  assert.equal(trapped(ring,0,0,5,road,true),true)
})
test('B1688: huts that stand free shut nobody in, but standing inside one is stuck',()=>{
  const ring=[box(-10,-10,10,-2,12),box(-10,2,10,10,12),box(-10,-10,-2,10,12),box(2,-10,10,10,12)].map(b=>({...b,free:true}))
  const road=(x,z)=>Math.hypot(x,z)>12
  assert.equal(trapped(ring,0,0,0,road),false)
  assert.equal(trapped(ring,0,0,5,road),true)
})
test('open ground with no walls is not stuck, even far from a street',()=>{
  assert.equal(trapped([],0,0,0,()=>false),false)
})
test('the way out is the nearest free spot on a street',()=>{
  const house=box(0,0,10,10,12),onRoad=(x,z)=>z>12
  const s=wayOut([house],5,5,()=>0,onRoad)
  assert.ok(s&&s.z>12&&s.z<20)
  assert.equal(wayOut([house],5,5,()=>0,()=>false),null)
})
