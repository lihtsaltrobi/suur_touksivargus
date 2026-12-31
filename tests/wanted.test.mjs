import {logged} from './helpers/inbox.mjs' // B1832
// B1628 (doc step 9): the wanted level on the server (server/wanted.mjs, public/wanted-rules.js, server/msg/hits.mjs,
// server/msg/position.mjs) and the page's side (public/wanted.js and the crime sites that tell it).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {raise,cool,forgive,none,kinds,hows,keyOf,starsOf,rate,away,modeOf,maxWanted} from '../public/wanted-rules.js'
import {wantedKeeper,tol} from '../server/wanted.mjs'
import {crimes,escalate,violent} from '../public/chase.js'
import {radius,state as sightState} from '../public/police-sight-rules.js'
import {report as crashCall} from '../public/accident-rules.js'
import {vandalism} from '../public/breakables-rules.js'
import {ticket} from '../public/speeding-rules.js'
import {redTicket} from '../public/signals-rules.js'
import {report as witnessReport} from '../public/witness.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')

// The page's own steps, exactly as the crime sites do them (police-play.js offend, witness.js, accident.js,
// breakables.js, traffic-stop.js, signals-play.js, friends.js, police-play.js police()).
const page={
  seen(w,name){w.wanted=escalate(w.wanted,name,w.crime);w.crime=name;if(violent.has(name))w.armed=true},
  call(w,name){const r=witnessReport(w.wanted,w.crime,[name]);w.wanted=r.wanted;w.crime=r.crime},
  crash(w){const was=w.wanted;w.wanted=crashCall(w.wanted);if(!(was>0))w.crime=crimes.crash},
  vandal(w){const was=w.wanted;w.wanted=vandalism(w.wanted);if(!(was>0))w.crime=crimes.vandalism},
  ticket(w,name){
    const t=name===crimes.redLight?redTicket({wanted:w.wanted,crime:w.crime,last:-1e9},'red',0,true):ticket({wanted:w.wanted,crime:w.crime,last:-1e9},200,50,0,true)
    w.wanted=t.wanted;w.crime=t.crime
  },
  favour(w){w.wanted=Math.max(0,(w.wanted||0)-10);if(!w.wanted){w.crime='';w.armed=false}}, // police() drops the arms the next frame
  // by: what the police know, here nothing (known-rules.js haste): 2.
  frame(w,dt,sight,by=1){w.wanted=Math.max(0,w.wanted-dt*rate(sight,by));if(w.wanted<=0)w.armed=false}
}
// A random crime the page could tell, as {k, how}.
function crimeAt(rnd){
  const how=hows[Math.floor(rnd()*hows.length)]
  const k=how==='crash'?'crash':how==='vandal'?'vandalism':how==='ticket'?(rnd()<.5?'speeding':'redLight'):kinds[Math.floor(rnd()*kinds.length)]
  return {k,how}
}
function seeded(n){return ()=>{n=(n*1103515245+12345)%2147483648;return n/2147483648}}

