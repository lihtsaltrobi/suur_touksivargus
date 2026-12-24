import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/vabaohu-rules.js'
import * as Talk from '../public/vabaohu-talk.js'
import {caps} from '../public/earn-rules.js'
import {moneyStore} from '../server/money.mjs'
import {cleanText} from '../public/progress-rules.js'
import {shopOf,buy} from '../public/shop-rules.js'

test('B1802: a ticket costs little, holds two hours and is not sold twice',()=>{
  const s=R.fresh(),stats={money:10};assert.ok(!R.valid(s,1000));assert.ok(R.buy(stats,s,1000).ok);assert.equal(stats.money,10-R.price);assert.ok(R.valid(s,1000+R.day-1));assert.ok(!R.valid(s,1000+R.day+1))
  assert.ok(!R.buy(stats,s,1001).ok);assert.equal(stats.money,10-R.price);const poor={money:1};assert.ok(!R.buy(poor,R.fresh(),0).ok);assert.equal(poor.money,1);assert.ok(!R.valid({...s,until:9e9},1000),'a forged one')
})
test('B1802: the guard notices who has no ticket, catches up or gives up, and rests after',()=>{
  const run=(o,most=400)=>{const g=R.watch(),got=[];for(let t=0;t<most;t+=.1){const r=R.step(g,.1,typeof o==='function'?o(g,t):o);if(r)got.push([r,Math.round(t)])}return got}
  assert.deepEqual(run({inside:false,foot:true,d:1}),[]);assert.deepEqual(run({inside:true,ticket:true,foot:true,d:1}),[]);assert.deepEqual(run({inside:true,foot:false,d:1}),[])
  const a=run({inside:true,foot:true,d:50},130);assert.equal(a[0][0],'come');assert.ok(Math.abs(a[0][1]-R.guard.notice)<=1);assert.equal(a[1][0],'lost')
  const b=run({inside:true,foot:true,d:1},100);assert.deepEqual(b.map(q=>q[0]),['come','caught']);assert.equal(run((g,t)=>({inside:t<30,foot:true,d:9}),60)[1][0],'lost')
})
test('B1802: the round pays once, when everything has been seen',()=>{
  const s=R.fresh();assert.ok(R.see(s,'kolu'));assert.ok(!R.see(s,'kolu'));assert.ok(!R.see(s,'xx'));assert.equal(R.reward(s),0);for(const id of R.ids)R.see(s,id);assert.equal(R.reward(s),R.prize);assert.equal(R.reward(s),0)
})
test('B1802: the axe goes from Kolga to Pulga to Sassi-Jaani and home, in that order',()=>{
  const s=R.fresh();assert.equal(R.next(s,'pulga',5),0);assert.ok(R.ask(s,1000));assert.ok(!R.ask(s,1000));assert.equal(R.next(s,'sassi',5),0);for(const w of ['pulga','sassi']){assert.match(R.line(s),/^Vabaõhumuuseum · /);assert.equal(R.next(s,w,5),-1)}
  assert.equal(R.next(s,'kolga',2000),R.pay);assert.equal(R.next(s,'kolga',2000),0);assert.ok(!R.ready(s,2000+R.again-1));assert.ok(R.ready(s,2000+R.again));assert.ok(R.ask(s,9999));assert.ok(R.drop(s));assert.ok(!R.drop(s))
})
test('B1802: a push at the lowest point lifts the swing, one at the wrong time brakes it',()=>{
  const play=(when,most)=>{const w=R.still();R.pump(w);let t=0;for(;t<most&&!w.over;t+=1/60){R.sway(w,1/60);if(when(w))R.pump(w)}return {w,t}}
  const good=play(w=>w.t>R.swing.rest&&Math.abs(w.th)<.05,60);assert.ok(good.w.over,'one can go over');assert.ok(good.t>14&&good.t<55,'over after '+good.t)
  const one=R.still();R.pump(one);for(let t=0;t<30;t+=1/60)R.sway(one,1/60);assert.ok(R.degrees(one.top)<35,'one push is a little swing');assert.ok(one.top>.2)
  const bad=play(w=>w.t>R.swing.rest&&Math.abs(w.th)>R.swing.near,60);assert.ok(R.degrees(bad.w.top)<35)
  assert.equal(R.pump({...R.still(),t:.1}),'soon');const s=R.fresh();assert.ok(R.best(s,good.w));assert.equal(s.best,180);assert.ok(!R.best(s,one))
  // A slow phone swings as high as a fast machine.
  const slow=R.still(),fast=R.still();slow.th=fast.th=1;for(let i=0;i<40;i++)R.sway(slow,.1);for(let i=0;i<400;i++)R.sway(fast,.01);assert.ok(Math.abs(slow.th-fast.th)<.06)
})
test('B1802: the lesson: three different questions, the corner for a wrong answer, a mark at the end',()=>{
  const pool=Talk.questions;for(const q of pool){assert.equal(q.a.length,3);assert.ok(q.right>=0&&q.right<3);for(let k=0;k<3;k++)if(k!==q.right)assert.ok(q.no[k],q.q);assert.ok(q.q.length<110)}
  for(let n=0;n<40;n++){const l=R.lesson(pool);assert.equal(new Set(l.list).size,3)}
  const l=R.lesson(pool,()=>0),s=R.fresh();const ask=()=>pool[R.asked(l)];assert.equal(R.answer(l,pool,ask().right,0),'right');assert.equal(R.marked(s,l),0)
  assert.equal(R.answer(l,pool,(ask().right+1)%3,10),'corner');assert.equal(R.answer(l,pool,ask().right,11),'','still in the corner');assert.equal(R.answer(l,pool,ask().right,10+R.corner),'right');assert.equal(R.answer(l,pool,ask().right,20),'done')
  assert.equal(R.marked(s,l),4);assert.deepEqual(s.marks,[4]);assert.ok(Talk.verdict[4]);for(const m of [2,3,4,5])assert.ok(Talk.verdict[m]);assert.equal(R.mark({wrong:9}),2)
})
test('B1802: what is saved comes back clean',()=>{
  for(const bad of [null,3,'x',{seen:'a',marks:3,step:'x',until:-5}])assert.deepEqual(R.revive(bad),R.fresh())
  const s=R.fresh();R.buy({money:9},s,1000);R.see(s,'kolu');R.ask(s,5);s.marks=[5,3];s.best=77;assert.deepEqual(R.revive(JSON.parse(JSON.stringify(s))),s);assert.deepEqual(JSON.parse(cleanText(R.store,{...s,gold:9,seen:['kolu','kuld']})),s)
})
test('B1802: small pay, and the server keeps its caps',()=>{
  assert.equal(caps[R.reason].each,R.prize);assert.ok(caps[R.reason].hour<=R.prize+2*R.pay+4)
  const m=moneyStore(':memory:',{}),T='tab-aaaaaaaa';m.open('me',T,0);let seq=0;const give=(d,now)=>m.change('me',T,++seq,d,now,{why:R.reason}).result
  assert.deepEqual(give(R.prize+1,1000),{ok:false,why:'earn'});let got=0;for(let i=0;i<12;i++)if(give(R.pay,2000).ok)got+=R.pay;assert.ok(got>0&&got<=caps[R.reason].hour);m.close()
})
test('B1802: the inn and the shop sell what the hand and the pantry know',()=>{
  for(const id of ['kolu','lau']){const s=shopOf(id);assert.ok(s&&!s.room&&s.inside==='vabaohu');const stats={money:20},i=s.menu[0],r=buy(stats,s,i.id);assert.ok(r.ok);assert.ok(stats.money<20&&stats.money>=20-i.price);assert.equal(r.food,id+':'+i.id)}
})
test('B1802: everybody has something to say, briefly',()=>{
  for(const [id,q] of Object.entries(Talk.people)){assert.ok(q.name&&q.lines.length,id);for(const l of q.lines)assert.ok(l.length<120,l)}
})
