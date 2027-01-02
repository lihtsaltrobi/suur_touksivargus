// B1385: the smoothness reports hold numbers only and cannot be used to smuggle anything else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {summary,card,clean,kept} from '../public/pace-rules.js'
import {pace} from '../server/msg/pace.mjs'
import {paceBook} from '../server/pace.mjs'

test('a minute of frames becomes a rate, a middle, a slow edge and the hitches',()=>{
  const s=summary([...Array(95).fill(16),...Array(4).fill(50),250,5000])
  assert.equal(s.ms,16);assert.equal(s.worst,250);assert.equal(s.long,1);assert.equal(s.slow,50)
  assert.ok(s.fps>=49&&s.fps<=52);assert.equal(summary([16,16]),null)
})
test('only the maker of the graphics card is told',()=>{
  assert.equal(card('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11)'),'intel')
  assert.equal(card('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))'),'tarkvara')
  assert.equal(card('AMD Radeon RX'),'amd');assert.equal(card('Foo 9'),'muu');assert.equal(card(''),'teadmata')
})
test('a report keeps known numbers in their range and drops the rest',()=>{
  assert.deepEqual(clean({fps:60,ms:16.66,name:'Anu',card:'<b>',w:1e9,tex:'9'}),{fps:60,ms:16.7})
  // B1837: the version of the page, which may be older than the server's.
  assert.deepEqual(clean({fps:60,build:'e22fd30ff6e8928460d978048792e2890cea6463',room:1}),{fps:60,room:1,build:'e22fd30'})
  assert.deepEqual(clean({fps:60,build:'<b>'}),{fps:60});assert.deepEqual(clean({fps:60,build:7}),{fps:60})
  assert.equal(clean({name:'x'}),null);assert.equal(clean(null),null);assert.deepEqual(clean({lost:1,tex:900}),{lost:1,tex:900})
})
test('the server keeps the last reports, one per visit in twenty seconds, without a name',()=>{
  const c={},at=Date.UTC(2026,11,17),w={paces:paceBook(':memory:','abc1234')},list=()=>w.paces.list()
  pace.pace({pace:{fps:30}},{now:at,c,w,p:{name:'Anu'}});pace.pace({pace:{fps:31}},{now:at+5000,c,w});pace.pace({pace:{fps:32}},{now:at+21000,c,w})
  assert.deepEqual(list().map(r=>r.fps),[30,32]);assert.equal(list()[0].visit,list()[1].visit)
  assert.deepEqual(list()[0],{at:'2026-12-17T00:00:00Z',build:'?',server:'abc1234',visit:c.paceTag,fps:30})
  for(let i=0;i<kept+20;i++)pace.pace({pace:{fps:9}},{now:at,c:{},w})
  assert.equal(list().length,kept)
})
test('B2456 a report tells how long plain stand-ins were seen after the start, and only a sensible number', () => {
  assert.equal(clean({fps:60,plain:31.26}).plain,31.3)
  assert.equal(clean({fps:60,plain:-1}).plain,undefined)
})
