// B1620: the server keeps where each identity last stood on foot and how it looked (server/players.mjs), by
// identity and never by name, and gives it back in the who reply after a disconnect, a restart or in a new tab.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {playerStore,playerKeeper,spotOf,keepDays} from '../server/players.mjs'
import {leapGuard,leap} from '../server/leap.mjs'
import {appearance} from '../public/appearance.js'
import {kept} from '../public/resume.js'

const A='aaaaaaaaaaaa',B='bbbbbbbbbbbb',day=864e5
const walker=(o={})=>({uid:A,room:'city',x:120.456,y:.1,z:340.2,a:7,look:2,name:'Mari',profile:appearance({model:1,hair:3},2),...o})

test('only a plain spot on foot in the city is kept',()=>{
  assert.deepEqual(spotOf(walker(),5),{x:120.46,y:.1,z:340.2,a:Math.round(Math.atan2(Math.sin(7),Math.cos(7))*100)/100,t:5})
  for(const o of [{room:'shop-alma'},{room:'home'},{ride:'Car'},{seat:{with:3}},{bus:{id:'1:2'}},{heli:{r:1}},{boat:{k:1}},{glide:{b:1}},
    {swimming:true},{dead:4},{fall:3},{venue:{x:0,z:0}},{x:NaN},{x:1e7},{z:-1e6},{y:5000},{a:Infinity}])
    assert.equal(spotOf(walker(o),5),null,JSON.stringify(o))
})

test('the store: save and load by identity, the newer spot wins, a bad row changes nothing, 30 days and it is gone',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-players-')),path=join(tmp,'g.sqlite')
  try{
    let store=playerStore(path)
    assert.equal(store.load(A,1),null)
    const spot=spotOf(walker(),100)
    assert.equal(store.save([{uid:A,spot,look:2,profile:walker().profile,name:'Mari'},{uid:B,spot:spotOf(walker({x:-50,z:80}),100),look:1,profile:{model:0},name:'Mari'}],100),2)
    // A restart keeps both; the same name never mixes the two identities.
    store.close();store=playerStore(path)
    const a=store.load(A,200),b=store.load(B,200)
    assert.deepEqual([a.x,a.z,a.t,a.look,a.name],[120.46,340.2,100,2,'Mari'])
    assert.deepEqual(a.profile,appearance({model:1,hair:3},2))
    assert.deepEqual([b.x,b.z,b.look],[-50,80,1])
    // An older spot saved later (another tab's) does not replace a newer one; the look is the last saved.
    store.save([{uid:A,spot:{...spot,x:1,t:50},look:3,profile:{model:0},name:'Mari'}],300)
    assert.deepEqual([store.load(A,300).x,store.load(A,300).look],[120.46,3])
    // No spot (driving all along) keeps the spot and still updates the look; junk is dropped field by field.
    store.save([{uid:A,spot:null,look:1,profile:{model:1,skin:9,hair:99,evil:'x'.repeat(5000)},name:'\u0000Mari  Maasikas the third'}],400)
    const c=store.load(A,400)
    assert.equal(c.x,120.46);assert.equal(c.look,1);assert.deepEqual(c.profile,appearance({model:1},1));assert.equal(c.name,'Mari Maasikas th')
    assert.equal(store.save([{uid:'Mari',spot},{uid:'id:aaaaaaaaaaa',spot},null],500),0)
    store.save([{uid:B,spot:{x:NaN,y:0,z:0,a:0,t:600}}],600)
    assert.equal(store.load(B,600).x,-50)
    // Forgotten after 30 days without a save.
    assert.ok(store.load(A,400+keepDays*day-1));assert.equal(store.load(A,400+keepDays*day+1),null)
    store.prune(600+keepDays*day+1)
    assert.equal(store.load(A,1),null);assert.equal(store.load(B,1),null)
    store.close()
    assert.equal(store.save([{uid:A,spot}],700),0) // a close on shutdown first: later saves do nothing
  }finally{rmSync(tmp,{recursive:true,force:true})}
})

test('the keeper writes only what changed, and an online tab of the identity gives the newer spot',()=>{
  const store=playerStore(':memory:'),keeper=playerKeeper(store)
  const p=walker({spot:spotOf(walker(),10)}),q=walker({uid:B,spot:null,profile:undefined})
  assert.equal(keeper.save([p,q],10),1) // q sent no pos yet: nothing of it is written
  assert.equal(keeper.save([p],20),0)
  p.spot={...p.spot,t:30};assert.equal(keeper.save([p],30),0) // the same spot, later: nothing new to write
  p.spot=spotOf(walker({x:130}),40);assert.equal(keeper.save([p],40),1)
  assert.equal(keeper.leave(p,50),0);assert.equal(keeper.leave(p,60),1) // forgotten on leave, written again next time
  const other=walker({spot:spotOf(walker({x:150}),70)})
  assert.equal(keeper.load(A,80,[other]).x,150)
  assert.equal(keeper.load(A,80,[walker({spot:spotOf(walker({x:160}),1)})]).x,130)
  assert.equal(keeper.load(B,80,[other]),null)
  assert.equal(keeper.load(A,80).name,undefined) // the name stays on the server
  store.close()
})

