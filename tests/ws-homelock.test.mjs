// B871 over the socket: a locked home refuses a visitor, an open one lets one in and locking puts it out; a lock pick
// at an NPC door that sets off the alarm raises the server's wanted level; a closed tab's character leaves everyone's
// world at once and the identity comes back to the same spot.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {readPlayerRow} from '../public/player-rows.js'
import {listings} from '../public/plugins/maakler/rules.js'
import {flats,game} from '../public/burglary-rules.js'

test('home doors, a break-in and a disconnect over the socket',{timeout:40000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,
    env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',WANTED_SERVER:'shadow'}})
  t.after(async()=>{if(server.exitCode===null&&server.signalCode===null){const gone=once(server,'exit');server.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(server)
  let n=0
  const open=async(token,name,tab)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    s.send(JSON.stringify({who:token,playerRows:1}))
    const who=await box.next(m=>m.who)
    if(tab){s.send(JSON.stringify({money:{hello:{tab}}}));await box.next(m=>m.money?.hello)}
    const me={s,box,id,who:who.who,resume:who.resume,name,
      send:o=>s.send(JSON.stringify(o)),
      pos:o=>s.send(JSON.stringify({pos:{room:'city',y:0,a:0,look:0,name,...o}})),
      sync:async()=>{const k=++n;s.send(JSON.stringify({ping:k}));await box.next(m=>m.pong===k)},
      door:async(o,pred=()=>true)=>{await new Promise(r=>setTimeout(r,160));s.send(JSON.stringify({door:o}));return (await box.next(m=>m.door&&pred(m.door))).door},
      row:async id=>{box.queue.length=0;const m=await box.next(m=>m.players);return m.players.map(readPlayerRow).find(q=>q.id===id)}}
    return me
  }
  const home=listings.filter(l=>l.price<=250).sort((a,b)=>a.price-b.price)[0]
  const a=await open(null,'Anu','tab-aaaaaaaa'),b=await open(null,'Berit','tab-bbbbbbbb')
  // Anu stands in the city first (her spot to come back to), then buys a home at the agency and goes in.
  a.pos({x:12.5,z:34.25});await a.sync()
  a.pos({x:0,z:3.5,room:'maakler'});await a.sync()
  a.send({estate:{buy:home.id}})
  assert.equal((await a.box.next(m=>m.estate?.bought)).estate.bought,home.id)
  const inside=await a.door({enter:home.id},d=>d.home)
  assert.equal(inside.locked,true,'a new home is locked')
  // Berit at its street door: locked, nobody gets in.
  b.pos({x:home.x+10,z:home.z});await b.sync()
  assert.equal((await b.door({visit:a.id})).error,'Uks on lukus')
  assert.equal((await b.door({lock:{id:home.id,locked:false}})).error,'Uks avaneb ainult seestpoolt')
  assert.equal((await b.door({pick:{id:home.id}})).error,'Siin pole midagi muukida')
  // Anu opens it from inside: Berit gets in, sees Anu's furniture and shares her home's tag.
  assert.deepEqual((await a.door({lock:{id:home.id,locked:false}},d=>d.locks)).locks,{[home.id]:false})
  assert.equal((await b.row(a.id)).open,true)
  const v=await b.door({visit:a.id},d=>d.visit)
  assert.equal(v.visit.id,home.id);assert.equal(v.visit.host,'Anu');assert.ok(v.visit.layout?.items)
  b.pos({x:0,z:2,room:'maakler'});await b.sync()
  assert.equal((await a.row(b.id)).home,(await a.row(a.id)).home)
  // B2068: what Anu moves Berit sees at once; Berit can move nothing.
  const mine=v.visit.layout,other={...mine,items:mine.items.slice(1),more:null}
  a.send({estate:{save:{id:home.id,layout:other}}});assert.equal((await a.box.next(m=>m.estate?.op==='save')).estate.error,undefined)
  const seen=(await b.box.next(m=>m.door?.furniture)).door.furniture
  assert.equal(seen.id,home.id);assert.deepEqual(seen.layout.items,other.items)
  b.send({estate:{save:{id:home.id,layout:mine}}});assert.ok((await b.box.next(m=>m.estate?.op==='save')).estate.error)
  // Locking puts her out at once.
  a.send({door:{lock:{id:home.id,locked:true}}})
  assert.equal((await b.box.next(m=>m.door?.out)).door.out,'locked')
  assert.equal((await a.row(b.id)).home,undefined)
  b.pos({x:home.x+10,z:home.z});await b.sync()
  assert.equal((await b.door({visit:a.id})).error,'Uks on lukus')

  // A break-in at an NPC flat: too quick a pick sets off the alarm, a burglary on the server's wanted level.
  const f=flats[0]
  b.pos({x:f.door.x+1,z:f.door.z});await b.sync()
  const started=await b.door({pick:{id:f.id}},d=>d.pick)
  assert.equal(started.pick.pins,game.pins)
  assert.deepEqual(await b.door({picked:{id:f.id,ok:true}},d=>d.alarm||d.loot||d.error),{alarm:{id:f.id}})
  b.send({crime:{test:{id:b.id}}})
  const lv=(await b.box.next(m=>m.wantedTest)).wantedTest
  assert.ok(lv.lv>0&&lv.crime==="Sissemurdmine",JSON.stringify(lv))
  assert.match((await b.door({pick:{id:f.id}})).error,/hiljuti/)

  // Anu closes her tab: her character is gone from Berit's world on the next broadcast, and comes back to her spot.
  a.s.close(1000,'leave')
  await once(a.s,'close')
  await new Promise(r=>setTimeout(r,250))
  b.box.queue.length=0
  const after=(await b.box.next(m=>m.players)).players.map(readPlayerRow)
  assert.ok(!after.some(q=>q.id===a.id),'Anu is not in the world any more')
  const a2=await open(a.who.token,'Anu')
  assert.deepEqual([a2.resume?.x,a2.resume?.z],[12.5,34.25])
})
