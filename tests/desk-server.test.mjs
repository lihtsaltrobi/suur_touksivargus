// B1566: the desk work on the server (server/desk.mjs, server/msg/desk.mjs): the server hands out the tickets, judges
// the answer and pays through the purse; a client's own word about pay counts for nothing; a wrong answer costs a pause;
// the level and the pay grow with the tickets solved; progress is stored per identity; Koodiabi 3000 keeps its pace and
// stops for its 1–4 question.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {deskWork} from '../server/desk.mjs'
import {generate} from '../server/desk-gen.mjs'
import {desk as handler,deskTick,atDesk} from '../server/msg/desk.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {tickets,check,passed,levels,cooldown,minRead,ai,questions,desks} from '../public/desk-rules.js'
import {spot} from '../public/venues.js'
import {level} from '../public/office-rules.js'

// A store whose seeds the test knows, so it can work out the right answer of each generated ticket itself.
function setup({env={},free=true,rand=()=>.5,path=':memory:'}={}){
  const money=moneyStore(':memory:',env,free),seeds=[]
  let n=1000
  const work=deskWork(path,{earn:(who,d,now)=>money.earn(who,d,now),rand,seed:()=>{seeds.push(++n);return n}})
  money.open('u','tab-aaaaaaaa',0)
  return {money,work,seeds}
}
const starterAnswer=t=>t.findings?t.findings.flatMap(([,ok],i)=>ok?[i]:[]):t.options.findIndex((_,i)=>passed(check(t,i)))
// The right answer of the open ticket: the hand-written ones by their rules, the generated ones from the same seed.
function right(work,seeds,who,now){
  const s=work.state(who,now),t=s.ticket
  const k=tickets.findIndex(x=>x.id===t.id)
  return k>=0?starterAnswer(tickets[k]):generate(seeds.at(-1),s.level).answer
}
// Takes a ticket and answers it right; returns the answer's result.
function solve(work,seeds,who,now){
  assert.equal(work.next(who,now),null)
  return work.answer(who,work.state(who,now).ticket.id,right(work,seeds,who,now),now+minRead)
}

test('the six hand-written tickets come first and in order, then generated ones',()=>{
  const {work,seeds,money}=setup()
  let now=0
  for(const t of tickets){
    assert.equal(work.next('u',now),null)
    assert.equal(work.state('u',now).ticket.id,t.id)
    const r=solve(work,seeds,'u',now);now+=10000
    assert.deepEqual([r.ok,r.paid],[true,t.pay])
  }
  assert.equal(work.next('u',now),null)
  const t=work.state('u',now).ticket
  assert.ok(!tickets.some(x=>x.id===t.id)&&t.pay===levels[0].pay,'a generated junior ticket')
  assert.ok(!('answer' in t)&&!('results' in t))
  assert.equal(money.state('u',now).cash,start+tickets.reduce((s,t)=>s+t.pay,0))
})

test('a wrong answer pays nothing, ends the ticket and pauses the desk for 20 s; a quick or malformed one is refused',()=>{
  const {work,money}=setup()
  work.next('u',0)
  const id=work.state('u',0).ticket.id,good=starterAnswer(tickets[0]),bad=(good+1)%tickets[0].options.length
  assert.match(work.answer('u',id,good,minRead-1),/Loe pilet/,'answered before it was read')
  for(const c of [null,'1',-1,9,[good],1.5])assert.match(work.answer('u',id,c,minRead),/Vali vastus/)
  assert.match(work.answer('u','TÕUKS-999',good,minRead),/pole enam laual/)
  const r=work.answer('u',id,bad,minRead)
  assert.deepEqual([r.ok,r.paid],[false,0]);assert.ok(r.results.some(x=>!x.ok))
  assert.equal(work.state('u',minRead).ticket,null,'the ticket is gone')
  assert.equal(work.state('u',minRead).cool,cooldown)
  assert.match(work.next('u',minRead+cooldown-1),/1 s pärast/)
  assert.match(work.answer('u',id,good,minRead+1),/pole enam laual/,'no second try at the same ticket')
  assert.equal(work.next('u',minRead+cooldown),null)
  assert.equal(work.state('u',minRead+cooldown).ticket.id,tickets[0].id,'the same hand-written ticket again')
  assert.equal(money.state('u',minRead+cooldown).cash,start)
  assert.equal(work.state('u',minRead+cooldown).solved,0)
})

