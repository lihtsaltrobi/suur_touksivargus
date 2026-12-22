import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {broadcast} from '../server/send.mjs'
import {readPlayerRow} from '../public/player-rows.js'

test('B1427 repeated fields travel once per row without names or private data',()=>{
  const players=Array.from({length:24},(_,id)=>({
    id,room:'city',x:13.3456789012+id,y:0,z:-193.123456789,a:1.23456789012345,
    look:1,name:'Tõuks'+id,ride:'',health:100,swimming:false,wear:0,tyres:0,dirt:0,
    weapon:0,aim:false,climb:false,cab:false,patrol:false,fall:0,carry:false,moving:true,
    t:1765432198765,rep:12,profile:{model:1,skin:0,hair:2,gear:0,hairColor:3,fit:[0,0,0,1,0,6],bag:2,jewel:0},
    future:null,missing:undefined
  }))
  Object.defineProperties(players[0],{uid:{value:'private'},active:{value:123}})
  const sent=[],peer={readyState:1,bufferedAmount:0,playerRows:true,send:s=>sent.push(s)}
  let encodes=0
  const state={players,time:100,stamp:{toJSON(){return ++encodes}}}
  broadcast([peer,peer,{...peer,playerRows:false}],state)
  assert.equal(encodes,2)
  assert.equal(sent[0],sent[1])
  assert.ok(Buffer.byteLength(sent[0])<.7*Buffer.byteLength(sent[2]))
  assert.deepEqual(JSON.parse(sent[0]).players.map(readPlayerRow),JSON.parse(sent[2]).players)
})

test('B1427 mixed clients see the same full snapshot through room changes, departure and rejoin',{timeout:50000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{
    ...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'
  }})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+await serverPort(server)
  async function join(playerRows){
    const s=new WebSocket(url),box=inbox(s)
    t.after(()=>s.terminate())
    const {id}=await box.next(m=>m.id)
    const send=o=>s.send(JSON.stringify(o))
    send({who:null,playerRows})
    await box.next(m=>m.who)
    return {s,id,send,...box}
  }
  const old=await join(),a=await join(1)
  const pos={x:22.3,y:0,z:13,a:.4,look:1,room:'city',t:Date.now(),moving:true,profile:{hair:1}}
  old.send({pos})
  async function check(peer,room,x){
    const m=await peer.next(m=>m.players?.some(r=>Array.isArray(r)&&readPlayerRow(r).x===x))
    const legacy=await old.next(o=>o.players&&o.time===m.time)
    const players=m.players.map(readPlayerRow)
    assert.deepEqual(players,legacy.players)
    assert.equal(players.find(p=>p.id===old.id).room,room)
    assert.equal(players.find(p=>p.id===old.id).t,pos.t)
    assert.ok(players.every(p=>!('uid' in p||'active' in p)))
    return players
  }
  const initial=await check(a,'city',22.3)
  assert.equal(initial.find(p=>p.id===a.id).x,0)
  old.send({pos:{...pos,room:'arena',x:40}})
  await check(a,'arena',40)
  a.s.close()
  await old.next(m=>m.players?.length===1&&m.players[0].x===40)
  const b=await join(1)
  assert.notEqual(a.id,b.id)
  assert.ok(!(await check(b,'arena',40)).some(p=>p.id===a.id))
  old.send({pos:{...pos,x:45}})
  await check(b,'city',45)
})
