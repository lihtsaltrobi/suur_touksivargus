import {test} from 'node:test'
import assert from 'node:assert/strict'
import {throwOf,hopAt,backIn} from '../public/throw-rules.js'
test('a nudge only moves one a little, a faster car throws further, never without end',()=>{
  assert.equal(throwOf(2).hard,false);assert.ok(throwOf(2).distance<.6)
  assert.ok(Math.abs(throwOf(3).distance-.69)<.01&&throwOf(3).hard)
  const d=[3,5,7,9,20,50].map(v=>throwOf(v).distance);for(let i=1;i<d.length;i++)assert.ok(d[i]>=d[i-1])
  assert.equal(d.at(-1),7)
})
test('thrown up over the bonnet one comes down again before the way is over',()=>{
  const t=throwOf(14);let top=0
  for(let a=0;a<=t.duration;a+=.01)top=Math.max(top,hopAt(t,a))
  assert.ok(top>1&&top<1.11);assert.equal(hopAt(t,t.duration),0);assert.equal(hopAt(t,0),0);assert.equal(hopAt(throwOf(4),.2),0)
})
test('who was thrown far takes longer to be back on the way',()=>{assert.equal(backIn(1),1.35);assert.ok(7/backIn(7)<=1.6+1e-9)})
