import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {leapGuard,leap} from '../server/leap.mjs'
import {hospitals,wake} from '../public/hospital-rules.js'
import {cityPickups} from '../public/pickup-rules.js'
import {lines,ferry,departures,toWorld,carried} from '../public/ferry-rules.js'

const city=(x,z,o={})=>({room:'city',x,y:0,z,ride:'',...o})
// Feeds snapshots every dt ms from t and returns each verdict; the guard's player follows what it accepts.
function drive(guard,g,p,list,t=0,dt=60){
  return list.map(next=>{const v=guard.step(g,p,next,t+=dt,p.venue);if(v!=='held')Object.assign(p,next);return v})
}

test('B1369: honest driving, lag bursts, doors, hospital and bus fast-forward are accepted', ()=>{
  const guard=leapGuard({landings:hospitals.map(wake),onLine:(bus,x,z)=>bus==='3:7'&&Math.abs(z)<50})
  // A sports car at its top speed for five seconds, a packet every 60 ms.
  let g={},p=city(0,0)
  assert.ok(drive(guard,g,p,Array.from({length:84},(_,i)=>city(i*3,0,{ride:'Sport'}))).every(v=>v==='ok'))
  // A car at 35 m/s whose packets stall for two seconds and then arrive in one burst.
  g={};p=city(0,0);let t=0
  for(let i=0;i<20;i++)assert.equal(guard.step(g,p,city(i*2.1,0,{ride:'Car'}),t+=60),'ok'),Object.assign(p,city(i*2.1,0,{ride:'Car'}))
  t+=2000
  for(let i=20;i<54;i++){const n=city(i*2.1,0,{ride:'Car'});assert.equal(guard.step(g,p,n,t+=1),'ok');Object.assign(p,n)}
  // Into a shop and back out at its door.
  g={};p=city(100,100)
  assert.deepEqual(drive(guard,g,p,[city(100,100),{room:'pood',x:0,y:0,z:3},{room:'pood',x:1,y:0,z:2},city(102,99)]),['ok','ok','ok','jump'])
  // The ambulance takes the fallen player to the nearest hospital.
  g={};p=city(5000,5000);const h=wake(hospitals[1])
  assert.deepEqual(drive(guard,g,p,[city(5000,5000,{dead:1}),city(h.x,h.z)]),['ok','jump'])
  // A bus rider fast-forwards to a stop of the line 3 km on.
  g={};p=city(0,0)
  assert.deepEqual(drive(guard,g,p,[city(0,0,{bus:'3:7'}),city(3000,4)]),['ok','jump'])
  // A granted jump still keeps pickups and hits back for a moment.
  assert.equal(guard.calm(g,60*2+leap.calm-1),true)
  assert.equal(guard.calm(g,60*2+leap.calm),false)
})

test('B1369: an unexplained jump is held, and only settles after the client stays there', ()=>{
  const guard=leapGuard()
  const g={},p=city(0,0)
  assert.deepEqual(drive(guard,g,p,[city(0,0),city(800,0)]),['ok','held'])
  assert.deepEqual([p.x,guard.calm(g,130)],[0,true])
  // The same jump off another line's route is not a bus ride either.
  assert.equal(guard.step(g,p,city(800,0,{bus:'9:1'}),180),'held')
  let t=180,v
  while((v=guard.step(g,p,city(800,0),t+=60))==='held');
  assert.equal(v,'jump')
  assert.ok(t-120>=leap.settle)
  assert.equal(guard.calm(g,t+1),true)
  // A foot packet cannot creep faster than walking by sending tiny steps.
  const q={},me=city(0,0)
  const steps=drive(guard,q,me,Array.from({length:200},(_,i)=>city(i*3,0)),0,10)
  assert.ok(steps.includes('held'))
})

test('B1369: on the server a jump packet neither picks up nor hits, an honest one does', {timeout:20000}, async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',LEAP:'1'}})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const join=async()=>{
    const s=new WebSocket(url),got=[];t.after(()=>s.terminate())
    s.on('message',m=>got.push(JSON.parse(m)))
    await once(s,'open')
    while(!got.some(m=>m.id))await new Promise(r=>setTimeout(r,10))
    return {s,got,id:got.find(m=>m.id).id,send:o=>s.send(JSON.stringify(o))}
  }
  const sleep=ms=>new Promise(r=>setTimeout(r,ms))
  const pos=(x,z,o={})=>({x,y:0,z,a:0,look:0,room:'city',name:'J',t:Date.now(),...o})
  const a=await join(),b=await join()
  const item=cityPickups(0,0)[0]
  b.send({pos:pos(item.x,item.z-1.3)})
  a.send({pos:pos(item.x+900,item.z)})
  await sleep(200)
  // One packet: a jump next to B and the item, with a punch, a shot and a pickup.
  a.send({pos:pos(item.x,item.z,{act:{k:'punch',t:Date.now()}}),strike:{id:b.id,k:'punch'},pickup:{take:item.id}})
  a.send({event:{hit:b.id,n:1,w:0,trace:[item.x,1,item.z,item.x,1,item.z-1.3]}})
  await sleep(300)
  assert.equal(a.got.find(m=>m.pickup?.fail)?.pickup.error,'far')
  assert.ok(!b.got.some(m=>m.strike||m.event?.hit!=null))
  assert.ok(!b.got.some(m=>m.pickup?.taken))
  // Others still see A where it was.
  assert.equal(b.got.findLast(m=>m.players)?.players.find(q=>q.id===a.id).x,item.x+900)
  // Staying put settles the jump; after the calm the same punch lands.
  const end=Date.now()+leap.settle+leap.calm+200
  while(Date.now()<end){a.send({pos:pos(item.x,item.z)});await sleep(60)}
  a.send({pos:pos(item.x,item.z,{act:{k:'punch',t:Date.now()}}),strike:{id:b.id,k:'punch'}})
  await sleep(300)
  assert.equal(b.got.filter(m=>m.strike).length,1)
})
test('B2320: who stands on a fast ferry goes with it, and nobody gets onto one from afar', ()=>{
  const q=lines.find(q=>q.id==='RH'),t0=departures(q,0,Date.UTC(2026,11,18)/1000,1)[0],at=(t,late=0)=>{const s=ferry(q,t0.k,t-late),o=toWorld(s,12,3);return city(o.x,o.z)}
  const guard=leapGuard({carried:(a,b,c,d)=>carried(a,b/1000,c,d/1000)}),g={},start=t0.time+20,p=at(start);let most=0
  assert.equal(guard.step(g,p,p,start*1000),'ok')
  // Five minutes of it, on foot, a packet every tenth of a second, a third of a second old.
  for(let t=start+.1;t<start+300;t+=.1){const n=at(t,.3);most=Math.max(most,Math.hypot(n.x-p.x,n.z-p.z)*10);assert.equal(guard.step(g,p,n,t*1000),'ok');Object.assign(p,n)}
  assert.ok(most>50,'fast enough to matter: '+most)
  const far={},shore=city(p.x+900,p.z);guard.step(far,shore,shore,(start+299)*1000);assert.equal(guard.step(far,shore,at(start+299.1),(start+299.1)*1000),'held')
})
