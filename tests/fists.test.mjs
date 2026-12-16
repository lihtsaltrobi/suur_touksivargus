import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {moves,reach,guarded,strikeDamage,validAct,judge,fightPose,lagSlack} from '../public/fists.js'

// Facing a=0 looks along -z.
const me={x:0,y:0,z:0,a:0}
test('a punch reaches 1.6 m straight ahead and a kick a bit further',()=>{
  assert.equal(reach(me,{x:0,y:0,z:-1.5},'punch'),true)
  assert.equal(reach(me,{x:0,y:0,z:-1.8},'punch'),false)
  assert.equal(reach(me,{x:0,y:0,z:-1.8},'kick'),true)
  assert.equal(reach(me,{x:0,y:0,z:-2.3},'kick'),false)
  assert.equal(reach(me,{x:0,y:0,z:-2.3},'kick',lagSlack),true)
})
test('strikes miss behind, to the side and on another floor',()=>{
  assert.equal(reach(me,{x:0,y:0,z:1},'punch'),false)
  assert.equal(reach(me,{x:1.2,y:0,z:0},'punch'),false)
  assert.equal(reach(me,{x:.6,y:0,z:-1},'punch'),true)
  assert.equal(reach(me,{x:0,y:2,z:-1},'punch'),false)
  assert.equal(reach({...me,a:Math.PI/2},{x:-1,y:0,z:0},'punch'),true)
  assert.equal(reach(me,{x:0,y:0,z:-1},'shoot'),false)
  assert.equal(reach(me,{x:NaN,y:0,z:-1},'punch'),false)
})
test('a guard from the front cuts damage, from behind it does not',()=>{
  const victim={x:0,y:0,z:-1,a:Math.PI,act:{k:'block'}}
  assert.equal(guarded(victim,me),true)
  assert.equal(guarded({...victim,a:0},me),false)
  assert.equal(guarded({...victim,act:undefined},me),false)
  assert.equal(strikeDamage('punch',false),moves.punch.damage)
  assert.ok(strikeDamage('kick',true)<strikeDamage('kick',false)/2)
  assert.ok(strikeDamage('kick',false)>strikeDamage('punch',false))
  assert.equal(strikeDamage('nope',false),0)
})
test('the act snapshot field is bounded',()=>{
  const now=1e12
  assert.deepEqual(validAct({k:'punch',t:now-100.4,x:'junk'},now),{k:'punch',t:now-100})
  assert.deepEqual(validAct({k:'block',t:'whatever'},now),{k:'block'})
  assert.equal(validAct({k:'punch',t:now-5000},now),undefined)
  assert.equal(validAct({k:'fireball',t:now},now),undefined)
  assert.equal(validAct('punch',now),undefined)
  assert.equal(validAct(null,now),undefined)
})
test('the server rules out strikes from afar, too soon, on riders and on fallen players',()=>{
  const now=1e6,a={...me,room:'city'},b={x:0,y:0,z:-1.4,room:'city',health:100}
  assert.equal(judge(a,b,'punch',now,0),'hit')
  assert.equal(judge(a,{...b,z:-5},'punch',now,0),'miss')
  assert.equal(judge(a,b,'punch',now,now-100),'cooldown')
  assert.equal(judge(a,b,'kick',now,now-400),'cooldown')
  assert.equal(judge(a,{...b,ride:'Car'},'punch',now,0),'invalid')
  assert.equal(judge({...a,ride:'Bolt'},b,'punch',now,0),'invalid')
  assert.equal(judge(a,{...b,room:'arena'},'punch',now,0),'invalid')
  assert.equal(judge(a,undefined,'punch',now,0),'invalid')
  assert.equal(judge(a,{...b,fall:now-500},'punch',now,0),'down')
  assert.equal(judge(a,b,'headbutt',now,0),'invalid')
})
test('poses raise the guard, throw a jab and chamber a kick',()=>{
  const joint=()=>({rotation:{x:0,y:0,z:0}})
  const make=()=>({body:joint(),legs:[joint(),joint()],shins:[joint(),joint()],arms:[joint(),joint()]})
  let j=make()
  assert.equal(fightPose(j,{k:'block'},0),true)
  assert.ok(j.arms.every(a=>a.rotation.x>1.5))
  j=make()
  fightPose(j,{k:'punch',t:1},.15)
  assert.ok(j.arms[1].rotation.x>1.4&&j.arms[0].rotation.x>1)
  j=make()
  fightPose(j,{k:'kick',t:0},.25)
  assert.ok(j.legs[1].rotation.x>1&&j.shins[1].rotation.x<-1)
  assert.equal(fightPose(make(),{k:'kick',t:0},2),false)
})

test('server relays a punch in reach once and drops spam and far strikes',{timeout:15000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const port=String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const connect=async()=>{
    const s=new WebSocket('ws://127.0.0.1:'+port),seen=[]
    t.after(()=>s.terminate())
    s.on('message',raw=>seen.push(JSON.parse(raw)))
    await once(s,'open')
    while(!seen.length)await once(s,'message')
    return {s,seen,id:seen[0].id}
  }
  const a=await connect(),b=await connect()
  const pos=(x,z,extra={})=>({x,y:0,z,a:0,look:0,room:'city',...extra})
  b.s.send(JSON.stringify({pos:pos(0,-1.3)}))
  await new Promise(r=>setTimeout(r,150))
  const strike=(x,z)=>a.s.send(JSON.stringify({pos:pos(x,z,{act:{k:'punch',t:Date.now()}}),strike:{id:b.id,k:'punch'}}))
  strike(0,0);strike(0,0);strike(0,0)
  await new Promise(r=>setTimeout(r,400))
  strike(0,8)
  await new Promise(r=>setTimeout(r,300))
  const hits=b.seen.filter(m=>m.strike)
  assert.equal(hits.length,1)
  assert.equal(hits[0].strike.by,a.id)
  assert.equal(hits[0].strike.k,'punch')
  assert.ok(b.seen.some(m=>m.players?.some(q=>q.id===a.id&&q.act?.k==='punch')))
})
