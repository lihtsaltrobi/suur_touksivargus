import {logged} from './helpers/inbox.mjs' // B1832
// B1629 (doc step 10): the arrest on the server (server/arrest.mjs, public/arrest-rules.js, server/msg/arrest.mjs,
// server/money.mjs fine, server/gear.mjs seize) and the page's side (public/arrest.js, police-play.js arrest).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fineOf,seize,plan,differ,cleanClaim,modeOf,bail} from '../public/arrest-rules.js'
import {arrestKeeper} from '../server/arrest.mjs'
import {wantedKeeper} from '../server/wanted.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {gearStore,gearKeeper} from '../server/gear.mjs'
import {arm,confiscate,weapons} from '../public/weapons.js'
import {gearOf,startKit,GUNS} from '../public/gear-rules.js'
import {bail as chaseBail} from '../public/chase.js'
import {makeArrest} from '../public/arrest.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
function seeded(n){return ()=>{n=(n*1103515245+12345)%2147483648;return n/2147483648}}

test('rules parity: the bail and the seizure are the page\'s own (police-play.js before B1629) for any cash and gear',()=>{
  assert.equal(bail,chaseBail)
  const rnd=seeded(11)
  for(let run=0;run<400;run++){
    const stats=arm({ammo:Math.floor(rnd()*3)*Math.floor(rnd()*90),money:Math.floor(rnd()*3)?Math.floor(rnd()*80):0,armour:Math.floor(rnd()*60)})
    for(let i=1;i<GUNS;i++)if(rnd()<.5){stats.owned.push(i);stats.rounds[i]=Math.floor(rnd()*2)*Math.floor(rnd()*weapons[i].pack*3)}
    stats.grenades=Math.floor(rnd()*6);stats.drone=rnd()<.5;stats.bombs=stats.drone?Math.floor(rnd()*6):0
    const before=gearOf(stats),cash=stats.money
    const server=plan({lv:1+rnd()*40,cash,gear:before})
    // The page as it always did it: Math.min(bail, cash), then confiscate.
    const fine=Math.min(chaseBail,stats.money)
    stats.money-=fine;confiscate(stats)
    assert.equal(server.ok,true)
    assert.equal(server.bail,fine,run+'')
    assert.equal(fineOf(cash),fine)
    assert.deepEqual(server.gear,gearOf(stats),run+'')
    const took=[...before.ammo?['ammo']:[],...before.rounds.map((n,i)=>i&&n?'rounds'+i:null).filter(Boolean),...before.grenades?['grenades']:[],...before.bombs?['bombs']:[]]
    assert.deepEqual(server.took,took)
    // Guns, drone and vest stay.
    assert.deepEqual([server.gear.owned,server.gear.drone,server.gear.armour],[before.owned,before.drone,before.armour])
  }
  // Never below 0, whole euros.
  assert.deepEqual([fineOf(0),fineOf(-5),fineOf(NaN),fineOf(12.7),fineOf(31),fineOf(1e9)],[0,0,0,12,30,30])
  assert.deepEqual(plan({lv:0,cash:100,gear:startKit()}),{ok:false,why:'free'})
  assert.deepEqual(plan({lv:3,cash:100,gear:null}),{ok:true,bail:30,took:null,gear:null})
  assert.equal(seize({nonsense:1}),null)
  assert.deepEqual(differ({ok:true,bail:30,took:['ammo']},{ok:false}),['accept'])
  assert.deepEqual(differ({ok:true,bail:20,took:['ammo']},{ok:true,bail:30,took:['ammo','grenades']}),['bail','took'])
  assert.deepEqual(differ({ok:true,bail:30,took:null},{ok:true,bail:30,took:['ammo']}),[])
  assert.equal(cleanClaim({bail:31}),null);assert.equal(cleanClaim({bail:-1}),null);assert.equal(cleanClaim(null),null)
  assert.deepEqual(cleanClaim({bail:5,took:['ammo','x']}),{ok:true,bail:5,took:null})
  assert.deepEqual([modeOf('on'),modeOf('off'),modeOf(undefined),modeOf('yes')],['on','off','shadow','shadow'])
})

