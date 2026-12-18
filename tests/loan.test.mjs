// B1596: the phone Pank's loan and Võlakotkas OÜ (bank-rules.js lending, server/money.mjs, server/msg/money.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {bankOf,fresh,revive,offer,borrow,repay,owe,dun,earned,lending,lock,choose} from '../public/bank-rules.js'
import {chase,behind,told,notice,lines} from '../public/inkasso-rules.js'
import {write} from '../public/news-rules.js'
import {moneyStore} from '../server/money.mjs'
import {purse,dunRound} from '../server/msg/money.mjs'

const H=3600e3,M=60e3,t0=Date.UTC(2026,11,18,12)
const acct=(o={})=>({...fresh(),bank:'kalev',at:t0,...o})

test('the offer: no bank or a running loan nothing, a first loan €200, then 2× balance or 3× the week, at most €5000',()=>{
  assert.equal(offer(fresh(),t0),0)
  const a=acct({balance:3000})
  assert.equal(offer(a,t0),lending.starter)
  a.credit={good:1,late:0,last:'good'}
  assert.equal(offer(a,t0),5000)
  a.balance=400;assert.equal(offer(a,t0),800)
  earned(a,500,t0-2*864e5);earned(a,100,t0)
  assert.equal(offer(a,t0),1800)
  earned(a,9000,t0-8*864e5) // older than a week: not counted (and dropped)
  assert.equal(offer(a,t0),1800)
  a.balance=0;a.week=[];assert.equal(offer(a,t0),lending.starter)
  a.credit={good:3,late:1,last:'late'};a.balance=3000
  assert.equal(offer(a,t0),lending.starter,'the loan after a late one is the starter again')
  assert.ok(borrow(a,200,t0).ok)
  assert.equal(offer(a,t0),0)
})
test('taking a loan: into the balance, only up to the offer, one at a time, no bank move or new term meanwhile',()=>{
  const a=acct({balance:100})
  assert.equal(borrow(a,201,t0).ok,false)
  assert.equal(borrow(a,0,t0).ok,false)
  assert.equal(borrow(a,'200',t0).ok,false)
  const r=borrow(a,200,t0)
  assert.ok(r.ok,r.text);assert.equal(a.balance,300)
  assert.deepEqual({n:a.loan.n,owed:a.loan.owed,rate:a.loan.rate,due:a.loan.due},{n:200,owed:200,rate:1,due:t0+lending.hours*H})
  assert.equal(borrow(a,10,t0).ok,false)
  assert.equal(choose(a,'veski').ok,false)
  assert.equal(lock(a,100,24,t0).ok,false)
  assert.deepEqual(a.log.map(e=>[e.k,e.n]),[['loan',200]])
})
test('interest by the real hour at the bank\'s rate, the fraction carried, never more than the sum borrowed',()=>{
  const a=acct({bank:'veski'})
  borrow(a,200,t0) // Tuuleveski 3 % an hour
  assert.equal(owe(a,t0+H),206)
  for(let i=1;i<=60;i++)owe(a,t0+H+i*M)
  assert.ok(a.loan.owed>=211&&a.loan.owed<=212,'the fraction carries (up to float rounding)')
  assert.equal(owe(a,t0+5*H),230)
  owe(a,t0+lending.hours*H) // due: the fee once
  assert.equal(a.loan.fee,20);assert.equal(a.loan.owed,200+36+20)
  owe(a,t0+lending.hours*H+M);assert.equal(a.loan.fee,20)
  owe(a,t0+100*H);assert.equal(a.loan.int,200);assert.equal(a.loan.owed,420)
})
test('repay part or all from the balance; on time counts as good credit, late as late',()=>{
  const a=acct({balance:0})
  borrow(a,200,t0)
  assert.equal(repay(a,500,t0+H).ok,false,'the balance is 200, the debt 202')
  let r=repay(a,50,t0+H)
  assert.ok(r.ok,r.text);assert.equal(a.loan.owed,152);assert.equal(a.balance,150)
  a.balance+=10
  r=repay(a,'all',t0+H)
  assert.ok(r.ok&&r.done);assert.equal(a.loan,null);assert.equal(a.balance,8)
  assert.deepEqual(a.credit,{good:1,late:0,last:'good'})
  assert.equal(repay(a,1,t0).ok,false)
  borrow(a,8,t0+2*H)
  r=repay(a,'all',t0+9*H)
  assert.equal(r.ok,false,'8 + interest + the €20 fee is more than the balance')
  a.balance+=100;assert.ok(repay(a,'all',t0+9*H).late)
  assert.deepEqual(a.credit,{good:1,late:1,last:'late'})
  assert.deepEqual(a.log.filter(e=>e.k==='repay').length,3)
})
test('the collector: only when overdue, the cash first then the account then terms, €300 a visit, caught every 2 min, by himself every 10',()=>{
  const a=acct({balance:0,credit:{good:1,late:0,last:'good'}}),stats={money:150}
  a.balance=500;borrow(a,1000,t0);a.terms=[{n:400,rate:1,from:t0,to:t0+24*H}];a.balance=50
  const due=a.loan.due
  assert.equal(dun(a,stats,due-1,'caught'),null,'not due yet')
  assert.equal(dun(a,stats,due,'self'),null,'the server waits 10 min before coming itself')
  let d=dun(a,stats,due+M,'caught')
  assert.deepEqual([d.cash,d.account],[150,150]);assert.equal(stats.money,0);assert.equal(a.balance,0)
  assert.equal(a.terms[0].n,300,'the rest came from the running term')
  assert.equal(dun(a,stats,due+2*M,'caught'),null,'too soon after the last visit')
  assert.equal(dun(a,stats,due+5*M,'self'),null)
  d=dun(a,stats,due+M+lending.catchGap,'caught')
  assert.deepEqual([d.cash,d.account],[0,300]);assert.equal(a.terms.length,0)
  d=dun(a,stats,due+20*M,'self')
  assert.ok(d.car&&!d.done&&d.cash+d.account===0,'nothing left: he takes the car instead')
  stats.money=5000
  for(let i=0;i<10&&a.loan;i++)d=dun(a,stats,due+(30+i*3)*M,'caught')
  assert.ok(d.done);assert.equal(a.loan,null);assert.deepEqual(a.credit,{good:1,late:1,last:'late'})
  assert.equal(a.log.filter(e=>e.k==='debt').length,2)
})
test('revive keeps a valid loan and drops a forged one',()=>{
  const a=acct({balance:10});borrow(a,100,t0)
  const b=revive(JSON.parse(JSON.stringify(a)))
  assert.deepEqual(b.loan,a.loan);assert.deepEqual(b.credit,a.credit)
  for(const bad of [{...a.loan,owed:-5},{...a.loan,n:'1e6'},{...a.loan,due:a.loan.from-1},{...a.loan,rate:-1},{...a.loan,late:'yes'},'x'])
    assert.equal(revive({...a,loan:bad}).loan,null)
  assert.deepEqual(revive({...a,credit:{good:-1}}).credit,{good:0,late:0,last:''})
  assert.equal(revive({...a,week:[{d:1,n:-5},{d:2,n:5}]}).week.length,1)
})

