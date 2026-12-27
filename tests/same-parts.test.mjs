// B1982: a player is made anew when a part of the look is another, and only then (sync.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {newParts,textOnce} from '../public/same-parts.js'

test('the first look and every change count once, nothing in its different forms is the same',()=>{
  const was=[]
  assert.equal(newParts(was,[1,'a',undefined,false]),true);assert.equal(newParts(was,[1,'a',null,false]),false);assert.equal(newParts(was,[1,'a','',false]),false)
  assert.equal(newParts(was,[1,'b','',false]),true);assert.equal(newParts(was,[1,'b','',false]),false)
  assert.equal(newParts(was,[1,'b','',0]),true);assert.equal(newParts(was,[1,'b']),true);assert.equal(newParts(was,[1,'b']),false)
  assert.equal(newParts(was,[NaN,'b']),true);assert.equal(newParts(was,[NaN,'b']),false,'no number is not a change for ever')
})
test('the text of a profile is made once for each object',()=>{
  const text=textOnce();let n=0;const q={toJSON(){n++;return {hair:1}}}
  assert.equal(text(q),'{"hair":1}');text(q);assert.equal(n,1);assert.equal(text({hair:2}),'{"hair":2}');assert.equal(text(undefined),'')
})
test('nobody changes a player\'s profile in place, or it would not be seen',()=>{
  const dir=new URL('../public/',import.meta.url)
  for(const f of readdirSync(dir))if(f.endsWith('.js')){
    const s=readFileSync(new URL(f,dir),'utf8')
    assert.doesNotMatch(s,/\b(p|q|player)\.profile(\.\w+|\[[^\]]+\])\s*=[^=]/,f);assert.doesNotMatch(s,/Object\.assign\(\w+(\.p)?\.profile\b/,f)
  }
})