test('money.fine takes at most n, all the cash there is when less, never below 0, and logs it as arrest',()=>{
  const m=moneyStore(':memory:',{},true)
  m.open('u1','tab-aaaaaaaa',0)
  assert.deepEqual([m.fine('u1',30,1).took,m.state('u1',1).cash],[30,start-30])
  m.change('u1','tab-aaaaaaaa',1,-(start-30-12),2)
  assert.deepEqual([m.fine('u1',30,3).took,m.state('u1',3).cash],[12,0])
  assert.deepEqual([m.fine('u1',30,4).took,m.state('u1',4).cash],[0,0])
  assert.equal(m.fine('nobody',30,5),null);assert.equal(m.fine('u1',-3,5),null)
  assert.deepEqual(m.log('u1').filter(r=>r.why==='arrest').map(r=>r.d),[-12,-30])
  m.close()
})

// The keeper with the real wanted keeper, purse and gear record, and plain player objects.
function rig(mode='on'){
  const log=[],diffLog={hit:(...a)=>{log.push(a);return true}}
  const wanted=wantedKeeper({mode:'on',diffLog})
  const money=moneyStore(':memory:',{},true)
  const gear=gearKeeper(gearStore(':memory:'),{diffLog})
  const k=arrestKeeper({mode,wanted,money,gear,diffLog})
  const at=(id,uid,cash=start,have={...startKit(),owned:[0,1],rounds:[0,40,0,0],grenades:2,armour:20})=>{
    const p={id,room:'city',x:0,y:0,z:0,a:0,name:'P'+id};Object.defineProperty(p,'uid',{value:uid})
    const c={}
    money.open(uid,'tab-'+uid.padEnd(8,'x'),0)
    if(cash!==start)money.change(uid,'tab-'+uid.padEnd(8,'x'),1,cash-start,0)
    gear.view(c,uid,0);gear.report(c,p,have,0)
    wanted.hello(p,true,0)
    k.hello(p,true)
    return {p,c}
  }
  return {k,wanted,money,gear,log,at}
}

test('on: refused at level 0; bail never below 0; the ammunition goes from the gear record; the chase ends once',()=>{
  const {k,wanted,money,at}=rig('on')
  const a=at(1,'ua')
  assert.deepEqual(k.ask(a.c,a.p,{seq:1},10),{reply:{ack:1,ok:false,why:'free'}})
  assert.equal(money.state('ua',10).cash,start)
  wanted.crime(a.p,{k:'theft',how:'seen'},20)
  const r=k.ask(a.c,a.p,{seq:2},30)
  assert.deepEqual(r.reply,{ack:2,ok:true,bail:30,took:['ammo','rounds1','grenades'],cash:start-30,
    have:{owned:[0,1],ammo:0,rounds:[0,0,0,0],grenades:0,drone:false,bombs:0,armour:20}})
  assert.equal(r.state.cash,start-30)
  assert.equal(money.state('ua',30).cash,start-30)
  assert.deepEqual(a.c.gear.most.rounds,[0,0,0,0]);assert.equal(a.c.gear.most.ammo,0)
  assert.equal(wanted.level(a.p,30).lv,0);assert.equal(wanted.counts.ends.arrest,1)
  // The same seq again: the same answer, nothing taken twice.
  assert.deepEqual(k.ask(a.c,a.p,{seq:2},40).reply,r.reply)
  assert.equal(money.state('ua',40).cash,start-30);assert.equal(k.counts.again,1)
  // An older seq: nothing. The next catch in the same (ended) chase: refused.
  assert.equal(k.ask(a.c,a.p,{seq:1},40),null)
  assert.deepEqual(k.ask(a.c,a.p,{seq:3},50).reply,{ack:3,ok:false,why:'free'})
  assert.equal(wanted.counts.ends.arrest,1)
  // Short of cash: all there is, never below 0.
  const b=at(2,'ub',12)
  wanted.crime(b.p,{k:'shooting',how:'seen'},60)
  assert.equal(k.ask(b.c,b.p,{seq:1},61).reply.bail,12)
  assert.equal(money.state('ub',61).cash,0)
  const z=at(3,'uz',0)
  wanted.crime(z.p,{k:'theft',how:'seen'},60)
  assert.deepEqual([k.ask(z.c,z.p,{seq:1},61).reply.bail,money.state('uz',61).cash],[0,0])
  // Out of the city: refused; bad seqs ignored.
  const c=at(4,'uc');wanted.crime(c.p,{k:'theft',how:'seen'},60);c.p.room='arena'
  assert.equal(k.ask(c.c,c.p,{seq:1},61).reply.why,'room')
  assert.equal(k.ask(c.c,c.p,{seq:0},61),null);assert.equal(k.ask(c.c,c.p,{seq:'x'},61),null)
  assert.deepEqual([k.counts.made,k.counts.bail,k.counts.refused.free,k.counts.refused.room,k.counts.took.ammo],[3,42,2,1,3])
  // Its {crime:{arrest}} report ends nothing now.
  assert.equal(k.mayClear(a.p),false);assert.equal(k.counts.ignored,1)
})

