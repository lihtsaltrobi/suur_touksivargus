// B1622 (B917b): progress per identity on the server (server/progress.mjs, public/progress.js, progress-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {progressStore,keepDays} from '../server/progress.mjs'
import {progressKeys,cleanText,legacyRead,legacyWrite,keyCap,totalCap} from '../public/progress-rules.js'
import {makeProgress} from '../public/progress.js'
import {jobs} from '../public/work-rules.js'
import {revive as workRevive} from '../public/work-rules.js'
import {memoryStorage} from './helpers/browser.mjs'

const A='aaaaaaaaaaaa',B='bbbbbbbbbbbb',day=864e5
const job=jobs[0].id

test('the whitelist: every key has a rule, junk is cleaned or refused, a value over the cap is refused',()=>{
  assert.equal(Object.keys(progressKeys).length,26)
  assert.equal(cleanText('playerToken','x'),undefined)
  assert.equal(cleanText('__proto__',{}),undefined)
  assert.equal(cleanText('tood',undefined),undefined)
  // Cleaned the way the game reads it back: unknown fields go, the rest stays.
  assert.deepEqual(JSON.parse(cleanText('tood',{until:{[job]:5},evil:'x'})),workRevive({until:{[job]:5}}))
  assert.equal(cleanText('kala',3.5),'3.5');assert.equal(cleanText('kala',-1),undefined);assert.equal(cleanText('kala','3'),undefined)
  assert.equal(cleanText('schoolSprint',true),'true');assert.equal(cleanText('schoolSprint','1'),undefined)
  assert.equal(cleanText('gym',{n:3,kit:1,keep:true,x:1}),'{"n":3,"kit":1,"keep":true}');assert.equal(cleanText('gym',{n:-1,kit:0}),undefined)
  assert.equal(cleanText('pets',null),'null');assert.equal(cleanText('pets',{k:'nope'}),undefined)
  assert.equal(cleanText('touksiliit',[0,0,1,99,'x']),'[0,1]')
  // A collection stuffed past 8 kB is refused whole.
  assert.equal(cleanText('skoorike',{best:1,pad:'x'.repeat(keyCap)}),'{"votes":{},"own":{"sum":0,"votes":0,"last":[]},"best":1}')
  const big={...workRevive({}),until:Object.fromEntries(Array.from({length:2000},(_,i)=>['j'+i,i]))}
  assert.ok(JSON.stringify(big).length>keyCap)
  assert.ok((cleanText('tood',big)??'').length<=keyCap) // unknown jobs are dropped by the rule
  assert.equal(cleanText('tulemused',{score:1,log:Array.from({length:5000},()=>({d:1,why:'x'.repeat(50)}))}).length<=keyCap,true)
})

test('the old browser copy: both forms read and written as the game did before',()=>{
  const s=memoryStorage({tood:JSON.stringify({Mari:{n:1},Jüri:{n:2}}),'kala:mari':'4.5','tehvandi.best.Mari':'120','schoolSprint:mari':'1'})
  assert.deepEqual(legacyRead(s,'tood','Mari'),{n:1})
  assert.equal(legacyRead(s,'tood','Kati'),undefined)
  assert.equal(legacyRead(s,'kala',' MARI '),4.5)
  assert.equal(legacyRead(s,'tehvandi','Mari'),120);assert.equal(legacyRead(s,'tehvandi','mari'),undefined)
  assert.equal(legacyRead(s,'schoolSprint','Mari'),true)
  legacyWrite(s,'tood','Kati',{n:3});legacyWrite(s,'apartment','Kati',true);legacyWrite(s,'kala','Kati',2)
  assert.deepEqual(JSON.parse(s.data.tood),{Mari:{n:1},Jüri:{n:2},Kati:{n:3}})
  assert.equal(s.data['apartment:kati'],'1');assert.equal(s.data['kala:kati'],'2')
  assert.throws(()=>legacyRead({getItem(){throw Error('blocked')}},'tood','Mari'))
  assert.doesNotThrow(()=>legacyWrite({getItem(){throw Error('blocked')}},'tood','Mari',{}))
})

