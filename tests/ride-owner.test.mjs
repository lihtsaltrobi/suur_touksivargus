// B1630 (doc step 11): who may write a city ride (server/rides.mjs, server/msg/world.mjs change, server/msg/rides.mjs,
// server/msg/jasper.mjs) and the page's writers it has to let through (rides.js, blows.js, weapons-play.js, tank.js,
// trucks.js, ferry.js, kapajev.js, inkasso.js, bosscar.js, varbola-court.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rideKeeper,modeOf,whoOf} from '../server/rides.mjs'
import {bossCar,parked as bossParked} from '../public/bosscar-rules.js'
import {cars as lads,parked as ladParked} from '../public/varbola-court-rules.js'
import {box,world,frame} from '../public/kapajev-rules.js'
import {flat} from '../public/tank-rules.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')

// The keeper over a plain city room, with players as server.mjs keeps them.
function rig(mode='on'){
  const on=new Set(),lines=[]
  const refusedLog={hit:(...a)=>{lines.push(a);return true}}
  const k=rideKeeper({mode,online:id=>on.has(id),refusedLog})
  const room={values:{}}
  const player=(id,uid,x=0,z=0,name='Mari')=>{const p={id,room:'city',x,z,name};if(uid)Object.defineProperty(p,'uid',{value:uid});on.add(id);return p}
  // What world.mjs change does with it: judge, then (not dropped) the state and the records.
  const write=(p,change)=>{
    const j=k.judge(p,room.values,change,0)
    if(j?.drop)return false
    const values={...room.values,...j?.change||change}
    for(const [key,v] of Object.entries(values))if(v===null)delete values[key]
    room.values=values;k.commit(j,p)
    return true
  }
  return {k,on,lines,room,player,write,v:id=>room.values['ride:'+id]}
}
const car=(id,o={})=>({id,type:'Car',x:10,z:10,a:0,wear:0,tyres:0,color:0x336699,...o})

test('modes and identities',()=>{
  assert.deepEqual([modeOf('on'),modeOf('off'),modeOf(undefined),modeOf('ON'),modeOf('')],['on','off','shadow','shadow','shadow'])
  const a={id:3,name:'Mari'};Object.defineProperty(a,'uid',{value:'u1'})
  assert.deepEqual([whoOf(a),whoOf({id:4,name:'Mari'})],['id:u1','conn:4'])
  // uid stays off the wire, so the keeper's record never reaches a page.
  assert.equal(JSON.stringify(a).includes('u1'),false)
})

test('the server sets the owner: a claim becomes the writer\'s connection, whatever the page said',()=>{
  const r=rig()
  const a=r.player(1,'ua',10,10)
  assert.ok(r.write(a,{'ride:x':car('x',{owner:999})}))
  assert.equal(r.v('x').owner,1)
  assert.deepEqual(r.k.record('x'),{keeper:'id:ua',driver:1,made:'drive',last:1})
  assert.equal(r.k.counts.fixed,1)
  // An honest claim is the same number: nothing fixed.
  const b=r.player(2,'ub',50,50)
  assert.ok(r.write(b,{'ride:y':car('y',{x:50,z:50,owner:2})}))
  assert.equal(r.k.counts.fixed,1)
  // A ride without a claim is nobody's.
  assert.ok(r.write(b,{'ride:traffic:9':car('traffic:9',{wear:3})}))
  assert.deepEqual(r.k.record('traffic:9'),{keeper:null,driver:0,made:'public',last:2})
})

