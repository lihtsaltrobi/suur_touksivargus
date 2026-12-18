import test from 'node:test'
import assert from 'node:assert/strict'
import {levels,labels,known,nextLevel,effect} from '../public/hitfx-rules.js'

test('hit effect levels cycle and unknown values fall back to modest',()=>{
  assert.deepEqual(levels.map(l=>labels[l]),['Väljas','Tagasihoidlik','Tugev'])
  assert.equal(known('nonsense'),'modest');assert.equal(known(null),'modest')
  assert.equal(nextLevel('off'),'modest');assert.equal(nextLevel('modest'),'strong');assert.equal(nextLevel('strong'),'off')
})
test('modest keeps the red flash only for hits taken, off shows nothing',()=>{
  assert.deepEqual([effect('modest','taken').flash,effect('modest','landed').flash],[true,false])
  for(const kind of ['taken','landed']){
    const off=effect('off',kind),mod=effect('modest',kind)
    assert.equal(off.flash,false)
    for(const e of [off,mod])assert.deepEqual([e.shards,e.stars,e.shake,e.stop],[0,0,0,0])
  }
})
test('B1168 a hit you land marks the crosshair and ticks from modest up; one you take does not',()=>{
  for(const l of ['modest','strong']){
    assert.deepEqual([effect(l,'landed').mark,effect(l,'landed',true).mark,effect(l,'landed').tick],['body','head',true])
    assert.deepEqual([effect(l,'taken').mark,effect(l,'taken').tick],['',false])
  }
  assert.deepEqual([effect('off','landed').mark,effect('off','landed').tick],['',false])
})
test('strong adds a burst, a short shake and a ~60 ms hit-stop, bigger for headshots',()=>{
  const t=effect('strong','taken'),l=effect('strong','landed'),h=effect('strong','landed',true)
  assert.equal(t.flash,true);assert.equal(l.flash,false)
  for(const e of [t,l,h]){assert.equal(e.stop,60);assert.ok(e.shards>0&&e.stars>0&&e.shake>0&&e.shake<=.3)}
  assert.ok(h.shards>l.shards&&h.size>l.size)
  // No blood: every burst colour is bright and none is a dark red.
  for(const c of t.colors){const r=c>>16,g=c>>8&255;assert.ok(!(r>150&&g<80),c.toString(16))}
})