// A fake world for the message handler: one tab of ann.
function world(m,testClock=false){
  const sent=[],news=[],s={},p={uid:'ann',name:'Ann',room:'city',x:0,z:0}
  const w={money:m,peers:new Map([[s,p]]),testClock,newsDelay:0,send:(t,o)=>sent.push(o),news:(k,o)=>news.push([k,o])}
  const run=(o,now)=>purse.money({money:o},{s,p,now,c:{credits:99,made:{may:()=>true}},w})
  const at=id=>{p.x=bankOf(id).x;p.z=bankOf(id).z} // at the branch, for the first choice
  return {sent,news,s,p,w,run,at}
}
test('the server: borrow and repay through bank ops; forged fields count for nothing; the debt is not wealth',()=>{
  const m=moneyStore(':memory:',{},true),{sent,run,at}=world(m)
  at('kalev')
  run({hello:{tab:'tab-ann-0001',legacy:{cash:5,balance:5,loan:{n:9e6,owed:0}}}},t0)
  run({seq:1,bank:{choose:'kalev'}},t0)
  assert.equal(m.state('ann',t0).bank.loan,null,'a loan in the hello\'s legacy is not taken')
  run({seq:2,bank:{borrow:5000}},t0)
  assert.equal(sent.at(-1).money.result.ok,false)
  run({seq:3,bank:{borrow:200,loan:{n:200,owed:0,due:t0+1e9}}},t0)
  let st=m.state('ann',t0)
  assert.equal(st.bank.loan.owed,200);assert.equal(st.bank.loan.due,t0+lending.hours*H);assert.equal(st.bank.balance,205)
  run({seq:4,d:50,loan:null,bank:undefined},t0) // a cash change: nothing about the loan
  assert.equal(m.state('ann',t0).bank.loan.owed,200)
  run({caught:true},t0) // not overdue: nothing
  assert.equal(m.state('ann',t0).bank.loan.owed,200)
  run({test:{loan:10*H}},t0) // no test clock: ignored
  assert.equal(m.state('ann',t0).bank.loan.due,t0+lending.hours*H)
  assert.deepEqual(m.wealth('ann',t0),{cash:305,bank:5,at:'kalev',cheat:false})
  run({seq:5,bank:{repay:100}},t0+H)
  st=m.state('ann',t0+H);assert.equal(st.bank.loan.owed,102);assert.equal(st.bank.balance,106,'205 and an hour of 0.5 %')
  run({seq:6,bank:{repay:'all'}},t0+H)
  st=m.state('ann',t0+H);assert.equal(st.bank.loan,null);assert.deepEqual(st.bank.credit,{good:1,late:0,last:'good'})
  assert.equal(sent.at(-1).money.result.text.includes('õigel ajal'),true)
})
test('overdue: the test clock, a catch takes money through the server, the round comes by itself, a story once a loan',()=>{
  const m=moneyStore(':memory:',{},true),{sent,news,w,run,at}=world(m,true)
  at('veski')
  run({hello:{tab:'tab-ann-0001'}},t0)
  run({seq:1,bank:{choose:'veski'}},t0)
  run({seq:2,bank:{borrow:200}},t0)
  run({test:{loan:lending.hours*H}},t0)
  let st=m.state('ann',t0)
  assert.ok(st.bank.loan.late);assert.equal(st.bank.loan.owed,200+36+20)
  run({caught:true},t0)
  const v=sent.at(-1).money
  assert.deepEqual([v.dun.cash,v.dun.account,v.dun.owed,v.dun.how],[250,6,0,'caught'],'cash 250 first, then the balance')
  assert.equal(m.state('ann',t0).bank.loan,null)
  assert.equal(news.length,1);assert.equal(news[0][0],'debt');assert.equal(news[0][1].n,256)
  // A new (starter) loan late: the server's own round after 10 minutes, the catch at most every 2.
  m.change('ann','tab-ann-0001',9,1000,t0)
  run({seq:10,bank:{borrow:200}},t0+M);run({test:{loan:lending.hours*H}},t0+M)
  dunRound(w,t0+2*M);assert.equal(sent.filter(o=>o.money?.dun).length,1,'not yet')
  dunRound(w,t0+11*M)
  const d=sent.at(-1).money.dun
  assert.deepEqual([d.how,d.cash,d.account,d.done],['self',257,0,true],'200 + 36 interest + €20 fee + a minute')
  run({caught:true},t0+14*M);assert.equal(sent.filter(o=>o.money?.dun).length,2,'paid: he does not come again')
  assert.equal(new Set(news.map(([,o])=>o.once)).size,2,'one story a loan (the desk tells each once)')
})
test('the loan and the debt stay in the database',()=>{
  const dir=mkdtempSync(join(tmpdir(),'loan-')),file=join(dir,'m.db')
  try{
    let m=moneyStore(file,{},true)
    m.open('bo','tab-bo-00001',t0)
    m.bank('bo','tab-bo-00001',1,{choose:'toomas'},t0)
    m.bank('bo','tab-bo-00001',2,{borrow:150},t0)
    m.close()
    m=moneyStore(file,{},true)
    const l=m.state('bo',t0+2*H).bank.loan
    assert.equal(l.n,150);assert.equal(l.rate,.5);assert.equal(l.owed,151)
    m.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('Ilmar: the chase step, where he turns up, the toasts, the phone notes once each, the news story',()=>{
  const me={x:0,z:0}
  assert.equal(chase(me,{x:10,z:0},1,5.6),10-5.6)
  assert.equal(chase(me,{x:10,z:0},1,5.6,3.5),3.5)
  const b=behind({x:0,z:0,a:0},28);assert.equal(b.z,28)
  assert.match(told({cash:100,account:0,owed:50}),/€100 sularaha · võlg veel €50/)
  assert.match(told({cash:0,account:0,owed:50,car:true}),/auto pandiks/)
  assert.match(told({cash:0,account:5,owed:0,done:true}),/tasutud/)
  const seen={},l={from:1,due:t0,owed:99}
  assert.equal(notice(l,t0-40*M,seen),null)
  assert.match(notice(l,t0-20*M,seen),/20 min/);assert.equal(notice(l,t0-19*M,seen),null)
  assert.match(notice(l,t0,seen),/möödas/);assert.equal(notice(l,t0+M,seen),null)
  assert.equal(lines.hello,'Tere, ma olen Ilmar Võlakotkast. Meil on väike jutt.')
  assert.equal(lines.bye,'Meeldiv koostööd teha.')
  const s=write('debt',{by:'Ann',n:256})
  assert.equal(s.section,'Raha');assert.match(s.body,/256/)
})
