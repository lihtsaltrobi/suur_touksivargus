import {logged} from './helpers/inbox.mjs' // B1832
// B1626 (doc step 7): shots and granted jumps looked at by the server in shadow mode (server/shot-check.mjs,
// server/leap.mjs, server/msg/hits.mjs): counted and logged, never refused.
import test from 'node:test'
import assert from 'node:assert/strict'
import {tol,modeOf,rateStep,speedOf,hitTol,fromTol,nearest,headFits,shotChecker} from '../server/shot-check.mjs'
import {leapGuard,leap,topSpeed} from '../server/leap.mjs'
import {weapons} from '../public/weapons.js'
import {startKit,GUNS} from '../public/gear-rules.js'
import {tower} from '../public/flag-rules.js'
import {neck,crown} from '../public/feed.js'

const kit=startKit()
const spy=()=>{const calls=[];return {calls,hit:(...a)=>{calls.push(a);return true}}}
// A seeded random, so a failure repeats.
const rng=(s=1)=>()=>(s=(s*16807)%2147483647)/2147483647
// Receive times of shots fired every gap s (plus a frame's rounding), each held up 0..lag ms; one socket keeps order.
function arrivals(n,gap,lag,rand,start=1000){
  const out=[];let fired=start,last=0
  for(let i=0;i<n;i++){fired+=gap*1000+rand()*16;last=Math.max(last,fired+rand()*lag);out.push(last)}
  return out
}

test('fire rate: honest fire with jitter and a one-second stall passes, faster fire is caught within a second',()=>{
  const rand=rng(7)
  for(let w=0;w<GUNS;w++){
    const r={},flags=arrivals(300,weapons[w].delay,300,rand).filter(t=>rateStep(r,w,t).over)
    assert.equal(flags.length,0,weapons[w].name+' steady fire with 0–300 ms jitter')
  }
  // The automat held down while the socket stalls for a second: its ten shots then arrive together.
  let r={},t=0
  for(let i=0;i<20;i++)assert.equal(rateStep(r,1,t+=100).over,false)
  t+=tol.stall*1000
  for(let i=0;i<10;i++)assert.equal(rateStep(r,1,t).over,false,'stalled shot '+i)
  for(let i=0;i<20;i++)assert.equal(rateStep(r,1,t+=100).over,false)
  // Switching guns: the sniper's long gap, then the pistol's short one (the page keeps one last-shot time for both).
  r={};t=0
  for(const [w,gap] of [[3,0],[0,200],[0,200],[3,1500],[0,200],[2,900],[2,900]])assert.equal(rateStep(r,w,t+=gap).over,false)
  // Twenty shots a second, sent by hand.
  for(const [w,within] of [[0,9],[1,25],[2,3],[3,2]]){
    r={};t=0
    const first=Array.from({length:40},()=>rateStep(r,w,t+=50).over).indexOf(true)
    assert.ok(first>=0&&first<within,weapons[w].name+' at 20/s flagged by shot '+within+' (was '+first+')')
  }
  // After a flag the bucket starts empty, so steady over-rate fire keeps being flagged, and an honest pace recovers.
  r={};t=0
  const v=Array.from({length:30},()=>rateStep(r,0,t+=50).over)
  assert.ok(v.slice(10).every(Boolean))
  assert.equal(rateStep(r,0,t+=200).over,false)
})