test('the store: by identity, whitelist and caps, the move once, the server wins after, a restart keeps it, a year forgets',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-progress-')),path=join(tmp,'g.sqlite')
  try{
    let store=progressStore(path)
    assert.deepEqual(store.view(A,1),{v:{},migrated:false})
    assert.equal(store.view('Mari',1),null)
    // Two players called Mari: the name is nowhere in it, each identity moves its own browser's copy.
    let r=store.move(A,{tood:{until:{[job]:5}},kala:3,nope:1,gym:{n:'x'}},10,true)
    assert.deepEqual(Object.keys(r.stored).sort(),['kala','tood']);assert.deepEqual(r.refused.sort(),['gym','nope'])
    store.move(B,{kala:9},10,true)
    assert.deepEqual(store.view(A,20),{v:{tood:workRevive({until:{[job]:5}}),kala:3},migrated:true})
    assert.deepEqual(store.view(B,20),{v:{kala:9},migrated:true})
    // A second move (another tab, a forged storage) changes nothing; it only counts what differs.
    r=store.move(A,{kala:50,tood:{until:{[job]:5}}},30,true)
    assert.deepEqual([r.stored,r.conflict],[{},1])
    assert.equal(store.view(A,40).v.kala,3)
    // A move in parts: nothing counts as moved before the last part.
    store.move('cccccccccccc',{kala:1},50,false)
    assert.equal(store.view('cccccccccccc',50).migrated,false)
    store.move('cccccccccccc',{tehvandi:7},51,true)
    assert.deepEqual(store.view('cccccccccccc',52),{v:{kala:1,tehvandi:7},migrated:true})
    // Changes: per key, cleaned; over an identity's total it is refused.
    r=store.set(A,{kala:4,schoolSprint:true,playerToken:'x'},60)
    assert.deepEqual([r.stored,r.refused],[{kala:4,schoolSprint:true},['playerToken']])
    // The restart: a new store on the same file has it all.
    store.close();store=progressStore(path)
    assert.equal(store.view(A,70).v.kala,4);assert.equal(store.view(B,70).v.kala,9)
    assert.deepEqual(store.set(A,'x',70).stored,{})
    // Forgotten a year after the last write or visit: a visit keeps it, prune drops what nobody came back to.
    assert.equal(store.view(B,10+keepDays*day).migrated,true)
    assert.deepEqual(store.view(A,61+keepDays*day),{v:{},migrated:false})
    assert.equal(store.prune(10+2*keepDays*day+1),2)
    assert.deepEqual(store.view(B,1),{v:{},migrated:false})
    store.close()
    assert.deepEqual(store.set(A,{kala:1},1),{stored:{},refused:[]}) // closed on shutdown: nothing more is written
  }finally{rmSync(tmp,{recursive:true,force:true})}
})

test('the store: an identity holds at most its total, the others are not counted',()=>{
  const store=progressStore(':memory:',{most:40})
  assert.deepEqual(store.set(A,{kala:1,tehvandi:20},1).refused,[])
  const r=store.set(A,{skoorike:{best:1}},2)
  assert.deepEqual([r.stored,r.refused],[{},['skoorike']])
  assert.deepEqual(store.set(A,{kala:2},3).stored,{kala:2}) // a key replaced counts once
  assert.deepEqual(store.set(B,{tehvandi:5},4).stored,{tehvandi:5})
  store.close()
  assert.ok(totalCap>=keyCap*4)
})

// A page: a socket stand-in that records what it sent, and runs the store's answers back in.
function page({storage=memoryStorage(),name='Mari',online=true}={}){
  const sent=[],timers=[]
  const pr=makeProgress({storage:()=>storage,timer:fn=>{timers.push(fn);return {}}})
  const link={send:o=>sent.push(o),online:()=>online}
  pr.bind(link,{name:()=>name})
  return {pr,sent,storage,run:()=>{while(timers.length)timers.shift()()},rename:n=>{name=n},set online(v){online=v}}
}
// The server's side of a page's messages, as server/msg/progress.mjs answers them.
function serve(store,uid,o,now=1){
  const out=[]
  if(o.migrate){
    const r=store.move(uid,o.migrate,now,o.last===true)
    if(o.last)out.push({...store.view(uid,now),...r.refused.length&&{refused:r.refused}})
  }
  if(o.set){const r=store.set(uid,o.set,now);out.push({ack:o.seq})}
  return out
}

