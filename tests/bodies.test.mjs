import test from 'node:test'
import assert from 'node:assert/strict'
import {keepRecent,sweep,bodyLimit,bodyLife,fallen,dead} from '../public/bodies.js'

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

test('B940: the dead lie still until the respawn; a fall and a knockout stand up',()=>{
  const t=1e6
  // Dead: lying (tumble age held at 1.1 s, before the B-tumble recovery) for as long as q.dead is set.
  for(const after of [0,500,1650,3000,4900,20000]){
    const f=fallen({dead:t,fall:t},t+after)
    assert.ok(f&&f.dead&&f.age<=1.1&&f.since===t,String(after))
  }
  assert.equal(dead({dead:t}),true);assert.equal(dead({dead:0}),false);assert.equal(dead({}),false)
  // An ordinary fall stands up after 1.65 s.
  assert.ok(fallen({fall:t},t+1000));assert.equal(fallen({fall:t},t+1700),null)
  assert.equal(fallen({fall:0},t),null)
  // A B869 knockout lies for 4 s, then stands (age past 1.1 into the recovery), then is up.
  assert.ok(fallen({ko:t,fall:t},t+3900).age>1.1);assert.equal(fallen({ko:t,fall:t},t+4100),null)
  // Respawned: dead cleared, standing at once.
  assert.equal(fallen({dead:0,fall:0},t+5000),null)
})