test('the level and the pay grow with the tickets solved, and a level-up is told once',()=>{
  const {work,seeds}=setup()
  let now=0,ups=[]
  const paid=[]
  for(let i=0;i<levels.at(-1).from+2;i++){
    const r=solve(work,seeds,'u',now);now+=5000
    assert.ok(r.ok,'solved '+i)
    paid.push(r.paid);if(r.up!==undefined)ups.push([i+1,r.up])
  }
  assert.deepEqual(ups,levels.slice(1).map((l,i)=>[l.from,i+1]))
  for(let i=tickets.length;i<paid.length;i++){
    const l=levels.findLastIndex(x=>x.from<=i)
    assert.equal(paid[i],levels[l].pay,'ticket '+(i+1))
  }
  const s=work.state('u',now)
  assert.deepEqual([s.level,s.solved,s.pay,s.next],[3,202,32,null])
  assert.equal(s.today,paid.reduce((a,b)=>a+b,0))
})

test('pay goes through the purse caps, and today starts again the next day',()=>{
  const {work,seeds,money}=setup({env:{MONEY_EARN_BURST:'20',MONEY_EARN_PER_HOUR:'0'},free:false})
  const a=solve(work,seeds,'u',0),b=solve(work,seeds,'u',10000)
  assert.deepEqual([a.paid,b.paid],[15,0],'the second is over the hour bucket')
  assert.ok(b.ok&&work.state('u',20000).solved===2,'still solved, only unpaid')
  assert.equal(money.state('u',20000).cash,start+15)
  assert.equal(work.state('u',20000).today,15)
  assert.equal(work.state('u',20000+864e5).today,0)
})

