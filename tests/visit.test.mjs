import test from 'node:test'
import assert from 'node:assert/strict'
import {visits} from '../public/visit-rules.js'

// B993: a plugin's leave() closes only its own visit, after the frame, never a room entered later.
test('leave closes its own visit after the current frame', async()=>{
  let closed=0
  const v=visits(()=>{closed++;v.close()}),leave=v.open()
  const done=leave()
  assert.equal(closed,0)
  assert.equal(await done,true)
  assert.equal(closed,1)
  assert.equal(await leave(),false)
  assert.equal(closed,1)
})
test('a stale leave after leaving and entering another room closes nothing', async()=>{
  let closed=0
  const v=visits(()=>{closed++;v.close()}),old=v.open()
  v.close()
  const next=v.open()
  assert.equal(await old(),false)
  assert.equal(closed,0)
  assert.equal(await next(),true)
  assert.equal(closed,1)
})
test('a leave asked for in the frame the player walked out is dropped', async()=>{
  let closed=0
  const v=visits(()=>{closed++;v.close()}),leave=v.open()
  const late=leave()
  v.close();v.open()
  assert.equal(await late,false)
  assert.equal(closed,0)
})
