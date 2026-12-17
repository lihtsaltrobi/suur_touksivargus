// B1370: per-address caps on sockets; the client address behind a trusted proxy only.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {serverPort} from './helpers/inbox.mjs'
import {clientIp,connLimit,trustList} from '../server/conn-limit.mjs'

const req=(peer,xff)=>({socket:{remoteAddress:peer},headers:xff?{'x-forwarded-for':xff}:{}})

test('X-Forwarded-For counts only from a trusted peer, right-most untrusted address first',()=>{
  assert.equal(clientIp(req('203.0.113.9','198.51.100.1')),'203.0.113.9') // a public peer can't claim another address
  assert.equal(clientIp(req('10.0.1.5','6.6.6.6, 198.51.100.1')),'198.51.100.1') // the left part is the client's own
  assert.equal(clientIp(req('::ffff:127.0.0.1','198.51.100.1, 172.18.0.3')),'198.51.100.1')
  assert.equal(clientIp(req('127.0.0.1','10.0.0.4')),'10.0.0.4') // all trusted: the first
  assert.equal(clientIp(req('127.0.0.1','bogus')),'127.0.0.1')
  assert.equal(clientIp(req('::ffff:192.0.2.1')),'192.0.2.1')
  const list=trustList('192.0.2.0/24, 2001:db8::1')
  assert.equal(clientIp(req('192.0.2.7','198.51.100.1'),list),'198.51.100.1')
  assert.equal(clientIp(req('2001:db8::1','198.51.100.1'),list),'198.51.100.1')
})

test('defaults 16 open and 20 a minute per address; loopback is free unless the env sets a cap',()=>{
  const l=connLimit({}),r=req('203.0.113.1')
  for(let i=0;i<16;i++)assert.equal(l.admit(r,i).why,undefined)
  assert.equal(l.admit(r,20).why,'ip-open')
  l.release('203.0.113.1')
  assert.equal(l.admit(r,21).why,undefined)
  for(let i=0;i<4;i++)l.release('203.0.113.1')
  for(let i=0;i<3;i++)assert.equal(l.admit(r,22).why,undefined)
  assert.equal(l.admit(r,23).why,'ip-rate') // 20 in this minute
  l.release('203.0.113.1')
  assert.equal(l.admit(r,60001).why,undefined) // the first ones left the minute
  const local=req('127.0.0.1')
  for(let i=0;i<40;i++)assert.equal(l.admit(local,i).why,undefined)
  const set=connLimit({MAX_CONN_PER_IP:'2'})
  set.admit(local);set.admit(local)
  assert.equal(set.admit(local).why,'ip-open')
  set.sweep(Date.now()+60000)
})

test('server: a 5th socket from one address closes with 1008, another forwarded address and a freed slot get in; a burst hits the rate cap',{timeout:20000},async t=>{
  const start=env=>{
    const s=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',...env}})
    let err='';s.stderr.on('data',d=>{err+=d})
    t.after(()=>s.kill())
    return {s,err:()=>err}
  }
  const opened=[]
  t.after(()=>{for(const w of opened)w.terminate()})
  // Resolves 'open' once the server greets the socket, else the close code and reason.
  const dial=(port,xff)=>new Promise(resolve=>{
    const w=new WebSocket('ws://127.0.0.1:'+port,xff?{headers:{'X-Forwarded-For':xff}}:{});opened.push(w)
    w.once('message',()=>resolve({w,ok:true}))
    w.once('close',(code,reason)=>resolve({w,code,reason:String(reason)}))
    w.once('error',()=>{})
  })

  const a=start({MAX_CONN_PER_IP:'4'}),port=await serverPort(a.s)
  const four=[]
  for(let i=0;i<4;i++)four.push(await dial(port))
  assert.ok(four.every(x=>x.ok))
  const fifth=await dial(port)
  assert.deepEqual([fifth.code,fifth.reason],[1008,'ip-open'])
  assert.ok((await dial(port,'198.51.100.7')).ok) // through the trusted loopback "proxy": another client
  four[0].w.close();await once(four[0].w,'close')
  await new Promise(r=>setTimeout(r,100))
  assert.ok((await dial(port)).ok)
  const line=a.err().split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l)).find(o=>o.event==='ws-rejected')
  assert.equal(line.why,'ip-open');assert.match(line.ip,/^[0-9a-f]{10}$/)

  const b=start({MAX_NEW_CONN_PER_MIN:'5'}),port2=await serverPort(b.s)
  const burst=await Promise.all(Array.from({length:8},()=>dial(port2,'198.51.100.8')))
  assert.equal(burst.filter(x=>x.ok).length,5)
  assert.ok(burst.filter(x=>!x.ok).every(x=>x.code===1008&&x.reason==='ip-rate'))
  assert.ok((await dial(port2)).ok) // loopback itself is its own address
})
