import test from 'node:test'
import assert from 'node:assert/strict'
import {send,broadcast} from '../server/send.mjs'

const socket=(readyState=1,bufferedAmount=0)=>({
  readyState,bufferedAmount,received:[],send(text){this.received.push(text)}
})

test('B1426 serializes a shared snapshot once, then picks up new state on the next tick',()=>{
  const peers=Array.from({length:24},()=>socket(1,99999))
  let calls=0
  const players=[{id:1,name:'Tõuks',x:10}]
  const state={toJSON(){calls++;return {players}}}
  broadcast(peers.values(),state)
  const first=JSON.stringify({players})
  players[0].x++
  broadcast(peers.values(),state)
  assert.equal(calls,2)
  for(const s of peers)assert.deepEqual(s.received,[first,JSON.stringify({players})])
  send(peers[0],{dm:'tere'})
  assert.equal(peers[0].received[2],'{"dm":"tere"}')
  assert.ok(peers.slice(1).every(s=>s.received.length===2))
})

test('B1426 no encoding for an empty or stalled audience and no sends to closed sockets',()=>{
  const blocked=[socket(0),socket(2),socket(3),socket(1,100000)]
  const skip={toJSON(){assert.fail('no recipient')}}
  broadcast([],skip)
  broadcast(blocked,skip)
  for(const s of blocked)send(s,skip)
  const open=socket()
  broadcast([...blocked,open],{time:5})
  assert.deepEqual(open.received,['{"time":5}'])
  for(const s of blocked)assert.deepEqual(s.received,[])
})