test('direction: the hit shot must end near the target\'s server spot; wider for fast targets and so wider as an angle up close',()=>{
  const me={x:0,y:0,z:0},foot={x:0,y:0,z:-20}
  const shot=(X,Z,Y=1.25)=>[0.25,1.25,0,X,Y,Z]
  assert.equal(nearest([shot(0,-20)],foot).miss,0)
  // The target ran sideways while the shot was on its way: five metres off is fine.
  assert.ok(nearest([shot(5,-20)],foot).miss<=hitTol(foot))
  // A shot backwards, or at a right angle at range, cannot be a hit on it.
  let n=nearest([shot(0,20)],foot)
  assert.ok(n.miss>hitTol(foot));assert.ok(n.deg>=179)
  assert.ok(nearest([shot(20,0)],foot).miss>hitTol(foot))
  // Up close the same metres are a wide angle: a target 3 m off to the side is not flagged.
  const near={x:3,y:0,z:0}
  n=nearest([[0,1.25,0,0,1.25,-1]],near)
  assert.ok(n.miss<=hitTol(near)&&n.deg>=70)
  // A driver's own speed widens it, never past its ride's top speed; a pilot is taken at the top speed.
  assert.equal(speedOf({}),tol.hit.foot)
  assert.equal(speedOf({ride:'Car',speed:30}),Math.min(topSpeed({ride:'Car'}),37.5))
  assert.equal(speedOf({ride:'Car',speed:2}),tol.hit.foot)
  assert.ok(speedOf({ride:'Car',speed:1e6})<=topSpeed({ride:'Car'}))
  assert.equal(speedOf({heli:{}}),topSpeed({heli:{}}))
  // Of a shotgun's pellets the one ending nearest the target counts.
  assert.equal(nearest([shot(0,20),shot(9,-9),shot(.5,-20)],foot).miss,.5)
  // The shot's start: near the shooter, more room for a fast one.
  assert.equal(fromTol(me),tol.from.base+topSpeed(me)*tol.from.lag)
  assert.ok(fromTol({heli:{}})>fromTol(me))
  // A head hit ends near head height on the target, give or take a jump.
  assert.ok(headFits(shot(0,-20,1.72),foot)&&headFits(shot(0,-20,neck),{y:.9}))
  assert.equal(headFits(shot(0,-20,crown+tol.head+.1),foot),false)
  assert.equal(headFits(shot(0,-20,-5),foot),false)
})

// One checker and one connection, as server/msg/hits.mjs drives it.
function rig(gear){
  const log=spy(),k=shotChecker({diffLog:log})
  const c={gear},p={id:7,name:'Mari',x:0,y:0,z:0},q={id:8,x:0,y:0,z:-20}
  let t=0
  const fire=(o={},gap=1000)=>k.shot(c,p,{trace:[.25,1.25,0,0,1.25,-20],w:0,hit:q.id,n:1,...o},o.hit===null?null:q,t+=gap,false)
  return {k,c,p,q,log,fire,at:()=>t}
}

test('gun and rounds against the gear record: shots past the rounds, a gun not held, rounds that never go down',()=>{
  // No record yet (a page that has not reported, GEAR_SERVER=off): nothing to hold the shot against.
  let r=rig(undefined)
  assert.deepEqual(r.fire(),[]);assert.equal(r.k.counts.skips.nogear,1)
  // The identity's kept record at who stands until the first report.
  r=rig({base:{...kit,ammo:2},most:null})
  assert.deepEqual([r.fire(),r.fire(),r.fire()],[[],[],['ammo']])
  r=rig({base:null,most:{...kit,owned:[0,1],rounds:[0,5,0,0]}})
  assert.deepEqual(r.fire({w:1}),[])
  assert.deepEqual(r.fire({w:2}),['gun'])
  assert.deepEqual(r.fire({w:3}),['gun'])
  // Pikk Hermann's own rifle is the Snaiper with its own rounds, held or not.
  r.p.x=tower.x;r.p.z=tower.z
  assert.deepEqual(r.fire({w:3,trace:[tower.x,46,tower.z,tower.x,1,tower.z-20],hit:null}),[]);assert.equal(r.k.counts.skips.tower,1)
  // Reports: rounds down by the shots seen is honest; the same rounds after firing are not; the count restarts each report.
  r=rig({base:null,most:{...kit}})
  for(let i=0;i<10;i++)r.fire()
  assert.deepEqual(r.k.report(r.c,r.p,{...kit,ammo:80}),[])
  r.c.gear.most={...kit,ammo:80} // what server/gear.mjs report keeps next
  for(let i=0;i<5;i++)r.fire()
  assert.deepEqual(r.k.report(r.c,r.p,{...kit,ammo:80}),['kept'])
  assert.deepEqual(r.k.report(r.c,r.p,{...kit,ammo:80}),[]) // nothing fired since
  assert.deepEqual(r.k.report(r.c,r.p,{owned:'x'}),[]) // out of shape: server/gear.mjs counts it as bad
  // A pack or purchase the server handed over raises the record; the shots before it still count against it.
  r.c.gear.most={...kit,ammo:3}
  for(let i=0;i<3;i++)assert.deepEqual(r.fire(),[])
  r.c.gear.most={...kit,ammo:3+15}
  assert.deepEqual(r.fire(),[])
  assert.deepEqual(r.k.report(r.c,r.p,{...kit,ammo:14}),[])
  const kinds=r.log.calls.map(([,event,f])=>event+':'+f.kind)
  assert.deepEqual(kinds,['shot-check:kept'])
  assert.deepEqual(r.log.calls[0][2],{conn:7,name:'Mari',kind:'kept',w:0,claim:80,left:75,spent:5,mode:'shadow'})
})

