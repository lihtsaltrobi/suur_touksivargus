import test from 'node:test'
import assert from 'node:assert/strict'
import {ahead,previewTiles} from '../public/tile-ahead.js'
import {streamTile} from '../public/tile-stream.js'

const flush=()=>new Promise(resolve=>setImmediate(resolve))

test('B1354 only fast approaches predict a single tile outside the active nine',()=>{
  assert.equal(ahead(145,0,4,0),undefined)
  assert.equal(ahead(0,0,40,0),undefined)
  assert.equal(ahead(13,0,95,0),undefined)
  assert.equal(ahead(145,0,1000,0),undefined)
  assert.deepEqual(ahead(100,0,30,0),[2,0])
  assert.deepEqual(ahead(-400,300,-30,0),[-3,1])
  assert.deepEqual(ahead(100,145,30,15),[0,2])
  assert.deepEqual(ahead(-350,-130,0,-12),[-1,-2])
})

test('B1354 jitter reuses the same preview. A reversal cancels it and a turn picks a new side',t=>{
  const calls=[]
  t.mock.method(globalThis,'fetch',async (path,{signal})=>{calls.push({path,signal});return {ok:false}})
  const p=previewTiles()
  p.follow(90,125,0);p.follow(96,125,200)
  p.follow(100,125,400);p.follow(106,125,600)
  assert.equal(calls.length,2)
  assert.ok(!calls[0].signal.aborted)
  p.follow(101,125,800)
  assert.ok(calls.every(c=>c.signal.aborted))
  assert.equal(p.take(2,0),undefined)
  p.follow(101,130,1000)
  assert.deepEqual(calls.map(c=>c.path),['/tile/2/0?v=10','/terrain/2/0?v=2','/tile/0/2?v=10','/terrain/0/2?v=2'])
  assert.ok(p.take(0,2))
  assert.equal(p.take(0,2),undefined)
})

for(const status of [200,404,503])test('B1354 adopting an in-flight tile with terrain response '+status,async t=>{
  const calls=[]
  let release
  t.mock.method(globalThis,'fetch',async (url,{signal})=>{
    calls.push(url)
    if(url.startsWith('/tile/'))await new Promise(r=>release=r)
    else if(calls.length===2&&status!==200)return {ok:false,status}
    return {ok:true,json:async()=>url.startsWith('/tile/')?{ways:[42]}:[14.8]}
  })
  t.mock.timers.enable({apis:['setTimeout']})
  const p=previewTiles(),a={controller:new AbortController(),pending:{}}
  p.follow(100,0,0);p.follow(107,0,200)
  const flight=p.take(2,0)
  streamTile(a,2,0,false,assert.fail,flight)
  p.follow(170,0,400)
  release()
  await flush()
  assert.ok(a.ready&&a.dirty)
  assert.deepEqual(a.pending.tile,{ways:[42]})
  assert.deepEqual(a.pending.terrain,status===404?undefined:[14.8])
  assert.equal(calls.length,status===503?3:2)
  assert.ok(!flight.controller.signal.aborted)
  a.controller.abort()
  assert.ok(flight.controller.signal.aborted)
})
