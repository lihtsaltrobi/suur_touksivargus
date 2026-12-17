// B1372: a throwing hook is skipped, the rest still run, and it is switched off after LIMIT throws in a row.
import test from 'node:test'
import assert from 'node:assert/strict'
import {onFrame,onKey,runFrame,runKey,testObject,LIMIT} from '../public/game.js'

test('a throwing hook is skipped, logged sparingly and disabled after LIMIT',t=>{
  const err=t.mock.method(console,'error',()=>{}),warn=t.mock.method(console,'warn',()=>{})
  const ran=[];let bad=0
  onFrame(1,dt=>ran.push('a'+dt))
  onFrame(2,()=>{bad++;throw new Error('boom')})
  onFrame(3,dt=>ran.push('c'+dt))
  runFrame(1)
  assert.deepEqual(ran,['a1','c1'])
  assert.equal(err.mock.callCount(),1)
  assert.match(err.mock.calls[0].arguments[0],/hook 2 \(.*hooks\.test\.mjs:\d+/)
  assert.equal(testObject().hooks.failed,1)
  for(let i=1;i<LIMIT+10;i++)runFrame(1)
  assert.equal(bad,LIMIT)
  assert.equal(err.mock.callCount(),1) // rate-limited
  assert.equal(warn.mock.callCount(),1)
  assert.equal(testObject().hooks.disabled,1)
  assert.equal(ran.length,2*(LIMIT+10))
})

test('a throwing key hook counts as not handled; a success resets its streak',t=>{
  t.mock.method(console,'error',()=>{});t.mock.method(console,'warn',()=>{})
  let n=0,later=0
  onKey(1,e=>{if(e.code==='KeyX'&&n++%2===0)throw new Error('key');return false})
  onKey(2,e=>{later++;return e.code==='KeyX'})
  assert.equal(runKey({code:'KeyX'}),true)
  assert.equal(runKey({code:'KeyY'}),false)
  assert.equal(later,2)
  for(let i=0;i<LIMIT*2;i++)runKey({code:'KeyX'})
  assert.equal(testObject().hooks.disabled,1) // alternating throws never reach LIMIT in a row
})
