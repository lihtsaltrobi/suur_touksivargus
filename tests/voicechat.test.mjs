// B1518: push-to-talk voice chat: loudness by distance, whom a talker opens lines to and when they close,
// the signalling a player may send and the server's relay of it (server/msg/voicechat.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {talk,apart,voiceGain,outgoing,incoming,accepts,signal,mayRelay,allow,route,hears,told,whys} from '../public/voicechat-rules.js'
import {pack,heard,DATA,HEAD,LAST} from '../public/voice-codec.js'
import {voicechat,voiceFrame} from '../server/msg/voicechat.mjs'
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

// ---- B2205
test('homes are one room to the server and each a place of its own: nobody hears through another\'s door',()=>{
  const a={...at(1,0,0,'home'),home:'k:x'},b={...at(2,1,0,'home'),home:'k:x'},c={...at(3,1,0,'home'),home:'e:62:y'},d=at(4,1,0,'home')
  assert.equal(apart(a,b),1,'a guest in the same home');assert.equal(apart(a,c),Infinity);assert.equal(apart(d,{...d,id:5}),Infinity,'no home known: nobody')
  assert.equal(apart({...d,flat:'x'},b),0,'the flat\'s owner before the door has told');assert.equal(apart({...d,flat:'z'},b),Infinity)
  assert.equal(apart({...at(1,0),home:'k:x'},at(2,1)),1,'on the street a home does not matter')
})
test('one way at a time: direct when it is up, the server after two seconds or a fall, and no way back within a press',()=>{
  const r=(was,up,waited=0,slow=false)=>route({was,up,waited,slow})
  assert.equal(r('',false),'');assert.equal(r('',false,talk.wait-1),'');assert.equal(r('',false,talk.wait),'server')
  assert.equal(r('',true),'direct');assert.equal(r('direct',true,9e9),'direct');assert.equal(r('direct',false),'server')
  assert.equal(r('server',true),'server','a line that comes up late waits for the next press')
  assert.equal(r('',false,0,true),'server','known to be slow: from the first word');assert.equal(r('',true,0,true),'direct')
})
test('the line on the screen: only those who hear are counted, and each reason has its words',()=>{
  assert.equal(told({near:3,deaf:1,heard:1}),'Räägid · 1 kuulaja');assert.equal(told({near:3,deaf:1,heard:2}),'Räägid · 2 kuulajat')
  assert.match(told({near:0,deaf:0,heard:0}),/lähedal pole kedagi/);assert.match(told({near:1,deaf:1,heard:0}),/heli väljas/)
  assert.match(told({near:2,deaf:1,heard:0,waited:500}),/^Ühendan/);assert.match(told({near:1,deaf:0,heard:0,waited:9000}),/ühendust ei saa/)
  assert.match(told({near:1,deaf:0,heard:1,level:false}),/ei tule heli/)
  for(const k of ['loading','scene','offline','insecure','refused','missing','busy','gone','opening','ready','long'])assert.ok(whys[k].length>10&&whys[k].length<60,k)
})
const FRAME=new Uint8Array(DATA)
// The sockets of world(), as the server's look: open, with an empty queue, of a page that plays voices.
function studio(...players){
  const W=world(...players),got=[];let i=0
  for(const s of W.w.peers.keys())Object.assign(s,{voiceData:true,readyState:1,bufferedAmount:0,send:(b,o)=>got.push([s.n,b,o])})
  const c={};let now=1000
  return {...W,got,c,say:(ids,o={})=>{now+=o.after??40;return voiceFrame(o.raw??pack(ids,o.flags||0,i++,o.flags?null:FRAME),{s:W.sock(0),p:[...W.w.peers.values()][0],now,c,w:W.w})},to:()=>got.map(([n])=>n)}
}
const talker=(x=0,o={})=>({...at(1,x),talk:true,...o})
test('the server passes a voice only to the named who are in earshot, in the room and with their sound on, right now',()=>{
  const near=at(2,29),far=at(3,30.5),bar=at(4,1,0,'bar'),deaf={...at(5,1),deaf:true},other=at(6,1),S=studio(talker(),near,far,bar,deaf,other)
  assert.equal(S.say([2,3,4,5,99]),true);assert.deepEqual(S.to(),[1],'and not number 6, who has a direct line')
  const [,b,o]=S.got[0];assert.deepEqual(o,{binary:true});assert.equal(heard(b).from,1);assert.equal(b.length,HEAD+DATA)
  assert.deepEqual(S.sent,[[0,{voice:{heard:[2]}}]],'the talker is told who')
  near.x=31;S.say([2,3]);assert.deepEqual(S.to(),[1],'one step out of range: nothing more')
  near.x=5;near.room='bar';S.say([2]);assert.equal(S.got.length,1)
  near.room='city';S.say([2]);assert.equal(S.got.length,2)
})
test('only while the talker\'s row says so, to the page that can play it, and never to a line that is behind',()=>{
  const me=talker(),S=studio(me,at(2,1),at(3,1),at(4,1),at(5,1))
  me.talk=undefined;S.say([2]);assert.equal(S.got.length,0,'nobody can be heard without the sign over the head')
  me.talk=true;S.sock(1).bufferedAmount=talk.backed+1;S.sock(2).voiceData=false;S.sock(3).readyState=2
  S.say([2,3,4,5]);assert.deepEqual(S.to(),[4])
  S.sock(1).bufferedAmount=0;S.say([2,3,4,5]);assert.deepEqual(S.to(),[4,1,4])
})
test('the end of a press comes through after the row is quiet; what is told is told again only when it changes',()=>{
  const me=talker(),q=at(2,1),S=studio(me,q)
  for(let i=0;i<30;i++)S.say([2]);assert.equal(S.sent.length,1)
  q.deaf=true;for(let i=0;i<30;i++)S.say([2]);assert.deepEqual(S.sent.at(-1),[0,{voice:{heard:[]}}]);assert.equal(S.sent.length,2)
  q.deaf=undefined;me.talk=undefined;const n=S.got.length;S.say([2],{flags:LAST});assert.equal(S.got.length,n+1);assert.equal(heard(S.got.at(-1)[1]).last,true)
})
test('more than a voice needs, and what is none, is refused and counts as the game\'s own messages do',()=>{
  const S=studio(talker(),at(2,1))
  for(let i=0;i<250;i++)assert.equal(S.say([2]),true,'ten seconds of talk');assert.equal(S.got.length,250)
  let ok=0;for(let i=0;i<200;i++)if(S.say([2],{after:0}))ok++;assert.ok(ok<=talk.frames,String(ok))
  for(const raw of [new Uint8Array(0),new Uint8Array(400),new Uint8Array(16384).fill(255),Buffer.from('{"pos":1}'),Buffer.from([1,0,1])])assert.equal(S.say([],{raw,after:1000}),false)
})
test('through a real server: the named one in earshot gets the bytes, others nothing, a flood ends the connection and the log has no word of it',{timeout:40000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'},stdio:['ignore','pipe','pipe']});t.after(()=>server.kill())
  let log='';server.stderr.on('data',d=>log+=d);server.stdout.on('data',d=>log+=d)
  const url='ws://127.0.0.1:'+await serverPort(server)
  const join=async(x,o={},able=1)=>{
    const ws=new WebSocket(url),data=[],msgs=[];let id=0;t.after(()=>ws.terminate())
    ws.on('message',(b,bin)=>{if(bin)return data.push(new Uint8Array(b));const m=JSON.parse(b);if(m.id)id=m.id;if(m.voice)msgs.push(m.voice)})
    while(!id)await new Promise(r=>setTimeout(r,20))
    ws.send(JSON.stringify({who:null,playerRows:1,voiceData:able}));const pos=q=>ws.send(JSON.stringify({pos:{room:'city',x,y:0,z:0,a:0,look:0,name:'Katse',...o,...q}}));pos()
    return {ws,id,data,msgs,pos}
  }
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const a=await join(0,{talk:true}),b=await join(10),c=await join(20),old=await join(12,{},0);await wait(200)
  const ids=[b.id,old.id],frame=FRAME.map((_,i)=>i===3?0:i%7)
  for(let i=0;i<10;i++){a.ws.send(pack(ids,0,i,frame));await wait(40)}
  await wait(150)
  assert.equal(b.data.length,10);assert.deepEqual([...b.data[3].subarray(HEAD)],[...frame]);assert.equal(heard(b.data[3]).from,a.id)
  assert.equal(c.data.length+old.data.length+a.data.length,0);assert.deepEqual(a.msgs,[{heard:[b.id]}])
  let closed=0;a.ws.on('close',code=>{closed=code});a.ws.on('error',()=>{})
  for(let i=0;i<400;i++)a.ws.send(pack(ids,0,i,frame));await wait(500)
  assert.equal(closed,1008);assert.ok(b.data.length<=10+talk.frames+15,String(b.data.length));assert.doesNotMatch(log,/voice|bad-packet/i)
})