test('rules parity: raise, cool and forgive give the page\'s own numbers for every crime, how and sight',()=>{
  const rnd=seeded(7)
  for(let run=0;run<300;run++){
    const w={wanted:0,crime:'',armed:false}
    let s=none()
    for(let i=0;i<12;i++){
      const r=rnd()
      if(r<.6){
        const {k,how}=crimeAt(rnd)
        page[how](w,crimes[k]);s=raise(s,k,how)
      }else if(r<.7){page.favour(w);s=forgive(s)}
      else{
        const sight=['seen','search','hidden','lost'][Math.floor(rnd()*4)],dt=rnd()*8
        page.frame(w,dt,sight);s=cool(s,dt,sight)
      }
      assert.ok(Math.abs(s.lv-w.wanted)<1e-9,run+'/'+i+' '+s.lv+' '+w.wanted)
      if(s.lv>0)assert.equal(s.crime,w.crime)
      if(s.lv>0&&w.armed)assert.equal(s.armed,true)
    }
  }
  assert.deepEqual(raise(none(),'shooting','seen'),{lv:10,crime:crimes.shooting,armed:true})
  assert.deepEqual(raise(none(),'shooting','call'),{lv:10,crime:crimes.shooting,armed:false})
  assert.deepEqual(raise(raise(none(),'theft','seen'),'theft','seen'),{lv:14,crime:crimes.theft,armed:false})
  assert.deepEqual(raise({lv:20,crime:crimes.theft,armed:false},'speeding','ticket'),{lv:20,crime:crimes.theft,armed:false})
  assert.equal(raise(none(),'nonsense','seen').lv,0);assert.equal(raise(none(),'shooting','telepathy').lv,0)
  assert.equal(raise({lv:59,crime:'x',armed:false},'arson','seen').lv,maxWanted)
  assert.deepEqual([rate('seen'),rate('search'),rate('lost'),rate('game'),rate(undefined)],[0,0,2.5,0,1])
  assert.deepEqual([starsOf(0),starsOf(.1),starsOf(10),starsOf(10.01),starsOf(50),starsOf(99),starsOf(NaN)],[0,1,1,2,5,6,0])
  assert.equal(keyOf(crimes.redLight),'redLight');assert.equal(keyOf('Nope'),null)
  assert.ok(away(null,0,0,10));assert.ok(!away({x:0,z:0},radius(10)-6,0,10));assert.ok(away({x:0,z:0},radius(10),0,10))
  assert.deepEqual([modeOf('on'),modeOf('off'),modeOf(undefined),modeOf('yes')],['on','off','shadow','shadow'])
})

// The keeper on its own, with plain player objects.
function rig(mode='on'){
  const sent=[],log=[]
  const k=wantedKeeper({mode,send:(p,o)=>sent.push([p.id,o]),diffLog:{hit:(...a)=>{log.push(a);return true}}})
  const at=(id,x=0,z=0,uid)=>{const q={id,room:'city',x,y:0,z,a:0,name:'P'+id};if(uid)Object.defineProperty(q,'uid',{value:uid});return q}
  return {k,sent,log,at}
}

test('server level == page level for the same crime sequence and clock (page frames at 60 Hz, snapshots every 60 ms)',()=>{
  const {k,sent,log,at}=rig('shadow')
  const a=at(1)
  k.hello(a,true,0)
  const rnd=seeded(11),w={wanted:0,crime:'',armed:false}
  // The page's sight as police-sight.js works it out: the police see the player now and then, and it walks on.
  let t=0,next=0,seen=true,last=null,sight=null
  for(let f=0;f<60*90;f++){
    const dt=1/60;t+=dt*1000
    if(rnd()<.012){const {k:kind,how}=crimeAt(rnd);page[how](w,crimes[kind]);k.crime(a,{k:kind,how},t)}
    if(rnd()<.01)seen=!seen
    a.x+=3*dt
    if(w.wanted>0){if(seen||!last)last={x:a.x,z:a.z};sight=sightState(seen,last,a.x,a.z,w.wanted)}else{last=null;sight=null}
    if(w.wanted>0)page.frame(w,dt,sight,2)
    if(t>=next){next=t+60;k.report(a,w.wanted,w.wanted>0?sight:undefined,undefined,t)}
  }
  const lv=k.level(a,t).lv
  assert.ok(Math.abs(lv-Math.round(w.wanted*100)/100)<.05,lv+' '+w.wanted)
  assert.deepEqual(k.counts.diffs,{},JSON.stringify(log));assert.equal(log.filter(l=>l[1]==='wanted-diff').length,0)
  assert.equal(sent.length,0)
  assert.ok(Object.values(k.counts.page).reduce((a,b)=>a+b,0)>10)
})

