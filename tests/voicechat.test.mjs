// B1518: push-to-talk voice chat: loudness by distance, whom a talker opens lines to and when they close,
// the signalling a player may send and the server's relay of it (server/msg/voicechat.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {talk,apart,voiceGain,outgoing,incoming,accepts,signal,mayRelay,allow} from '../public/voicechat-rules.js'
import {voicechat} from '../server/msg/voicechat.mjs'
import {bindings,keyName} from '../public/controls-data.js'
import {layout} from '../public/touch-rules.js'

const at=(id,x,z=0,room='city')=>({id,room,x,y:0,z})

test('a voice is full close by, falls in a straight line and is silent from 30 m, and only in the same room',()=>{
  assert.equal(voiceGain(0),1);assert.equal(voiceGain(talk.near),1)
  assert.ok(Math.abs(voiceGain(16)-.5)<1e-9)
  assert.ok(voiceGain(29.9)>0&&voiceGain(29.9)<.01)
  for(const d of [30,31,50,Infinity,NaN,-1])assert.equal(voiceGain(d),0,String(d))
  let last=1
  for(let d=0;d<=32;d+=.5){const g=voiceGain(d);assert.ok(g<=last);last=g}
  assert.equal(apart(at(1,0),at(2,3,4)),5)
  assert.equal(apart(at(1,0),at(2,0,0,'bar')),Infinity,'city and an interior never hear each other')
  assert.equal(apart(at(1,0),undefined),Infinity)
})

test('a talker opens lines only while talking, to the nearest in range, at most eight',()=>{
  const me=at(1,0),others=[me,at(2,5),at(3,29),at(4,31),at(5,10,0,'kohvik'),at(6,1)]
  assert.deepEqual(outgoing({me,others,open:[],talking:false}),{connect:[],close:[]})
  assert.deepEqual(outgoing({me,others,open:[],talking:true}).connect,[6,2,3],'nearest first, not beyond 30 m or in another room')
  assert.deepEqual(outgoing({me,others,open:[2],talking:true}).connect,[6,3],'an open line is not opened again')
  const crowd=[me,...Array.from({length:12},(_,i)=>at(10+i,i))]
  assert.equal(outgoing({me,others:crowd,open:[],talking:true}).connect.length,talk.most)
  assert.equal(outgoing({me,others:crowd,open:[10,11,12,13,14,15,16],talking:true}).connect.length,1)
})

test('a line stays to 40 m, closes beyond, when the listener leaves or changes room, and 10 s after letting go',()=>{
  const me=at(1,0)
  assert.deepEqual(outgoing({me,others:[at(2,35)],open:[2],talking:true}),{connect:[],close:[]},'between 30 and 40 m it stays')
  assert.deepEqual(outgoing({me,others:[at(2,41)],open:[2],talking:true}).close,[2])
  assert.deepEqual(outgoing({me,others:[],open:[2],talking:true}).close,[2],'gone')
  assert.deepEqual(outgoing({me,others:[at(2,1,0,'bar')],open:[2],talking:true}).close,[2],'another room')
  assert.deepEqual(outgoing({me,others:[at(2,5)],open:[2],talking:false,idleFor:talk.idle-1}).close,[],'a short pause keeps it')
  assert.deepEqual(outgoing({me,others:[at(2,5)],open:[2],talking:false,idleFor:talk.idle}).close,[2])
  assert.deepEqual(incoming({me,others:[at(2,5),at(3,45),at(4,2,0,'bar')],open:[2,3,4,9]}),[3,4,9])
  assert.ok(accepts(me,at(2,39)));assert.ok(!accepts(me,at(2,41)));assert.ok(!accepts(me,undefined))
})

test('signalling messages: offers from the talker, answers from the listener, candidates and goodbyes, nothing else',()=>{
  const sdp='v=0\r\n'
  assert.deepEqual(signal({to:7,talk:true,sdp:{type:'offer',sdp,extra:1}}),{to:7,talk:true,sdp:{type:'offer',sdp}})
  assert.deepEqual(signal({to:7,sdp:{type:'answer',sdp}}),{to:7,talk:false,sdp:{type:'answer',sdp}})
  assert.equal(signal({to:7,sdp:{type:'offer',sdp}}),null,'a listener does not offer')
  assert.equal(signal({to:7,talk:true,sdp:{type:'answer',sdp}}),null)
  assert.equal(signal({to:7,talk:true,sdp:{type:'offer',sdp:'x'.repeat(talk.sdpMax+1)}}),null,'too long')
  const ice={candidate:'candidate:1 1 udp 2122260223 abc.local 54321 typ host',sdpMid:'0',sdpMLineIndex:0}
  assert.deepEqual(signal({to:7,talk:true,ice}),{to:7,talk:true,ice})
  assert.deepEqual(signal({to:7,ice:{candidate:''}}).ice,{candidate:'',sdpMid:null,sdpMLineIndex:null})
  assert.equal(signal({to:7,ice:{...ice,candidate:'x'.repeat(talk.iceMax+1)}}),null)
  assert.equal(signal({to:7,ice:{...ice,sdpMLineIndex:1.5}}),null)
  assert.equal(signal({to:7,ice:{...ice,sdpMid:{}}}),null)
  assert.deepEqual(signal({to:7,bye:true}),{to:7,talk:false,bye:true})
  for(const v of [null,1,'x',[],{},{to:'7',bye:true},{to:0,bye:true},{to:1.5,bye:true},{to:7},{to:7,bye:1},{to:7,sdp:'v=0'}])
    assert.equal(signal(v),null,JSON.stringify(v))
})

