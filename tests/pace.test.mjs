// B1385: the smoothness reports hold numbers only and cannot be used to smuggle anything else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {summary,card,clean,kept} from '../public/pace-rules.js'
import {pace,paces} from '../server/msg/pace.mjs'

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
  assert.equal(clean({name:'x'}),null);assert.equal(clean(null),null);assert.deepEqual(clean({lost:1,tex:900}),{lost:1,tex:900})
})
test('the server keeps the last reports, one per visit in twenty seconds, without a name',()=>{
  const c={},at=Date.UTC(2026,11,17)
  pace.pace({pace:{fps:30}},{now:at,c,p:{name:'Anu'}});pace.pace({pace:{fps:31}},{now:at+5000,c});pace.pace({pace:{fps:32}},{now:at+21000,c})
  assert.deepEqual(paces().map(r=>r.fps),[30,32]);assert.equal(paces()[0].visit,paces()[1].visit)
  assert.deepEqual(Object.keys(paces()[0]).sort(),['at','fps','visit'])
  for(let i=0;i<kept+20;i++)pace.pace({pace:{fps:9}},{now:at,c:{}})
  assert.equal(paces().length,kept)
})
