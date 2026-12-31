// B2135: Laksu- ja Molliamet, the tax.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moneyStore} from '../server/money.mjs'
import {taxStore} from '../server/tax.mjs'
import {laks} from '../server/msg/tax.mjs'
import {taxOf,payable,caughtChance,keep,weekOf,lastWeek,dueDay,plus,brackets} from '../public/tax-rules.js'
import {reasons} from '../server/economy.mjs'

const T='tab-tax00001',DAY=864e5
// Wednesday noon, Tallinn, of a week in 2027.
const wed=Date.parse('2027-02-03T10:00:00Z')
function world(random=()=>1){
  const money=moneyStore(':memory:',{},true),tax=taxStore(money,{random})
  money.books.hear(tax.earned)
  money.open('me',T,wed-30*DAY)
  return {money,tax,earn:(n,now,why='pickup')=>money.earn('me',n,now,why),cash:now=>money.state('me',now).cash}
}

test('the tax of a week is in brackets: a beginner pays nothing, more pays a bigger share',()=>{
  assert.equal(taxOf(0),0);assert.equal(taxOf(1000),0);assert.equal(taxOf(3000),200);assert.equal(taxOf(5000),400)
  assert.equal(taxOf(20000),3400);assert.equal(taxOf(50000),12400)
  for(let n=0;n<60000;n+=777)assert.ok(taxOf(n+777)>=taxOf(n)&&taxOf(n)<n*brackets.at(-1)[1]+1,'grows, never past the top share')
  assert.equal(payable(500,600),600-keep);assert.equal(payable(500,100),0,'never the last money');assert.equal(payable(50,10000),50)
  assert.equal(caughtChance(1000,1000),0);assert.ok(caughtChance(1000,900)<caughtChance(1000,0))
  assert.equal(reasons.tax.kind,'out')
})

test('the first week is free with a welcome, the next one has a bill filled in with the real earnings, due a week after',()=>{
  const x=world()
  x.money.adjust('me',5000,wed,'cash','bourse','test') // a start of money that is no earning
  x.earn(1500,wed)
  let v=x.tax.view('me',wed)
  assert.equal(v.running,1500,'the start money is not earnings');assert.equal(v.newcomer,true);assert.equal(v.bills.length,0)
  const w2=wed+7*DAY
  x.earn(1500,w2);x.earn(1500,w2+3600000,'canvass')
  v=x.tax.view('me',w2+DAY)
  assert.equal(v.bills.length,1);assert.equal(v.bills[0].state,'free','the first week');assert.equal(v.newcomer,false)
  v=x.tax.view('me',w2+7*DAY)
  const b=v.bills[0]
  assert.deepEqual([b.week,b.income,b.state,b.owed,b.due],[weekOf(w2),3000,'open',taxOf(3000),dueDay(weekOf(w2))])
  assert.equal(v.owed,200)
})

test('hand in honestly and pay from the pocket or by card; never the last money; nothing grows while away',()=>{
  const x=world()
  x.earn(500,wed);x.earn(1500,wed+7*DAY);x.earn(1500,wed+7*DAY+60000)
  const t=wed+14*DAY,week=lastWeek(t)
  assert.match(x.tax.pay('me',week,false,t).error,/deklaratsioon/,'hand in first')
  let r=x.tax.declare('me',week,3000,t)
  assert.equal(r.filed,week);assert.equal(r.caught,false);assert.equal(r.bills[0].state,'filed')
  assert.match(x.tax.declare('me',week,3000,t).error,/juba/)
  const c0=x.cash(t);r=x.tax.pay('me',week,false,t)
  assert.equal(r.paid,200);assert.equal(x.cash(t),c0-200);assert.equal(r.bills[0].state,'paid');assert.equal(r.owed,0)
  assert.match(x.tax.pay('me',week,false,t).error,/tasutud/)
  // Away for weeks: no interest, the bill only says late.
  const y=world();y.earn(800,wed);y.earn(6000,wed+7*DAY)
  const late=wed+60*DAY,v=y.tax.view('me',late),b=v.bills.find(b=>b.week===weekOf(wed+7*DAY))
  assert.equal(b.state,'late');assert.equal(b.owed,taxOf(6000),'the real sum, nothing on top');assert.equal(v.owed,taxOf(6000))
  // Only what leaves the keep is taken: the rest waits.
  const cash=y.cash(late);y.money.adjust('me',-(cash-(keep+50)),late,'cash','bourse','test')
  r=y.tax.pay('me',b.week,false,late);assert.equal(r.paid,50);assert.equal(y.cash(late),keep)
  assert.match(y.tax.pay('me',b.week,false,late).error,/viimast/)
})

