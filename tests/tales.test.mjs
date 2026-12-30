// B2249: the long stories are paid by the server, once for each run, after the way and the time they take (public/tale-rules.js).
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {tales,taleOf,rule,firstPay,againPay,payFor,payText,nextText,shortest,most} from '../public/tale-rules.js'
import {taleBook,taleDesk} from '../server/tales.mjs'
import {talesField as field,talesTick,talesGone} from '../server/msg/tales.mjs'
import {moneyStore} from '../server/money.mjs'
import {missionBook} from '../server/mission-book.mjs'
import {capOf} from '../public/earn-rules.js'
import {payOf,job} from '../public/job-registry.js'
import '../public/job-list.js'
import {minutesOf,ids} from '../dev/tale-times.mjs'

const T0=1.8e12,ids_=Object.keys(tales)
function place(l,i=0){return l.room?{room:l.room,x:0,z:0}:{room:'city',x:l.points[i].x,z:l.points[i].z}}
function world(path){
  const dir=path?null:mkdtempSync(join(tmpdir(),'touks-tales-')),file=path||join(dir,'g.sqlite'),money=moneyStore(file,{}),book=taleBook(file)
  const g={file,money,now:T0,w:{peers:new Map(),send:(s,m)=>s.got.push(m),money,tales:taleDesk({book,money})}}
  g.join=(uid,at={x:0,z:0,room:'city'})=>{money.open(uid,'tab-aaaaaaaa',g.now);const s={got:[]},p={uid,...at};g.w.peers.set(s,p)
    const me={s,p,c:{},go:q=>{Object.assign(p,q);talesTick(g.w,g.now)},ask:o=>{g.now+=600;s.got.length=0;field.tales({tales:o},{s,p,now:g.now,c:me.c,w:g.w});return s.got.map(m=>m.tales).filter(Boolean).at(-1)},
      off:()=>{g.w.peers.delete(s);talesGone(g.w,p)},cash:()=>money.state(uid,g.now).cash,run:id=>book.open(uid).find(r=>r.id===id)?.run}
    return me}
  g.play=(me,id,{upTo=99}={})=>{const t=taleOf(id);if(t.start)me.go({room:'city',...t.start.points[0]});me.ask({begin:id})
    t.legs.slice(0,upTo).forEach(l=>{for(let i=0;i<(l.points?.length||1);i++)me.go(place(l,i))});return me.run(id)}
  g.close=()=>{money.close();book.close()};g.done=()=>{g.close();if(dir)rmSync(dir,{recursive:true,force:true})}
  return g
}

