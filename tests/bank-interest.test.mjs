// B2247: the interest that falls as the money grows, the risk deposit, and the notice before new terms begin.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {steps,places,parts,none,fill,perDay,less,risks,riskLeast} from '../public/interest-rules.js'
import {banks,fresh,revive,lock,lockRisk,riskOffer,promise,accrue,unlock,balanceDay,termPay,termGain,filled,moveFee,mature,shownTerms,deposit,withdraw,choose,borrow,dun,before,most} from '../public/bank-rules.js'
import {firms,dividendOf,dividendDay} from '../public/firms.js'
import {moneyStore,noticeDays} from '../server/money.mjs'
import {investStore} from '../server/invest.mjs'
import {pageReason} from '../server/economy.mjs'

const H=3600e3,D=24*H,T=Date.UTC(2027,0,10,9),tab='tab-abcd-0001'
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,a+' is not '+b)
const open=(bank,balance,o={})=>({...fresh(),bank,balance,at:T,...o})
const random=(seed=3)=>()=>{let t=seed=seed+0x6d2b79f5|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
const day=n=>perDay(fill(none(),n)) // the most n euros bring in a day

test('the table: the next euro never brings more than the one before, and there is no most',()=>{
  for(let i=1;i<steps.length;i++){assert.ok(steps[i][0]>steps[i-1][0]);assert.ok(steps[i][1]<steps[i-1][1])}
  assert.equal(steps.at(-1)[0],Infinity)
  near(day(1000),10);assert.ok(day(10000)<=100&&day(100000)<=300&&day(1e6)<=700)
  let last=0;for(const n of [1,10,500,2000,2001,9999,1e4,5e4,1e5,1e6,1e7,1e8,1e9]){assert.ok(day(n)>last);last=day(n)}
  assert.equal(Math.max(...Object.values(parts)),1);assert.equal(Math.max(...places.map(p=>p.part)),1);for(const b of banks)assert.ok(parts[b.id]>0)
  const a=open('veski',5e6);assert.ok(lock(a,5e6,24,T).ok,'a deposit may be of any size')
  assert.deepEqual(less([2000,8000,500],1000),[2000,7500,0])
})
test('a deposit brings what the page promised, at its end and to the cent',()=>{
  for(const b of banks)for(const {hours} of places.slice(1))for(const n of [1,37,500,2500,12345,250000]){
    const a=open(b.id,n),p=promise(a,n,hours);assert.ok(lock(a,n,hours,T).ok)
    near(termGain(a.terms[0]),p.gain,1e-9);accrue(a,T+hours*H-1);assert.equal(a.terms.length,1);assert.equal(a.balance,0)
    accrue(a,T+hours*H);assert.equal(a.terms.length,0);near(a.balance+a.frac,n+p.gain,1e-5)
  }
})
test('however the money is split and in whatever order it goes in, a day brings at most the table',()=>{
  const r=random()
  for(let run=0;run<300;run++){
    const n=10+Math.floor(r()**4*3e6),b=banks[run%3].id,a=open(b,n);let left=n,sum=0
    for(let i=0;i<3&&left>1;i++){const k=i===2&&r()<.5?left:1+Math.floor(r()*(left-1)),g=promise(a,k,24).gain;assert.ok(lock(a,k,24,T).ok);sum+=g;left-=k}
    sum+=balanceDay(a,T);assert.ok(sum<=day(n)*parts[b]+1e-6);if(!left)near(sum,day(n)*parts[b],1e-6)
  }
})
test('days of moving money in and out, making and breaking deposits never bring more than leaving it on the best one',()=>{
  const r=random(9)
  for(let run=0;run<60;run++){
    const start=[1000,20000,300000][run%3],a=open(banks[run%3].id,start),s={money:0};let t=T
    while(t<T+10*D){
      t+=Math.floor(r()*7*H);accrue(a,t)
      const k=r(),n=1+Math.floor(r()*Math.max(a.balance,1))
      if(k<.4)lock(a,n,[1,6,24][Math.floor(r()*3)],t);else if(k<.55)unlock(a,Math.floor(r()*3),t);else if(k<.7)withdraw(a,s,n);else if(k<.9)deposit(a,s,Math.min(s.money,n));else choose(a,banks[Math.floor(r()*3)].id,t)
    }
    let best=start;for(let i=0;i<=11;i++)best+=day(best)
    accrue(a,t+D);assert.ok(a.balance+s.money+a.terms.reduce((q,o)=>q+o.n,0)<=best+3)
  }
})
test('a bank more is a move, not a second table: the running deposits move along and keep their place in it',()=>{
  const a=open('kalev',30000);lock(a,20000,24,T)
  assert.equal(moveFee(a,T),900);assert.ok(choose(a,'veski',T).ok);assert.equal(a.balance,9100)
  near(perDay(filled(a)),day(20000));near(balanceDay(a,T),(day(29100)-day(20000))*.4)
  const b=open('kalev',10000);lock(b,9990,24,T);assert.equal(choose(b,'veski',T).ok,false);assert.equal(b.bank,'kalev')
})
test('breaking a deposit gives the stake alone, and the look taken often or seldom makes no difference',()=>{
  const a=open('veski',5000);lock(a,5000,24,T);accrue(a,T+23*H);assert.ok(unlock(a,0,T+23*H).ok);assert.equal(a.balance+a.frac,5000)
  const x=open('kalev',6000),y=open('kalev',6000);for(let i=1;i<=600;i++)accrue(x,T+i*D/600);accrue(y,T+D);near(x.balance+x.frac,y.balance+y.frac,.15)
  const z=open('kalev',6000);accrue(z,T+9*D);near(z.balance+z.frac,y.balance+y.frac,1e-6) // a day away at most
})

test('a risk deposit pays what it says: on average a little over the safe one, whatever the sum, and never loses more than told',()=>{
  for(const k of risks)for(const n of [riskLeast,1000,10000,100000,1e6,1e8])for(const b of banks){
    const a=open(b.id,n),o=riskOffer(a,n,k.id),safe=promise(a,n,24).gain,mean=(1-k.bad/100)*o.win-k.bad/100*o.lose
    near(mean,safe*k.times,1e-6*n);near(o.mean,mean,1e-6*n);assert.ok(k.times>1&&k.times<=1.5);near(o.lose,n*k.lose/100,1e-6)
    for(const [luck,end] of [[k.bad/100-1e-9,-o.lose],[k.bad/100,o.win]]){const c=open(b.id,n);assert.ok(lockRisk(c,n,k.id,T,()=>luck).ok);accrue(c,T+D);near(c.balance+c.frac,n+end,1e-5)}
  }
  // Many of them: the share that goes badly and the mean are the ones told.
  const r=random(5),k=risks[1];let lost=0,sum=0,want=0;const runs=20000
  for(let i=0;i<runs;i++){const a=open('veski',10000);want=riskOffer(a,10000,k.id);lockRisk(a,10000,k.id,T,r);if(a.terms[0].bad)lost++;accrue(a,T+D);sum+=a.balance+a.frac-10000}
  assert.ok(Math.abs(lost/runs-k.bad/100)<.012);const sd=(want.win+want.lose)*Math.sqrt(.21/runs);assert.ok(Math.abs(sum/runs-want.mean)<4*sd)
})
test('safe and risk deposits share one table and three places, need the rules\' least and no loan, and a risk cannot be broken off',()=>{
  const a=open('veski',50000);lock(a,10000,24,T);near(riskOffer(a,10000,'julge').mean,(day(20000)-day(10000))*1.5)
  assert.equal(lockRisk(a,riskLeast-1,'julge',T,()=>.9).ok,false);assert.equal(lockRisk(a,500,'__proto__',T,()=>.9).ok,false);assert.equal(lockRisk(a,1e5,'julge',T,()=>.9).ok,false)
  assert.ok(lockRisk(a,10000,'julge',T,()=>.9).ok);assert.equal(unlock(a,1,T+H).ok,false);assert.equal(unlock(a,1,T+2*D).ok,false);assert.equal(a.terms.length,2)
  assert.ok(lockRisk(a,500,'tasane',T,()=>.9).ok);assert.equal(lockRisk(a,500,'tasane',T,()=>.9).ok,false)
  const l=open('kalev',5000);borrow(l,200,T);assert.equal(lockRisk(l,500,'julge',T,()=>.9).ok,false)
})
test('a debt taken out of a running deposit takes its share of the gain along',()=>{
  const a=open('veski',20000);lockRisk(a,1000,'julge',T,()=>.99);const was={...a.terms[0]};a.balance=0
  a.loan={n:300,owed:300,frac:0,rate:0,from:T,due:T+1,at:T,visit:0,late:false,fee:0,int:0,paid:0,taken:0};dun(a,{money:0},T+H,'caught')
  const t=a.terms[0];assert.equal(t.n,700);near(t.win/t.n,was.win/was.n);near(t.use.reduce((p,q)=>p+q),700);assert.equal(revive(JSON.parse(JSON.stringify(a))).terms.length,1)
})

const file=fn=>{const dir=mkdtempSync(join(tmpdir(),'touks-bank-'));try{return fn(join(dir,'m.db'))}finally{rmSync(dir,{recursive:true})}}
function store(path,o={}){const m=moneyStore(path,o.env||{},true,{now:T,...o});let seq=o.seq||0;return Object.assign(m,{do:(op,t)=>m.bank('a',tab,++seq,op,t),raw:()=>JSON.parse(m.db.prepare("SELECT account FROM money WHERE who='a'").get().account)})}
function rich(m,n,t=T,bank='kalev'){m.open('a',tab,t);m.do({choose:bank},t);m.adjust('a',n,t,'bank','bourse','test')}

test('the new terms begin a week after they were told, on the same moment for all, whatever restarts',()=>file(path=>{
  let m=store(path);const from=T+noticeDays*D;assert.equal(noticeDays,7);assert.deepEqual(m.notice,{told:T,from})
  const two=store(path,{now:T+H});assert.deepEqual(two.notice,m.notice,'a second server on the file');two.close();m.close()
  m=store(path,{now:T+3*D});assert.deepEqual(m.notice,{told:T,from},'after a restart');rich(m,10000,T+3*D)
  assert.equal(m.state('a',T+3*D).bank.from,from,'the page is told')
  // Before: the old interest to the last moment; after: the new one. Seen from one look over the turn.
  const a=m.state('a',from-2*H).bank.balance;assert.equal(m.do({collect:true},from-2*H).state.bank.balance,a)
  const b=m.do({collect:true},from+2*H).state.bank;near(b.balance+b.frac,a+2*before.cap*.005+(perDay(fill(none(),a+100))*.8*.4)*2/24,.2)
  m.close()
}))
test('a deposit from before ends on its old terms, the ones after it are new; there is a most only before',()=>file(path=>{
  let m=store(path);const from=m.notice.from;rich(m,60000,from-H,'veski')
  assert.equal(m.do({term:{n:10001,hours:24}},from-H).result.ok,false);assert.equal(m.do({risk:{n:500,id:'julge'}},from-H).result.ok,false)
  const old=m.do({term:{n:10000,hours:24}},from-H);assert.ok(old.result.ok);assert.equal(termPay(old.state.bank.terms[0]),10000+14400)
  m.close();m=store(path,{now:from+H,seq:10})
  assert.ok(m.do({term:{n:20000,hours:24}},from).result.ok);const s=m.do({collect:true},from+23*H);assert.equal(s.state.bank.terms.length,1)
  assert.equal(s.state.bank.log.find(e=>e.k==='back').n,24400)
  const q=m.do({collect:true},from+24*H).state.bank.log.filter(e=>e.k==='back').at(-1).n;assert.ok(q>20000&&q<=20000+day(30000)-day(10000)+1);m.close()
}))
test('an old file: a record without the date, a running deposit from an older release, and that release again',()=>file(path=>{
  let m=store(path,{env:{BANK_NOTICE_DAYS:'0'}});rich(m,5000);const a=m.raw();delete a.from;a.terms=[{n:1000,rate:6,from:T-H,to:T+23*H}];m.close()
  const db=new DatabaseSync(path);db.prepare("UPDATE money SET account=? WHERE who='a'").run(JSON.stringify(a));db.exec("DROP TABLE money_notice;UPDATE schema_steps SET step=3 WHERE store='money'");db.close()
  m=store(path,{now:T,env:{BANK_NOTICE_DAYS:'0'},seq:5});assert.deepEqual(m.notice,{told:T,from:T});assert.equal(m.do({collect:true},T+23*H).state.bank.log.find(e=>e.k==='back').n,1000+1440)
  // What an older release makes of the deposits of this one: it pays n*rate, so the stake is never lost there.
  m.do({term:{n:2000,hours:24}},T+D);m.do({risk:{n:1000,id:'julge'}},T+D);for(const t of m.raw().terms){assert.ok(t.n>0&&t.rate>=0&&t.rate<=10&&t.to>t.from);near(t.n*t.rate/100*24,t.risk?0:termGain(t),1e-6)}
  m.close()
}))
test('how a risk deposit ends is drawn once, kept over a restart and told to nobody before; a message sent again counts once',()=>file(path=>{
  const env={BANK_NOTICE_DAYS:'0'};let draws=0;const draw=()=>{draws++;return .1}
  let m=store(path,{env,draw});rich(m,5000)
  const r=m.bank('a',tab,9,{risk:{n:1000,id:'julge'}},T),again=m.bank('a',tab,9,{risk:{n:1000,id:'julge'}},T)
  assert.ok(r.result.ok);assert.ok(again.again);assert.equal(draws,1);assert.equal(again.state.bank.terms.length,1);assert.equal(m.raw().terms[0].bad,true)
  assert.ok(!JSON.stringify([r,again,m.state('a',T+H),m.open('a','tab-abcd-0002',T+H)]).includes('"bad"'));assert.equal(shownTerms(m.raw())[0].bad,undefined)
  m.close();m=store(path,{env,draw:()=>.99,seq:20})
  // The page alone does not know the end and waits for the server.
  const page=revive(structuredClone(m.state('a',T+D-1).bank));accrue(page,T+D);assert.equal(page.terms.length,1)
  const e=m.do({collect:true},T+D);assert.equal(e.state.bank.terms.length,0);assert.equal(e.state.bank.log.find(l=>l.k==='lost').n,800);m.do({collect:true},T+2*D)
  const rows=Object.fromEntries(m.books.rows('0000','9999').map(q=>[q.why,q]));assert.equal(rows['risk-lost'].down,200);assert.equal(m.books.audit().off,0);m.close()
}))
test('a page cannot name an earning by the server\'s own words',()=>{
  for(const k of ['risk-won','start','carried','test','unseen','unsorted'])assert.equal(pageReason(k,50),'game')
})

test('dividends: the old ones until the turn, the new ones from it, and what was earned stays',()=>{
  const f=firms[0],from=T+D
  near(dividendOf(f,1200,T,T+H,from),12*.004);near(dividendOf(f,1200,from,from+D,from),12*.003);near(dividendOf(f,1200,from-H,from+D,from),12*.004+12*.003);assert.equal(dividendOf(firms[1],1200,T,from+D,from),0)
  assert.equal(dividendDay(f,T,from),9.6);assert.equal(dividendDay(f,from,from),.3)
  const m=store(':memory:',{env:{BANK_NOTICE_DAYS:'1'}});rich(m,50000);const b=investStore(m,{rand:()=>.75,now:T}),c=b.market.price('KRAAN')
  assert.ok(!b.buyShare('a','KRAAN',1000,T,c,'bank').error);const due=t=>b.view('a',t).share.dueCents,p=b.market.price('KRAAN')*10
  near(due(from),p*.096*100,2);b.claim('a',from);const left=due(from);assert.ok(left<100);near(due(from+D)-left,p*.003*100,2)
})
test('nothing makes more than there may be',()=>{const a=open('veski',most);lock(a,most,24,T);accrue(a,T+D);assert.ok(a.balance<=most);assert.equal(mature(a,T+D),0)})
