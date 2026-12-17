import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {away,isAway,activity,believes} from '../public/away-rules.js'
import {caught} from '../public/pop-rules.js'
import {robbable} from '../public/rob-rules.js'

test('B1081: three quiet minutes make a player away, their own input or walking brings them back',()=>{
  assert.ok(!isAway(0,away.after-1)&&isAway(0,away.after))
  const now=1e6,at={x:0,z:0}
  assert.equal(activity(5,{x:0,z:0,input:900},at,now),900)
  assert.equal(activity(5,{x:0,z:0,input:now+9e9},at,now),now,'never later than now')
  assert.equal(activity(5,{x:3,z:0,moving:true},at,now),now)
  assert.equal(activity(5,{x:3,z:0,moving:false},at,now),5,'being pushed or carried is no sign of life')
  assert.equal(activity(5,{x:0,z:0,moving:true},at,now),5,'nor is a moving flag stuck in a frozen tab')
  assert.equal(activity(5,{x:3,z:0,ride:'Car',speed:8},at,now),now)
  assert.ok(believes(true,0,now)&&!believes(true,now-200,now)&&!believes(undefined,0,now))
})
test('B1081: the bubble bazooka and robbers leave an away player alone',()=>{
  const q={id:2,room:'city',x:0,y:0,z:0},me={id:1,room:'city',x:1,y:0,z:0}
  assert.ok(caught(q,{x:0,y:1,z:0}));assert.ok(!caught({...q,away:true},{x:0,y:1,z:0}))
  assert.equal(robbable(me,q,0),'ok');assert.equal(robbable(me,{...q,away:true},0),'away')
})
test('B1081: the server protects an away player and drops it before their own attack',{timeout:15000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',AWAY_MS:'900'}})
  t.after(()=>server.kill())
  const port=String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const join=async name=>{
    const s=new WebSocket('ws://127.0.0.1:'+port,{origin:'http://127.0.0.1:'+port}),q={s,id:0,players:[],strikes:[]}
    t.after(()=>s.terminate())
    s.on('message',d=>{const m=JSON.parse(d);if(m.id&&m.slot!==undefined)q.id=m.id;if(m.players)q.players=m.players;if(m.strike)q.strikes.push(m.strike)})
    await once(s,'open')
    q.pos=(more={})=>({room:'city',x:0,y:0,z:0,a:0,look:0,name,...more})
    q.send=m=>s.send(JSON.stringify(m));q.send({pos:q.pos()});return q
  }
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),a=await join('Anu'),b=await join('Bert')
  const see=()=>b.players.find(q=>q.id===a.id)
  await wait(300);assert.ok(see()&&!see().away)
  // Bert keeps acting, Anu's tab only repeats its old position.
  for(let i=0;i<6;i++){a.send({pos:a.pos({input:1})});b.send({pos:b.pos({z:1,input:Date.now()})});await wait(200)}
  assert.equal(see().away,true);assert.ok(see().safe>Date.now());assert.ok(!a.players.find(q=>q.id===b.id).away)
  assert.equal(see().active,undefined,'the time itself is not sent around')
  b.send({pos:b.pos({z:1,input:Date.now()}),strike:{id:a.id,k:'punch'}});await wait(250)
  assert.ok(!b.strikes.some(s=>s.id===a.id&&!s.shield),'a punch does not land')
  // A shot of Anu's own ends it at once, and so does a key press.
  a.send({event:{trace:[0,1,0,5,1,5]}});await wait(150);assert.ok(!see().away&&!see().safe)
  await wait(1100);b.send({pos:b.pos({z:1,input:Date.now()})});await wait(100);assert.equal(see().away,true)
  a.send({pos:a.pos({input:Date.now()})});await wait(150);assert.ok(!see().away)
})
