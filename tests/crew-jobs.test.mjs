// B913: the gangs' jobs "Kolimine" and "Sildid", who else sees a job, and that nothing the page says decides a sum or a place.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as C from '../public/crew-rules.js'
import * as V from '../public/crew-move-rules.js'
import * as G from '../public/crew-signs-rules.js'
import {spots} from '../public/crew-job-rules.js'
import {jobs,common,jobWords,wholeEuros} from '../public/crew-jobs.js'
import {pieces} from '../public/furniture-rules.js'
import {tillOf} from '../server/crew.mjs'
import {crewJobTick,crewGone,districtAt} from '../server/msg/crew.mjs'
import {capOf} from '../public/earn-rules.js'
import {job as begin,world,wish,T0} from './crew-world.mjs'

const start=(n,kind)=>{const o=begin(n);o.v=o.a.ask({job:'start',kind}).view;o.s=()=>o.g.w.crewJobs.runs.get(o.id);o.id=o.a.p.crew;o.tick=(ms=500)=>{o.g.now+=ms;crewJobTick(o.g.w,o.g.now)};o.till=()=>o.g.money.state(tillOf(o.id),o.g.now).cash;return o}
const car=(q,x,z,speed=0)=>Object.assign(q.p,{ride:'Car',x,z,speed})

test('every job has what the engine and the page need, and its words',()=>{
  for(const [k,j] of Object.entries(jobs)){
    assert.equal(j.id,k);assert.ok(j.name&&j.line&&j.len>=5*60e3)
    for(const f of ['pick','begin','act','tick','late','left','view','places','district'])assert.equal(typeof j[f],'function',k+' '+f)
    for(const w of ['start','won','late','gone','foot','far'])assert.ok(jobWords[k][w],k+' '+w)
    for(const h of C.hideouts)for(const r of [0,.5,.99])assert.ok(j.pick(h,r)>=0,h.name+' '+k)
  }
  assert.ok(common.pay<=capOf('crewjob').each&&common.till*common.most<=capOf('crewjob').each)
  for(const g of V.goods)assert.ok(pieces[g.k],g.k)
  assert.ok(V.goods.length>=V.amount(4))
})
test('the rounds of the signs: one in every district, closed, each sign beside its place on the way',()=>{
  assert.deepEqual(G.rounds.map(o=>o.d).sort(),Object.keys(C.districts).sort())
  for(const o of G.rounds){
    assert.equal(o.signs.length,G.S.signs);assert.ok(o.length>700&&o.length<1600,o.d+' '+o.length)
    assert.ok(Math.hypot(o.line[0][0]-o.line.at(-1)[0],o.line[0][1]-o.line.at(-1)[1])<8,o.d+' closed')
    o.signs.forEach((s,i)=>{
      assert.equal(districtAt(s.x,s.z),o.d,o.d+' '+i)
      const q=G.on(o,o.at[i]);assert.ok(Math.hypot(q.x-s.x,q.z-s.z)<8,o.d+' '+i+' beside the way')
      for(const t of o.signs)assert.ok(t===s||Math.hypot(t.x-s.x,t.z-s.z)>45)
    })
  }
})
test('an unknown job is not one',()=>{
  const {g,a}=begin(1)
  for(const kind of ['x','__proto__',null,5,{}])assert.equal(a.ask({job:'start',kind}).jobError,'none',String(kind))
  assert.equal(g.w.crewJobs.runs.size,0);assert.ok(a.ask({job:'start',kind:'sildid'}).view.job);g.done()
})