test('the page: reads its old copy until the move, uploads it once, then reads and writes the server copy',()=>{
  const store=progressStore(':memory:')
  const storage=memoryStorage({tood:JSON.stringify({Mari:{until:{[job]:5}},Jüri:{until:{[job]:9}}}),'kala:mari':'4'})
  const {pr,sent,run}=page({storage})
  assert.deepEqual(pr.get('tood','Mari'),{until:{[job]:5}}) // no server yet: this browser's copy for the name
  assert.equal(sent.length,0)
  pr.receive(store.view(A,1))
  assert.deepEqual(sent.map(o=>Object.keys(o.progress.migrate||{}).sort()),[['kala','tood']])
  assert.equal(sent[0].progress.first,true);assert.equal(sent[0].progress.last,true)
  assert.deepEqual(sent[0].progress.migrate.tood,workRevive({until:{[job]:5}})) // Jüri's stays in the browser
  pr.get('kala','Mari');pr.set('aed','Mari',{feed:1});run() // while the move is on its way: no second upload, no set
  assert.equal(sent.length,1)
  assert.deepEqual(Object.keys(pr.state.pending),['aed'])
  for(const o of serve(store,A,sent[0].progress))pr.receive(o)
  assert.equal(pr.state.migrated,true)
  assert.equal(pr.get('kala','Mari'),4)
  assert.equal(pr.get('aed','Mari').feed,1,'written during the move: kept over the server copy and sent')
  run();assert.ok(sent.at(-1).progress.set.aed)
  for(const o of serve(store,A,sent.at(-1).progress))pr.receive(o)
  assert.equal(pr.get('kala','Kati'),4,'once moved the identity is the key, whatever the name')
  // A write goes to the browser copy at once and to the server after the pause, by seq until acked.
  pr.set('kala','Mari',6)
  assert.equal(storage.data['kala:mari'],'6')
  run()
  const w=sent.at(-1).progress
  assert.deepEqual(w.set,{kala:6})
  assert.deepEqual(pr.state.unacked,{kala:'6'})
  for(const o of serve(store,A,w))pr.receive(o)
  assert.deepEqual(pr.state.unacked,{})
  assert.equal(store.view(A,2).v.kala,6)
  // The same value again sends nothing; no name (the welcome screen) never reaches the server.
  const before=sent.length
  pr.set('kala','Mari',6);pr.set('kala','',99);run()
  assert.equal(sent.length,before)
  store.close()
})

test('the page: the server copy wins over a later upload, and a module sees the change as stale',()=>{
  const store=progressStore(':memory:')
  store.move(A,{kala:10,tood:{until:{[job]:7}}},1,true) // another tab moved first
  const {pr,sent}=page({storage:memoryStorage({'kala:mari':'99'})})
  assert.equal(pr.get('kala','Mari'),99)
  assert.equal(pr.stale('kala'),false)
  pr.receive(store.view(A,2))
  assert.equal(sent.length,0,'moved already: nothing is uploaded')
  assert.equal(pr.stale('kala'),true)
  assert.equal(pr.get('kala','Mari'),10);assert.equal(pr.stale('kala'),false)
  // The server logs the conflict of an upload that comes anyway and keeps its own.
  assert.equal(store.move(A,{kala:99},3,true).conflict,1)
  assert.equal(store.view(A,4).v.kala,10)
  store.close()
})