test('the driver and the keeper may write anything; a stranger is refused while it is driven and after',()=>{
  const r=rig()
  const a=r.player(1,'ua',10,10),b=r.player(2,'ub',12,10)
  r.write(a,{'ride:x':car('x',{owner:1})})
  // Driven: nothing from B, not even a dent or a move.
  assert.equal(r.write(b,{'ride:x':car('x',{owner:1,x:500})}),false)
  assert.equal(r.write(b,{'ride:x':car('x',{owner:1,wear:1})}),false)
  assert.equal(r.write(b,{'ride:x':null}),false)
  assert.equal(r.write(b,{'ride:x':car('x',{owner:2})}),false) // taking it from under the driver
  assert.equal(r.v('x').owner,1)
  // A gets out somewhere else, dented: allowed, the driver is gone, A keeps it.
  assert.ok(r.write(a,{'ride:x':car('x',{x:300,z:40,wear:1.2,dirt:.4})}))
  assert.equal(r.v('x').owner,undefined)
  assert.deepEqual(r.k.record('x'),{keeper:'id:ua',driver:0,made:'drive',last:1})
  // Parked: B can't move it away, recolour it or delete it.
  b.x=300;b.z=42
  assert.equal(r.write(b,{'ride:x':car('x',{x:900,z:40,wear:1.2,dirt:.4})}),false)
  assert.equal(r.write(b,{'ride:x':car('x',{x:300,z:40,wear:1.2,dirt:.4,color:0xff0000})}),false)
  assert.equal(r.write(b,{'ride:x':car('x',{x:300,z:40,wear:0,dirt:.4})}),false) // mending is not damage
  assert.equal(r.write(b,{'ride:x':null}),false)
  // A, the keeper, may: the ferry skip moves it far, the debt collector nulls it.
  assert.ok(r.write(a,{'ride:x':car('x',{x:5000,z:40,wear:1.2,dirt:.4})}))
  assert.ok(r.write(a,{'ride:x':null}))
  assert.equal(r.v('x'),undefined);assert.equal(r.k.record('x'),null)
  assert.deepEqual(r.k.counts.refused,{driven:4,stranger:3,delete:1})
  assert.deepEqual([r.k.counts.dropped,r.k.counts.passed],[8,0])
})

test('take-over: getting into a parked car makes the taker driver and keeper; not one that moved or was mended',()=>{
  const r=rig()
  const a=r.player(1,'ua',10,10),b=r.player(2,'ub',12,10)
  r.write(a,{'ride:x':car('x',{owner:1})});r.write(a,{'ride:x':car('x',{wear:1})})
  // From afar, or moved on the way, or mended in the same write: refused.
  b.x=500;assert.equal(r.write(b,{'ride:x':car('x',{wear:1,owner:2})}),false);b.x=12
  assert.equal(r.write(b,{'ride:x':car('x',{wear:1,owner:2,x:200})}),false)
  assert.equal(r.write(b,{'ride:x':car('x',{wear:0,owner:2})}),false)
  // As it stands (a knock meanwhile may have shifted and dented it a little): B drives it, B keeps it.
  assert.ok(r.write(b,{'ride:x':car('x',{wear:1.4,owner:2,x:11})}))
  assert.equal(r.v('x').owner,2)
  assert.deepEqual(r.k.record('x'),{keeper:'id:ub',driver:2,made:'drive',last:2})
  // Now A is the stranger.
  assert.equal(r.write(a,{'ride:x':null}),false)
  // A connection drives one car: getting into another lets the first go.
  r.write(b,{'ride:y':car('y',{x:12,z:12,owner:2})})
  assert.equal(r.k.record('x').driver,0)
  assert.equal(r.k.counts.refused.takeover,3)
})

test('the driver gone (closed tab): the car is parked; the same identity on a new connection is still its keeper',()=>{
  const r=rig()
  const a=r.player(1,'ua',10,10),b=r.player(2,'ub',10,12)
  r.write(a,{'ride:x':car('x',{owner:1})})
  r.on.delete(1)
  const a2=r.player(3,'ua',10,10)
  // The page that comes back gets out of it: its keeper's write.
  assert.ok(r.write(a2,{'ride:x':car('x',{x:40})}))
  assert.equal(r.k.counts.allowed.keeper,1)
  // B may take it, as any parked car.
  b.x=40;assert.ok(r.write(b,{'ride:x':car('x',{x:40,owner:2})}))
})

test('same-name players are different owners',()=>{
  const r=rig()
  const a=r.player(1,'ua',10,10,'Mari'),b=r.player(2,'ub',10,11,'Mari')
  r.write(a,{'ride:x':car('x',{owner:1})});r.write(a,{'ride:x':car('x')})
  assert.equal(r.write(b,{'ride:x':car('x',{color:0})}),false)
  assert.equal(r.write(b,{'ride:x':null}),false)
  assert.equal(r.k.counts.refused.stranger,1)
  // Without an identity yet (no who): by connection, never by name.
  const c=r.player(4,null,10,10,'Mari'),d=r.player(5,null,10,10,'Mari')
  r.write(c,{'ride:z':car('z',{owner:4})});r.write(c,{'ride:z':car('z')})
  assert.equal(r.k.record('z').keeper,'conn:4')
  assert.equal(r.write(d,{'ride:z':null}),false)
})

