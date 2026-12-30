// B2090: the shared big projects (public/project-rules.js, server/project.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {moneyStore} from '../server/money.mjs'
import {projectStore} from '../server/project.mjs'
import {R,H,DAY,kinds,ids,facts,oddsOf,allPicks,split,countOf,winner,riskOf,openingAfter,lastsOf,at,local,spotOf,nearSpot,reserveOf,start,voteOf,stepOf} from '../public/project-rules.js'
import {hourOf} from '../public/business-staff.js'
import {caps} from '../public/earn-rules.js'

const T0=Date.parse('2026-12-02T10:00:00Z')
const seeded=seed=>()=>{let t=seed=seed+0x6d2b79f5|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
// The caps are the purse's own matter; here nobody's money may be held back by them unless a test says so.
const wide={MONEY_CREDIT_MAX:'100000000',MONEY_EARN_RATE:'1000000000',MONEY_EARN_BURST:'1000000000'}
const rich=(m,who,n,now=T0)=>{m.open(who,'t',now);const d=n-m.state(who,now).cash;if(d)assert.ok(m.adjust(who,d,now,'cash','bourse','server'))}
let serial=0
const key=()=>'key-'+String(++serial).padStart(8,'0')
const door=(kind,phase)=>({room:'city',name:'Osanik',...spotOf(kinds[kind],phase)})
function world(luck=seeded(5),file=':memory:'){const m=moneyStore(file,wide,true),s=projectStore(m,{luck});return {m,s}}
const put=(s,who,kind,n,now=T0,more={})=>s.act(who,{name:who},'put',{kind,n,run:s.sites(now).find(q=>q.kind===kind).run??null,...more},key(),now)
const site=(s,kind,now)=>s.sites(now).find(q=>q.kind===kind)

test('the two projects are whole: numbers, stages, words, places',()=>{
  assert.deepEqual(ids,['tower','harbour'])
  for(const id of ids){
    const k=kinds[id]
    assert.equal(k.id,id);assert.ok(k.least<=300,'a few hundred at the least');assert.ok(k.goal/k.least>=60)
    assert.deepEqual(k.stages.map(g=>g.id),['permit','pit','frame','facade'])
    for(const g of k.stages){assert.equal(g.options.length,2);assert.ok(g.options[0].risk<g.options[1].risk,'the first is the safe one: '+g.id)}
    // Whatever goes wrong, the work is paid from what was collected: nobody is ever asked for more.
    const most=k.stages.reduce((n,g)=>n+Math.max(...g.options.map(o=>o.cost+o.loss)),0);assert.ok(k.build+most<=10000,id+' '+most)
    for(const o of [k.sale[0],k.sale[1]])assert.ok(Math.abs(o.odds.reduce((a,b)=>a+b)-1)<1e-9)
    for(const [x,z] of [[0,0],[7,-12]]){const q=at(k,x,z),l=local(k,q.x,q.z);assert.ok(Math.abs(l.u-x)<1e-9&&Math.abs(l.v-z)<1e-9)}
    assert.ok(lastsOf(k)>=7&&lastsOf(k)<=14)
  }
})

test('every payment is split to the cent by what was put in, however odd the parts',()=>{
  const rnd=seeded(3)
  for(let r=0;r<300;r++){
    const n=1+Math.floor(rnd()*30),rows=Array.from({length:n},()=>({put:1+Math.floor(rnd()*(rnd()<.5?20:9000)),got:0})),whole=rows.reduce((a,q)=>a+q.put,0);let before=0
    for(let i=0;i<7;i++){
      const c=Math.floor(rnd()*(rnd()<.3?9:900000)),out=split(c,rows,whole,before)
      assert.equal(out.reduce((a,b)=>a+b,0),c);assert.ok(out.every(v=>v>=0&&Number.isInteger(v)));before+=c;rows.forEach((q,j)=>q.got+=out[j])
      for(const q of rows)assert.ok(Math.abs(q.got-before*q.put/whole)<1.5,'never more than a cent off: '+(q.got-before*q.put/whole))
    }
  }
})

test('votes weigh as much as the money; none or as many: the safe one',()=>{
  const o=[1,2]
  assert.equal(winner(countOf(o,{},{a:5})),0);assert.equal(winner(countOf(o,{a:1},{a:5,b:900})),1)
  assert.equal(winner(countOf(o,{a:1,b:0},{a:500,b:900})),0);assert.equal(winner(countOf(o,{a:1,b:0},{a:900,b:900})),0)
  assert.equal(winner(countOf(o,{a:1,x:0,b:7},{a:900,b:5000})),1,'who has no part and what is no choice do not count')
})

test('the opening is in the evening, after the work is done',()=>{
  for(let h=0;h<72;h++){const t=T0+h*H+12345,o=openingAfter(t);assert.equal(hourOf(o),R.open);assert.ok(o-t>=R.rest&&o-t<=DAY+R.rest+H)}
})

test('what is written before one puts money in is what the rules do',()=>{
  for(const id of ids){
    const k=kinds[id],f=facts(id),rnd=seeded(77)
    for(const [picks,odds] of [[{},f.safe],[Object.fromEntries([...k.stages.map(g=>g.id),'rent','sale'].map(g=>[g,1])),f.bold]]){
      let sum=0,lost=0,low=Infinity;const N=6000
      for(let i=0;i<N;i++){const back=run(id,picks,rnd);sum+=back;if(back<k.goal*100)lost++;low=Math.min(low,back)}
      assert.ok(Math.abs(sum/N/k.goal/100-odds.mean/10000)<.012,id+' mean '+sum/N/k.goal/100+' '+odds.mean)
      assert.ok(Math.abs(lost/N-odds.lose)<.025,id+' lost '+lost/N+' '+odds.lose);assert.ok(low>=k.goal*odds.worst/100-9&&odds.worst>=f.worst)
    }
  }
})
// One project from the first euro to the end in the rules alone: cents that came back.
import {settle} from '../public/project-rules.js'
function run(id,picks,luck,visits=0){
  const k=kinds[id],s=start(id,'x',T0);let back=0,now=T0
  while(s.phase){
    const v=voteOf(k,s);if(v)s.votes={a:picks[v.key]||0}
    if(k.stages.some(g=>g.id===s.phase))s.visits=visits
    now=s.until;settle(s,now,{raised:k.goal,parts:{a:k.goal},luck,pay:c=>{back+=c},back(){assert.fail()}})
  }
  return back
}

test('no money machine: a little gain on the average, a clear risk, inside the scale of docs/money.md',()=>{
  for(const id of ids){
    const k=kinds[id],days=lastsOf(k),all=allPicks(id).flatMap(p=>[oddsOf(id,p),oddsOf(id,p,1)])
    assert.ok(facts(id).safe.mean>10500,'worth it');assert.ok(facts(id).safe.lose>.1&&facts(id).bold.lose>facts(id).safe.lose,'and not safe')
    assert.ok(facts(id).worst<7000&&facts(id).worst>5000,'the worst is felt and is not everything: '+facts(id).worst)
    for(const o of all){
      const day=(o.mean-10000)/10000/days
      assert.ok(day<=.05,'5 % of the capital a day: '+day);assert.ok(day*k.goal<=700,'700 a day for whoever has all of it: '+day*k.goal)
      assert.ok(o.lose>.05,'nobody finds a sure way: '+o.lose)
    }
    // Each bold choice is worth asking about: it brings a little more on the average, and never a lot.
    for(const g of [...k.stages.map(g=>g.id),'rent','sale']){const d=oddsOf(id,{[g]:1}).mean-oddsOf(id).mean;assert.ok(d>=0&&d<250,id+' '+g+' '+d)}
  }
})

// Everybody's money, counted from the purses and the books: what the projects paid out is what they say, to the cent.
function count(s,m,who,now){
  const b=s.books()
  for(const r of b.runs){
    const parts=b.parts.filter(q=>q.run===r.id),k=kinds[r.kind],got=parts.reduce((n,q)=>n+q.got,0),st=r.state
    const paid=st.ended==='back'?parts.reduce((n,q)=>n+q.put*100,0):(st.reserve||0)+st.income+st.sold
    assert.equal(got,paid,'nothing lost, nothing made');if(st.opened)assert.equal(parts.reduce((n,q)=>n+q.put,0),k.goal)
  }
  return b
}

test('a project from the first euro to the free plot: joining closes, votes count, the shares are exact, also of those who never come back',()=>{
  const {m,s}=world(seeded(8)),who=['anu','peeter','kadri','gone'];for(const w of who)rich(m,w,30000)
  assert.equal(put(s,'anu','tower',299).error,'Väikseim osa on €300')
  assert.ok(put(s,'anu','tower',7001,T0,{name:'Meie torn'}).did);assert.equal(site(s,'tower',T0).name,'Meie torn')
  assert.equal(put(s,'peeter','tower',333,T0,{run:null}).error,'Seis on muutunud. Vaata uuesti.')
  assert.ok(put(s,'peeter','tower',333).did);assert.ok(put(s,'gone','tower',2777).did);assert.ok(put(s,'peeter','tower',300,T0+H).did)
  assert.equal(m.state('peeter',T0).cash,30000-633)
  const run=site(s,'tower',T0).run
  // Kadri has no part and no vote; Anu's weighs the most.
  assert.equal(s.act('kadri',{},'vote',{kind:'tower',vote:'permit',i:1},key(),T0).error,'See on osanike asi')
  assert.ok(s.act('anu',{},'vote',{kind:'tower',vote:'permit',i:1},key(),T0).did);assert.ok(s.act('gone',{},'vote',{kind:'tower',vote:'permit',i:0},key(),T0).did)
  assert.ok(!JSON.stringify(site(s,'tower',T0)).includes('gone'),'who voted what is nobody else\'s business')
  let now=T0+R.raise
  assert.equal(site(s,'tower',now).phase,'permit');assert.equal(site(s,'tower',now).picks.permit,1)
  assert.equal(put(s,'kadri','tower',5000,now).error,'Raha kogumine on lõppenud')
  assert.equal(s.act('anu',{},'vote',{kind:'tower',vote:'permit',i:0},key(),now).error,'See hääletus on läbi')
  // A look round the site lowers the risk once a day for all together.
  assert.equal(s.act('anu',{room:'city',x:0,z:0},'visit',{kind:'tower'},key(),now).error,'Mine jalgsi ehitusplatsi väravasse')
  assert.ok(s.act('anu',door('tower','permit'),'visit',{kind:'tower'},key(),now).did);assert.match(s.act('peeter',door('tower','permit'),'visit',{kind:'tower'},key(),now).error,/^Täna käis/)
  assert.equal(site(s,'tower',now).visits,1);assert.equal(riskOf({risk:.32},1),.32*R.visit)
  for(let i=0;i<4;i++)now=site(s,'tower',now).until
  let q=site(s,'tower',now);assert.equal(q.phase,'wait');assert.equal(q.log.length,4)
  assert.equal(s.act('peeter',door('tower','wait'),'ribbon',{kind:'tower'},key(),now).error,'Linti veel lõigata ei saa')
  now=q.openAt+60e3;assert.ok(s.act('peeter',door('tower','wait'),'ribbon',{kind:'tower'},key(),now).did)
  q=site(s,'tower',now);assert.equal(q.phase,'earn');assert.equal(q.ribbon,'Osanik');assert.equal(q.reserve,reserveOf(kinds.tower,q));assert.ok(s.mine('gone',now).cents>0)
  const first=s.mine('peeter',now).cents;assert.ok(first>0)
  // One's own money comes back first and under no cap; nobody takes more than there is.
  assert.match(s.act('peeter',{},'take',{n:Math.floor(first/100)+1},key(),now).error,/^Projektidest/)
  const k1=key(),cash=m.state('peeter',now).cash;assert.ok(s.act('peeter',{},'take',{n:Math.floor(first/100)},k1,now).did);assert.ok(s.act('peeter',{},'take',{n:Math.floor(first/100)},k1,now).again,'the same message twice')
  assert.equal(m.state('peeter',now).cash,cash+Math.floor(first/100))
  for(let i=0;i<4;i++)now=site(s,'tower',now).until
  q=site(s,'tower',now);assert.equal(q.phase,'down');now=q.until;q=site(s,'tower',now);assert.equal(q.phase,'','the plot is free');assert.equal(q.last.name,'Meie torn')
  const b=count(s,m,who,now),total=b.runs[0].state.reserve+b.runs[0].state.income+b.runs[0].state.sold
  assert.equal(b.parts.find(r=>!r.who).put,36000-7001-633-2777)
  for(const r of b.parts)assert.ok(Math.abs(r.got-total*r.put/36000)<1.5,r.who)
  assert.equal(s.mine('gone',now+90*DAY).cents,b.parts.find(r=>r.who==='gone').got,'it waits as long as it takes')
  assert.equal(s.mine('anu',now).past[0].put,7001)
  assert.ok(put(s,'kadri','tower',500,now).did,'and the next ones may begin');assert.notEqual(site(s,'tower',now).run,run)
})

test('too little money: all of it comes back; all of it: joining closes and the work begins soon',()=>{
  const {m,s}=world();rich(m,'a',90000);rich(m,'b',90000)
  assert.ok(put(s,'a','harbour',4499).did);let now=T0+R.raise;assert.equal(site(s,'harbour',now).phase,'')
  assert.equal(s.mine('a',now).cents,449900);assert.ok(s.act('a',{},'take',{n:4499},key(),now).did);assert.equal(m.state('a',now).cash,90000)
  assert.ok(put(s,'a','harbour',17900,now).did)
  assert.equal(put(s,'b','harbour',101,now).error,'Puudu on veel €100');assert.equal(put(s,'b','harbour',99,now).error,'Väikseim osa on €100')
  assert.ok(put(s,'b','harbour',100,now+H).did);assert.equal(put(s,'b','harbour',100,now+H).error,'Kogu raha on juba koos');assert.equal(site(s,'harbour',now+H).until,now+H+R.full)
  now+=H+R.full;assert.equal(site(s,'harbour',now).phase,'permit');assert.equal(m.books.audit().off,0)
})

test('it survives a server that starts anew in every stage',()=>{
  const dir=mkdtempSync(tmpdir()+'/touks-project-'),file=dir+'/m.db'
  try{
    let luck=seeded(21),{m,s}=world(luck,file);rich(m,'a',40000);rich(m,'b',40000);put(s,'a','tower',9001);put(s,'b','tower',700);put(s,'b','harbour',18000)
    let now=T0,seen=new Set()
    for(let i=0;i<150;i++){
      const was=JSON.stringify([s.sites(now),s.mine('a',now),s.mine('b',now)]);for(const q of s.sites(now))seen.add(q.kind+q.phase)
      m.close();({m,s}=world(luck,file));assert.equal(JSON.stringify([s.sites(now),s.mine('a',now),s.mine('b',now)]),was,'the same after a restart')
      now+=3*H
    }
    for(const id of ids)for(const f of ['raise','permit','pit','frame','facade','wait','earn','down',''])assert.ok(seen.has(id+f),id+f)
    count(s,m,['a','b'],now)
    m.close()
  }finally{rmSync(dir,{recursive:true})}
})

test('many projects of all sorts of people: the sums hold at every step and nobody has more out than what came to them',()=>{
  const rnd=seeded(4242),{m,s}=world(rnd),who=Array.from({length:9},(_,i)=>'w'+i);for(const w of who)rich(m,w,60000)
  const out=Object.fromEntries(who.map(w=>[w,0]));let now=T0,ended=0
  for(let i=0;i<2500;i++){
    now+=Math.floor(rnd()*5*H);const w=who[Math.floor(rnd()*(rnd()<.5?3:9))],kind=ids[Math.floor(rnd()*2)],q=site(s,kind,now),r=rnd()
    if(r<.35&&(!q.phase||q.phase==='raise'))put(s,w,kind,Math.floor(kinds[kind].least+rnd()*6000),now,rnd()<.1?{n:-5}:{})
    else if(r<.6&&q.vote)s.act(w,{},'vote',{kind,vote:q.vote,i:Math.floor(rnd()*2)},key(),now)
    else if(r<.7)s.act(w,door(kind,q.phase||'pit'),'visit',{kind},key(),now)
    else if(r<.75)s.act(w,door(kind,'wait'),'ribbon',{kind},key(),now)
    else{const c=s.mine(w,now).cents,n=Math.floor(rnd()*1.3*c/100),x=s.act(w,{},'take',{n},key(),now);if(x.did){assert.ok(n*100<=c);out[w]+=n*100}}
    if(i%50===0){
      const b=count(s,m,who,now)
      for(const p of b.purses){const got=b.parts.filter(q=>q.who===p.who).reduce((n,q)=>n+q.got,0);assert.ok(p.cents>=0&&p.own>=0,p.who+' '+p.own);assert.equal(p.cents+out[p.who],got)}
      assert.equal(m.books.audit().off,0);ended=b.runs.filter(r=>r.ended).length
    }
  }
  assert.ok(ended>12,'enough of them: '+ended)
  // In the ledger one's own money is a move and only the rest is earned.
  const rows=Object.fromEntries(m.books.rows('0000','9999').map(r=>[r.why,r]));assert.ok(rows['project-put'].down>0&&rows['project-back'].up>0&&rows.project.up>0)
  assert.ok(rows['project-back'].up<=rows['project-put'].down)
})

test('two accounts of one person have together what one would have, to the cent or two',()=>{
  const play=parts=>{const {m,s}=world(seeded(99));let now=T0;for(const [w,n] of Object.entries(parts)){rich(m,w,30000);put(s,w,'harbour',n)}
    for(const w in parts)s.act(w,{},'vote',{kind:'harbour',vote:'permit',i:1},key(),now)
    now=site(s,'harbour',now+R.raise).at;for(const w in parts)s.act(w,door('harbour','permit'),'visit',{kind:'harbour'},key(),now)
    now+=60*DAY;s.sites(now);return Object.keys(parts).filter(w=>w!=='other').reduce((n,w)=>n+s.mine(w,now).cents,0)}
  const one=play({me:8000,other:3000}),two=play({me:5333,alt:2667,other:3000});assert.ok(Math.abs(one-two)<=2,one+' '+two)
})

test('what was earned leaves under the caps, one\'s own money does not wait for them',()=>{
  const m=moneyStore(':memory:',{}),s=projectStore(m,{luck:()=>.99});rich(m,'a',20000)
  assert.ok(put(s,'a','harbour',18000).did);let now=T0+60*DAY;const c=Math.floor(s.mine('a',now).cents/100);assert.ok(c>18000)
  assert.ok(s.act('a',{},'take',{n:18000},key(),now).did);const more=c-18000;assert.ok(more>caps.project.each)
  assert.match(s.act('a',{},'take',{n:more},key(),now).error,/^Korraga saad/);assert.equal(s.mine('a',now).cents>=more*100,true,'and nothing is gone')
  const n=Math.min(m.room('a',more,now,'project'),caps.project.each);assert.ok(n>0);assert.ok(s.act('a',{},'take',{n},key(),now).did)
})

test('the places are where they are said to be and one acts only there',()=>{
  for(const id of ids){const k=kinds[id];assert.ok(nearSpot(k,'pit',door(id,'pit')));assert.ok(!nearSpot(k,'pit',{...door(id,'pit'),room:'kohvik'}));assert.ok(!nearSpot(k,'pit',{room:'city',x:k.at.x+80,z:k.at.z}))}
})

test('what stands on the plot follows from the server\'s state and clock alone, grows step by step and is nothing without a project',()=>{
  assert.equal(stepOf(kinds.tower,{phase:''},T0),null);assert.equal(stepOf(kinds.tower,undefined,T0),null)
  for(const id of ids){
    const {m,s}=world(()=>.99);rich(m,'a',60000);put(s,'a',id,kinds[id].goal);const k=kinds[id],seen=new Set();let now=T0,up=0,last=''
    for(let i=0;i<400&&site(s,id,now).phase;i++,now+=H){
      const st=site(s,id,now),q=stepOf(k,st,now);assert.deepEqual(stepOf(k,JSON.parse(JSON.stringify(st)),now),q);seen.add(q.at)
      assert.ok(q.up<=q.units&&q.walls<=q.up&&q.skin<=q.walls,JSON.stringify(q));if(q.at===last&&q.at!=='down')assert.ok(q.up>=up,'never less than an hour ago');up=q.up;last=q.at
    }
    assert.deepEqual([...seen],['raise','permit','pit','frame','facade','wait','earn','down'])
  }
})