test('the page: an unacked write survives a reconnect and wins; another tab\'s change arrives; offline writes wait',()=>{
  const store=progressStore(':memory:')
  store.move(A,{kala:1},1,true)
  const a=page(),b=page()
  a.pr.receive(store.view(A,2));b.pr.receive(store.view(A,2))
  b.pr.get('kala','Mari')
  a.pr.set('kala','Mari',5);a.run()
  // The socket dies before the ack: the next connection's progress is older, the write is sent again and wins.
  a.online=false
  a.pr.receive(store.view(A,3))
  assert.equal(a.pr.get('kala','Mari'),5)
  assert.deepEqual(a.pr.state.pending,{kala:'5'})
  a.online=true;a.run()
  for(const o of serve(store,A,a.sent.at(-1).progress))a.pr.receive(o)
  assert.equal(store.view(A,4).v.kala,5)
  // The server passes a change to the identity's other tab.
  b.pr.receive({set:{kala:5}})
  assert.equal(b.pr.stale('kala'),true);assert.equal(b.pr.get('kala','Mari'),5)
  // Written while offline: kept, sent once the socket is back.
  a.online=false;a.pr.set('kala','Mari',8);a.run()
  assert.deepEqual(a.pr.state.pending,{kala:'8'})
  a.online=true;a.pr.receive(store.view(A,5));a.run()
  assert.deepEqual(a.sent.at(-1).progress.set,{kala:8})
  store.close()
})

test('the page: a move bigger than one socket message goes in parts, marked first and last',()=>{
  const storage=memoryStorage()
  // Every key of a busy browser, padded with what the rules keep (the stats log lines are kept up to their limit).
  const log=Array.from({length:500},(_,i)=>({d:1,why:'tegu '+i+' '.padEnd(40,'.')}))
  legacyWrite(storage,'tulemused','Mari',{score:3,log})
  for(const k of ['kala','laulupidu','tehvandi'])legacyWrite(storage,k,'Mari',3)
  legacyWrite(storage,'skoorike','Mari',{best:2})
  const {pr,sent}=page({storage})
  pr.receive({v:{},migrated:false})
  const parts=sent.map(o=>o.progress)
  assert.ok(parts.every(p=>JSON.stringify({progress:p}).length<16384))
  assert.equal(parts[0].first,true);assert.equal(parts.at(-1).last,true)
  assert.deepEqual(parts.flatMap(p=>Object.keys(p.migrate)).sort(),['kala','laulupidu','skoorike','tehvandi','tulemused'])
})

test('name-store keys go through the progress layer, other stores stay as they were',async()=>{
  const named=await import('../public/name-store.js')
  globalThis.localStorage=memoryStorage({tood:JSON.stringify({Mari:{n:1}}),other:JSON.stringify({Mari:{n:2}})})
  assert.deepEqual(named.load('tood','Mari',v=>v,()=>'fb'),{n:1})
  assert.deepEqual(named.load('other','Mari',v=>v,()=>'fb'),{n:2})
  assert.equal(named.stale('other'),false)
  named.save('other','Kati',{n:3})
  assert.deepEqual(JSON.parse(localStorage.data.other).Kati,{n:3})
  delete globalThis.localStorage
})