test('hits: backwards, a shot started far away, a far head, a pellet hit with no shot, and a held jump skipping the spot checks',()=>{
  const r=rig({base:null,most:{...kit,owned:[0,2],rounds:[0,0,12,0]}})
  assert.deepEqual(r.fire(),[])
  assert.deepEqual(r.fire({trace:[.25,1.25,0,0,1.25,20]}),['dir'])
  assert.deepEqual(r.fire({trace:[60,1.25,0,0,1.25,-20]}),['from'])
  assert.deepEqual(r.fire({head:true,trace:[.25,1.25,0,0,8,-20]}),['head'])
  assert.deepEqual(r.fire({head:true,trace:[.25,1.25,0,0,1.72,-20]}),[])
  // A second player hit by the same shotgun shot: no traces of its own, judged by the shot's pellets.
  const other={id:9,x:4,y:0,z:-15}
  assert.deepEqual(r.fire({w:2,traces:[[.25,1.25,0,4,1.25,-15]]},1000),[])
  assert.deepEqual(r.k.shot(r.c,r.p,{hit:9,n:1,w:2},other,r.at()+50,false),[])
  assert.deepEqual(r.k.shot(r.c,r.p,{hit:9,n:1,w:2},{...other,x:-30},r.at()+60,false),['dir'])
  assert.deepEqual(r.k.shot(r.c,r.p,{hit:9,n:1,w:2},other,r.at()+tol.rest+1,false),['noshot'])
  // While the shooter's jump is held (or just granted) the server's spot is not the page's: no from or dir.
  assert.deepEqual(r.k.shot(r.c,r.p,{trace:[60,1.25,0,0,1.25,20],w:0,hit:8},r.q,r.at()+5000,true),[])
  assert.equal(r.k.counts.skips.calm,1)
  // Not a gun shot, or out of shape: not looked at.
  assert.deepEqual(r.k.shot(r.c,r.p,{grenade:[0,0,0,1,1,1]},null,r.at()+6000,false),[])
  assert.deepEqual(r.k.shot(r.c,r.p,{trace:[0,0,0,1,1,1],w:9},null,r.at()+7000,false),[]);assert.equal(r.k.counts.skips.bad,1)
  const c=r.k.counts
  assert.deepEqual([c.shots,c.hits,c.flagged,c.kinds],[7,10,5,{dir:2,from:1,head:1,noshot:1}])
  // One log line a minute per kind (the throttle), each with what was off.
  const dir=r.log.calls.find(([,,f])=>f.kind==='dir')
  assert.deepEqual([dir[0],dir[1],dir[3]],['warn','shot-check','shot-check:dir'])
  assert.deepEqual(Object.keys(dir[2]),['conn','name','kind','w','miss','tol','deg','mode'])
  assert.equal(modeOf('off'),'off');assert.equal(modeOf(undefined),'shadow');assert.equal(modeOf('enforce'),'shadow') // not built yet
})

