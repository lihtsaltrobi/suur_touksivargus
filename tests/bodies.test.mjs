import test from 'node:test'
import assert from 'node:assert/strict'
import {keepRecent,sweep,bodyLimit,bodyLife} from '../public/bodies.js'

test('the newest body is kept and the oldest beyond the limit is dropped',()=>{
  let bodies=[]
  const dropped=[]
  for(let i=1;i<=bodyLimit+2;i++){
    const next=keepRecent(bodies,{id:i,at:i})
    bodies=next.kept;dropped.push(...next.dropped)
  }
  assert.equal(bodies.length,bodyLimit)
  assert.equal(bodies[0].id,bodyLimit+2)
  assert.deepEqual(dropped.map(b=>b.id),[1,2])
})

test('a body is swept away once its time is up',()=>{
  const young={at:10},old={at:10-bodyLife}
  const {kept,gone}=sweep([young,old],10)
  assert.deepEqual(kept,[young])
  assert.deepEqual(gone,[old])
})
