import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {inbox,serverPort} from './helpers/inbox.mjs'
import WebSocket from '../server/ws/wrapper.mjs'

// B1375: a room's state and events reach only those inside it (or at its door); a late comer gets the current state.
test('B1375: room changes stay in the room and a player entering later gets the current state',{timeout:45000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const port=await serverPort(server)
  const join=async name=>{
    const s=new WebSocket('ws://127.0.0.1:'+port,{origin:'http://127.0.0.1:'+port}),q=inbox(s)
    t.after(()=>s.terminate())
    const hello=await q.next(m=>m.id&&m.slot!==undefined)
    q.id=hello.id;q.rooms=hello.rooms
    q.send=m=>s.send(JSON.stringify(m))
    q.go=(room,more={})=>q.send({pos:{room,x:0,y:0,z:0,a:0,look:0,name,...more}})
    return q
  }
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const a=await join('Anu'),b=await join('Bert'),c=await join('Cid'),d=await join('Dora')
  a.go('arena');b.go('ctf');c.go('city');d.go('city',{near:'arena'})
  await a.next(m=>m.key==='arena'&&m.state);await b.next(m=>m.key==='ctf'&&m.state)
  await d.next(m=>m.key==='arena'&&m.state&&!m.by) // at the door: the state now, the changes after
  a.send({seq:1,rev:0,change:{end:7}})
  assert.equal((await a.next(m=>m.key==='arena'&&m.by===a.id)).state.values.end,7)
  assert.equal((await d.next(m=>m.key==='arena'&&m.by===a.id)).state.values.end,7)
  a.send({event:{cheer:1}})
  await wait(400)
  const heard=q=>q.queue.filter(m=>m.key==='arena'&&(m.state||m.event))
  assert.deepEqual(heard(b),[],'another room hears nothing')
  assert.deepEqual(heard(c),[],'nor does the city')
  assert.deepEqual(d.queue.filter(m=>m.event),[],'events stay inside')
  // A later comer finds the state as it is now, and a welcome names no room but the city.
  const e=await join('Eve')
  assert.deepEqual(Object.keys(e.rooms),['city'])
  e.go('arena')
  const now=await e.next(m=>m.key==='arena'&&m.state)
  assert.deepEqual(now.state,{rev:1,values:{end:7}})
  // Leaving the room ends its news; the city's own state comes along on the way out.
  b.go('city');await b.next(m=>m.key==='city'&&m.state)
  a.send({seq:2,rev:1,change:{end:8}})
  await e.next(m=>m.key==='arena'&&m.state?.values.end===8)
  await wait(300)
  assert.deepEqual(heard(b),[])
})