test('a lie may be found out at once: the hidden tax and a fine; or it goes through',()=>{
  const caught=world(()=>0),lucky=world(()=>1)
  for(const x of [caught,lucky]){x.earn(500,wed);x.earn(1500,wed+7*DAY);x.earn(1500,wed+7*DAY+1);x.earn(1500,wed+7*DAY+2);x.earn(1500,wed+7*DAY+3)}
  const t=wed+14*DAY,week=lastWeek(t)
  let r=caught.tax.declare('me',week,1000,t)
  assert.equal(r.caught,true);assert.equal(r.bills[0].owed,taxOf(6000)+Math.floor((taxOf(6000)-taxOf(1000))*.5));assert.equal(r.bills[0].declared,1000)
  r=lucky.tax.declare('me',week,1000,t);assert.equal(r.caught,false);assert.equal(r.bills[0].state,'paid','nothing owed on €1000')
  assert.equal(lucky.tax.declare('me',week,1000,t).error!=null,true)
  // More than the real sum is the real sum.
  const h=world();h.earn(500,wed);h.earn(1500,wed+7*DAY);h.earn(1500,wed+7*DAY+1)
  assert.equal(h.tax.declare('me',week,99999,t).bills[0].declared,3000)
})

test('the message: view, declare and pay, answered to the sender only, and nonsense is refused',()=>{
  const x=world(),sent=[],c={},p={uid:'me'},w={tax:x.tax,send:(s,m)=>sent.push(m)}
  x.earn(500,wed);x.earn(1500,wed+7*DAY);x.earn(1500,wed+7*DAY+1)
  let now=wed+14*DAY
  const say=o=>{now+=1000;laks.laks({laks:o},{s:{},p,now,c,w});return sent.at(-1)?.laks}
  assert.equal(say({view:true}).bills[0].state,'open')
  assert.match(say({declare:{week:'2027-02-03',n:5}}).error,/Vigane/,'not a Monday')
  assert.match(say({declare:{week:lastWeek(now),n:-1}}).error,/Vigane/)
  assert.equal(say({declare:{week:lastWeek(now),n:3000}}).filed,lastWeek(now))
  assert.equal(say({pay:{week:lastWeek(now)}}).paid,200)
  const n=sent.length;laks.laks({laks:{view:true}},{s:{},p,now,c,w});laks.laks({laks:{view:true}},{s:{},p,now,c,w});assert.equal(sent.length,n+1,'a look and a step each have 300 ms')
  laks.laks({laks:{view:true}},{s:{},p:{},now:now+5000,c,w});assert.equal(sent.length,n+1,'no identity, no answer')
})

// Part 2: the officers.
test('a late bill brings the officers: they take what may be taken, a laks, from the third visit a moll; at most once in two minutes',async()=>{
  const {visits}=await import('../public/tax-rules.js')
  const x=world();x.earn(800,wed);for(let i=0;i<4;i++)x.earn(1500,wed+7*DAY+i)
  const owed=taxOf(6000)
  let t=wed+30*DAY
  assert.equal(x.tax.view('me',t).late,owed)
  // Most of the money away: they take what leaves the keep.
  const c=x.cash(t);x.money.adjust('me',-(c-(keep+100)),t,'cash','bourse','test')
  let r=x.tax.caught('me',t)
  assert.deepEqual([r.visit.took,r.visit.cash,r.visit.kind,r.visit.slaps,r.visit.done],[100,100,'laks',1,false]);assert.equal(x.cash(t),keep)
  assert.equal(x.tax.caught('me',t+1000),null,'not again so soon')
  t+=visits.gap;r=x.tax.caught('me',t);assert.deepEqual([r.visit.took,r.visit.kind,r.visit.slaps],[0,'laks',2],'nothing to take: only a laks')
  t+=visits.gap;r=x.tax.caught('me',t);assert.equal(r.visit.kind,'moll')
  assert.equal(r.late,owed-100);assert.equal(r.slaps,3)
  // Money again: the next visit takes the rest and the bill is paid; then nobody comes.
  x.money.adjust('me',5000,t,'cash','bourse','test')
  t+=visits.gap;r=x.tax.caught('me',t);assert.equal(r.visit.done,true);assert.equal(r.late,0)
  t+=visits.gap;assert.equal(x.tax.caught('me',t),null)
  // Nobody late: no visit at all; striking an officer makes it a moll at once.
  const y=world();y.earn(800,wed);y.earn(3000,wed+7*DAY)
  assert.equal(y.tax.caught('me',wed+15*DAY),null,'before the deadline')
  assert.equal(y.tax.caught('me',wed+30*DAY,true).visit.kind,'moll')
})