test('the server relays only between two players in the same room within 60 m; goodbyes always',()=>{
  const a=at(1,0),b=at(2,59),far=at(3,61),bar=at(4,1,0,'bar')
  assert.ok(mayRelay(a,b,{}));assert.ok(!mayRelay(a,far,{}));assert.ok(!mayRelay(a,bar,{}))
  assert.ok(!mayRelay(a,a,{}));assert.ok(!mayRelay(a,undefined,{bye:true}))
  assert.ok(mayRelay(a,far,{bye:true}))
})

test('signalling is rate limited: a burst of 40, then 8 a second',()=>{
  const b={}
  let n=0;while(allow(b,1000))n++
  assert.equal(n,talk.burst)
  assert.ok(!allow(b,1050))
  assert.ok(allow(b,1125));assert.ok(!allow(b,1126))
  while(allow(b,2125));
  let more=0;for(let t=2126;t<=3125;t+=1)if(allow(b,t))more++
  assert.ok(more>=talk.perSecond-1&&more<=talk.perSecond+1,String(more))
})

// The handler with a fake world: two sockets, their players and what each was sent.
function world(...players){
  const peers=new Map(players.map((p,i)=>[{n:i},p])),sent=[]
  return {w:{peers,send:(s,o)=>sent.push([s.n,o])},sent,sock:i=>[...peers.keys()][i]}
}
const run=(m,i,{w,sock},c={},now=1000)=>voicechat.voice(m,{s:sock(i),p:[...w.peers.values()][i],now,c,w})

test('the server passes an offer on from the sender\'s id, and never the "to"',()=>{
  const W=world(at(1,0),at(2,10),at(3,100))
  run({voice:{to:2,talk:true,sdp:{type:'offer',sdp:'v=0'}}},0,W)
  assert.deepEqual(W.sent,[[1,{voice:{from:1,talk:true,sdp:{type:'offer',sdp:'v=0'}}}]])
  W.sent.length=0
  run({voice:{to:1,ice:{candidate:'c',sdpMid:'0',sdpMLineIndex:0}}},1,W)
  assert.deepEqual(W.sent,[[0,{voice:{from:2,talk:false,ice:{candidate:'c',sdpMid:'0',sdpMLineIndex:0}}}]])
})

test('to someone too far, in another room or offline the sender gets a goodbye instead',()=>{
  const W=world(at(1,0),at(2,100),at(3,1,0,'bar'))
  run({voice:{to:2,talk:true,sdp:{type:'offer',sdp:'v=0'}}},0,W)
  run({voice:{to:3,talk:true,ice:{candidate:'c'}}},0,W)
  run({voice:{to:9,talk:true,sdp:{type:'offer',sdp:'v=0'}}},0,W)
  assert.deepEqual(W.sent,[[0,{voice:{from:2,talk:false,bye:true}}],[0,{voice:{from:3,talk:false,bye:true}}],[0,{voice:{from:9,talk:false,bye:true}}]])
  W.sent.length=0
  run({voice:{to:9,bye:true}},0,W)
  run({voice:{to:2,sdp:{type:'offer',sdp:'v=0'}}},0,W)
  assert.deepEqual(W.sent,[],'no answer to a goodbye or to a malformed message')
})

test('a flood of signalling is dropped once the bucket is empty',()=>{
  const W=world(at(1,0),at(2,10)),c={}
  for(let i=0;i<100;i++)run({voice:{to:2,talk:true,ice:{candidate:'c'+i}}},0,W,c,5000)
  assert.equal(W.sent.length,talk.burst)
})

test('the key is listed, free of other bindings, and the touch chip shows only with someone near',()=>{
  const mine=bindings.filter(b=>b.keys.includes(talk.key))
  assert.equal(mine.length,1);assert.equal(keyName(talk.key),'ˇ')
  const s={mode:'foot',room:'',armed:true,fists:false,prompt:null}
  assert.ok(!layout(s).chips.some(c=>c.id==='talk'))
  assert.deepEqual(layout({...s,voice:true}).chips.find(c=>c.id==='talk')?.key,talk.key)
  assert.ok(layout({...s,room:'blocks',voice:true}).chips.some(c=>c.id==='talk'),'also inside')
})