test('Kolimine: a car takes four, on foot one; what arrives is paid, and the wait is the same for every job',()=>{
  const o=start(1,'kolimine'),{g,a,h,s}=o,at=spots[s().spot]
  assert.equal(s().items.length,4)
  assert.equal(a.ask({job:'load',i:0}).jobError,'far','not from the hideout')
  Object.assign(a.p,{x:s().items[0].x,z:s().items[0].z})
  assert.equal(a.ask({job:'load',i:0}).did,'load');assert.equal(a.ask({job:'load',i:1}).jobError,'full')
  car(a,at.x,at.z)
  for(const i of [-1,9,1.5,'1','__proto__',null])assert.equal(a.ask({job:'load',i}).jobError,'none',String(i))
  a.p.speed=9;assert.equal(a.ask({job:'load',i:1}).jobError,'still');a.p.speed=0
  for(const i of [1,2,3])assert.equal(a.ask({job:'load',i}).did,'load')
  assert.equal(a.ask({job:'load',i:0}).jobError,'none','it is on the car already')
  const cash=a.cash(),till=o.till()
  Object.assign(a.p,{x:h.x+20,z:h.z});o.tick()
  assert.equal(s().result,'won');assert.equal(a.cash()-cash,common.pay);assert.equal(o.till()-till,common.till)
  g.now+=common.show;o.tick();a.p.ride='';assert.equal(a.ask({job:'start',kind:'sildid'}).jobError,'wait')
  g.done()
})
test('Kolimine: a gentle drive keeps the load, a hard stop, a sharp bend and a crash do not; the members pick up what fell',()=>{
  const drive=(v,steps)=>{const was={t:0,x:0,z:0,ride:'Car',wear:0,speed:v,dir:0};return V.shaken(was,{...was,t:500,...steps})}
  assert.equal(drive(14,{speed:12.5}),0);assert.equal(drive(14,{speed:9}),1);assert.equal(drive(4,{speed:1.5}),0)
  assert.equal(drive(12,{dir:.2}),0);assert.equal(drive(12,{dir:.3}),1);assert.equal(drive(4,{dir:.6}),0,'a street corner at a walk')
  assert.equal(drive(10,{wear:.2}),2);assert.equal(drive(14,{speed:0,ride:''}),0,'got out')
  assert.equal(V.look({x:7,z:0,speed:0},{t:0,x:0,z:0},500).speed>4,true,'a page that says it stands is still seen to drive')
  const o=start(2,'kolimine'),{g,all:[a,b],s}=o,at=spots[s().spot]
  assert.equal(s().items.length,6)
  car(a,at.x,at.z);car(b,at.x,at.z)
  for(const i of [0,1,2,3])a.ask({job:'load',i});for(const i of [4,5])b.ask({job:'load',i})
  o.tick();for(const v of [3,6,9,12,14,14]){a.p.x+=v/2;a.p.speed=v;o.tick()}assert.equal(V.onOf(s(),a.id).length,4)
  a.p.x+=4;a.p.speed=2;o.tick();assert.equal(V.onOf(s(),a.id).length,3,'one thing fell')
  a.p.speed=9;a.p.x+=3;o.tick();assert.equal(V.onOf(s(),a.id).length,3,'not two at once')
  const i=s().items.findIndex(t=>!t.on);Object.assign(b.p,{x:s().items[i].x,z:s().items[i].z})
  assert.equal(b.ask({job:'load',i}).did,'load')
  // Out of the car: only one fits in the arms, the rest stands there.
  a.p.ride='';a.p.speed=0;o.tick();assert.equal(V.onOf(s(),a.id).length,1)
  g.done()
})
test('Kolimine: who is down, thrown out or gone leaves it where they were; the time runs out and the part that came is paid',()=>{
  const o=start(2,'kolimine'),{g,all:[a,b],h,s}=o,at=spots[s().spot]
  a.p.chill=true // a peaceful player takes part as anybody
  car(a,at.x,at.z);car(b,at.x,at.z)
  for(const i of [0,1,2])a.ask({job:'load',i});for(const i of [3,4,5])b.ask({job:'load',i})
  b.p.dead=1;o.tick();assert.equal(V.onOf(s(),b.id).length,0);b.p.dead=0
  b.ask({job:'load',i:3});assert.equal(V.onOf(s(),b.id).length,1)
  a.ask({kick:a.ask({see:true}).view.members.find(m=>m.name==='M1').m});assert.equal(V.onOf(s(),b.id).length,0,'thrown out')
  assert.equal(b.ask({job:'load',i:3}).why,'none')
  Object.assign(a.p,{x:h.x,z:h.z});o.tick();assert.equal(s().items.filter(t=>t.home).length,3);assert.equal(s().result,'')
  const cash=a.cash(),with_=b.cash(),till=o.till();o.tick(V.M.len)
  assert.equal(s().result,'part');assert.equal(a.cash()-cash,wholeEuros(common.pay,.5));assert.equal(b.cash(),with_,'no longer in the gang')
  assert.equal(o.till()-till,2*wholeEuros(common.till,.5))
  g.done()
  // The connection closes with a load: it lies there, and a run nobody plays ends.
  const q=start(1,'kolimine');car(q.a,spots[q.s().spot].x,spots[q.s().spot].z);q.a.ask({job:'load',i:0});q.g.w.peers.delete(q.a.s);crewGone(q.g.w,q.a.p,q.g.now)
  assert.equal(q.s().items[0].on,0);q.tick();q.tick(61e3);assert.equal(q.s().result,'gone');q.tick(common.show+1);assert.equal(q.g.w.crewJobs.runs.size,0);q.g.done()
})
test('Kolimine: finished at the table with what has come, only from there',()=>{
  const o=start(1,'kolimine'),{g,a,h,s}=o,at=spots[s().spot]
  assert.equal(a.ask({job:'finish'}).jobError,'none','nothing has come')
  car(a,at.x,at.z);a.ask({job:'load',i:0});Object.assign(a.p,{x:h.x,z:h.z});o.tick()
  Object.assign(a.p,{x:at.x,z:at.z});assert.equal(a.ask({job:'finish'}).why,'far')
  Object.assign(a.p,{x:h.x,z:h.z});assert.equal(a.ask({job:'finish'}).did,'finish');const cash=a.cash();o.tick();assert.equal(s().result,'part');assert.equal(a.cash()-cash,15)
  g.done()
})