test('a hit may only damage: knocks, shoves, tyres, blasts, the tank, the dozer; never mend or repaint',()=>{
  const r=rig()
  const a=r.player(1,'ua',10,10),b=r.player(2,'ub',14,10)
  r.write(a,{'ride:x':car('x',{owner:1})});r.write(a,{'ride:x':car('x',{wear:.6,crush:[.6,0,0,0],glass:1})})
  const was=()=>({...r.v('x')})
  // A shove (rides.js shove/flown): a few metres, more wear, more dents, a cracked pane.
  assert.ok(r.write(b,{'ride:x':{...was(),x:16,z:12,a:.4,wear:1.1,crush:[.6,0,.5,0],glass:1+4,lamps:3}}))
  // A shot tyre (weapons-play.js), a blast (blows.js), the dozer (trucks.js, now never below the wear before).
  assert.ok(r.write(b,{'ride:x':{...was(),tyres:2}}))
  assert.ok(r.write(b,{'ride:x':{...was(),wear:1.5,glass:2+4}}))
  assert.ok(r.write(b,{'ride:x':{...was(),x:17,wear:1.6}}))
  // The tank's flat (owner undefined over a stale one).
  assert.ok(r.write(b,{'ride:x':flat(was())}))
  assert.deepEqual([r.v('x').wear,r.v('x').tyres,r.v('x').crushed],[3,15,true])
  // Damage down, a tyre mended, a pane mended, colour, too far a knock, from too far: refused.
  for(const v of [{wear:2},{tyres:1},{glass:0},{color:0xff0000},{x:60},{dirt:1},{turbo:true}])
    assert.equal(r.write(b,{'ride:x':{...was(),...v}}),false,JSON.stringify(v))
  b.x=900;assert.equal(r.write(b,{'ride:x':{...was(),x:18}}),false);b.x=14
  // The keeper, though, may.
  assert.ok(r.write(a,{'ride:x':{...was(),color:0xff0000}}))
  assert.deepEqual([r.k.counts.allowed.knock,r.k.counts.allowed.damage,r.k.counts.refused.stranger],[2,3,8])
  // Dents start again from nothing on a car with almost no wear (crushAdd): not a mend.
  r.write(a,{'ride:y':car('y',{x:14,z:10,owner:1})});r.write(a,{'ride:y':car('y',{x:14,z:10,wear:.2,crush:[.2,0,0,0]})})
  assert.ok(r.write(b,{'ride:y':{...r.v('y'),wear:.6,crush:[0,.4,0,0]}}))
  // Repair of a wreck (rides.js, €15): anyone.
  assert.ok(r.write(b,{'ride:x':{...was(),wear:0,tyres:0,glass:undefined,lamps:undefined}}))
  assert.equal(r.k.counts.allowed.repair,1)
})

test('only server flows and the car\'s own keeper delete; Kapajev\'s box, the boss\'s and the lads\' cars go home',()=>{
  const r=rig()
  const a=r.player(1,'ua',10,10),b=r.player(2,'ub',10,10)
  // Kapajev: A drives a car into the box and leaves it; B helps take it apart (wear, tyres), and the last step nulls it.
  const at=world((box.u0+box.u1)/2+.5,box.v),into=frame.a-Math.PI/2
  r.write(a,{'ride:k':car('k',{x:at.x,z:at.z,a:into,owner:1})});r.write(a,{'ride:k':car('k',{x:at.x,z:at.z,a:into})})
  Object.assign(b,{x:at.x+3,z:at.z})
  assert.ok(r.write(b,{'ride:k':{...r.v('k'),tyres:1}}))
  assert.ok(r.write(b,{'ride:k':{...r.v('k'),wear:.3}}))
  assert.equal(r.write(b,{'ride:k':{...r.v('k'),color:1}}),false)
  b.x+=80;assert.equal(r.write(b,{'ride:k':null}),false);b.x-=80
  assert.ok(r.write(b,{'ride:k':null}))
  assert.equal(r.k.counts.allowed.kapajev,3)
  // A car nobody drove (a wreck from the traffic) is nobody's to delete.
  r.write(b,{'ride:traffic:3':car('traffic:3',{wear:3})})
  assert.equal(r.write(a,{'ride:traffic:3':null}),false)
  // Jasper's sale is the server's (server/msg/jasper.mjs).
  r.k.gone('traffic:3');assert.equal(r.k.counts.deleted,1)
  // The boss's car, driven off by A and left: anyone puts it back exactly at home, and it is nobody's again.
  r.write(a,{['ride:'+bossCar.id]:{...bossParked(),owner:1}})
  r.write(a,{['ride:'+bossCar.id]:{...bossParked(),x:900,z:900}})
  assert.equal(r.write(b,{['ride:'+bossCar.id]:{...bossParked(),x:400}}),false)
  assert.ok(r.write(b,{['ride:'+bossCar.id]:bossParked()}))
  assert.equal(r.k.record(bossCar.id).keeper,null)
  const lad=lads[0]
  r.write(a,{['ride:'+lad.id]:{...ladParked(lad),owner:1}});r.write(a,{['ride:'+lad.id]:{...ladParked(lad),x:lad.x+300,wear:2}})
  assert.ok(r.write(b,{['ride:'+lad.id]:ladParked(lad)}))
  assert.equal(r.k.counts.allowed.home,2)
})