test('shadow: the page\'s own arrest is compared and the difference logged; nothing is taken or answered',()=>{
  const {k,wanted,money,log,at}=rig('shadow')
  const a=at(1,'ua')
  assert.equal(k.hello(a.p,true),null)
  wanted.crime(a.p,{k:'theft',how:'seen'},10)
  // The same as the server would: agreed.
  assert.equal(k.ask(a.c,a.p,{seq:1,bail:30,took:['ammo','rounds1','grenades'],lv:7},11),null)
  // Another sum and other items.
  assert.equal(k.ask(a.c,a.p,{seq:2,bail:20,took:['ammo'],lv:7},12),null)
  assert.equal(money.state('ua',12).cash,start);assert.equal(a.c.gear.most.ammo,90);assert.equal(wanted.level(a.p,12).lv>0,true)
  // An arrest while the server has no chase.
  const b=at(2,'ub')
  k.ask(b.c,b.p,{seq:1,bail:30,lv:4},13)
  k.ask(b.c,b.p,{bail:99},13) // out of shape
  assert.deepEqual(k.counts.shadow,{asks:3,agree:1,diffs:{bail:1,took:1,accept:1},nogear:0,bad:1})
  assert.equal(k.counts.made,0)
  const lines=log.filter(l=>l[1]==='arrest-diff')
  assert.deepEqual(lines.map(l=>l[3]),['arrest-diff:bail','arrest-diff:accept'])
  assert.match(lines[0][2].server,/bail 30 took ammo\+rounds1\+grenades/)
  assert.equal(k.mayClear(a.p),true)
})

test('the page: a catch is one request at a time, the answer by its seq, a lost one lets the police try again; shadow tells',()=>{
  const sent=[],timers=[]
  const a=makeArrest({wait:(fn)=>timers.push(fn)})
  let on=true,online=true
  a.bind({send:o=>sent.push(o),online:()=>online,on:()=>on})
  assert.equal(a.on,true)
  const got=[]
  assert.equal(a.ask(o=>got.push(o)),true)
  assert.equal(a.ask(o=>got.push(o)),false)
  assert.deepEqual(sent,[{arrest:{seq:1}}])
  a.receive({ack:9,ok:true});a.receive(null);assert.equal(got.length,0)
  a.receive({ack:1,ok:true,bail:30,took:['ammo'],cash:220})
  assert.deepEqual(got,[{ok:true,why:'',bail:30,took:['ammo']}])
  timers.shift()() // the old timer finds nothing
  a.ask(o=>got.push(o));timers.shift()() // no answer: given up
  assert.equal(a.pending,false)
  a.receive({ack:2,ok:true,bail:30});assert.equal(got.length,1)
  a.ask(o=>got.push(o));a.receive({ack:3,ok:false,why:'free'})
  assert.deepEqual(got[1],{ok:false,why:'free',bail:0,took:null})
  sent.length=0
  a.told(30,['ammo','grenades'],12.345)
  assert.deepEqual(sent,[{arrest:{seq:4,bail:30,took:['ammo','grenades'],lv:12.35}}])
  online=false;a.told(30,[],1);assert.equal(sent.length,1)
})

