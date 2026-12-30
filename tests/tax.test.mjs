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