test('cool-down and escape: seen is slow, lost fast only outside the ring, a minigame holds it, 0 ends the chase',()=>{
  const {k,log,at}=rig('shadow')
  const a=at(1)
  k.crime(a,{k:'shooting',how:'seen'},0)
  assert.deepEqual(k.level(a,0),{lv:10,crime:crimes.shooting,armed:true,stars:1})
  k.report(a,10,'seen',undefined,0)
  assert.equal(k.level(a,5000).lv,10,'in sight it never runs down (B2123)')
  // Says lost while standing where the police saw it: run as search, counted and logged.
  k.report(a,8,'lost',undefined,5000)
  assert.equal(k.counts.sight,1);assert.ok(log.some(l=>l[1]==='wanted-sight'))
  assert.equal(k.level(a,6000).lv,10-rate('search',2))
  // Really out of the ring: lost.
  a.x=radius(10)+10
  k.report(a,9,'lost',undefined,6000)
  assert.equal(k.level(a,7000).lv,9-rate('lost',2))
  // In a minigame it holds.
  k.report(a,4,'game',undefined,7000)
  assert.equal(k.level(a,60000).lv,4)
  k.report(a,4,'search',undefined,60000)
  assert.deepEqual(k.level(a,70000),{lv:0,crime:'',armed:false,stars:0})
  assert.equal(k.counts.ends.escape,1)
  // A page from before says no sight: 1 a second in the city, held outside it.
  const b=at(2)
  k.crime(b,{k:'theft',how:'seen'},0)
  k.report(b,undefined,undefined,undefined,0)
  assert.equal(k.level(b,3000).lv,7)
  b.room='poker';k.report(b,undefined,undefined,undefined,3000)
  assert.equal(k.level(b,9000).lv,7)
})

test('server-seen crimes count without the page; one paired with the page\'s report of it counts once, in either order',()=>{
  const {k,at}=rig('shadow')
  const a=at(1),b=at(2),c=at(3)
  // The page says nothing (no witness): the server still counts the hit.
  k.seen(a,'shooting',0)
  assert.equal(k.level(a,0).lv,10);assert.equal(k.counts.server.shooting,1)
  // The page tells first (offend before the shot goes out), then the hit: one crime.
  k.crime(b,{k:'shooting',how:'seen'},0);k.seen(b,'shooting',0)
  assert.equal(k.level(b,0).lv,10);assert.equal(k.counts.paired,1)
  // The hit first, the witness's call seconds later: one crime.
  k.seen(c,'assault',0);k.crime(c,{k:'assault',how:'call'},8000)
  assert.equal(k.level(c,8000).lv,10-8);assert.equal(k.counts.paired,2)
  // Past tol.pair they are two.
  k.seen(c,'robbery',8000);k.crime(c,{k:'robbery',how:'seen'},8000+tol.pair+1)
  assert.equal(k.counts.paired,2)
  // Pairs are one to one: two page shots and one hit are two crimes.
  const d=at(4)
  k.crime(d,{k:'shooting',how:'seen'},0);k.crime(d,{k:'shooting',how:'seen'},0);k.seen(d,'shooting',0)
  assert.equal(k.level(d,0).lv,14)
  // Not outside the city, nor in peace.
  const e=at(5);e.room='duel';assert.equal(k.seen(e,'shooting',0),null)
  const f=at(6);f.chill=true;assert.equal(k.seen(f,'shooting',0),null)
})

test('page reports: only known kinds and hows, at most the bucket; an arrest, a death and a friend\'s favour end it',()=>{
  const {k,log,at}=rig('shadow')
  const a=at(1)
  assert.equal(k.crime(a,{k:'treason',how:'seen'},0),false)
  assert.equal(k.crime(a,{k:'shooting',how:'rumour'},0),false)
  assert.equal(k.crime(a,'shooting',0),false)
  assert.equal(k.counts.refused.kind,2);assert.ok(log.some(l=>l[1]==='wanted-refused'))
  let ok=0
  for(let i=0;i<100;i++)ok+=k.crime(a,{k:'theft',how:'seen'},10)?1:0
  assert.equal(ok,tol.bucket.burst);assert.equal(k.counts.refused.rate,100-tol.bucket.burst)
  assert.equal(k.crime(a,{k:'theft',how:'seen'},10+1000/tol.bucket.rate+1),true)
  assert.equal(k.level(a,20).lv,maxWanted)
  // Arrest.
  assert.equal(k.crime(a,{arrest:true},30),true)
  assert.equal(k.level(a,30).lv,0);assert.equal(k.counts.ends.arrest,1)
  assert.equal(k.crime(a,{arrest:true},40),false);assert.equal(k.counts.idle,1)
  // A death stamp in the snapshot, once.
  k.crime(a,{k:'arson',how:'seen'},5000)
  k.report(a,0,undefined,6000,6000)
  assert.equal(k.level(a,6000).lv,0);assert.equal(k.counts.ends.death,1)
  k.crime(a,{k:'arson',how:'seen'},7000);k.report(a,10,undefined,6000,7000)
  assert.equal(k.level(a,7000).lv,10)
  // The favour: one star off.
  k.crime(a,{k:'arson',how:'seen'},7000)
  k.forgive(a,7000)
  assert.equal(k.level(a,7000).lv,4);assert.equal(k.counts.ends.friend,1)
})

