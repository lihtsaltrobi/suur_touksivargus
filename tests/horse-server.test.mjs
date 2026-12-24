import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {inbox,serverPort} from './helpers/inbox.mjs'
import WebSocket from '../server/ws/wrapper.mjs'
import {top} from '../public/riding-rules.js'

test('B1800: over the socket: a ridden horse is seen by the other player, its speed is bounded, a false state is refused and null frees it',{timeout:20000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const port=await serverPort(server)
  const join=async name=>{
    const s=new WebSocket('ws://127.0.0.1:'+port,{origin:'http://127.0.0.1:'+port}),q=inbox(s);t.after(()=>s.terminate())
    const hello=await q.next(m=>m.id&&m.slot!==undefined);q.id=hello.id
    q.send=m=>s.send(JSON.stringify(m));q.pos=(more={})=>q.send({pos:{room:'city',x:0,y:0,z:0,a:0,look:0,name,...more}});q.pos();return q
  }
  const a=await join('Ratsur'),b=await join('Vaataja');let seq=0
  const change=async v=>{
    const n=++seq;let rev=change.rev??0
    for(let i=0;i<4;i++){a.send({change:v,rev,seq:n});const m=await a.next(m=>m.key==='city'&&(m.seq===n||m.retry===n),4000);change.rev=m.state.rev;if(m.seq===n)return m.state.values;rev=m.state.rev}
    return null
  }
  const horse={id:'kuldar-'+a.id,x:1,z:0,a:0,at:Date.now(),by:a.id,coat:3,h:[1,0]},k='horse:'+horse.id
  assert.ok((await change({[k]:horse}))[k]);await b.next(m=>m.key==='city'&&m.state?.values?.[k]?.by===a.id,4000)
  a.pos({ride:'Horse',color:4,speed:99,x:1});const seen=await b.next(m=>m.players?.some(p=>p.id===a.id&&p.ride==='Horse'),4000),me=seen.players.find(p=>p.id===a.id)
  assert.ok(me.speed<=top&&me.speed>0,'speed '+me.speed)
  assert.equal(await change({[k]:{...horse,coat:77}}),null);assert.equal((await change({[k]:null}))[k],undefined)
})
