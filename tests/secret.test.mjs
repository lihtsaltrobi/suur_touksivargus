import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,revive,talk,line,check,solve,known,canKnock,open,buy,questions,smallTalk,price,reach,exact,tape,dealers,route,villem,cellar} from '../public/secret-rules.js'

const rightAnswers=questions.map(q=>q.right)
test('two small talks, the riddle from the third until solved, then the hint',()=>{
  const s=fresh()
  assert.equal(talk(s),'small');assert.equal(line(s),smallTalk[0])
  assert.equal(talk(s),'small');assert.equal(line(s),smallTalk[1])
  assert.equal(talk(s),'quiz');assert.equal(s.talks,3)
  assert.ok(!solve(s,[rightAnswers[0],(rightAnswers[1]+1)%3,rightAnswers[2]]),'one wrong answer fails')
  assert.equal(talk(s),'quiz','asked again next time')
  assert.ok(solve(s,rightAnswers));assert.equal(talk(s),'hint');assert.equal(s.talks,5)
})
test('answers stop at the first wrong one and need all three',()=>{
  assert.equal(check([]),null)
  assert.equal(check([rightAnswers[0]]),null)
  assert.equal(check([(rightAnswers[0]+2)%3]),false)
  assert.equal(check(rightAnswers),true)
  for(const q of questions)assert.equal(q.a.length,3)
  assert.ok(!solve(fresh(),rightAnswers.slice(0,2)))
})
test('the door: solvers from a few steps, anyone standing right at it',()=>{
  const s=fresh(),t=fresh()
  solve(s,rightAnswers)
  assert.ok(canKnock(s,reach-.1)&&!canKnock(s,reach+.1))
  assert.ok(!canKnock(t,reach-.1)&&canKnock(t,exact-.1))
  assert.equal(open(t),true,'found alone');assert.ok(known(t));assert.ok(canKnock(t,reach-.1))
  assert.equal(open(t),false);assert.equal(open(s),false);assert.equal(t.opened,2)
})
test('the odd item costs money once per buy; the save survives revive',()=>{
  const s=fresh()
  assert.equal(buy(s,price-1),0);assert.equal(s.have,0)
  assert.equal(buy(s,price),price);assert.equal(s.have,1)
  talk(s);solve(s,rightAnswers)
  assert.deepEqual(revive(JSON.parse(JSON.stringify(s))),s)
  assert.deepEqual(revive({talks:-3,have:'x',solved:1}),{...fresh(),solved:true})
  assert.deepEqual(revive(null),fresh())
})
test('fictional dealers by town on the tape, a hook for the inter-town run, far-apart places',()=>{
  assert.ok(dealers.length>=3&&new Set(dealers.map(d=>d.town)).size===dealers.length)
  for(const d of dealers)assert.ok(tape().includes(d.town+': '+d.name))
  assert.equal(route.start,null)
  assert.ok(Math.hypot(villem.x-cellar.x,villem.z-cellar.z)>300)
  assert.ok(Math.hypot(cellar.door.x-cellar.x,cellar.door.z-cellar.z)>1.2)
})