test('the price follows the measured time, and nothing pays less than it did',async()=>{
  assert.deepEqual(ids.sort(),[...ids_].sort(),'every story has its way in dev/tale-times.mjs')
  for(const id of ids){
    const t=taleOf(id),m=await minutesOf(id);assert.ok(Math.abs(m-t.minutes)<=.5,id+' takes '+m.toFixed(2)+' minutes, the rules say '+t.minutes)
    assert.ok(firstPay(t)>=t.least[0]&&againPay(t)>=t.least[1],id);assert.ok(shortest(t)<m*60,id+' can be done in its shortest time')
  }
  assert.ok(most<=capOf('tale').each);assert.ok(capOf('tale').own&&capOf('mission').own)
})
test('the first time, again three times a day, then nothing until tomorrow',()=>{
  const t=tales.vabaohu;assert.equal(payFor(t,{first:false,today:0}),firstPay(t));assert.equal(payFor(t,{first:true,today:2}),againPay(t));assert.equal(payFor(t,{first:true,today:3}),0)
  assert.match(nextText(t,{first:true,today:2}),/veel 1 kord$/);assert.match(nextText(t,{first:true,today:3}),/homme/);assert.equal(payFor(tales.muuseum,{first:true,today:0}),0)
})
test('every story: paid at the end of its way and not before, once whatever is told again',()=>{
  const g=world();try{
    for(const id of ids_){
      const t=taleOf(id),me=g.join('u-'+id),was=me.cash()
      let run=g.play(me,id,{upTo:t.legs.length-1});assert.ok(run,id+' has begun')
      g.now+=36e5;assert.equal(me.ask({end:{id,run}}).error,'way',id);assert.equal(me.cash(),was)
      me.ask({quit:id});run=g.play(me,id)
      const early=me.ask({end:{id,run}});if(shortest(t)>3)assert.ok(early.wait>0,id+' too soon');assert.equal(early.end,undefined)
      g.now+=shortest(t)*1000;const r=me.ask({end:{id,run}})
      assert.deepEqual([r.end.euros,r.end.first],[firstPay(t),true],id);assert.equal(me.cash(),was+firstPay(t))
      assert.deepEqual(me.ask({end:{id,run}}).end,r.end,'the same answer');assert.equal(me.cash(),was+firstPay(t))
      assert.equal(g.money.log(me.p.uid)[0].why,'tale')
    }
  }finally{g.done()}
})
test('begun only where it begins; nobody ends another one\'s run',()=>{
  const g=world();try{
    const a=g.join('a'),b=g.join('b');assert.equal(a.ask({begin:'hobusevaras'}).error,'start');assert.equal(a.ask({begin:'olematu'}).error,'start')
    const run=g.play(a,'hobusevaras');g.now+=1e6;assert.equal(b.ask({end:{id:'hobusevaras',run}}).error,'none');assert.equal(b.cash(),a.cash())
  }finally{g.done()}
})
test('two tabs: one run, one pay, and both know what the next time brings',()=>{
  const g=world();try{
    const a=g.join('u'),b=g.join('u'),run=g.play(a,'vabaohu'),was=a.cash();assert.equal(b.ask({begin:'vabaohu'}).view.open.vabaohu,run);g.now+=1e6
    b.go(a.p);a.ask({end:{id:'vabaohu',run}});assert.deepEqual(b.s.got.filter(m=>m.tales).at(-1).tales.view,{open:{},had:{vabaohu:{first:true,today:0}}})
    b.ask({end:{id:'vabaohu',run}});assert.equal(a.cash(),was+firstPay(tales.vabaohu))
  }finally{g.done()}
})
test('a lost connection on the way or at the end, and a restart: the run goes on and is paid',()=>{
  const g=world();let h;try{
    const t=tales.udunefoto;let a=g.join('u');const run=g.play(a,'udunefoto',{upTo:3}),was=a.cash()
    a.off();g.now+=60e3;a=g.join('u') // one place went by while nobody could see it
    for(const l of t.legs.slice(4))a.go(place(l))
    a.off();g.now+=1e6;g.close();h=world(g.file);h.now=g.now
    a=h.join('u',{room:'city',x:9e3,z:9e3});assert.equal(a.ask({view:true}).view.open.udunefoto,run)
    assert.equal(a.ask({end:{id:'udunefoto',run}}).end.euros,firstPay(t));assert.equal(a.cash(),was+firstPay(t))
  }finally{h?.close();rmSync(join(g.file,'..'),{recursive:true,force:true})}
})
test('repeats: half, three a day, then nothing, and tomorrow again',()=>{
  const g=world();try{
    const a=g.join('u'),got=[];for(let i=0;i<6;i++){const run=g.play(a,'vabaohu');g.now+=36e5;got.push(a.ask({end:{id:'vabaohu',run}}).end.euros)}
    const t=tales.vabaohu,n=againPay(t);assert.deepEqual(got,[firstPay(t),n,n,n,0,0]);g.now+=rule.day
    const run=g.play(a,'vabaohu');g.now+=1e6;assert.equal(a.ask({end:{id:'vabaohu',run}}).end.euros,n)
  }finally{g.done()}
})
test('the limit of the hour takes nothing away: the pay waits for room',()=>{
  const g=world();try{
    const a=g.join('u'),was=a.cash();g.money.earn('u',500,g.now,'tale');const run=g.play(a,'udunefoto');g.now+=shortest(tales.udunefoto)*1000
    assert.ok(a.ask({end:{id:'udunefoto',run}}).wait>0);g.now+=2*36e5;assert.equal(a.ask({end:{id:'udunefoto',run}}).end.euros,firstPay(tales.udunefoto));assert.equal(a.cash(),was+500+firstPay(tales.udunefoto))
  }finally{g.done()}
})
test('a page cannot say these earnings itself',()=>{
  const g=world();try{g.join('u');for(const [i,why] of ['tale','mission'].entries())assert.deepEqual(g.money.change('u','tab-aaaaaaaa',i+1,10,g.now,{why}).result,{ok:false,why:'earn'})}finally{g.done()}
})
test('the map, the phone and the giver say one number',()=>{
  for(const id of ['cider','kutse','hobusevaras','vabaohu','udunefoto','vargamae'])assert.ok(payOf(job(id)).includes(payText(taleOf(id))),id)
})
test('who did a mission before has its first-time pay once more, and what was done stays done',()=>{
  const dir=mkdtempSync(join(tmpdir(),'touks-tales-')),file=join(dir,'g.sqlite'),b=missionBook(file),def={id:'tiny',pay:100}
  try{
    const run=(k,now)=>{const v=b.worth('u',k,def,4,4,now);b.finish('u',k,def,v,false,now);return v.euros}
    assert.equal(run('r1',T0),100);assert.deepEqual(b.had('u','tiny',T0),{first:true,today:0});assert.equal(run('r2',T0),50)
    // An older file: the mission is in the book, the first pay under the new rule is not.
    const db=new DatabaseSync(file);db.exec('DELETE FROM mission_first');db.close()
    assert.equal(b.times('u','tiny'),2);assert.equal(run('r3',T0),100);assert.equal(b.times('u','tiny'),3)
  }finally{b.close();rmSync(dir,{recursive:true,force:true})}
})
