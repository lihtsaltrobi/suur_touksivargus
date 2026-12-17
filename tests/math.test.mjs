import test from 'node:test'
import assert from 'node:assert/strict'
import {math,questions,scoreRound,bonus,weekKey,isoWeek,nextWeek,sunday,winner,rollover,holds,ranked} from '../public/math-rules.js'
import {mathContest} from '../server/math.mjs'

test('questions come from the seed and always have whole answers', () => {
  assert.deepEqual(questions(42),questions(42))
  assert.notDeepEqual(questions(42,20),questions(43,20))
  const qs=questions(7)
  assert.equal(qs.length,math.count)
  assert.deepEqual(new Set(qs.map(q=>q.op)),new Set(['+','−','×','÷']))
  for(const {a,b,op,answer} of qs){
    assert.ok(Number.isInteger(answer)&&answer>=0)
    assert.equal(answer,op==='+'?a+b:op==='−'?a-b:op==='×'?a*b:a/b)
  }
})
test('score counts right answers with a small speed bonus', () => {
  const qs=questions(5),right=(i,t)=>[qs[i].answer,t]
  assert.equal(bonus(400),3);assert.equal(bonus(2500),1);assert.equal(bonus(9000),0)
  // 0.5 s right (13), 2.5 s right (11), wrong, 5 s right (10).
  const r=scoreRound(5,[right(0,500),right(1,3000),[qs[2].answer+1,4000],right(3,9000)],10000)
  assert.deepEqual(r,{score:34,correct:3,answered:4})
  // Answers after the bell do not count; a claimed score field means nothing.
  assert.equal(scoreRound(5,[right(0,500),right(1,61000)],70000).correct,1)
})
test('forged timings are rejected', () => {
  const qs=questions(9),all=qs.slice(0,100).map((q,i)=>[q.answer,(i+1)*500])
  assert.equal(scoreRound(9,all,1000).error,'Clock ahead')
  assert.equal(scoreRound(9,[[qs[0].answer,500],[qs[1].answer,600]],5000).error,'Too fast')
  assert.equal(scoreRound(9,[[1.5,500]],5000).error,'Bad answers')
  assert.equal(scoreRound(9,{score:9999},5000).error,'Bad answers')
})
test('week keys follow ISO weeks in Tallinn time', () => {
  assert.equal(isoWeek(2026,12,17),'2026-W51')
  assert.equal(isoWeek(2027,1,1),'2026-W53')
  assert.equal(isoWeek(2027,1,4),'2027-W01')
  // Sunday 23:30 UTC is already Monday in Tallinn.
  assert.equal(weekKey(Date.UTC(2026,11,20,23,30)),'2026-W52')
  assert.equal(weekKey(Date.UTC(2026,11,20,21,30)),'2026-W51')
  assert.equal(nextWeek('2026-W51'),'2026-W52')
  assert.equal(nextWeek('2026-W53'),'2027-W01')
  assert.equal(sunday('2026-W52'),'27.12.2026')
})
test('the week winner holds the house only through the next week', () => {
  const rows=[{name:'B',score:50,at:2},{name:'A',score:80,at:3},{name:'C',score:80,at:4}]
  assert.equal(winner(rows).name,'A')
  assert.equal(winner([{name:'Z',score:0,at:1}]),null)
  assert.deepEqual(ranked(rows).map(r=>r.name),['A','C','B'])
  assert.equal(rollover('2026-W51',rows,'2026-W51'),null)
  const r=rollover('2026-W51',rows,'2026-W52')
  assert.deepEqual(r,{week:'2026-W52',holder:{name:'A',week:'2026-W52'}})
  assert.ok(holds(r.holder,'2026-W52',' a '))
  assert.ok(!holds(r.holder,'2026-W52','B'))
  assert.ok(!holds(r.holder,'2026-W53','A'))
  // B1368: a holder with an identity is only that identity; the name alone no longer opens the house.
  const h=rollover('2026-W51',[{name:'A',who:'id:aaaaaaaaaaaa',score:5,at:1}],'2026-W52').holder
  assert.ok(holds(h,'2026-W52','B','id:aaaaaaaaaaaa'));assert.ok(!holds(h,'2026-W52','A','id:bbbbbbbbbbbb'));assert.ok(!holds(h,'2026-W52','A'))
  // Nobody played: the rights lapse.
  assert.deepEqual(rollover('2026-W52',[],'2026-W53'),{week:'2026-W53',holder:null})
})
test('the server deals the seed, scores once and rolls the week over', () => {
  const c=mathContest(),t=Date.UTC(2026,11,16,12),a={id:1,uid:'ann_________',name:'Ann'},b={id:2,uid:'bob_________',name:'Bob'}
  const ra=c.start(a,t),rb=c.start(b,t)
  const qa=questions(ra.seed),qb=questions(rb.seed)
  assert.equal(c.start(a,t+100).error,'Wait a moment')
  assert.equal(c.submit(a,qa.slice(0,5).map((q,i)=>[q.answer,(i+1)*800]),t+5000).correct,5)
  assert.equal(c.submit(a,[],t+6000).error,'No round')
  assert.equal(c.submit(b,qb.slice(0,3).map((q,i)=>[q.answer,(i+1)*800]),t+5000).correct,3)
  assert.deepEqual(c.view(t).board.map(r=>r.name),['Ann','Bob'])
  assert.equal(c.view(t).holder,null)
  assert.ok(!c.holds(a,t))
  c.shift(7*864e5)
  const v=c.view(t)
  assert.equal(v.holder.name,'Ann');assert.equal(v.board.length,0)
  assert.ok(c.holds({...a,name:'Renamed'},t));assert.ok(!c.holds(b,t))
  assert.ok(!c.holds({...b,name:'Ann'},t),'the holder\'s name is not enough');assert.equal(v.holder.by,'ann_________')
  // Another empty week: Ann's rights end.
  c.shift(7*864e5)
  assert.equal(c.view(t).holder,null)
  c.close()
})