test('leaps: each grant counted by its reason; the lines say why, how far, and how long an unexplained one was held',()=>{
  const city=(x,z,o={})=>({room:'city',x,y:0,z,ride:'',...o})
  const log=spy(),guard=leapGuard({landings:[{x:5000,z:5000}],onLine:b=>b==='3:7',log})
  const run=(g,p,list,gd=guard,t=0)=>list.map(next=>{const v=gd.step(g,p,next,t+=60,p.venue);if(v!=='held')Object.assign(p,next);return v})
  const me=(x,z)=>({id:3,name:'Jaan',...city(x,z)})
  assert.deepEqual(run({},me(0,0),[city(0,0),city(5000,5001)]),['ok','jump']) // a landing
  assert.deepEqual(run({},me(0,0),[city(0,0,{bus:'3:7'}),city(3000,0)]),['ok','jump']) // off a bus on its line
  const g={home:{x:900,z:0,until:1e9}}
  assert.deepEqual(run(g,me(0,0),[city(0,0),city(900,0)]),['ok','jump']) // the who reply's spot
  assert.deepEqual(run({},me(100,100),[city(100,100),{room:'pood',x:0,y:0,z:0},city(101,100)]),['ok','ok','jump']) // a door
  // Unexplained: held, then settled after leap.settle.
  const p=me(0,0),u={}
  const v=run(u,p,[city(0,0),...Array.from({length:Math.ceil(leap.settle/60)+2},()=>city(800,0))])
  assert.deepEqual([v.filter(x=>x==='held').length,v.filter(x=>x==='jump').length],[Math.ceil(leap.settle/60),1])
  assert.deepEqual(guard.counts,{free:0,door:1,landing:1,home:1,line:1,lift:0,mission:0,haul:0,settle:1,held:1})
  const lines=log.calls.map(([level,event,f,key])=>[level,event,f.why,key])
  assert.deepEqual(lines,[['info','leap','landing','leap:landing'],['info','leap','line','leap:line'],['info','leap','home','leap:home'],
    ['info','leap','door','leap:door'],['warn','leap-settle',undefined,'leap-settle:3']])
  const settle=log.calls.at(-1)[2]
  assert.deepEqual([settle.conn,settle.name,settle.d,settle.mode],[3,'Jaan',800,'shadow'])
  assert.ok(settle.held>=leap.settle&&settle.held<leap.settle+120)
  assert.equal(log.calls[0][2].d,Math.round(Math.hypot(5000,5001)))
  // A debug or test server grants every jump: counted, no lines. Without a log (SHOT_CHECK=off) only the counters.
  const quiet=leapGuard({free:true,log})
  assert.equal(run({},me(0,0),[city(0,0),city(9000,0)],quiet).at(-1),'jump')
  assert.equal(quiet.counts.free,1);assert.equal(log.calls.length,5)
  const none=leapGuard({landings:[{x:5000,z:5000}]})
  assert.equal(run({},me(0,0),[city(0,0),city(5000,5001)],none).at(-1),'jump')
  assert.equal(none.counts.landing,1);assert.equal(log.calls.length,5)
})