test('B1794: peaceful mode is kept by identity, apart from the spot, and forgotten with it after 30 days',()=>{
  const s=playerStore(),k=playerKeeper(s),uid='a'.repeat(32),now=1e12
  const id=[uid,'a'.repeat(16),'a'.repeat(12)].find(u=>{s.setChill(u,true,now);return s.chill(u,now)})
  assert.ok(id,'a valid identity');assert.equal(s.load(id,now),null) // no spot to come back to by itself
  assert.equal(k.chill(id,now+1000),true)
  assert.equal(s.chill(id,now+(keepDays+1)*864e5),false)
  s.save([{uid:id,spot:{x:1,y:0,z:2,a:0,t:now},name:'Mari'}],now);assert.equal(s.chill(id,now),true)
  k.setChill(id,false,now);assert.equal(s.chill(id,now),false);assert.equal(s.load(id,now).x,1)
  s.setChill('nobody!',true,now);assert.equal(s.chill('nobody!',now),false)
  s.close()
})
test('the leap guard lets the given-back spot in once, within a minute',()=>{
  const guard=leapGuard(),g={},prev={room:'city',x:0,z:0}
  assert.equal(guard.step(g,prev,{room:'city',x:0,z:0},0),'ok')
  g.home={x:5000,z:5000,until:60000}
  assert.equal(guard.step(g,prev,{room:'city',x:5000+leap.land/2,z:5000},1000),'jump')
  assert.equal(g.home,null)
  assert.equal(guard.step(g,prev,{room:'city',x:9000,z:9000},2000),'held')
  const late={};guard.step(late,prev,prev,0);late.home={x:5000,z:5000,until:60000}
  assert.equal(guard.step(late,prev,{room:'city',x:5000,z:5000},61000),'held')
})

test('the client reads the reply: a spot in the world and a whitelisted look, or nothing',()=>{
  assert.deepEqual(kept({x:10,z:20,a:7,y:3,t:1}),{spot:{x:10,z:20,a:Math.atan2(Math.sin(7),Math.cos(7))}})
  assert.deepEqual(kept({look:6,profile:{model:1,hair:99}}),{look:{look:2,profile:appearance({model:1},2)}})
  for(const r of [null,1,'x',{},{x:1e9,z:0},{x:'1',z:2},{look:1},{look:'1',profile:{}}])assert.equal(kept(r),null,JSON.stringify(r))
})

