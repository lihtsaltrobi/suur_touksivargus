// B1365: the server's JSON log lines, their limits, and the HTTP statuses and socket faults that write them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {log,fault,throttle,ipTag} from '../server/log.mjs'

// Collects what log() writes, by stream, while fn runs.
async function captured(fn){
  const out={stdout:'',stderr:''},keep={}
  for(const k of ['stdout','stderr']){keep[k]=process[k].write;process[k].write=s=>{out[k]+=s;return true}}
  try{await fn()}finally{for(const k in keep)process[k].write=keep[k]}
  return out
}
// Only JSON lines: stdout also carries the plain start line the check scripts read the port from.
const lines=s=>s.split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))

test('log writes one JSON line with ts, level, event and fields; names and strings are cut',async()=>{
  const out=await captured(()=>{
    log('info','start',{port:8080,name:'N'.repeat(60),note:'x'.repeat(500),skip:undefined,level:'bogus'})
    log('error','handler-error',{field:'pos',...fault(Error('boom'))})
  })
  assert.equal(out.stdout.split('\n').length,2)
  const [a]=lines(out.stdout),[b]=lines(out.stderr)
  assert.ok(!isNaN(Date.parse(a.ts)))
  assert.equal(a.level,'info');assert.equal(a.event,'start');assert.equal(a.port,8080)
  assert.equal(a.name.length,40);assert.equal(a.note.length,200);assert.ok(!('skip' in a))
  assert.equal(b.level,'error');assert.equal(b.field,'pos');assert.equal(b.error,'Error: boom')
  assert.match(b.at,/^.*tests\/log\.test\.mjs:\d+:\d+\)?$/)
  assert.doesNotMatch(b.at,/file:/)
})

test('throttle keeps one line per key and window and reports how many it left out',async()=>{
  const q=throttle(80)
  const out=await captured(async()=>{
    for(let i=0;i<5;i++)q.hit('warn','bad-packet',{conn:1},'bad 1')
    q.hit('warn','bad-packet',{conn:2},'bad 2')
    await new Promise(r=>setTimeout(r,100))
    q.hit('warn','bad-packet',{conn:1},'bad 1')
    q.hit('warn','bad-packet',{conn:2},'bad 2');q.hit('warn','bad-packet',{conn:2},'bad 2')
    q.end('bad 2');q.end('bad 1')
  })
  assert.deepEqual(lines(out.stderr).map(o=>[o.conn,o.dropped]),[[1,undefined],[2,undefined],[1,4],[2,undefined],[2,1]])
})

test('an address is a short stable hash, never the address',()=>{
  const req={headers:{'x-forwarded-for':'203.0.113.7, 10.0.0.2'},socket:{remoteAddress:'10.0.0.2'}}
  const tag=ipTag(req)
  assert.match(tag,/^[0-9a-f]{10}$/)
  assert.equal(ipTag({headers:{},socket:{remoteAddress:'203.0.113.7'}}),tag)
  assert.notEqual(ipTag({headers:{},socket:{remoteAddress:'203.0.113.8'}}),tag)
  assert.equal(ipTag({headers:{},socket:{}}),undefined)
})

test('HTTP: 404, 400, 405, 415 and a logged 500; a bad packet and a handler throw log one line each',{timeout:45000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  let out='',err=''
  server.stdout.on('data',d=>{out+=d});server.stderr.on('data',d=>{err+=d})
  const port=await serverPort(server),url='http://127.0.0.1:'+port
  assert.match(out,/^Suur Tõuksivargus • http:\/\/localhost:\d+\n/)
  for(let i=0;i<50&&!err.includes('"start"');i++)await new Promise(r=>setTimeout(r,20))
  const start=lines(err).find(l=>l.event==='start')
  assert.equal(start.level,'notice');assert.equal(start.event,'start');assert.equal(start.url,'http://localhost:'+port)
  const fresh=()=>{const n=out.length,m=err.length;return ()=>[...lines(out.slice(n)),...lines(err.slice(m))]}
  const settle=()=>new Promise(r=>setTimeout(r,150))

  let since=fresh()
  assert.equal((await fetch(url+'/nope.txt')).status,404)
  assert.equal((await fetch(url+'/tile/999999/0')).status,404)
  assert.equal((await fetch(url+'/a%20b')).status,400)
  const del=await fetch(url+'/',{method:'DELETE'})
  assert.equal(del.status,405);assert.match(del.headers.get('allow'),/GET/)
  assert.equal((await fetch(url+'/snaps',{method:'POST',headers:{'Content-Type':'text/plain'},body:'{}'})).status,415)
  assert.equal((await fetch(url+'/snaps',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'})).status,400)
  await settle()
  // One line per kind a minute: the second 404 is counted, not written.
  assert.deepEqual(since().map(o=>o.event+' '+o.status).sort(),
    ['http-reject 400','http-reject 404','http-reject 405','upload-rejected 400','upload-rejected 415'])

  since=fresh()
  assert.equal((await fetch(url+'/test/fail')).status,500)
  await settle()
  const [fail,...more]=since()
  assert.deepEqual(more,[])
  assert.equal(fail.event,'http-error');assert.equal(fail.level,'error');assert.equal(fail.path,'/test/fail')
  assert.equal(fail.error,'Error: forced by test');assert.match(fail.at,/server\.mjs:\d+/)
  assert.equal((await fetch(url+'/healthz')).status,200)
  assert.equal((await fetch(url+'/')).status,200)

  const s=new WebSocket('ws://127.0.0.1:'+port);t.after(()=>s.terminate())
  const box=inbox(s);await once(s,'open')
  const {id}=await box.next(m=>m.id)
  since=fresh()
  s.send('not json {"secret":1}')
  s.send(JSON.stringify({ping:1}))
  await box.next(m=>m.pong===1);await settle()
  const bad=since()
  assert.equal(bad.length,1)
  assert.deepEqual([bad[0].event,bad[0].conn,bad[0].bytes],['bad-packet',id,21])
  assert.doesNotMatch(JSON.stringify(bad),/secret/)

  since=fresh()
  s.send(JSON.stringify({fail:1,pos:{room:'city',x:1,y:0,z:1,a:0,look:0,name:'Ann'}}))
  s.send(JSON.stringify({ping:2}))
  await box.next(m=>m.pong===2);await settle()
  const threw=since()
  assert.equal(threw.length,1)
  assert.deepEqual([threw[0].event,threw[0].level,threw[0].conn,threw[0].field,threw[0].error],['handler-error','error',id,'fail','Error: forced by test'])
  assert.match(threw[0].at,/server\.mjs:\d+/)
  assert.equal(s.readyState,1)
})