test('shadow: a difference is counted once per episode and logged, nothing is sent, others see the page\'s stars',()=>{
  const {k,sent,log,at}=rig('shadow')
  const a=at(1)
  assert.equal(k.hello(a,true,0),null) // B2122: what the police know is told in shadow too
  k.seen(a,'shooting',0)
  // Inside the grace: no difference yet.
  assert.equal(k.report(a,0,undefined,undefined,100),undefined)
  assert.deepEqual(k.counts.diffs,{})
  for(let t=tol.grace;t<tol.grace+1000;t+=60)k.report(a,0,undefined,undefined,t)
  assert.deepEqual(k.counts.diffs,{'server-shooting':1})
  const line=log.find(l=>l[1]==='wanted-diff')
  assert.equal(line[2].kind,'server-shooting');assert.equal(line[2].mode,'shadow');assert.equal(line[2].client,0)
  assert.ok(sent.every(([,o])=>!o.wanted&&o.teada))
  // The page's own level is what everyone sees.
  assert.equal(k.report(a,25,'seen',undefined,3000),3)
  // Close again: a new episode can count.
  k.report(a,k.level(a,3100).lv,'seen',undefined,3100)
  assert.equal(k.counts.diffs['server-shooting'],1)
})

test('on: the server\'s level is the page\'s and everyone\'s; a page from before stays shadow',()=>{
  const {k,sent,at}=rig('on')
  const a=at(1),old=at(2)
  assert.deepEqual(k.hello(a,true,0),{on:true,lv:0,k:'',armed:false})
  // A hit the page did not report: told at once.
  k.seen(a,'shooting',100)
  assert.deepEqual(sent.at(-1),[1,{wanted:{lv:10,k:'shooting',armed:true}}])
  // Everyone sees the server's stars whatever the page says.
  assert.equal(k.report(a,0,'seen',undefined,200),1)
  // Past the grace a page still away from it is corrected, at most once per tol.fix.
  const n=sent.length
  k.report(a,0,'seen',undefined,100+tol.grace+10)
  k.report(a,0,'seen',undefined,100+tol.grace+70)
  assert.equal(sent.length,n+1);assert.equal(k.counts.fixes,1)
  assert.equal(sent.at(-1)[1].wanted.k,'shooting')
  k.report(a,0,'seen',undefined,100+tol.grace+10+tol.fix)
  assert.equal(sent.length,n+2)
  // Within the drift: nothing.
  const lv=k.level(a,4000).lv
  k.report(a,lv-1,'seen',undefined,4000);assert.equal(sent.length,n+2)
  // A page from before (no wanted:1): no hello, nothing sent, the stars it never says are none.
  assert.equal(k.hello(old,false,0),null)
  k.seen(old,'shooting',0)
  assert.equal(k.report(old,undefined,undefined,undefined,10),undefined)
  assert.equal(sent.filter(([id,o])=>id===2&&!o.teada).length,0)
})

test('reload: a closed connection\'s level goes to the same identity\'s next one within tol.memory, held meanwhile',()=>{
  const {k,at}=rig('on')
  const a=at(1,0,0,'u1')
  k.hello(a,true,0)
  k.crime(a,{k:'arson',how:'seen'},0);k.crime(a,{k:'arson',how:'seen'},0) // 14
  k.report(a,14,'seen',undefined,0)
  k.leave(a,1000)
  const kept=14
  // Reload a minute later: the same level, not run down while away.
  const b=at(2,0,0,'u1')
  assert.deepEqual(k.hello(b,true,61000),{on:true,lv:kept,k:'arson',armed:true})
  assert.equal(k.counts.restored,1)
  // Another identity gets nothing; a reload after tol.memory gets nothing.
  assert.deepEqual(k.hello(at(3,0,0,'u2'),true,61000),{on:true,lv:0,k:'',armed:false})
  k.leave(b,61000)
  assert.equal(k.hello(at(4,0,0,'u1'),true,61000+tol.memory).lv,0)
  // A connection without a chase leaves nothing behind.
  const c=at(5,0,0,'u3');k.hello(c,true,0);k.leave(c,10)
  assert.equal(k.hello(at(6,0,0,'u3'),true,20).lv,0)
  assert.equal(tol.memory,30*60e3) // as long as the page's own resume (resume.js PLAIN)
  assert.match(read('public/resume.js'),/PLAIN=30\*60e3/)
})