const stick=(q,s,i,gap)=>{const o=G.rounds[s.spot].signs[i];Object.assign(q.p,{x:o.x,z:o.z});return q.ask({job:'stick',i},gap)}
test('Sildid: on foot, one at a time, at the sign; five up at once is the end',()=>{
  const o=start(1,'sildid'),{g,a,s}=o,r=G.rounds[s().spot]
  assert.equal(s().riders.length,1);assert.equal(a.ask({job:'stick',i:0}).jobError,'far')
  a.p.ride='Car';assert.equal(stick(a,s(),0).jobError,'foot');a.p.ride=''
  assert.equal(stick(a,s(),0).did,'stick');assert.equal(stick(a,s(),1,300).jobError,'soon');assert.equal(a.ask({job:'stick',i:0}).jobError,'none')
  for(const i of [7,-1,'2',null])assert.equal(a.ask({job:'stick',i}).jobError,'none')
  s().riders[0].down=g.now+1e9 // the rivals sit
  for(const i of [1,2,3,4])stick(a,s(),i,2000)
  const cash=a.cash();o.tick();assert.equal(s().result,'won');assert.equal(a.cash()-cash,common.pay)
  assert.equal(g.crews.view(o.id,a.p.uid,g.now).infl[r.d].n,C.deeds.job.n);g.done()
})
test('Sildid: the pair takes signs down, not where one of the gang stands; a blow sits them down, not by a peaceful player',()=>{
  const o=start(1,'sildid'),{g,a,s}=o,r=G.rounds[s().spot],at=G.S
  stick(a,s(),2);Object.assign(a.p,{x:0,z:0})
  for(let i=0;i<900&&s().signs[2];i++)o.tick();assert.equal(s().signs[2],0,'they come round and take it');assert.equal(s().result,'')
  assert.ok(g.now-T0<at.len)
  // Beside it they ride on.
  stick(a,s(),4);const from=G.along(s(),s().riders[0],g.now),need=(r.at[4]-from+r.length)%r.length
  for(let m=0;m<need+30;m+=s().speed*.5)o.tick();assert.equal(s().signs[4],1);assert.equal(s().riders[0].stop,0)
  const q=G.placeOf(s(),s().riders[0],g.now);Object.assign(a.p,{x:q.x,z:q.z,chill:true})
  a.ask({hit:{i:0,k:'shot'}},0);assert.equal(s().riders[0].hp,at.hp,'peaceful')
  a.p.chill=false;for(let k=0;k<2;k++){const q=G.placeOf(s(),s().riders[0],g.now+400);Object.assign(a.p,{x:q.x,z:q.z});a.ask({hit:{i:0,k:'blow'}},400)}
  assert.ok(s().riders[0].down);const d=G.along(s(),s().riders[0],g.now+9000);o.tick(9000);assert.equal(G.along(s(),s().riders[0],g.now),d,'they sit')
  o.tick(at.down);o.tick(1000);assert.equal(s().riders[0].down,0);assert.notEqual(G.along(s(),s().riders[0],g.now),d)
  for(const i of [5,-1,'0','__proto__'])a.ask({hit:{i,k:'blow'}},400);a.ask({hit:{i:0,k:'constructor'}},400)
  g.done()
})
test('Sildid: more at the start, more and quicker rivals; the time is up and what is up is paid',()=>{
  assert.equal(G.pairs(1),1);assert.equal(G.pairs(4),2);assert.ok(G.speedOf(4)>G.speedOf(1))
  const o=start(4,'sildid'),{a,s,g,all}=o
  for(const r of s().riders)r.down=g.now+1e9
  stick(a,s(),0);stick(all[1],s(),1);const cash=all.map(q=>q.cash());o.tick(G.S.len)
  assert.equal(s().result,'part');assert.deepEqual(all.map((q,i)=>q.cash()-cash[i]),[24,24,0,0],'who put one up')
  assert.equal(g.crews.view(o.id,a.p.uid,g.now).infl[G.rounds[s().spot].d].n,0,'less than half is no deed');g.done()
})