test('police-play.js asks the server when it makes the arrest, else arrests itself and tells it first; net.js says arrest:1',()=>{
  const src=read('public/police-play.js')
  assert.match(src,/if\(arrests\.on\)\{\s*if\(arrests\.ask\(o=>o\.ok\?jail\(o\.bail,true\):letGo\(\),gave\(\)\)\)grab=0/)
  assert.match(src,/const mild=gave\(\),fine=fineOf\(stats\.money,mild\)\s*arrests\.told\(fine,mild\?\[\]:seize\(gearOf\(stats\)\)\?\.took,w\.wanted,mild\)[^\n]*\s*stats\.money-=fine\s*jail\(fine,false\)/)
  assert.match(src,/if\(!gave\(\)\)confiscate\(stats\)[^\n]*\s*gaveOver\(\);copter\.stop\(\)\s*busted\(fine\)/)
  assert.match(src,/cover\.start\(\);if\(!server\)arrested\(\)/)
  assert.ok(!/Math\.min\(bail,stats\.money\)/.test(src))
  const net=read('public/net.js')
  assert.match(net,/who:token,playerRows:1,hurt:1,wanted:1,arrest:1/)
  assert.match(net,/if\(m\.arrest\)\{if\(m\.arrest\.on===true\)net\.arrestOn=true;net\.onArrest\?\.\(m\.arrest\)\}/)
  assert.match(net,/net\.wantedOn=false;net\.arrestOn=false;/)
  // The server reads the arrest before the gear, money and crime of the same packet.
  const order=read('server.mjs').match(/const fieldOrder=\[([^\]]*)\]/)[1]
  const at=k=>order.indexOf("'"+k+"'")
  assert.ok(at('arrest')>0&&at('arrest')<at('gear')&&at('arrest')<at('money')&&at('arrest')<at('crime'))
})

// Over the socket: a test server (OFFLINE, :memory:).
async function server(t,extra={}){
  const {spawn}=await import('node:child_process')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const {once}=await import('node:events')
  const env={...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',...extra}
  const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env})
  let err=''
  proc.stderr.on('data',d=>{err+=d})
  t.after(async()=>{if(proc.exitCode===null&&proc.signalCode===null){const gone=once(proc,'exit');proc.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(proc)
  let n=0,tabs=0
  const open=async({cap=1}={})=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    const send=o=>s.send(JSON.stringify(o))
    const sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    send(cap?{who:null,wanted:1,arrest:1}:{who:null})
    await box.next(m=>m.who)
    send({money:{hello:{tab:'tab-test'+String(++tabs).padStart(4,'0')}}})
    const cash=(await box.next(m=>m.money?.hello)).money.cash
    send({pos:{room:'city',x:100,y:0,z:100,a:0,look:0,name:'P'+id,health:100,t:Date.now()}})
    send({gear:{have:{...startKit(),owned:[0,2],rounds:[0,0,12,0],grenades:1}}})
    await sync()
    return {s,box,id,send,sync,cash}
  }
  const counts=async a=>{a.send({arrest:{test:'counts'}});return (await a.box.next(m=>m.arrestTest)).arrestTest.counts}
  const level=async(a,id)=>{a.send({crime:{test:{id}}});return (await a.box.next(m=>m.wantedTest)).wantedTest}
  return {open,counts,level,get err(){return err}}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))