test('the page tells every crime that raises its level and the arrest; others\' stars are drawn from the snapshot',()=>{
  assert.match(read('public/police-play.js'),/w\.wanted=escalate\(w\.wanted,crime,w\.crime\);w\.crime=crime;tell\(crime,'seen'\)/)
  assert.match(read('public/police-play.js'),/cover\.start\(\);if\(!server\)arrested\(\)/) // B1629: an arrest the page made
  assert.match(read('public/witness.js'),/for\(const crime of crimes\)tell\(crime,'call'\)/)
  assert.match(read('public/main.js'),/away:\(\)=>down\(\)\|\|!!G\.rescue,tell,saw:noticed,learn:report\}\)/)
  assert.match(read('public/accident.js'),/tell\(crimes\.crash,'crash'\)/)
  assert.match(read('public/breakables.js'),/tell\(crimes\.vandalism,'vandal'\)/)
  assert.match(read('public/traffic-stop.js'),/tell\(crimes\.speeding,'ticket'\)/)
  assert.match(read('public/signals-play.js'),/tell\(crimes\.redLight,'ticket'\)/)
  // Every page site that sets w.wanted higher is one of those (or the test hook and the resume).
  const sites=['police-play.js','witness.js','accident.js','breakables.js','traffic-stop.js','signals-play.js','friends.js','wounds.js','resume.js','pickups.js','wanted.js','police-sight.js']
  for(const f of readdirSync(new URL('../public/',import.meta.url)).filter(f=>f.endsWith('.js'))){
    if(/\bw\.wanted=(?!=)/.test(read('public/'+f)))assert.ok(sites.includes(f),f+' sets w.wanted: tell the server (wanted.js)')
  }
  const net=read('public/net.js')
  assert.match(net,/who:token,playerRows:1,hurt:1,wanted:1/)
  assert.match(net,/if\(m\.wanted\)\{if\(m\.wanted\.on===true\)net\.wantedOn=true;net\.onWanted\?\.\(m\.wanted\)\}/)
  assert.match(read('public/sync.js'),/Number\.isInteger\(q\.stars\)/)
  assert.match(read('public/wanted.js'),/p\.sight=w\.game&&w\.sight!=='hidden'\?'game'/)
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
  let n=0
  const open=async(x,z,{cap=1,token=null}={})=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    const send=o=>s.send(JSON.stringify(o))
    const sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    send(cap?{who:token,wanted:1}:{who:token})
    const who=(await box.next(m=>m.who)).who
    const me={s,box,id,send,sync,x,z,token:who.token||token,wanted:0}
    me.pos=(o={})=>send({pos:{room:'city',x:me.x,y:0,z:me.z,a:0,look:0,name:'P'+id,health:100,t:Date.now(),...cap?{wanted:me.wanted,sight:'seen'}:{},...o}})
    me.pos();await sync()
    return me
  }
  const ask=async(a,test)=>{a.send({crime:{test}});return (await a.box.next(m=>m.wantedTest)).wantedTest}
  const row=async(a,id)=>{await sleep(150);a.box.queue.length=0;return (await a.box.next(m=>m.players?.some(q=>q.id===id))).players.find(q=>q.id===id)}
  return {open,ask,row,get err(){return err}}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const shot=(a,b,o={})=>({trace:[a.x+.25,1.25,a.z,b.x,1.25,b.z],w:0,hit:b.id,n:1,...o})

