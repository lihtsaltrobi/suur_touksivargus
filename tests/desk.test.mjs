import test from 'node:test'
import assert from 'node:assert/strict'
import {tickets,check,passed,submit,known,show,desks} from '../public/desk-rules.js'

test('every coding ticket starts broken and has exactly one option that passes',()=>{
  for(const t of tickets.filter(t=>t.options)){
    assert.equal(passed(check(t,0)),false,t.id)
    assert.equal(t.options.filter((_,i)=>passed(check(t,i))).length,1,t.id)
    assert.ok(t.code(t.options[0][0]).includes(t.options[0][0]))
    // Repeated runs give the same answer and leave the test data alone.
    assert.deepEqual(check(t,0),check(t,0))
  }
  assert.equal(new Set(tickets.map(t=>t.id)).size,tickets.length)
})
test('a failed test says what came out and what should have',()=>{
  const t=tickets[0]
  assert.equal(check(t,0)[0].text,'hind(0) → 3 · peaks olema 1');assert.equal(check(t,1)[1].text,'hind(5) → 11')
  assert.equal(show([3,4]),'[3, 4]');assert.equal(show(true),'jah');assert.equal(show(NaN),'NaN')
})
test('the analysis needs all right findings and no wrong ones, without naming the missing one',()=>{
  const t=tickets.find(t=>t.findings),right=t.findings.flatMap(([,ok],i)=>ok?[i]:[])
  assert.ok(passed(check(t,right)));assert.equal(passed(check(t,[])),false)
  for(const bad of [[right[0]],[0,1,2,3],[1]])assert.equal(passed(check(t,bad)),false,bad.join())
  assert.ok(!check(t,[right[0]]).some(r=>r.text.includes(t.findings[right[1]][0])))
})
test('a ticket pays once, and only with passing tests',()=>{
  const stats={money:0},done=[],t=tickets[0],good=t.options.findIndex((_,i)=>passed(check(t,i)))
  assert.equal(submit(t,0,done,stats),0);assert.equal(submit(t,good,done,stats),t.pay)
  assert.equal(submit(t,good,done,stats),0);assert.deepEqual([stats.money,done],[t.pay,[t.id]])
})
test('saved progress keeps known tickets only, and each desk has its own chair',()=>{
  assert.deepEqual(known([tickets[1].id,'X-1',5,tickets[1].id]),[tickets[1].id]);for(const bad of [null,'x',{}])assert.deepEqual(known(bad),[])
  assert.equal(new Set(desks.map(String)).size,7)
})
