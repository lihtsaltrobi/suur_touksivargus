// B1376: photo uploads are limited per address (count and bytes) and by the photo bytes kept.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {serverPort} from './helpers/inbox.mjs'
import {bucket,uploadLimit} from '../server/upload-limit.mjs'

const req=peer=>({socket:{remoteAddress:peer},headers:{}})

test('a bucket spends, refills at its rate and never past its cap',()=>{
  const b=bucket(3,1/1000)
  for(let i=0;i<3;i++){assert.equal(b.wait(1,0),0);b.take(1,0)}
  assert.equal(b.wait(1,0),1000)
  assert.equal(b.wait(1,1000),0)
  assert.ok(b.full(10000))
})

test('a burst is refused with 429 and a retry time; the normal pace of one photo per 20 s always passes',()=>{
  const l=uploadLimit({}),r=req('203.0.113.1')
  for(let i=0;i<10;i++)assert.equal(l.admit(r,80000,i),null)
  const no=l.admit(r,80000,10)
  assert.equal(no.status,429);assert.equal(no.why,'upload-rate');assert.ok(no.retry>=1&&no.retry<=6)
  assert.equal(l.admit(req('203.0.113.2'),80000,10),null) // another address has its own bucket
  assert.equal(l.admit(r,80000,6010),null) // refilled
  const honest=uploadLimit({}),h=req('198.51.100.1')
  for(let t=0;t<3600000;t+=20000)assert.equal(honest.admit(h,85000,t),null)
})

test('bytes: one body over the window is 413, many large ones in a minute are 429',()=>{
  const l=uploadLimit({UPLOAD_BYTES_PER_MIN:'300000',UPLOAD_BURST:'100'}),r=req('203.0.113.3')
  assert.equal(l.admit(r,300001,0).status,413)
  for(let i=0;i<3;i++)assert.equal(l.admit(r,100000,i),null)
  assert.equal(l.admit(r,100000,3).status,429)
  assert.equal(l.admit(r,100000,20010),null) // a third of the window back
})

test('sweep forgets addresses whose buckets are full again',()=>{
  const l=uploadLimit({})
  for(let i=0;i<50;i++)l.admit(req('10.9.0.'+i),1000,0)
  assert.equal(l.size(),50)
  l.sweep(3000);assert.equal(l.size(),50) // one upload takes 6 s to earn back
  l.sweep(6000);assert.equal(l.size(),0)
})

test('server: a fast burst of uploads gets 429 with Retry-After; a full store gets 507',{timeout:50000},async t=>{
  const start=env=>{
    const s=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',...env}})
    t.after(()=>s.kill())
    return serverPort(s)
  }
  const post=port=>fetch('http://127.0.0.1:'+port+'/snaps',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:'nobody'})})
  const port=await start({UPLOAD_BURST:'4'})
  const codes=[]
  for(let i=0;i<6;i++){const r=await post(port);codes.push(r.status);if(r.status===429)assert.match(r.headers.get('retry-after'),/^\d+$/)}
  assert.deepEqual(codes,[403,403,403,403,429,429]) // the bogus key is refused after the limiter lets it through
  const full=await start({UPLOAD_STORE_MAX:'1000'})
  assert.equal((await post(full)).status,507)
})
