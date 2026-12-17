// B989: the socket dispatcher in server.mjs runs one packet's fields in a fixed order through
// the handlers in server/msg, with the old early stops, limits and cleanup.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {venues} from '../server/geo.mjs'

test('one packet runs its fields in the old order, with early stops, limits and cleanup',{timeout:20000},async t=>{
  const server=spawn(process.execPath,['--import','./tests/fixtures/queued-close.mjs','server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const join=async()=>{
    const s=new WebSocket(url),got=[]
    t.after(()=>s.terminate())
    s.on('message',d=>got.push(JSON.parse(d)))
    await once(s,'open')
    while(!got.length)await new Promise(r=>setTimeout(r,10))
    return {s,got,id:got[0].id,send:o=>s.send(JSON.stringify(o))}
  }
  const wait=async check=>{for(let i=0;i<200;i++){const r=check();if(r)return r;await new Promise(r=>setTimeout(r,10))}assert.fail('timed out')}
  const pos=(name,extra={})=>({room:'city',x:10,y:0,z:30,a:0,look:1,name,...extra})
  // Settle: the reply to ping n marks that everything sent before it was handled.
  const settle=async(c,n)=>{c.send({ping:n});await wait(()=>c.got.some(o=>o.pong===n))}
  const a=await join(),b=await join()

  // Chat arrives first in the JSON but runs after ping and pos: the pong comes first and the
  // chat is signed with the name this same packet's snapshot set.
  a.send({chat:'tere',pos:pos('Ann'),ping:1})
  const line=await wait(()=>b.got.find(o=>o.chat))
  assert.equal(line.chat.name,'Ann')
  const pong=a.got.findIndex(o=>o.pong===1),said=a.got.findIndex(o=>o.chat)
  assert.ok(pong>=0&&pong<said)

  // A bad snapshot ends the packet after the ping; the phone ends it before the chat.
  a.send({pos:{...pos('Ann'),x:'far'},ping:2,chat:'ei'})
  a.send({phone:{},chat:'ei',ping:3})
  await settle(a,3);await settle(b,4)
  assert.ok(a.got.some(o=>o.pong===2))
  assert.equal(b.got.filter(o=>o.chat).length,1)

  // A visit shares movement only: the chat after the venue stop is not even sent back to the sender, the pong still does.
  const venue=venues.keys().next().value
  a.send({pos:pos('Ann',{room:venue}),ping:5,chat:'ei'})
  await settle(a,5)
  assert.equal(a.got.filter(o=>o.chat).length,1)
  a.send({pos:pos('Ann'),chat:'jah'})
  await wait(()=>b.got.filter(o=>o.chat).length===2)

  // Size limit: a packet over 16 KiB closes the socket.
  const big=await join()
  big.send({chat:'x'.repeat(20000)})
  const [sizeCode]=await once(big.s,'close')
  assert.equal(sizeCode,1009)
  // Rate limit: a burst well over the 100 credits closes it with 1008.
  const fast=await join()
  for(let i=0;i<150;i++)fast.send({ping:i})
  const [rateCode]=await once(fast.s,'close')
  assert.equal(rateCode,1008)

  // A player who drops right after a packet with several fields leaves the shared list, and
  // the server keeps serving the others.
  const gone=await join()
  await wait(()=>b.got.findLast(o=>o.players)?.players.some(q=>q.id===gone.id))
  gone.send({pos:pos('Mia'),chat:'tšau',ping:9})
  gone.s.terminate()
  await wait(()=>{const l=b.got.findLast(o=>o.players);return l&&!l.players.some(q=>q.id===gone.id||q.id===big.id||q.id===fast.id)})
  await settle(b,10)
})
