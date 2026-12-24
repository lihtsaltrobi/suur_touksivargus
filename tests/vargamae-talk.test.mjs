import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as K from '../public/vargamae-talk.js'

test('B1801: 18 to 25 whole quarrels in which each answers the other',()=>{
  assert.ok(K.quarrels.length>=18&&K.quarrels.length<=25);assert.equal(new Set(K.quarrels.map(q=>q.id)).size,K.quarrels.length)
  const all=K.quarrels.flatMap(q=>q.lines.map(l=>l.text));assert.equal(new Set(all).size,all.length,'no line twice')
  for(const q of K.quarrels){
    assert.ok(q.lines.length>=4&&q.lines.length<=6,q.id)
    q.lines.forEach((l,i)=>{if(i)assert.notEqual(l.who,q.lines[i-1].who,q.id);assert.ok(l.text.length<=52,l.text+' '+l.text.length);assert.match(l.text,/^[A-ZÕÄÖÜ].*[.!?]$/);assert.ok(l.long>=2.4)})
  }
  assert.equal(all.filter(t=>/Tee tööd ja näe vaeva/.test(t)).length,1)
  assert.ok(Object.values(K.others).flat().every(t=>t.length<70))
})
test('B1801: none comes again before all have been heard, nor soon over the end of a round',()=>{
  const heard=[];for(let n=40;n<60;n++){const o=K.order(n);assert.deepEqual([...o].sort((a,b)=>a-b),K.quarrels.map((_,i)=>i));heard.push(...o)}
  heard.forEach((q,i)=>{const next=heard.indexOf(q,i+1);if(next>=0)assert.ok(next-i>=6,'again after '+(next-i))})
})
test('B1801: the clock says who has the word; pauses between quarrels; the same for all',()=>{
  let talk=0,pause=0,last='';const seen=new Set(),t0=1.76e9
  for(let t=t0;t<t0+K.roundLong;t+=.5){const s=K.now(t);if(!s){pause++;continue}talk++;seen.add(s.quarrel.id);if(s.text!==last){last=s.text;assert.ok(['andres','pearu'].includes(s.who));assert.ok(K.gesture(s.who,s.k,s.line))}}
  assert.ok(seen.size>=K.quarrels.length-1);assert.ok(talk>pause);const a={...K.now(t0+3)};assert.deepEqual({...K.now(t0+3)},a)
})