test('one change is judged whole; other keys untouched; shadow lets it through and logs it once a minute per kind',()=>{
  const r=rig()
  const a=r.player(1,'ua',10,10),b=r.player(2,'ub',10,10)
  r.write(a,{'ride:x':car('x',{owner:1})})
  assert.equal(r.write(b,{'crate0':{x:1,y:0,z:1},'ride:x':car('x',{owner:1,x:90})}),false)
  assert.equal(r.room.values.crate0,undefined)
  assert.ok(r.write(b,{'crate0':{x:1,y:0,z:1}}))
  assert.equal(r.k.judge(b,r.room.values,{crate1:{x:1,y:0,z:1}},0),null)
  const s=rig('shadow')
  const c=s.player(1,'ua',10,10),d=s.player(2,'ub',10,10)
  s.write(c,{'ride:x':car('x',{owner:1})})
  assert.ok(s.write(d,{'ride:x':car('x',{owner:1,x:90})}))
  assert.ok(s.write(d,{'ride:x':null}))
  assert.equal(s.v('x'),undefined)
  assert.deepEqual([s.k.counts.passed,s.k.counts.dropped,s.k.counts.refused.driven],[2,0,2])
  const [level,event,fields,key]=s.lines[0]
  assert.deepEqual([level,event,key],['warn','ride-refused','ride-refused:driven'])
  assert.deepEqual(fields,{conn:2,name:'Mari',ride:'x',field:undefined,why:'driven',kind:'driven',mode:'shadow'})
})

test('the wiring: world.mjs judges before the revision moves, jasper drops the record, server.mjs reads RIDES_SERVER',()=>{
  const world=read('server/msg/world.mjs'),server=read('server.mjs')
  assert.match(world,/w\.rides\.judge\(p,state\.values,m\.change,now\)/)
  assert.match(world,/rides\?\.drop\)return void w\.send\(s,\{key:p\.room,state,retry:m\.seq\}\)/)
  assert.match(read('server/msg/jasper.mjs'),/w\.rides\?\.gone\(o\.sell\)/)
  assert.match(server,/rideMode\(process\.env\.RIDES_SERVER\)==='off'\?null:rideKeeper/)
  assert.match(server,/rides\?\.summary\(\)/)
  assert.match(server,/rooms\.clear\(\);rides\?\.clear\(\)/)
  // The dozer's push never mends a wreck (trucks.js): the damage rule would refuse it.
  assert.match(read('public/trucks.js'),/wear:Math\.max\(v\.wear\|\|0,/)
})

