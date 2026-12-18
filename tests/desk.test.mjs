import test from 'node:test'
import assert from 'node:assert/strict'
import {tickets,check,passed,solves,known,show,desks,levels,levelOf,ai,questions,oops} from '../public/desk-rules.js'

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
test('a hand-written ticket is solved only by its passing choice, in the right shape',()=>{
  for(const t of tickets){
    const right=t.findings?t.findings.flatMap(([,ok],i)=>ok?[i]:[]):t.options.findIndex((_,i)=>passed(check(t,i)))
    assert.ok(solves(t,right),t.id)
    for(const bad of t.findings?[[],[0,1,2,3],right.slice(1),3,null]:[0,-1,9,'2',[right],null])assert.equal(solves(t,bad),false,t.id+' '+JSON.stringify(bad))
  }
})
test('B1566: four levels, pay grows with them, and the AI earns half',()=>{
  assert.deepEqual(levels.map(l=>l.id),['junior','mid','senior','arhitekt'])
  for(let i=1;i<levels.length;i++)assert.ok(levels[i].from>levels[i-1].from&&levels[i].pay>levels[i-1].pay)
  assert.deepEqual([0,24,25,74,75,199,200,5000].map(levelOf),[0,0,1,1,2,2,3,3])
  assert.deepEqual(levels.map(l=>l.pay),[5,12,25,32])
  assert.deepEqual(levels.map((_,i)=>ai.pay(i)),[2,6,12,16])
  for(const q of questions){assert.equal(q.options.length,4,q.q);assert.equal(q.replies.length,4,q.q)}
  assert.ok(oops.length>=3&&ai.step===120000)
})
test('saved progress keeps known tickets only, and each desk has its own chair',()=>{
  assert.deepEqual(known([tickets[1].id,'X-1',5,tickets[1].id]),[tickets[1].id]);for(const bad of [null,'x',{}])assert.deepEqual(known(bad),[])
  assert.equal(new Set(desks.map(String)).size,7)
})