// Over the socket: a test server (OFFLINE, :memory:, real leap guard with LEAP=1).
async function server(t,extra={}){
  const {spawn}=await import('node:child_process')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const {once}=await import('node:events')
  const env={...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',LEAP:'1',...extra}
  const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env})
  let err=''
  proc.stderr.on('data',d=>{err+=d})
  t.after(async()=>{if(proc.exitCode===null&&proc.signalCode===null){const gone=once(proc,'exit');proc.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(proc)
  let n=0
  const open=async(x,z)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    const send=o=>s.send(JSON.stringify(o))
    const sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    send({who:null});await box.next(m=>m.who)
    const pos=(x,z)=>send({pos:{room:'city',x,y:0,z,a:0,look:0,name:'P'+id,t:Date.now()}})
    pos(x,z);await sync()
    return {s,box,id,send,sync,pos,x,z}
  }
  const counts=async a=>{a.send({shots:{test:'counts'}});return (await a.box.next(m=>m.shots)).shots}
  return {open,counts,get err(){return err}}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const at=(a,b,o={})=>({trace:[a.x+.25,1.25,a.z,b.x,1.25,b.z],w:0,hit:b.id,n:1,...o})

test('over the socket: honest shooting is never flagged; rapid fire, a gun not held, backwards and past the rounds are flagged but still land',{timeout:30000},async t=>{
  const r=await server(t)
  const a=await r.open(100,100),b=await r.open(100,80)
  const got=()=>b.box.queue.filter(m=>m.event?.hit===b.id&&m.by===a.id).length
  a.send({gear:{have:startKit()}})
  // Honest: one pistol shot every 250 ms, each at B where the server has it.
  for(let i=0;i<6;i++){a.send({event:at(a,b)});await sleep(250)}
  a.send({gear:{have:{...startKit(),ammo:84}}}) // the page's next report: six rounds fewer
  await a.sync()
  let n=await r.counts(a)
  assert.deepEqual([n.counts.shots,n.counts.hits,n.counts.flagged,n.counts.kinds],[6,6,0,{}])
  // Twenty at once, the Snaiper never bought, a shot backwards that claims B, a pellet hit with no shot.
  for(let i=0;i<20;i++)a.send({event:at(a,b)})
  a.send({event:at(a,b,{w:3})})
  a.send({event:{...at(a,b),trace:[a.x,1.25,a.z,a.x,1.25,a.z+20]}})
  await sleep(tol.rest+100)
  a.send({event:{hit:b.id,n:1,w:0}})
  await a.sync();await b.sync()
  n=await r.counts(a)
  for(const k of ['rate','gun','dir','noshot'])assert.ok(n.counts.kinds[k]>=1,k+' '+JSON.stringify(n.counts.kinds))
  assert.equal(got(),6+20+1+1+1) // shadow mode: every one of them reached B as before
  // Rounds: the report said 84; 21 pistol rounds were fired since. A report still at 84 kept rounds it spent.
  a.send({gear:{have:{...startKit(),ammo:84}}})
  await a.sync()
  n=await r.counts(a)
  assert.equal(n.counts.kinds.kept,1)
  a.send({gear:{have:{...startKit(),ammo:1}}})
  await sleep(1100) // the rate bucket refills
  a.send({event:at(a,b)});await sleep(250);a.send({event:at(a,b)})
  await a.sync()
  n=await r.counts(a)
  assert.equal(n.counts.kinds.ammo,1)
  await logged(()=>r.err,/"event":"shot-check".*"kind":"rate"/) // B1832: the line may come later than 100 ms
  await logged(()=>r.err,/"event":"shot-check".*"kind":"dir".*"deg":180/) // B1832: the line may come later than 100 ms
})

test('over the socket: an unexplained jump that settles is logged with its distance; SHOT_CHECK=off checks and logs nothing',{timeout:30000},async t=>{
  const r=await server(t)
  const a=await r.open(0,0)
  const end=Date.now()+leap.settle+300
  while(Date.now()<end){a.pos(800,0);await sleep(60)}
  await a.sync()
  let n=await r.counts(a)
  assert.equal(n.leaps.settle,1)
  await logged(()=>r.err,/"event":"leap-settle".*"d":800/) // B1832: the line may come later than 100 ms
  // The kill switch: no counters, no lines; the shots still go through and jumps are still guarded.
  const off=await server(t,{SHOT_CHECK:'off'})
  const x=await off.open(100,100),y=await off.open(100,80)
  for(let i=0;i<20;i++)x.send({event:at(x,y,{w:3})})
  const until=Date.now()+leap.settle+300
  while(Date.now()<until){x.pos(900,100);await sleep(60)}
  await x.sync();await y.sync()
  n=await off.counts(x)
  assert.equal(n.counts,null);assert.equal(n.leaps.settle,1)
  assert.equal(y.box.queue.filter(m=>m.event?.hit===y.id).length,20)
  await sleep(100)
  assert.doesNotMatch(off.err,/shot-check|leap-settle/)
})

test('a fault inside a check is counted and logged, never thrown into the packet',()=>{
  const log=spy(),k=shotChecker({diffLog:log})
  assert.deepEqual(k.guard(()=>{throw Error('boom')}),[])
  assert.equal(k.counts.errors,1)
  assert.deepEqual(log.calls[0].slice(0,2),['error','shot-check-error'])
  // A connection without a record and a shot whose fields are all wrong types does not throw either.
  assert.deepEqual(k.shot({},{id:1},{trace:'x',hit:{},w:'0',traces:7},{x:0,y:0,z:0},1,false),[])
})