test('over the socket (WANTED_SERVER=on): a hit raises the shooter\'s level, the page is told, everyone sees the stars, a reload keeps it',{timeout:30000},async t=>{
  const r=await server(t,{WANTED_SERVER:'on'})
  const a=await r.open(100,100),b=await r.open(100,80)
  assert.deepEqual((await a.box.next(m=>m.wanted?.on)).wanted,{on:true,lv:0,k:'',armed:false})
  // A's page reports nothing (nobody saw it on its side): the server counts the hit and tells A.
  a.send({event:shot(a,b)})
  assert.deepEqual((await a.box.next(m=>m.wanted&&!m.wanted.on)).wanted,{lv:10,k:'shooting',armed:true})
  a.wanted=10;a.pos();await a.sync()
  assert.equal((await r.row(b,a.id)).stars,1)
  // A page-reported theft on top: 17, two stars for everyone.
  a.send({crime:{k:'theft',how:'seen'}});a.wanted=17;a.pos();await a.sync()
  assert.equal((await r.row(b,a.id)).stars,2)
  const lv=await r.ask(b,{id:a.id})
  assert.ok(lv.lv>16&&lv.lv<=17&&lv.crime===crimes.theft&&lv.stars===2,JSON.stringify(lv))
  // The page claims 0 past the grace: corrected, and others still see the server's stars.
  await sleep(tol.grace+50)
  a.wanted=0;a.pos();await a.sync()
  const fix=await a.box.next(m=>m.wanted&&!m.wanted.on)
  assert.ok(fix.wanted.lv>15,JSON.stringify(fix))
  assert.equal((await r.row(b,a.id)).stars,2)
  // Reload: the same identity comes back with its level.
  a.s.close();await sleep(200)
  const again=await r.open(100,100,{token:a.token})
  const hello=(await again.box.next(m=>m.wanted?.on)).wanted
  assert.ok(hello.lv>14&&hello.k==='theft',JSON.stringify(hello))
  const n=(await r.ask(b,'counts')).counts
  assert.equal(n.mode,'on');assert.equal(n.server.shooting,1);assert.equal(n.restored,1);assert.ok(n.fixes>=1)
  assert.match(r.err,/"event":"wanted-diff".*"mode":"on"/)
})

test('over the socket: shadow (the default) logs only and shows the page\'s stars; a page from before shows none; off is as before',{timeout:30000},async t=>{
  const r=await server(t)
  const a=await r.open(300,300),b=await r.open(300,280),old=await r.open(320,300,{cap:0})
  a.send({event:shot(a,b)})
  await b.box.next(m=>m.event?.hit===b.id)
  // The page says 25 (three stars) whatever the server counted: everyone sees three.
  a.wanted=25;a.pos();await a.sync()
  assert.equal((await r.row(b,a.id)).stars,3)
  assert.equal(a.box.queue.filter(m=>m.wanted).length,0)
  await sleep(tol.grace+50);a.wanted=0;a.pos();await a.sync()
  assert.equal((await r.row(b,a.id)).stars,undefined)
  // A page from before: the server counts its hit, but nobody sees stars it never said.
  old.send({event:shot(old,b)})
  await b.box.next(m=>m.event?.hit===b.id&&m.by===old.id)
  old.pos();await old.sync()
  assert.equal((await r.row(b,old.id)).stars,undefined)
  assert.equal((await r.ask(b,{id:old.id})).stars,1)
  const n=(await r.ask(b,'counts')).counts
  assert.equal(n.mode,'shadow');assert.equal(n.server.shooting,2);assert.equal(n.told,0)
  assert.equal(a.box.queue.filter(m=>m.wanted).length+old.box.queue.filter(m=>m.wanted).length,0)
  await logged(()=>r.err,/"event":"wanted-diff".*"mode":"shadow"/) // B1832: the line may come later than 100 ms
  const off=await server(t,{WANTED_SERVER:'off'})
  const x=await off.open(300,300),y=await off.open(300,280)
  x.send({event:shot(x,y)});await y.box.next(m=>m.event?.hit===y.id)
  x.wanted=30;x.pos();await x.sync()
  assert.equal((await off.row(y,x.id)).stars,undefined)
  assert.equal((await off.ask(x,'counts')).counts,null)
})
