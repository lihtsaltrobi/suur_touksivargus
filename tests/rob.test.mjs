import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {rob,loot,robbable,robberyLedger,pocket} from '../public/rob-rules.js'

const at=(id,x,o={})=>({id,name:'P'+id,room:'city',x,y:0,z:0,health:100,...o})

test('B870: a robbery takes 20% of the cash in whole euros, nothing under €5', ()=>{
  assert.equal(loot(100),20)
  assert.equal(loot(99.9),19)
  assert.equal(loot(14),2)
  assert.equal(loot(5),1)
  assert.equal(loot(4.99),0)
  assert.equal(loot(0),0)
  assert.equal(loot(-50),0)
  assert.equal(loot('x'),0)
  assert.equal(loot(NaN),0)
})

test('B870: calm players, riders and far players cannot be robbed; the robber must be on foot', ()=>{
  assert.equal(robbable(at(1,0),at(2,2),0),'ok')
  assert.equal(robbable(at(1,0),at(2,rob.range+rob.slack+.01),0),'far')
  assert.equal(robbable(at(1,0),at(2,1,{y:2}),0),'far')
  assert.equal(robbable(at(1,0),at(2,1,{chill:true}),0),'calm')
  assert.equal(robbable(at(1,0,{chill:true}),at(2,1),0),'self-calm')
  assert.equal(robbable(at(1,0,{ride:'Car'}),at(2,1),0),'on-foot')
  assert.equal(robbable(at(1,0,{bus:'5:3'}),at(2,1),0),'on-foot')
  assert.equal(robbable(at(1,0),at(2,1,{seat:{with:3,at:1}}),0),'inside')
  assert.equal(robbable(at(1,0),at(2,1,{dead:5}),0),'down')
  assert.equal(robbable(at(1,0,{ko:1000}),at(2,1),2000),'down')
  assert.equal(robbable(at(1,0),at(1,1),0),'invalid')
  assert.equal(robbable(at(1,0),at(2,1,{room:'arena'}),0),'invalid')
  assert.equal(robbable(at(1,0),undefined,0),'invalid')
  // A knocked-out or protected victim is fair game; only calm mode protects.
  assert.equal(robbable(at(1,0),at(2,1,{ko:1000,safe:9e9}),2000),'ok')
})

test('B870: one robbery per victim per 10 minutes, by anyone, and every transfer settles once', ()=>{
  const book=robberyLedger(),v=at(2,1)
  const first=book.start(at(1,0),v,1000)
  assert.ok(first.ask?.id)
  assert.deepEqual(book.start(at(3,0),v,2000),{error:'rest',left:rob.every-1000})
  // The rest follows the name across a reconnect.
  assert.equal(book.start(at(3,0),at(7,1,{name:'p2'}),2000).error,'rest')
  assert.equal(book.answer(3,first.ask.id,20),undefined) // not the victim
  assert.equal(book.answer(2,first.ask.id,-1),undefined)
  assert.equal(book.answer(2,first.ask.id,1.5),undefined)
  assert.deepEqual(book.answer(2,first.ask.id,20),{id:first.ask.id,by:1,on:2,n:20})
  assert.equal(book.answer(2,first.ask.id,20),undefined) // a resent answer pays nothing more
  assert.ok(book.start(at(1,0),v,1000+rob.every).ask)
  // An empty pocket costs nothing, so the victim can be tried again at once.
  const w=at(5,1),empty=book.start(at(1,0),w,0)
  assert.equal(book.answer(5,empty.ask.id,0).n,0)
  assert.ok(book.start(at(1,0),w,1).ask)
  // Calm is checked before the rest.
  assert.equal(book.start(at(1,0),at(6,1,{chill:true}),0).error,'calm')
})

test('B870: an unanswered transfer is asked again, then dropped', ()=>{
  const book=robberyLedger(),r=book.start(at(1,0),at(2,1),0)
  assert.deepEqual(book.due(rob.wait-1),[])
  assert.equal(book.due(rob.wait)[0].ask.id,r.ask.id)
  assert.equal(book.due(rob.wait*2).length,1)
  assert.equal(book.due(rob.wait*3).length,0)
  assert.equal(book.pending,0)
})

test('B870: the victim hands over once per id, never below zero', ()=>{
  const give=pocket(),stats={money:100}
  assert.deepEqual(give('a',stats),{n:20,again:false})
  assert.deepEqual(give('a',stats),{n:20,again:true})
  assert.equal(stats.money,80)
  assert.deepEqual(give('b',stats),{n:16,again:false})
  const poor={money:4}
  assert.deepEqual(give('c',poor),{n:0,again:false})
  assert.equal(poor.money,4)
})

test('B870: the server moves the money once, and refuses a second robbery', {timeout:15000}, async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const join=async()=>{
    const s=new WebSocket(url),got=[];t.after(()=>s.terminate())
    s.on('message',m=>got.push(JSON.parse(m)))
    await once(s,'open')
    while(!got.some(m=>m.id))await new Promise(r=>setTimeout(r,10))
    return {s,got,id:got.find(m=>m.id).id,send:o=>s.send(JSON.stringify(o))}
  }
  const wait=async(who,check)=>{
    for(let i=0;i<300;i++){const m=who.got.find(check);if(m)return m;await new Promise(r=>setTimeout(r,10))}
    assert.fail('no message')
  }
  const a=await join(),b=await join()
  a.send({pos:{x:10,y:0,z:30,a:0,look:0,room:'city',name:'Rob'}})
  b.send({pos:{x:11,y:0,z:30,a:0,look:0,room:'city',name:'Vic'}})
  await wait(a,m=>m.players?.some(q=>q.id===b.id&&q.x===11))
  a.send({rob:{on:b.id}})
  const ask=(await wait(b,m=>m.rob?.ask)).rob.ask
  assert.equal(ask.by,a.id)
  // The answer arrives twice (a resend); only one settlement goes out.
  b.send({rob:{id:ask.id,n:20}});b.send({rob:{id:ask.id,n:20}})
  const done=(await wait(a,m=>m.rob?.done)).rob.done
  assert.deepEqual([done.by,done.on,done.n],[a.id,b.id,20])
  await new Promise(r=>setTimeout(r,200))
  assert.equal(a.got.filter(m=>m.rob?.done).length,1)
  await new Promise(r=>setTimeout(r,400))
  a.send({rob:{on:b.id}})
  assert.equal((await wait(a,m=>m.rob?.error)).rob.error,'rest')
})
