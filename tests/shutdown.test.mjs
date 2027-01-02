// B1374: a deploy's SIGTERM says goodbye, closes with 1012 and exits 0; clients come back spread out.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {retryDelay,restarting,reconnect} from '../public/reconnect-rules.js'

test('the reconnect wait is random in a window that doubles and stops at the cap',()=>{
  assert.equal(retryDelay(0,0),500);assert.equal(retryDelay(0,1),3000)
  assert.equal(retryDelay(1,0),1000);assert.equal(retryDelay(1,1),6000)
  for(const n of [5,9,40,1e9]){assert.equal(retryDelay(n,0),reconnect.maxLo);assert.equal(retryDelay(n,1),reconnect.maxHi)}
  assert.equal(retryDelay(-3,0),500)
  // 200 clients after a deploy: spread over the first window, not one moment.
  const waits=Array.from({length:200},()=>retryDelay(0)).sort((a,b)=>a-b)
  assert.ok(waits[0]>=500&&waits.at(-1)<=3000&&waits.at(-1)-waits[0]>1500)
  for(let n=0;n<12;n++)assert.ok(retryDelay(n+1,.5)>=retryDelay(n,.5))
  assert.ok(restarting(1012)&&restarting(1006,'update')&&!restarting(1006,null))
})

test('SIGTERM: every client gets bye and 1012, the server exits 0 in time with nothing in the error log',{timeout:15000,skip:process.platform==='win32'&&'Windows kills without a signal the server could hear'},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill('SIGKILL'))
  let err='';server.stderr.on('data',d=>{err+=d})
  const port=await serverPort(server),url='ws://127.0.0.1:'+port
  const clients=await Promise.all([0,1,2].map(async()=>{
    const s=new WebSocket(url),box=inbox(s)
    await box.next(m=>m.id)
    s.send(JSON.stringify({pos:{x:1,y:0,z:2,a:0,room:'city',name:'Test'}}))
    return {s,box,closed:once(s,'close')}
  }))
  const started=Date.now(),exited=once(server,'exit')
  server.kill('SIGTERM')
  for(const c of clients){
    assert.equal((await c.box.next(m=>m.bye)).bye,'update')
    const [code,reason]=await c.closed
    assert.equal(code,1012);assert.equal(String(reason),'update')
  }
  const [code,signal]=await exited
  assert.equal(code,0);assert.equal(signal,null)
  assert.ok(Date.now()-started<3500,'exits well inside Swarm\'s 10 s')
  // Nobody new gets in after the goodbye: the port is closed.
  await assert.rejects(fetch('http://127.0.0.1:'+port+'/healthz'))
  const lines=err.split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
  assert.deepEqual(lines.filter(l=>l.level==='error'||l.level==='warn'),[])
  assert.ok(lines.some(l=>l.event==='stop'&&l.signal==='SIGTERM'&&l.players===3))
  assert.deepEqual(err.split('\n').filter(l=>l&&!l.startsWith('{')),[])
})