test('who is near sees a job, whoever is far hears nothing, and nobody hears of sums',()=>{
  const {g,a}=begin(1),x=g.join('Kõrvaline'),y=g.join('Kauge'),z=g.join('Teine')
  z.ask({make:wish('Teine jõuk')})
  a.ask({job:'start',kind:'kolimine'});const s=g.w.crewJobs.runs.get(a.p.crew),at=spots[s.spot],hears=q=>{g.sent.length=0;g.now+=500;crewJobTick(g.w,g.now);return q.got().map(m=>m.seen).filter(Boolean)}
  Object.assign(x.p,{x:at.x+50,z:at.z});Object.assign(z.p,{x:at.x+90,z:at.z});Object.assign(y.p,{x:at.x+2000,z:at.z})
  const [o]=hears(x);assert.equal(o.kind,'kolimine');assert.equal(o.crew,a.p.crew);assert.equal(o.items.length,4)
  assert.ok(!('paid' in o)&&!('till' in o)&&!('end' in o));assert.equal(JSON.stringify(o).includes('u-'),false);assert.ok(JSON.stringify(o).length<400)
  assert.equal(hears(x).length,0,'only when it changes');assert.equal(g.sent.length,0)
  Object.assign(a.p,{x:s.items[0].x,z:s.items[0].z});a.ask({job:'load',i:0});assert.equal(hears(x)[0].items[0][2],a.id);assert.equal(y.got().length,0)
  // They can only look.
  Object.assign(x.p,{x:s.items[1].x,z:s.items[1].z});assert.equal(x.ask({job:'load',i:1}).why,'none');assert.equal(s.items[1].on,0)
  Object.assign(z.p,{x:s.items[1].x,z:s.items[1].z});assert.equal(z.ask({job:'load',i:1}).jobError,'none');assert.equal(s.items[1].on,0)
  x.p.x+=1000;assert.deepEqual(hears(x),[{id:s.id,gone:true}]);assert.equal(hears(x).length,0)
  x.p.x-=1000;assert.equal(hears(x).length,1);g.w.crewJobs.end(a.p.crew);assert.deepEqual(hears(x),[{id:s.id,gone:true}])
  assert.equal(hears(x).length,0);g.done()
})
test('Kolimine: a stalled line that catches up in a burst throws nothing off the roof',async()=>{
  const {look,shaken}=await import('../public/crew-move-rules.js'),q=x=>({x,z:0,speed:22,ride:'Estate',wear:0})
  let a=look(q(0),null,0);const steps=[[11,500],[11,1000],[33,1500],[44,2000]]
  for(const [x,t] of steps){const b=look(q(x),a,t);assert.equal(shaken(a,b),0,x+' m at '+t);a=b}
})