test('progress is kept per identity in the database; an old browser\'s count is taken once, at most six',()=>{
  const dir=mkdtempSync(join(tmpdir(),'desk-')),path=join(dir,'g.sqlite')
  try{
    const a=setup({path})
    a.work.hello('u',99,0);assert.equal(a.work.state('u',0).solved,tickets.length)
    a.work.hello('u',0,0);assert.equal(a.work.state('u',0).solved,tickets.length,'only a new record takes it')
    a.work.hello('v',2,0);a.work.hello('w','6',0)
    solve(a.work,a.seeds,'u',0)
    a.work.close()
    const b=deskWork(path)
    assert.deepEqual(['u','v','w','x'].map(k=>b.state(k,1).solved),[7,2,0,0])
    b.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('Koodiabi 3000: a ticket in two minutes for half pay, mistakes unpaid, and it waits for 1–4 at the desk',()=>{
  // rand .5: no mistake (.5 >= .2) and a question after 3 + floor(.5 * 3) = 4 tickets.
  const {work,money}=setup()
  assert.equal(work.step('u',0),null)
  assert.ok(work.delegate('u',0).text);assert.ok(work.delegate('u',0).error,'already on')
  assert.equal(work.step('u',ai.step-1),null)
  const one=work.step('u',ai.step)
  assert.deepEqual(one.events.map(e=>[e.ok,e.paid]),[[true,ai.pay(0)]])
  assert.equal(money.state('u',ai.step).cash,start+ai.pay(0))
  // Away for an hour: only up to the question, then nothing until it is answered.
  const away=work.step('u',ai.step+3600000)
  assert.equal(away.events.filter(e=>e.ok).length,3);assert.ok(away.events.at(-1).ask)
  assert.equal(work.step('u',ai.step+7200000),null)
  const s=work.state('u',ai.step+3600000)
  assert.deepEqual([s.ai.done,s.ai.paid,s.ai.ask.options.length],[4,4*ai.pay(0),4])
  const q=questions[Math.floor(.5*questions.length)]
  assert.equal(s.ai.ask.q,q.q)
  assert.ok(work.pick('u',5,0).error);assert.ok(work.pick('u','2',0).error)
  assert.equal(work.pick('u',3,1e7).text,q.replies[2])
  assert.ok(work.pick('u',3,1e7).error,'answered already')
  assert.equal(work.step('u',1e7+ai.step-1),null)
  assert.equal(work.step('u',1e7+ai.step).events.length,1)
  assert.equal(work.state('u',0).solved,0,'the AI does not raise the level')
  assert.ok(work.recall('u').text);assert.equal(work.step('u',2e7),null);assert.ok(work.recall('u').error)
  // A mistake one time in five: rand under .2.
  const m=setup({rand:()=>.1});m.work.delegate('u',0)
  const e=m.work.step('u',ai.step).events[0]
  assert.deepEqual([e.ok,e.paid],[false,undefined]);assert.match(e.text,/Tasu pole/)
  assert.equal(m.money.state('u',ai.step).cash,start)
})

// The handler with a fake world: what goes to whom and what lands in the purse.
function world(){
  const {money,work,seeds}=setup(),sent=[],peers=new Map()
  const w={peers,money,work,testClock:false,send:(s,o)=>sent.push([s.n,o])}
  const chair=spot(desks[0])
  const join=(n,p)=>{const s={n,money:{tab:'tab-abcdefg'+n}};peers.set(s,p);money.open(p.uid,s.money.tab,0);return {s,p,c:{}}}
  const a=join(1,{id:1,uid:'u',room:'city',x:chair.x,y:level,z:chair.z})
  return {w,sent,a,seeds,join,chair}
}
const run=(k,w,m,now)=>handler.desk(m,{...k,now,w})
const last=(sent,n)=>sent.findLast(([to,o])=>to===n&&o.desk)?.[1].desk

test('the handler: only at a desk, the server judges and pays, and an amount in the packet counts for nothing',()=>{
  const {w,sent,a}=world()
  assert.ok(atDesk(a.p));assert.ok(!atDesk({...a.p,y:0}));assert.ok(!atDesk({...a.p,x:a.p.x+5}));assert.ok(!atDesk({...a.p,room:'kart'}))
  run(a,w,{desk:{hello:true,done:0}},1000)
  assert.deepEqual([last(sent,1).hello,last(sent,1).solved,last(sent,1).level],[true,0,0])
  const far={...a,p:{...a.p,y:0}}
  run(far,w,{desk:{next:true}},2000);assert.match(last(sent,1).error,/arvuti taha/)
  run(a,w,{desk:{next:true}},3000);const t=last(sent,1).ticket
  assert.equal(t.id,tickets[0].id);assert.ok(!('answer' in t))
  const n=sent.length;run(a,w,{desk:{next:true}},3100);assert.equal(sent.length,n,'the pace limit swallows a burst')
  // A forged pay and a wrong answer: no money, a pause.
  const good=starterAnswer(tickets[0])
  run(a,w,{desk:{answer:{id:t.id,choice:(good+1)%3,paid:9999,pay:9999}},money:{d:9999}},7000)
  assert.deepEqual([last(sent,1).result.ok,last(sent,1).result.paid,last(sent,1).cool],[false,0,cooldown])
  assert.equal(w.money.state('u',7000).cash,start)
  run(a,w,{desk:{next:true}},8000);assert.match(last(sent,1).error,/s pärast/)
  run(a,w,{desk:{next:true}},7000+cooldown);run(a,w,{desk:{answer:{id:t.id,choice:good,paid:1}}},7000+cooldown+minRead)
  const r=last(sent,1)
  assert.deepEqual([r.result.ok,r.result.paid,r.solved],[true,tickets[0].pay,1])
  assert.equal(w.money.state('u',3e4).cash,start+tickets[0].pay)
  assert.equal(sent.find(([to,o])=>to===1&&o.money)?.[1].money.cash,start+tickets[0].pay,'the purse hears of it')
  // Not at a desk: no answer either.
  run(far,w,{desk:{answer:{id:'x',choice:0}}},4e4);assert.match(last(sent,1).error,/arvuti taha/)
})

test('the handler: the AI starts and is answered at a desk, stops anywhere, and its news goes to every tab of the identity',()=>{
  const {w,sent,a,join,chair}=world()
  const b=join(2,{id:2,uid:'u',room:'city',x:500,y:0,z:500});join(3,{id:3,uid:'x',room:'city',x:chair.x,y:level,z:chair.z})
  run(b,w,{desk:{ai:'start'}},1000);assert.match(last(sent,2).error,/arvuti taha/)
  run(a,w,{desk:{ai:'start'}},1000);assert.ok(last(sent,1).ai.on&&last(sent,1).text)
  deskTick(w,1000+4*ai.step)
  assert.ok(last(sent,1).events.at(-1).ask&&last(sent,2).events.at(-1).ask,'both tabs hear it')
  assert.equal(last(sent,3),undefined,'another identity hears nothing')
  run(b,w,{desk:{ai:{pick:2}}},2e6);assert.match(last(sent,2).error,/arvuti taha/)
  run(a,w,{desk:{ai:{pick:2}}},2e6);assert.ok(last(sent,1).text&&!last(sent,1).ai.ask)
  run(b,w,{desk:{ai:'stop'}},3e6);assert.equal(last(sent,2).ai.on,false)
  // The test shortcut works only on a test server.
  run(a,w,{desk:{ai:'start'}},4e6);const before=sent.length
  run(a,w,{desk:{test:'ai'}},4e6+1000);assert.ok(!sent.slice(before).some(([,o])=>o.desk?.events))
  w.testClock=true;run(a,w,{desk:{test:'ai'}},4e6+2000)
  assert.ok(sent.slice(before).some(([,o])=>o.desk?.events?.at(-1).ask),'a test server brings the question at once')
})
