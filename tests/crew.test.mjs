// B1740: players' own gangs: the rules, the store (members, till, influence, restart) and what a page may ask.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as C from '../public/crew-rules.js'
import * as K from '../public/crew-job-rules.js'
import {crewStore,tillOf,dayOf} from '../server/crew.mjs'
import {crewJobs} from '../server/crew-job.mjs'
import {crewField,crewHello,crewTick,crewJobTick,crewGone,crewDeed,districtAt,mayEnter,crewPrune} from '../server/msg/crew.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {outlines} from '../server/areas.mjs'
import {capOf} from '../public/earn-rules.js'

const R=C.R,T0=Date.UTC(2026,11,24,10),day=864e5
function file(){const tmp=mkdtempSync(join(tmpdir(),'touks-crew-'));return {path:join(tmp,'g.sqlite'),done:()=>rmSync(tmp,{recursive:true,force:true})}}
const rich=(m,who,n=5000)=>{m.open(who,'tab-aaaaaaaa',T0);if(n)m.adjust(who,n,T0)}
const wish=(name,o={})=>({name,colour:1,sign:'kilu',...o})

test('names, colours and signs',()=>{
  assert.equal(C.crewName('  Kilu   Karbid '),'Kilu Karbid')
  for(const bad of ['ab','','<b>x</b>','a'.repeat(0),'123','\u202eabc<',null,{}])assert.equal(C.crewName(bad),'',String(bad))
  assert.equal([...C.crewName('Väga pikk jõugu nimi siin')].length<=16,true)
  assert.equal(C.nameKey('Kilu Karbid'),C.nameKey('kilu-karbid'))
  assert.ok(C.validColour(0)&&!C.validColour(8)&&!C.validColour(1.5)&&!C.validColour('1'))
  assert.ok(C.validSign('kass')&&!C.validSign('constructor'))
})
test('who holds a district: over the threshold, kept until it fades, a rival has to lead clearly',()=>{
  const h=(rows,now,asleep)=>C.holder(rows.map(([crew,n])=>({crew,n})),now,asleep)
  assert.equal(h([[1,29]]),0);assert.equal(h([[1,30]]),1)
  assert.equal(h([[1,21]],1),1);assert.equal(h([[1,19]],1),0)
  assert.equal(h([[1,40],[2,42]],1),1);assert.equal(h([[1,40],[2,43]],1),2)
  assert.equal(h([[1,90],[2,31]],1,id=>id===1),2,'nobody of crew 1 has played for long')
  assert.equal(C.shrink(12,20),R.floor);assert.equal(C.shrink(8,20),8,'under the floor nobody takes more')
})
test('every place of Tallinn has its district and every hideout and crate spot lies in one',()=>{
  for(const o of C.hideouts)assert.ok(districtAt(o.x,o.z),o.name)
  for(const s of K.spots)assert.equal(districtAt(s.x,s.z),s.d,s.name)
  assert.equal(districtAt(117996,115228),'','Tartu')
  const got=new Set(outlines(n=>n[1]==='Tallinn'&&C.districtBy(n)&&!n[3]).map(([n])=>C.districtBy(n)))
  assert.deepEqual([...got].sort(),Object.keys(C.districts).sort())
  for(const h of C.hideouts)for(const r of [0,.5,.99])assert.ok(K.spots[K.pickSpot(h,r)],h.name)
})

function world(o={}){
  const f=file(),money=moneyStore(f.path,{MONEY_EARN_BURST:'5000'}),crews=crewStore(f.path,money),jobs=crewJobs(()=>0)
  const g={f,money,crews,now:T0,sent:[],all:[]}
  g.w={peers:new Map(),send:(s,m)=>g.sent.push([s.id,m]),all:m=>g.all.push(m),money,crews,crewJobs:jobs,crewMade:new Map(),awayAfter:180000,testState:true,...o}
  g.join=(name,cash=5000)=>{
    const id=g.w.peers.size+1,s={id,money:{tab:'tab-aaaaaaaa'}},p={id,uid:'u-'+name,name,room:'city',x:0,y:0,z:0,active:Infinity}
    rich(money,p.uid,cash);g.w.peers.set(s,p);crewHello(g.w,s,p,g.now)
    const c={credits:100}
    const ask=(q,gap=20000)=>{g.now+=gap;g.sent.length=0;crewField.crew({crew:q},{s,p,now:g.now,c,w:g.w});return g.sent.filter(([i,m])=>i===id&&m.crew).at(-1)?.[1].crew}
    const got=()=>g.sent.filter(([i,m])=>i===id&&m.crew).map(([,m])=>m.crew)
    return {id,s,p,c,ask,got,cash:()=>money.state(p.uid,g.now).cash}
  }
  g.done=()=>{money.close();crews.close();f.done()}
  return g
}
const together=(g,n,first='Mari')=>{
  const a=g.join(first);a.ask({make:wish('Kilu Karbid')});const out=[a]
  for(let i=1;i<n;i++){const b=g.join('M'+i);a.ask({invite:b.id});b.ask({yes:a.p.crew});out.push(b)}
  return out
}

