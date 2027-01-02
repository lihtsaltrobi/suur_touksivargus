// B2346: how long one has played: what counts (public/playtime-rules.js), the store, and a real server with pages that idle, double and lie.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import WebSocket from '../server/ws/wrapper.mjs'
import {serverPort} from './helpers/inbox.mjs'
import * as R from '../public/playtime-rules.js'
import {playStore,LOOK} from '../server/playtime.mjs'
import {present,playtimeField} from '../server/msg/playtime.mjs'
import {moneyStore} from '../server/money.mjs'

const min=60e3,T=Date.parse('2027-01-05T10:00:00Z') // a Tuesday
const plays=(p,now=T,more)=>R.playing({since:0,...p},now,more)

test('three quiet minutes stop the time; who is carried, watches or talks has ten',()=>{
  assert.ok(plays({active:T-2*min})&&!plays({active:T-3*min}))
  for(const more of [{seat:{with:2,at:1}},{bus:'3:1'},{talk:true}]){assert.ok(plays({active:T-9*min,...more}));assert.ok(!plays({active:T-10*min,...more}))}
  assert.ok(R.playing({active:T-9*min,since:0},T,true));assert.ok(!R.playing({active:T-11*min,since:0},T,true))
  assert.ok(plays({active:T-50*min,press:T-min}),'a controller in a window, or the voice')
  assert.ok(!R.playing({active:T,since:T},T+5e3),'coming back after a dropped line is no sign of anybody')
  assert.ok(R.playing({active:T+1,since:T},T+5e3))
})
test('each player once whatever their pages; the costs keep their own rule',()=>{
  const at=(uid,o)=>[{},{uid,since:0,...o}],w={peers:new Map([at('a',{active:T-min}),at('a',{active:T-min}),at('b',{active:T-5*min,seat:{with:1,at:1}}),at('c',{active:T-5*min}),at('',{active:T}),at('d',{active:T,stale:1}),at('e',{active:T-9*min,press:T})])}
  const r=present(w,T);assert.deepEqual([...r.plays],['a','b','e']);assert.deepEqual([...r.here],['a','d'])
})
test('midnight and Monday are those of Tallinn',()=>{
  const sunday=Date.parse('2027-01-10T21:59:00Z'),monday=sunday+2*min
  assert.equal(R.dayOf(monday),R.dayOf(sunday)+1);assert.equal(R.mondayOf(R.dayOf(monday)),R.dayOf(monday));assert.equal(R.mondayOf(R.dayOf(sunday)),R.dayOf(sunday)-6)
  assert.equal(R.dateOf(R.dayOf(monday)),'11.1.2027')
  const s=playStore(new DatabaseSync(':memory:'))
  s.play(['a'],2*min,sunday);assert.deepEqual(s.view('a',sunday),{today:2*min,week:2*min,all:2*min,from:R.dayOf(sunday)})
  assert.deepEqual(s.view('a',monday),{today:0,week:0,all:2*min,from:R.dayOf(sunday)})
  s.play(['a'],min,monday);assert.deepEqual(s.view('a',monday),{today:min,week:min,all:3*min,from:R.dayOf(sunday)})
  const summer=Date.parse('2027-07-05T20:59:00Z');assert.equal(R.dayOf(summer+2*min),R.dayOf(summer)+1,'summer time too')
})
test('written once a minute in one go, kept over a restart, added to by two servers, tried again after a failure',()=>{
  const dir=mkdtempSync(join(tmpdir(),'playtime-')),file=join(dir,'g.sqlite')
  try{
    let writes=0,fail=false;const money=moneyStore(file,{},true,{now:T}),batch=fn=>{writes++;if(fail)throw Error('disk');return money.batch(fn)}
    const s=playStore(money.db,{batch});for(let i=0;i<60;i++)s.play(['a','b'],5000,T+i*5000)
    assert.ok(writes<=6,'five minutes, '+writes+' writes');assert.equal(s.view('a',T+5*min).today,5*min,'what waits is counted too')
    fail=true;assert.throws(()=>s.play(['a'],5000,T+7*min));fail=false;assert.equal(s.view('a',T+7*min).all,5*min+5000)
    const two=new DatabaseSync(file),t=playStore(two);t.play(['a'],min,T+8*min);t.close();two.close();s.close();money.close?.()
    const db=new DatabaseSync(file),again=playStore(db);assert.equal(again.view('a',T+9*min).all,6*min+5000);assert.equal(again.view('b',T+9*min).all,5*min);db.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
  assert.equal(LOOK,min)
})
test('the time of others is nobody’s to see until the one setting says so',()=>{
  assert.equal(R.others,'nobody')
  const run=mode=>{const s=playStore(new DatabaseSync(':memory:'),{mode});s.play(['a'],min,T);return s}
  const no=run('nobody');no.show('a',true);assert.equal(no.of('a',T),undefined);assert.ok(!('mode' in no.view('a',T)))
  assert.equal(run('everybody').of('a',T),min)
  const c=run('choice');assert.equal(c.of('a',T),undefined);assert.equal(c.view('a',T).open,false);c.show('a',true);assert.equal(c.of('a',T),min);assert.equal(c.view('a',T).open,true);c.show('a',false);assert.equal(c.of('a',T),undefined)
})
test('a page asks for its own and can name no time and no other player',()=>{
  const s=playStore(new DatabaseSync(':memory:')),sent=[],w={playtime:s,send:(_,m)=>sent.push(m)},ask=(aeg,c={})=>playtimeField.aeg({aeg},{s:{},p:{uid:'a'},now:T,c,w})
  s.play(['b'],min,T);for(const o of [null,7,'x',[],{},{view:1},{today:9e9},{show:'yes'}])ask(o);assert.equal(sent.length,0)
  ask({view:true,uid:'b',all:9e9,today:9e9});assert.equal(sent[0].aeg.all,0);assert.ok(R.validTime(sent[0].aeg))
  const c={};ask({view:true},c);ask({view:true},c);assert.equal(sent.length,2,'no faster than it can be read')
})
test('the words, and nothing that pays reads the time',()=>{
  assert.deepEqual([0,59e3,min,20*min,60*min,80*min,25*60*min].map(R.words),['alla minuti','alla minuti','1 min','20 min','1 h','1 h 20 min','25 h'])
  const readers=[];for(const d of ['public','server','server/msg'])for(const f of readdirSync(new URL('../'+d+'/',import.meta.url)))if(/\.m?js$/.test(f)&&/playtime(-rules)?\.m?js'/.test(readFileSync(new URL('../'+d+'/'+f,import.meta.url),'utf8')))readers.push(f)
  assert.deepEqual([...new Set(readers)].sort(),['costs.mjs','mina.js','playtime.mjs','rich-list.js'],'costs.mjs only shares who is there')
})
test('on a real server: two pages count once, an idle one not at all, a lying one no faster than the clock, and a restart forgets nothing',{timeout:120000,skip:process.platform==='win32'&&'Windows kills without a signal the server could hear'},async t=>{
  const dir=mkdtempSync(join(tmpdir(),'playtime-')),env={...process.env,GRAFFITI_DB:join(dir,'g.sqlite'),APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',AWAY_MS:''};let server,port
  const serve=async()=>{server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env,stdio:['ignore','pipe','ignore']});port=await serverPort(server)}
  const stop=async()=>{const gone=once(server,'exit');server.kill();await gone}
  t.after(()=>{server.kill();rmSync(dir,{recursive:true,force:true})})
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const join_=async(token,name)=>{
    const s=new WebSocket('ws://127.0.0.1:'+port,{origin:'http://127.0.0.1:'+port}),q={time:null,who:null,s};t.after(()=>s.terminate())
    s.on('message',d=>{let m;try{m=JSON.parse(d)}catch{return}if(m.who?.id)q.who=m.who;if(m.aeg)q.time=m.aeg})
    await once(s,'open');q.send=m=>s.send(JSON.stringify(m));q.send({who:token||'-',dev:'Arvuti',fresh:true,again:false})
    for(let i=0;i<100&&!q.who;i++)await wait(50)
    q.pos=(more={})=>q.send({pos:{room:'city',x:0,y:0,z:0,a:0,look:0,name,...more}})
    q.ask=async()=>{q.time=null;q.send({aeg:{view:true}});for(let i=0;i<100&&!q.time;i++)await wait(50);return q.time}
    return q
  }
  await serve()
  const a=await join_('','Anu'),idle=await join_('','Juta'),liar=await join_('','Valdek');assert.ok(a.who&&idle.who&&liar.who)
  const b=await join_(a.who.token,'Anu'),t0=Date.now() // another page of the same player
  for(let i=0;i<24;i++){
    for(const q of [a,b])q.pos({input:Date.now()});idle.pos({input:1})
    liar.pos({input:Date.now()+9e9,press:Date.now()+9e9,active:9e15,since:-1,ms:9e9});if(i%4===0)liar.send({aeg:{play:9e9,ms:9e9,all:9e9,view:true}})
    await wait(500)
  }
  assert.equal(b.who.id,a.who.id,'one player');assert.equal(a.s.readyState+b.s.readyState,2,'both pages are open')
  const real=Date.now()-t0+6000,got=await a.ask(),lie=await liar.ask(),none=await idle.ask()
  assert.ok(got.all>=5000&&got.all<=real,'two pages: '+got.all+' of '+real);assert.ok(lie.all<=real,'the liar: '+lie.all);assert.equal(none.all,0);assert.equal(got.today,got.all)
  await stop();await serve()
  const c=await join_(a.who.token,'Anu'),kept=await c.ask();assert.ok(kept.all>=got.all,'kept over a restart: '+kept.all+' of '+got.all)
})