test('over the socket (ARREST_SERVER=on): refused at 0; the server takes the bail and the rounds, ends the chase once; a page from before stays old',{timeout:30000},async t=>{
  const r=await server(t,{ARREST_SERVER:'on',WANTED_SERVER:'on'})
  const a=await r.open()
  assert.deepEqual((await a.box.next(m=>m.arrest?.on)).arrest,{on:true})
  a.send({arrest:{seq:1}})
  assert.deepEqual((await a.box.next(m=>m.arrest?.ack===1)).arrest,{ack:1,ok:false,why:'free'})
  a.send({crime:{k:'theft',how:'seen'}})
  a.send({arrest:{seq:2}})
  const ok=(await a.box.next(m=>m.arrest?.ack===2)).arrest
  assert.deepEqual(ok,{ack:2,ok:true,bail:30,took:['ammo','rounds2','grenades'],cash:a.cash-30,
    have:{owned:[0,2],ammo:0,rounds:[0,0,0,0],grenades:0,drone:false,bombs:0,armour:0}})
  assert.equal((await a.box.next(m=>m.money&&!m.money.hello)).money.cash,a.cash-30) // this tab's purse too
  assert.equal((await r.level(a,a.id)).lv,0)
  // A resend: the same answer; the next catch: refused; the page's own arrest report: ignored.
  a.send({arrest:{seq:2}})
  assert.deepEqual((await a.box.next(m=>m.arrest?.ack===2)).arrest,ok)
  a.send({arrest:{seq:3}})
  assert.equal((await a.box.next(m=>m.arrest?.ack===3)).arrest.why,'free')
  a.send({crime:{k:'theft',how:'seen'}});a.send({crime:{arrest:true}});await a.sync()
  assert.ok((await r.level(a,a.id)).lv>0)
  // A page from before: told nothing, its arrest is its own (shadow) and its report ends the chase.
  const old=await r.open({cap:0})
  old.send({crime:{k:'theft',how:'seen'}})
  old.send({arrest:{seq:1,bail:30,took:['ammo','rounds2','grenades']}});old.send({crime:{arrest:true}});await old.sync()
  assert.equal((await r.level(old,old.id)).lv,0)
  assert.equal(old.box.queue.filter(m=>m.arrest).length,0)
  const n=await r.counts(a)
  assert.deepEqual([n.mode,n.made,n.bail,n.refused.free,n.again,n.ignored,n.shadow.asks,n.shadow.agree],['on',1,30,2,1,1,1,1])
})

test('over the socket: shadow (the default) logs the difference only; off is as before',{timeout:30000},async t=>{
  const r=await server(t)
  const a=await r.open()
  a.send({crime:{k:'theft',how:'seen'}})
  a.send({arrest:{seq:1,bail:25,took:['ammo'],lv:7}}) // the page took another sum and less
  a.send({money:{seq:1,d:-25,why:'game'}});a.send({crime:{arrest:true}})
  await a.sync()
  assert.equal(a.box.queue.filter(m=>m.arrest).length,0)
  assert.equal((await r.level(a,a.id)).lv,0) // the page's report ended it, as before
  const n=await r.counts(a)
  assert.deepEqual([n.mode,n.made,n.shadow.asks,JSON.stringify(n.shadow.diffs)],['shadow',0,1,'{"bail":1,"took":1}'])
  await logged(()=>r.err,/"event":"arrest-diff".*"kinds":"bail,took".*"mode":"shadow"/) // B1832: the line may come later than 100 ms
  const off=await server(t,{ARREST_SERVER:'off'})
  const x=await off.open()
  x.send({crime:{k:'theft',how:'seen'}});x.send({arrest:{seq:1}});await x.sync()
  assert.equal(x.box.queue.filter(m=>m.arrest).length,0)
  assert.equal(await off.counts(x),null)
  // No wanted keeper: no arrest keeper either.
  const none=await server(t,{ARREST_SERVER:'on',WANTED_SERVER:'off'})
  const y=await none.open()
  assert.equal(y.box.queue.filter(m=>m.arrest).length,0)
  assert.equal(await none.counts(y),null)
})
