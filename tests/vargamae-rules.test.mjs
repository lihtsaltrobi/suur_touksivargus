import {fault} from '../public/goal-rules.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/vargamae-rules.js'
import {caps} from '../public/earn-rules.js'
import {moneyStore} from '../server/money.mjs'
import {cleanText} from '../public/progress-rules.js'

const play=(s,step,list,now=1000)=>{assert.ok(R.take(s,step),step);for(const w of list)assert.ok(R.act(s,w),step+' '+w);assert.ok(R.done(s),step+' done');return R.finish(s,now)}
const kraav=[...Array(6).fill('spade'),'mud',...Array(9).fill('spade')],kivid=['stone','stone','pig','stone','stone'],aed=Array(5).fill('panel'),tamm=['board','board','pull','board','board','sod','sod','sod']
test('B1801: the ditch: three spades a plug, Pearu throws one back once, then it runs',()=>{
  const s=R.fresh();assert.equal(R.offer(s,'andres'),'kraav');assert.equal(play(s,'kraav',kraav),R.pay);assert.equal(s.clear,5);assert.equal(s.a,1);assert.equal(s.step,'idle')
  assert.ok(!R.act(s,'spade'));assert.equal(R.finish(s),0);assert.equal(R.offer(s,'andres'),'kivid')
})
test('B1801: the stones wait while the pig is in the potatoes',()=>{
  const s=R.fresh();s.clear=5;R.take(s,'kivid');R.act(s,'stone');R.act(s,'stone');assert.ok(R.pig(s));assert.ok(!R.act(s,'stone'));assert.ok(R.act(s,'pig'));assert.ok(!R.act(s,'pig'));R.act(s,'stone');R.act(s,'stone');assert.ok(R.done(s));assert.equal(R.finish(s,5),R.pay);assert.equal(R.offer(s,'andres'),'')
})
test('B1801: the fence and the dam, and a flooded meadow that only Andres\'s job drains',()=>{
  const s=R.fresh();assert.equal(R.offer(s,'pearu'),'aed');play(s,'aed',aed);assert.equal(R.offer(s,'pearu'),'tamm');play(s,'tamm',tamm);assert.ok(R.flooded(s));assert.equal(s.p,2);assert.equal(R.offer(s,'pearu'),'')
  play(s,'kraav',[...kraav,'pull','pull','pull']);assert.ok(!R.flooded(s));assert.equal(s.boards,0)
})
test('B1801: a job given up keeps what was done; another cannot be taken meanwhile',()=>{
  const s=R.fresh();R.take(s,'aed');R.act(s,'panel');assert.ok(!R.take(s,'kraav'));assert.ok(R.quit(s));assert.ok(!R.quit(s));assert.equal(s.fence,1);assert.equal(s.p,0);assert.ok(!R.take(s,'tamm'),'the fence first')
})
test('B1801: the other neighbour answers after a while, once, and who suffered tells of it',()=>{
  for(const [step,list,k,left] of [['kraav',kraav,'clear',2],['aed',aed,'fence',0]]){
    const s=R.fresh();play(s,step,list,1000);assert.equal(R.answer(s,1000+R.wait-1),'');assert.equal(R.answer(s,1000+R.wait),step);assert.equal(s[k],left);assert.equal(R.answer(s,1e9),'');assert.equal(s.news,step);assert.ok(R.says.news[step]);assert.ok(['andres','pearu'].includes(R.teller(step)))
  }
})
test('B1801: helped both and three deeds: the court, where one is a witness and it begins anew',()=>{
  const s=R.fresh();play(s,'aed',aed);play(s,'tamm',tamm);assert.ok(!R.due(s));assert.ok(!R.take(s,'kohus'));play(s,'kraav',[...kraav,'pull','pull','pull']);assert.ok(R.due(s));assert.ok(R.take(s,'kohus'));assert.equal(R.judged(s),true);assert.equal(R.judged(s),false);assert.ok(!R.due(s));assert.equal(s.court,1)
  assert.equal(R.verdicts.length,3);for(const v of R.verdicts){assert.equal((v.reply.match(/kolm rubla/gi)||[]).length>=1,true);assert.ok(v.reply.length<200)}
})
test('B1801: what is saved comes back clean',()=>{
  for(const bad of [null,3,'x',{step:'pidu',clear:-3,at:'x'}])assert.deepEqual({...R.revive(bad),clear:1},R.fresh())
  const s=R.fresh();R.take(s,'kivid');R.act(s,'stone');assert.deepEqual(R.revive(JSON.parse(JSON.stringify(s))),s);assert.deepEqual(JSON.parse(cleanText(R.store,{...s,gold:9,fence:99})),{...s,fence:5})
})
test('B1801: Andres sleeps longer than he looks, with a warning before',()=>{
  const n={awake:0,stirs:0,asleep:0};for(let t=0;t<R.nap.every;t+=.1)n[R.awake(t)]++;assert.ok(n.asleep>2*n.awake&&n.stirs>5);assert.equal(R.awake(0),'asleep')
})
test('B1801: laughably small pay, and the server keeps its caps',()=>{
  assert.ok(R.pay<=caps[R.reason].each&&caps[R.reason].hour<=4*R.pay+5)
  const m=moneyStore(':memory:',{}),T='tab-aaaaaaaa';m.open('me',T,0);let seq=0;const give=(d,now)=>m.change('me',T,++seq,d,now,{why:R.reason}).result
  assert.deepEqual(give(R.pay+1,1000),{ok:false,why:'earn'});let got=0;for(let i=0;i<12;i++)if(give(R.pay,2000).ok)got+=R.pay
  assert.ok(got>0&&got<=caps[R.reason].hour);assert.ok(give(5,2000+36e5).ok);m.close()
})
test('B1801: every step has its line for the player',()=>{
  const s=R.fresh();assert.equal(R.line(s),'');for(const step of R.steps.slice(1)){s.step=step;assert.equal(fault(R.line(s)),'')}
})