test('make, invite, accept, refuse, leave, hand over, throw out; one crew per identity',()=>{
  const g=world(),a=g.join('Mari'),b=g.join('Jüri'),d=g.join('Peeter')
  assert.equal(a.ask({invite:b.id}).why,'none')
  assert.equal(a.ask({make:wish('x')}).why,'name')
  const v=a.ask({make:wish('Kilu Karbid')}).view
  assert.equal(v.name,'Kilu Karbid');assert.equal(v.leader,true);assert.equal(a.cash(),start+5000-R.fee);assert.equal(a.p.crew,v.id)
  assert.equal(a.ask({make:wish('Teine')},R.makeGap+1).why,'has');assert.equal(b.ask({make:wish('kilu-karbid')}).why,'taken')
  assert.equal(b.ask({yes:v.id}).why,'gone','nobody invited him')
  a.ask({invite:b.id});assert.equal(b.got().at(-1).asked.name,'Kilu Karbid')
  assert.equal(a.ask({invite:b.id},5000).why,'invited')
  b.ask({no:v.id});assert.equal(a.ask({invite:b.id}).why,'refused')
  assert.equal(b.ask({yes:v.id}).why,'gone')
  assert.equal(a.ask({invite:d.id}).did,'invite');assert.equal(d.ask({yes:v.id}).view.members.length,2)
  assert.equal(a.ask({invite:d.id}).why,'other');assert.equal(a.ask({invite:a.id}).why,'self')
  // Rights: only the leader.
  const md=d.ask({see:true}).view.m,ma=a.ask({see:true}).view.m
  for(const q of [{kick:ma},{lead:ma},{allow:{m:md,on:true}},{buy:C.hideouts[0].id},{sell:true},{look:{colour:2,sign:'kass'}}])assert.equal(d.ask(q).why,'leader',JSON.stringify(q))
  assert.equal(a.ask({kick:ma}).why,'self');assert.equal(a.ask({kick:999}).why,'away')
  assert.equal(JSON.stringify(a.ask({see:true})).includes('u-'),false,'no identity goes out')
  // The leader leaves: the oldest member leads on. The last one out ends it and gets its till.
  a.ask({put:1000});assert.equal(a.ask({leave:true}).did,'leave');assert.equal(a.p.crew,undefined)
  assert.equal(d.ask({see:true}).view.leader,true)
  const before=d.cash();d.ask({leave:true});assert.equal(d.cash(),before+1000);assert.equal(g.crews.get(v.id),null)
  assert.equal(g.money.state(tillOf(v.id),g.now).cash,0)
  g.done()
})
test('thrown out: the crew is gone for them at once',()=>{
  const g=world(),[a,b]=together(g,2)
  const m=a.ask({see:true}).view.members.find(x=>x.name==='M1').m
  a.ask({kick:m});assert.equal(b.p.crew,undefined);assert.equal(b.ask({put:10}).why,'none')
  g.done()
})
test('thrown out: their own money comes back, never more than the till has, and only once',()=>{
  const g=world(),[a,b]=together(g,2),id=a.p.crew,till=()=>g.money.state(tillOf(id),g.now).cash
  const kick=()=>a.ask({kick:a.ask({see:true}).view.members.find(x=>x.name==='M1').m})
  a.ask({put:300});b.ask({put:400});const had=b.cash()
  kick();assert.equal(b.cash(),had+400);assert.equal(till(),300)
  a.ask({invite:b.id},R.inviteLife+1);b.ask({yes:id});const again=b.cash()
  kick();assert.equal(b.cash(),again,'nothing twice');assert.equal(till(),300)
  g.done()
})
test('a full crew takes nobody more',()=>{
  const g=world(),all=together(g,R.most),x=g.join('Hilja')
  assert.equal(all[0].ask({see:true}).view.members.length,R.most)
  assert.equal(all[0].ask({invite:x.id}).why,'full')
  assert.equal(g.crews.join('u-Hilja','Hilja',all[0].p.crew,g.now).error,'full')
  g.done()
})
test('the till: own money only, limits, rights, never below zero, nothing made',()=>{
  const g=world(),[a,b]=together(g,2),sum=()=>a.cash()+b.cash()+g.money.state(tillOf(a.p.crew),g.now).cash,was=sum()
  assert.equal(b.ask({put:5001}).why,'keep','the starting cash stays');assert.equal(b.ask({put:999999}).why,'short')
  for(const n of [-5,0,1.5,'10',NaN,null,{}])assert.ok(b.ask({put:n}).error,String(n))
  for(const n of [-5,0,1.5,'10'])assert.ok(a.ask({take:n}).error,String(n))
  assert.equal(b.ask({put:3000}).view.till,3000);assert.equal(sum(),was)
  assert.equal(b.ask({take:10}).why,'allowed')
  const m=b.ask({see:true}).view.m
  a.ask({allow:{m,on:true}});assert.equal(b.ask({take:150}).view.till,2850);assert.equal(b.ask({take:51}).why,'limit');assert.equal(b.ask({take:50}).view.may,0)
  assert.equal(a.ask({take:1000}).view.till,1800);assert.equal(a.ask({take:1}).why,'limit')
  assert.equal(a.ask({take:900},R.day).view.till,900);assert.equal(a.ask({take:901},R.day+1).why,'till')
  assert.equal(sum(),was,'nothing made or lost')
  assert.equal(a.ask({see:true}).view.log[0].d,-900)
  g.done()
})
test('a till is no way round a loan',()=>{
  const g=world(),[a]=together(g,1),st=g.money
  assert.ok(st.bank(a.p.uid,'tab-aaaaaaaa',1,{choose:'kalev'},g.now).result.ok)
  assert.ok(st.bank(a.p.uid,'tab-aaaaaaaa',2,{borrow:200},g.now).result.ok)
  assert.equal(a.ask({put:100}).why,'loan')
  assert.equal(C.mayPut({cash:1000,owed:5}),0);assert.equal(C.mayPut({cash:1000}),1000-R.keep)
  g.done()
})
test('the hideout: from the till, one crew each, the till then only there; the way back',()=>{
  const g=world(),a=g.join('Mari'),b=g.join('Jüri'),h=C.hideouts[0]
  a.ask({make:wish('Esimene')});b.ask({make:wish('Teine')})
  assert.equal(a.ask({buy:h.id}).why,'till')
  a.ask({put:3000});b.ask({put:3000})
  assert.equal(a.ask({buy:-5}).why,'away')
  assert.equal(a.ask({buy:h.id}).view.till,3000-h.price);assert.equal(b.ask({buy:h.id}).why,'sold');assert.equal(b.ask({see:true}).view.till,3000)
  assert.equal(a.ask({buy:C.hideouts[1].id}).why,'home')
  assert.equal(a.ask({take:10}).why,'far');Object.assign(a.p,{x:h.x+5,z:h.z});assert.equal(a.ask({take:10}).did,'take')
  assert.equal(mayEnter(g.w,a.p,C.roomOf(h.id)),true);assert.equal(mayEnter(g.w,b.p,C.roomOf(h.id)),false)
  assert.equal(a.ask({sell:true}).view.till,3000-h.price-10+h.price/2)
  assert.equal(b.ask({buy:h.id}).did,'buy')
  // Nobody plays for a month: the place is free again, its price is back in the till.
  const till=b.ask({see:true}).view.till
  g.crews.prune(g.now+(R.idle+1)*day);assert.equal(g.crews.get(b.p.crew).hideout,null);assert.equal(g.money.state(tillOf(b.p.crew),g.now).cash,till+h.price)
  g.done()
})
test('influence: only judged deeds, each a few times a day; it fades on played days only',()=>{
  const g=world(),[a]=together(g,1),id=a.p.crew,at=K.spots[0]
  Object.assign(a.p,{x:at.x,z:at.z})
  const n=()=>g.crews.view(id,a.p.uid,g.now).infl.pohja.n
  for(let i=0;i<9;i++)crewDeed(g.w,a.p,'spray',g.now)
  assert.equal(n(),C.deeds.spray.n*C.deeds.spray.day)
  crewDeed(g.w,a.p,'toString',g.now);a.p.room='home';crewDeed(g.w,a.p,'parcel',g.now);assert.equal(n(),12,'a room is no district')
  a.p.room='city'
  g.now+=10*day;g.crews.turn(id,g.now);assert.equal(n(),12,'a holiday takes nothing')
  const play=()=>{for(let s=0;s<=R.active;s+=5){g.crews.play(id,5,g.now)}g.now+=day;g.crews.turn(id,g.now)}
  play();assert.equal(n(),12-R.decay);play();play();play();assert.equal(n(),0)
  g.done()
})
test('holding a district pays the till once a played day and passes to a stronger crew',()=>{
  const g=world(),a=g.join('Mari'),b=g.join('Jüri')
  a.ask({make:wish('Esimene')});b.ask({make:wish('Teine')})
  a.ask({test:{infl:{pohja:40}}});b.ask({test:{infl:{pohja:30}}})
  assert.equal(g.crews.book().hold.pohja,a.p.crew)
  const till=()=>g.money.state(tillOf(a.p.crew),g.now).cash
  a.ask({test:{day:true}});crewTick(g.w,g.now);crewTick(g.w,g.now);assert.equal(till(),R.daily)
  Object.assign(b.p,{x:K.spots[0].x,z:K.spots[0].z})
  crewDeed(g.w,b.p,'mob',g.now) // 42 against 40-6 (and the day's fade)
  assert.equal(g.crews.book().hold.pohja,b.p.crew)
  assert.ok(g.all.some(m=>m.crews?.hold.pohja===b.p.crew),'everyone hears')
  g.done()
})
test('a restart keeps the crew, its till, influence and hideout',()=>{
  const f=file();let m=moneyStore(f.path),c=crewStore(f.path,m)
  rich(m,'me');const {id}=c.make('me','Mari',wish('Püsiv'),T0);c.put('me',2000,T0);c.buy('me',C.hideouts[5].id,T0);c.test(id,{infl:{nomme:35}},T0)
  c.close();m.close();m=moneyStore(f.path);c=crewStore(f.path,m)
  const v=c.view(id,'me',T0)
  assert.deepEqual([v.name,v.till,v.hideout,v.infl.nomme.n,v.infl.nomme.mine,v.leader],['Püsiv',2000-C.hideouts[5].price,C.hideouts[5].id,35,true,true])
  assert.equal(c.make('me','Mari',wish('Veel üks'),T0).error,'has')
  c.close();m.close();f.done()
})
test('floods: asks closer than 250 ms are refused, chat lines keep half a second, junk is harmless',()=>{
  const g=world(),[a,b]=together(g,2)
  a.ask({see:true});assert.equal(a.ask({see:true},10).why,'busy')
  let n=0;for(let i=0;i<20;i++)if(a.ask({say:'tere '+i},50)?.line)n++
  assert.ok(n<=3,String(n))
  const x=g.join('Kõrvaline')
  a.ask({say:'salajane <b>'},1000);assert.ok(b.got().some(m=>m.line?.text==='salajane <b>'));assert.equal(x.got().length,0,'only the members')
  for(const q of [null,5,'x',[],{make:5},{yes:{}},{kick:'a'},{allow:{}},{store:{rounds:-5}},{hit:{}},{hit:{i:'__proto__',k:'constructor'}},{job:'x'},{buy:'__proto__'},{invite:{}}])a.ask(q)
  assert.equal(a.ask({see:true}).view.members.length,2)
  g.done()
})
test('the locker takes only what the record has and nothing doubles',()=>{
  const have={ammo:200,grenades:3},gear={of:()=>have,alter:(c,u,fn)=>Object.assign(have,fn(have))},g=world({gear}),[a]=together(g,1),h=C.hideouts[0]
  a.ask({put:2000});assert.equal(a.ask({store:{rounds:50}}).why,'far');a.ask({buy:h.id});Object.assign(a.p,{x:h.x,z:h.z})
  assert.equal(a.ask({store:{rounds:111}}).why,'locker','the starting rounds stay')
  a.ask({store:{rounds:110,grenades:2}});assert.deepEqual([have.ammo,have.grenades],[90,1])
  assert.equal(a.ask({fetch:{rounds:111}}).why,'locker')
  const v=a.ask({fetch:{rounds:60,grenades:2}}).view;assert.deepEqual([have.ammo,have.grenades,v.locker.rounds,v.locker.grenades],[150,3,50,0])
  g.done()
})
function job(n){
  const g=world(),all=together(g,n),h=C.hideouts[0],a=all[0]
  a.ask({put:3000});a.ask({buy:h.id});for(const q of all)Object.assign(q.p,{x:h.x,z:h.z})
  return {g,all,a,h}
}
for(const n of [1,2,4])test('the job for '+n+': guards by the number, the server judges the hits, the crate and the pay',()=>{
  const {g,all,a,h}=job(n)
  a.p.x+=500;assert.equal(a.ask({job:'start'}).why,'far');a.p.x-=500
  const v=a.ask({job:'start'}).view,s=()=>g.w.crewJobs.runs.get(a.p.crew),spot=K.spots[v.job.spot]
  assert.equal(v.job.hp.length,n+1);assert.equal(a.ask({job:'start'}).jobError,'on')
  assert.equal(a.ask({job:'lift'}).jobError,'none')
  a.ask({hit:{i:0,k:'shot'}});assert.equal(s().hp[0],K.J.hp,'from the hideout nobody is hit')
  for(const q of all)Object.assign(q.p,{x:spot.x,z:spot.z})
  for(let i=0;i<s().hp.length;i++)for(let k=0;k<3;k++)all[(i+k)%n].ask({hit:{i,k:'shot'}},1000)
  assert.equal(K.standing(s()),0)
  const last=all.at(-1);last.ask({job:'lift'});assert.equal(s().by,last.id)
  crewJobTick(g.w,g.now);assert.equal(s().result,'','not home yet')
  const till=g.money.state(tillOf(a.p.crew),g.now).cash,cash=all.map(q=>q.cash())
  for(const q of all)Object.assign(q.p,{x:h.x+10,z:h.z})
  crewJobTick(g.w,g.now);crewJobTick(g.w,g.now)
  assert.equal(s().result,'won');assert.deepEqual(all.map((q,i)=>q.cash()-cash[i]),all.map(()=>K.J.pay))
  assert.equal(g.money.state(tillOf(a.p.crew),g.now).cash-till,K.J.till*n)
  assert.equal(g.crews.view(a.p.crew,a.p.uid,g.now).infl[spot.d].n,C.deeds.job.n)
  g.now+=K.J.show+1;crewJobTick(g.w,g.now);assert.equal(a.ask({job:'start'}).jobError,'wait')
  assert.ok(K.J.till*4<=capOf('crewjob').each)
  g.done()
})
test('the job: who falls or goes drops the crate, time runs out, peaceful players are left alone',()=>{
  const {g,all:[a,b],h}=job(2),id=a.p.crew
  a.ask({job:'start'});const s=g.w.crewJobs.runs.get(id),spot=K.spots[s.spot]
  for(const q of [a,b])Object.assign(q.p,{x:spot.x,z:spot.z})
  a.p.chill=true;assert.deepEqual(K.targets(s,[a.p,b.p],g.now).map(t=>t.to),[b.id]);assert.equal(K.hit(s,a.p,0,'shot',g.now),'calm')
  a.ask({test:{job:'down'}});a.ask({job:'lift'});assert.equal(s.by,a.id)
  a.p.dead=1;crewJobTick(g.w,g.now);assert.equal(s.by,0);a.p.dead=0
  b.ask({job:'lift'});assert.equal(s.by,b.id);g.w.peers.delete(b.s);crewGone(g.w,b.p,g.now);assert.equal(s.by,0)
  a.ask({test:{job:'late'}});crewJobTick(g.w,g.now+1);assert.equal(s.result,'late')
  const {id:_,...rest}=K.view(s);assert.equal(JSON.stringify(rest).includes('u-'),false)
  g.done();void h
})
test('a crew nobody plays ends and its till goes to the leader',()=>{
  const g=world(),[a]=together(g,1),id=a.p.crew;a.ask({put:700});const was=a.cash()
  crewPrune(g.w,g.now+(R.gone+1)*day);assert.equal(g.crews.get(id),null);assert.equal(a.cash(),was+700);assert.equal(a.p.crew,undefined)
  assert.equal(dayOf(T0+day)-dayOf(T0),1)
  g.done()
})