test('over the socket: two Maris keep their own spots and looks across a disconnect and a restart',{timeout:30000},async t=>{
  const {spawn}=await import('node:child_process')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,left,serverPort}=await import('./helpers/inbox.mjs')
  const tmp=mkdtempSync(join(tmpdir(),'touks-players-')),procs=[]
  // The servers go first: Windows cannot remove a database file a running server holds open.
  t.after(async()=>{
    const {once}=await import('node:events')
    for(const p of procs)if(p.exitCode===null&&p.signalCode===null){const gone=once(p,'exit');p.kill('SIGKILL');await gone}
    rmSync(tmp,{recursive:true,force:true,maxRetries:5})
  })
  const env={...process.env,GRAFFITI_DB:join(tmp,'g.sqlite'),APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}
  const boot=async()=>{
    const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env})
    procs.push(server)
    return {server,url:'ws://127.0.0.1:'+await serverPort(server)}
  }
  const open=async(url,token)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    s.send(JSON.stringify({who:token}))
    const m=await box.next(m=>m.who)
    let n=0
    // A ping answered means every packet before it ran.
    const sync=async()=>{s.send(JSON.stringify({ping:++n}));await box.next(m=>m.pong===n)}
    return {s,box,id,who:m.who,resume:m.resume,sync,pos:o=>s.send(JSON.stringify({pos:{room:'city',y:0,a:0,look:0,name:'Mari',...o}}))}
  }
  const looks=[{model:1,hair:3,fit:[1,2,0,1,2,3]},{model:0,hair:5,gear:2}]
  let {server,url}=await boot()
  const a=await open(url,null),b=await open(url,null)
  assert.equal(a.resume,undefined);assert.equal(b.resume,undefined) // a new identity: nothing changes
  a.pos({x:120.5,z:340.25,a:1,look:2,profile:looks[0]})
  a.pos({x:130,z:340,a:1,look:2,profile:looks[0],ride:'Car'}) // driving off: the spot on foot stays
  b.pos({x:-50,z:80,a:2,look:1,profile:looks[1]})
  await a.sync();await b.sync()
  // B1794: b goes peaceful (after the 5 s wait); a asks too, but the server is gone before a's wait is over.
  const calm=async q=>{q.box.queue.length=0;return !!(await q.box.next(m=>m.players)).players.find(r=>r.id===q.id).chill}
  const asked=Date.now();b.s.send(JSON.stringify({toggleChill:true}))
  await b.box.next(m=>m.players?.find(r=>r.id===b.id)?.chill) // B2185: when the server says so, not after 5.2 s of ours
  assert.ok(Date.now()-asked>=4990,'peaceful after '+(Date.now()-asked)+' ms')
  // A new tab of a, while a is online, gets a's live spot.
  const a2=await open(url,a.who.token)
  assert.deepEqual([a2.resume.x,a2.resume.z,a2.resume.look],[120.5,340.25,2])
  const other=await open(url,null)
  // a asks just before it goes, so that its 5 s cannot run out on a busy machine.
  a.s.send(JSON.stringify({toggleChill:true}));await a.sync()
  a2.s.terminate();a.s.terminate();b.s.terminate()
  await left(other.box,[a.id,b.id,a2.id]) // the server writes them as the sockets close
  {const {once}=await import('node:events'),gone=once(server,'exit');server.kill('SIGKILL');await gone}
  ;({server,url}=await boot())
  const a3=await open(url,a.who.token),b3=await open(url,b.who.token),c=await open(url,null)
  assert.deepEqual([a3.resume.x,a3.resume.y,a3.resume.z,a3.resume.a,a3.resume.look],[120.5,0,340.25,1,2])
  assert.deepEqual(a3.resume.profile,appearance(looks[0])) // as the pos handler cleans it (and broadcasts it)
  assert.deepEqual([b3.resume.x,b3.resume.z,b3.resume.look],[-50,80,1])
  assert.deepEqual(b3.resume.profile,appearance(looks[1]))
  assert.equal(c.resume,undefined)
  assert.deepEqual([await calm(a3),await calm(b3),await calm(c)],[false,true,false])
  assert.equal(a3.resume.name,undefined)
  // The given-back spot is the one far place this connection may jump to at once (B1369 guard, real with a file
  // database); another identity's same jump is held at its old spot.
  for(const q of [a3,c])q.pos({x:10,z:6,profile:looks[0],look:2})
  await a3.sync();await c.sync()
  for(const q of [a3,c])q.pos({x:120.5,z:340.25,profile:looks[0],look:2})
  await a3.sync();await c.sync()
  const row=async q=>{q.box.queue.length=0;return (await q.box.next(m=>m.players)).players.find(r=>r.id===q.id)}
  assert.deepEqual([(await row(a3)).x,(await row(c)).x],[120.5,10])
})

test('SIGTERM writes everyone online before the server exits',{timeout:20000,skip:process.platform==='win32'&&'SIGTERM ends a Windows process at once'},async t=>{
  const {spawn}=await import('node:child_process'),{once}=await import('node:events')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const tmp=mkdtempSync(join(tmpdir(),'touks-players-')),procs=[]
  // The servers go first: Windows cannot remove a database file a running server holds open.
  t.after(async()=>{
    const {once}=await import('node:events')
    for(const p of procs)if(p.exitCode===null&&p.signalCode===null){const gone=once(p,'exit');p.kill('SIGKILL');await gone}
    rmSync(tmp,{recursive:true,force:true,maxRetries:5})
  })
  const env={...process.env,GRAFFITI_DB:join(tmp,'g.sqlite'),APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}
  const boot=async()=>{
    const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env})
    procs.push(server)
    return {server,url:'ws://127.0.0.1:'+await serverPort(server)}
  }
  const open=async(url,token)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    await box.next(m=>m.id)
    s.send(JSON.stringify({who:token}))
    const m=await box.next(m=>m.who)
    return {s,box,who:m.who,resume:m.resume}
  }
  let {server,url}=await boot()
  const a=await open(url,null)
  a.s.send(JSON.stringify({pos:{room:'city',x:77,y:0,z:66,a:0,look:3,name:'Mari',profile:{model:1}},ping:1}))
  await a.box.next(m=>m.pong===1)
  const exited=once(server,'exit');server.kill('SIGTERM');await exited
  ;({server,url}=await boot())
  const back=await open(url,a.who.token)
  assert.deepEqual([back.resume.x,back.resume.z,back.resume.look],[77,66,3])
})