test('a late bill may be put off once by a week, and the officers stay away meanwhile',()=>{
  const x=world();x.earn(800,wed);x.earn(3000,wed+7*DAY)
  const week=weekOf(wed+7*DAY),t=dueDay(week)
  const late=Date.parse(plus(t,1)+'T10:00:00Z')
  assert.match(x.tax.plan('me',week,wed+15*DAY).error,/hilinenud/)
  let r=x.tax.plan('me',week,late);assert.equal(r.planned,week);assert.equal(r.bills[0].state,'filed');assert.equal(r.bills[0].due,plus(t,7))
  assert.equal(x.tax.caught('me',late+1000),null,'not late any more')
  assert.match(x.tax.plan('me',week,late+2000).error,/hilinenud|juba/)
  const after=Date.parse(plus(t,8)+'T10:00:00Z')
  assert.equal(x.tax.view('me',after).bills[0].state,'late');assert.match(x.tax.plan('me',week,after).error,/juba/)
  assert.ok(x.tax.caught('me',after))
})

test('a laks and a moll never take the last of the health, and the notice says what was taken',async()=>{
  const {hurtBy,told,blow,lines}=await import('../public/laks-officer-rules.js')
  assert.equal(hurtBy('laks',100),blow.laks.health);assert.equal(hurtBy('moll',100),blow.moll.health)
  assert.equal(hurtBy('moll',10),10-blow.least);assert.equal(hurtBy('laks',3),0)
  assert.match(told({kind:'laks',cash:60,account:0,left:200}),/^Laks! .*€60 sularaha.*€200/)
  assert.match(told({kind:'moll',cash:0,account:0,left:200}),new RegExp('^Moll! .*'+lines.empty.slice(0,10)))
  assert.match(told({kind:'laks',cash:10,account:250,done:true}),/€250 kontolt · maks on tasutud/)
})

test('the Amet\'s house: four counters before the back wall, officials facing the hall, a number for each and a wait of seconds',async()=>{
  const {counters,hall,machine,ticket,queue,officials}=await import('../public/amet-rules.js')
  assert.equal(counters.length,officials.length)
  for(const c of counters){assert.ok(Math.abs(c.x)<hall.X-1&&c.z>-hall.Z&&c.front.z>c.z);assert.equal(c.official.a,Math.PI);assert.ok(c.official.z<c.z)}
  assert.ok(Math.abs(machine.x)<hall.X&&Math.abs(machine.z)<hall.Z)
  assert.equal(ticket(7),'A007');assert.equal(ticket(1234),'A234')
  assert.ok(queue.wait[0]>0&&queue.wait[1]<30)
})

test('the officer\'s job: the swing hits in the middle, pay by the try, debtors on open ground round the Amet',async()=>{
  const {swing,markAt,hit,payFor,pay,spots,pick,bar}=await import('../public/laks-job-rules.js')
  const {amet}=await import('../public/amet-rules.js')
  const seen=new Set();for(let t=0;t<swing.period;t+=10){const m=markAt(t);assert.ok(m>=0&&m<swing.width);seen.add(hit(t))}
  assert.deepEqual([...seen].sort(),['laks','miss','weak'])
  assert.equal(hit(swing.period/4),'laks','the middle of the swing')
  assert.equal(bar(0).length,swing.width)
  assert.equal(payFor(1,'laks'),pay.first);assert.equal(payFor(2,'laks'),pay.later);assert.equal(payFor(1,'weak'),pay.weak)
  for(const s of spots){const d=Math.hypot(s.x-amet.door.x,s.z-amet.door.z);assert.ok(d>150&&d<450,d)}
  assert.ok(pick(3).name&&pick(3).excuse&&pick(3).spot)
})