// Over the socket: a test server (OFFLINE, :memory:).
async function server(t,extra={}){
  const {spawn}=await import('node:child_process')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const {once}=await import('node:events')
  const env={...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',...extra}
  delete env.RIDES_SERVER;Object.assign(env,extra)
  const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env})
  let err='',out=''
  proc.stderr.on('data',d=>{err+=d})
  t.after(async()=>{if(proc.exitCode===null&&proc.signalCode===null){const gone=once(proc,'exit');proc.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(proc)
  proc.stdout.on('data',d=>{out+=d})
  let n=0
  const open=async(name='Mari',x=10,z=10)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    const send=o=>s.send(JSON.stringify(o))
    const sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    send({who:null});await box.next(m=>m.who)
    send({pos:{room:'city',x,y:0,z,a:0,look:0,name,t:Date.now()}})
    await sync()
    let seq=0,rev=0
    box.queue.length=0
    // One change from the room's revision as this page last saw it; the answer: ok (by me) or retry.
    const change=async c=>{
      const k=++seq
      send({rev,change:c,seq:k})
      const m=await box.next(m=>m.key==='city'&&m.state&&(m.retry===k||m.by===id&&m.seq===k))
      rev=m.state.rev
      return {ok:!m.retry,state:m.state.values}
    }
    const fresh=async()=>{send({rev:-1,change:{},seq:++seq});const m=await box.next(m=>m.retry===seq);rev=m.state.rev;return m.state.values}
    return {s,box,id,send,sync,change,fresh}
  }
  const counts=async a=>{a.send({rides:{test:'counts'}});return (await a.box.next(m=>m.ridesTest&&'counts' in m.ridesTest)).ridesTest.counts}
  const record=async(a,id)=>{a.send({rides:{test:{id}}});return (await a.box.next(m=>m.ridesTest?.id===id)).ridesTest}
  return {open,counts,record,get err(){return err},get out(){return out},proc}
}

test('over the socket (RIDES_SERVER=on): owner by the server, a stranger refused and corrected, a take-over allowed',{timeout:30000},async t=>{
  const r=await server(t,{RIDES_SERVER:'on'})
  const a=await r.open('Mari'),b=await r.open('Mari',12,10)
  let got=await a.change({'ride:t1':car('t1',{owner:4242})})
  assert.ok(got.ok);assert.equal(got.state['ride:t1'].owner,a.id)
  assert.deepEqual(await r.record(a,'t1'),{id:'t1',keeper:'me',driver:a.id,made:'drive'})
  assert.deepEqual(await r.record(b,'t1'),{id:'t1',keeper:'other',driver:a.id,made:'drive'})
  // B forges a move and a delete of the car A drives: refused, B gets the state back, A's car unchanged.
  await b.fresh()
  got=await b.change({'ride:t1':car('t1',{owner:a.id,x:4000})})
  assert.equal(got.ok,false);assert.equal(got.state['ride:t1'].x,10)
  got=await b.change({'ride:t1':null})
  assert.equal(got.ok,false);assert.equal(got.state['ride:t1'].owner,a.id)
  // A gets out; B takes it as it stands: allowed.
  await a.fresh();assert.ok((await a.change({'ride:t1':car('t1',{x:11})})).ok)
  await b.fresh();got=await b.change({'ride:t1':car('t1',{x:11,owner:b.id})})
  assert.ok(got.ok);assert.equal(got.state['ride:t1'].owner,b.id)
  assert.deepEqual(await r.record(b,'t1'),{id:'t1',keeper:'me',driver:b.id,made:'drive'})
  const n=await r.counts(a)
  assert.deepEqual([n.mode,n.refused.driven,n.dropped,n.passed,n.fixed,n.allowed.takeover,n.allowed.driver],['on',2,2,0,1,1,1])
})

test('over the socket: shadow (the default) logs and lets through; off is as before; the summary at shutdown',{timeout:30000},async t=>{
  const r=await server(t)
  const a=await r.open('Mari'),b=await r.open('Mari',12,10)
  await a.change({'ride:t1':car('t1',{owner:a.id})})
  await b.fresh()
  const got=await b.change({'ride:t1':car('t1',{owner:a.id,x:4000})})
  assert.ok(got.ok);assert.equal(got.state['ride:t1'].x,4000)
  const n=await r.counts(a)
  assert.deepEqual([n.mode,n.refused.driven,n.passed,n.dropped],['shadow',1,1,0])
  await a.sync()
  assert.match(r.err,/ride-refused/)
  const {once}=await import('node:events')
  const exit=once(r.proc,'exit');a.s.terminate();b.s.terminate();r.proc.kill('SIGTERM')
  if(process.platform!=='win32'){await exit;assert.match(r.out,/ride-shadow/)}
  const off=await server(t,{RIDES_SERVER:'off'})
  const c=await off.open('Mari'),d=await off.open('Mari',12,10)
  await c.change({'ride:t2':car('t2',{owner:777})})
  assert.equal((await d.fresh())['ride:t2'].owner,777) // the page's claim, as before
  assert.ok((await d.change({'ride:t2':null})).ok)
  assert.equal(await off.counts(c),null)
})