test('over the socket: two Maris keep their own progress and board rows across a restart; a new tab gets the same',{timeout:30000},async t=>{
  const {spawn}=await import('node:child_process'),{once}=await import('node:events')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const tmp=mkdtempSync(join(tmpdir(),'touks-progress-')),procs=[]
  // The servers go first: Windows cannot remove a database file a running server holds open.
  t.after(async()=>{
    for(const p of procs)if(p.exitCode===null&&p.signalCode===null){const gone=once(p,'exit');p.kill('SIGKILL');await gone}
    rmSync(tmp,{recursive:true,force:true,maxRetries:5})
  })
  const env={...process.env,GRAFFITI_DB:join(tmp,'g.sqlite'),APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}
  const boot=async()=>{
    const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env})
    procs.push(server)
    return {server,url:'ws://127.0.0.1:'+await serverPort(server)}
  }
  let n=0
  const open=async(url,token)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    await box.next(m=>m.id)
    const send=o=>s.send(JSON.stringify(o))
    send({who:token,pos:{room:'city',x:5,y:0,z:5,a:0,look:0,name:'Mari'}})
    const who=(await box.next(m=>m.who)).who,progress=(await box.next(m=>m.progress?.v)).progress
    const sync=async()=>{send({ping:++n});const k=n;await box.next(m=>m.pong===k)}
    return {s,box,who,progress,send,sync}
  }
  let {server,url}=await boot()
  const a=await open(url,null),b=await open(url,null)
  assert.deepEqual([a.progress,b.progress],[{v:{},migrated:false},{v:{},migrated:false}])
  // Each browser moves what it kept for Mari; the same name, different identities.
  a.send({progress:{migrate:{tood:{until:{[job]:5}},kala:3},first:true,last:true}})
  b.send({progress:{migrate:{kala:9,schoolSprint:true},first:true,last:true}})
  assert.deepEqual((await a.box.next(m=>m.progress?.v)).progress,{v:{tood:workRevive({until:{[job]:5}}),kala:3},migrated:true})
  assert.deepEqual((await b.box.next(m=>m.progress?.v)).progress,{v:{kala:9,schoolSprint:true},migrated:true})
  // A change is acked; an unknown key is refused; the identity's other tab hears it, the other Mari does not.
  const a2=await open(url,a.who.token)
  assert.deepEqual(a2.progress,{v:{tood:workRevive({until:{[job]:5}}),kala:3},migrated:true})
  a.send({progress:{seq:1,set:{kala:4,playerToken:'x'}}})
  assert.deepEqual((await a.box.next(m=>m.progress?.ack)).progress,{ack:1,refused:['playerToken']})
  assert.deepEqual((await a2.box.next(m=>m.progress?.set)).progress.set,{kala:4})
  await b.sync();assert.ok(!b.box.queue.some(m=>m.progress?.set))
  // A second move (the new tab's browser copy) does not overwrite: the server's copy wins.
  a2.send({progress:{migrate:{kala:77},first:true,last:true}})
  assert.equal((await a2.box.next(m=>m.progress?.v)).progress.v.kala,4)
  // The wealth board: two rows called Mari, each marked as its own on its own board.
  a.send({wealth:{cash:10,bank:0}});const ba=(await a.box.next(m=>m.board)).board
  b.send({wealth:{cash:20,bank:0}});const bb=(await b.box.next(m=>m.board)).board
  assert.deepEqual(bb.map(r=>[r.name,r.cash,!!r.me]),[['Mari',20,true],['Mari',10,false]])
  assert.deepEqual(ba.map(r=>[r.name,r.cash,!!r.me]),[['Mari',10,true]])
  for(const q of [a,a2,b])q.s.terminate()
  {const gone=once(server,'exit');server.kill('SIGKILL');await gone}
  ;({server,url}=await boot())
  const a3=await open(url,a.who.token),b3=await open(url,b.who.token),c=await open(url,null)
  assert.deepEqual(a3.progress,{v:{tood:workRevive({until:{[job]:5}}),kala:4},migrated:true})
  assert.deepEqual(b3.progress,{v:{kala:9,schoolSprint:true},migrated:true})
  assert.deepEqual(c.progress,{v:{},migrated:false})
  // After the restart the board fills again from the reports, still one row per identity.
  a3.send({wealth:{cash:10,bank:0}});await a3.box.next(m=>m.board)
  b3.send({wealth:{cash:20,bank:0}})
  assert.deepEqual((await b3.box.next(m=>m.board)).board.map(r=>[r.name,r.cash,!!r.me]),[['Mari',20,true],['Mari',10,false]])
})

test('PROGRESS_SERVER=off: no progress is sent or taken, the pages keep their own copy',{timeout:20000},async t=>{
  const {spawn}=await import('node:child_process'),{once}=await import('node:events')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,
    env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',PROGRESS_SERVER:'off'}})
  t.after(async()=>{if(server.exitCode===null){const gone=once(server,'exit');server.kill('SIGKILL');await gone}})
  const s=new WebSocket('ws://127.0.0.1:'+await serverPort(server)),box=inbox(s);t.after(()=>s.terminate())
  await box.next(m=>m.id)
  s.send(JSON.stringify({who:null}));await box.next(m=>m.who)
  s.send(JSON.stringify({progress:{seq:1,set:{kala:1}}}));s.send(JSON.stringify({ping:1}))
  await box.next(m=>m.pong===1)
  assert.ok(!box.queue.some(m=>m.progress))
})
