import test from 'node:test'
import assert from 'node:assert/strict'
import {streamTile,MAP} from '../public/tile-stream.js'

const flush=()=>new Promise(resolve=>setImmediate(resolve))
const tile=()=>({controller:new AbortController(),pending:{}})
function start(t,fetch){
  t.mock.timers.enable({apis:['setTimeout']})
  t.mock.method(globalThis,'fetch',fetch)
  const bitmap=globalThis.createImageBitmap
  globalThis.createImageBitmap=blob=>blob
  t.after(()=>{if(bitmap)globalThis.createImageBitmap=bitmap;else delete globalThis.createImageBitmap})
}
const response=data=>({ok:true,json:async()=>data,blob:async()=>data})

test('B1353 leaving before the first microtask cancels every layer and the terrain timeout',async t=>{
  const fetch=t.mock.fn(async()=>response({}))
  start(t,fetch)
  const a=tile()
  streamTile(a,2,3,true,assert.fail)
  a.controller.abort()
  t.mock.timers.tick(2000)
  await flush()
  assert.equal(fetch.mock.callCount(),0)
  assert.ok(!a.dirty&&!a.ready)
})

test('B1353 re-entering the same tile rejects old layers and releases a late photo',async t=>{
  const a=tile(),b=tile(),replies=[],paints=[]
  let closed=0,photos=0
  start(t,async(path,{signal})=>{
    if(signal===a.controller.signal){
      const late=()=>new Promise(resolve=>replies.push(()=>resolve({close:()=>closed++})))
      return {ok:true,json:late,blob:async()=>({})}
    }
    const layer=path.split('/')[1]
    return response({tile:{ways:[1]},terrain:[7],cover:{},water:{ponds:[[[0,0,9,0,9,9]]]},streets:{ways:[2]},houses:[3],oldtown:[4],
      photo:{close:()=>photos++}}[layer])
  })
  globalThis.createImageBitmap=blob=>blob.close?blob:new Promise(resolve=>replies.push(()=>resolve({close:()=>closed++})))
  // B1714: only a ground that shows the photo (localStorage.groundPhoto) asks for it.
  streamTile(a,1,1,true,()=>paints.push(a),undefined,true)
  t.mock.timers.tick(350)
  await flush()
  assert.equal(replies.length,8) // tile, terrain, cover, water, photo, streets, oldtown, houses
  a.controller.abort()
  streamTile(b,1,1,true,()=>paints.push(b),undefined,true)
  t.mock.timers.tick(350)
  await flush()
  for(const send of replies)send()
  await flush()
  assert.ok(!a.ready&&!a.dirty&&!a.img)
  assert.deepEqual(a.pending,{})
  assert.equal(closed,1)
  assert.equal(photos,0)
  assert.ok(b.ready&&b.dirty&&b.img)
  assert.deepEqual(b.pending,{tile:{ways:[1]},terrain:[7],cover:{},water:{ponds:[[[0,0,9,0,9,9]]]},streets:{ways:[2]},houses:[3],oldtown:[4]})
  // B1493: every layer the tile asked for is in, for the loading screen; the left visit counts none.
  assert.deepEqual([...b.arrived].sort(),[...b.layers].sort())
  assert.equal(b.layers.length,8)
  assert.equal(a.arrived.size,0)
  assert.ok(!paints.includes(a))
  b.controller.abort()
  assert.equal(photos,1)
})

test('B1353 elevation timeout allows a first build and a late elevation refresh',async t=>{
  let finish
  start(t,async path=>path.startsWith('/terrain/')?new Promise(r=>finish=r):path.startsWith('/tile/')?response({ways:[1]}):{ok:false})
  const a=tile()
  streamTile(a,-3,2,false,assert.fail)
  t.mock.timers.tick(1499)
  await flush()
  assert.ok(!a.ready)
  assert.ok(!a.arrived.has('terrain'),'elevation still on its way')
  t.mock.timers.tick(1)
  assert.ok(a.ready&&a.dirty)
  a.dirty=false
  finish(response([4,5]))
  await flush()
  assert.ok(a.dirty)
  assert.deepEqual(a.pending.terrain,[4,5])
  assert.ok(a.arrived.has('terrain')&&a.arrived.has('houses'),'a failed layer counts as in')
  a.controller.abort()
})

test('B1714 the painted ground asks for no aerial photo',async t=>{
  const fetch=t.mock.fn(async()=>response({}))
  start(t,fetch)
  const a=tile()
  streamTile(a,2,3,false,assert.fail)
  t.mock.timers.tick(400)
  await flush()
  assert.ok(!a.layers.includes('photo'))
  assert.ok(!fetch.mock.calls.some(c=>String(c.arguments[0]).startsWith('/photo/')))
  a.controller.abort()
})
test('B1743 water without its levels yet is shown once and asked for again; the levels bring the one more build',async t=>{
  let asked=0
  const fetch=t.mock.fn(async url=>{
    if(!String(url).startsWith('/water/'))return response({})
    assert.match(String(url),/\?v=\d+$/) // not the browser's day-old copy from before the levels
    return response(++asked<3?{ponds:[[[0,0,9,0,9,9]]],late:true}:{ponds:[[[0,0,9,0,9,9]]],bed:'x',levels:[1]})
  })
  start(t,fetch)
  const a=tile(),after=async ms=>{t.mock.timers.tick(ms);for(let k=0;k<6;k++)await flush()}
  streamTile(a,2,3,false,()=>{})
  await flush();await after(60);await after(1500)
  assert.equal(asked,1);assert.ok(a.pending.water.late)
  delete a.pending.water
  await after(6000);assert.equal(asked,2);assert.equal(a.pending.water,undefined)
  await after(12000);assert.equal(asked,3);assert.deepEqual(a.pending.water.levels,[1])
  await after(60000);assert.equal(asked,3)
})
const steps=async(t,ms)=>{for(let left=ms;left>0;left-=250){t.mock.timers.tick(Math.min(250,left));for(let k=0;k<6;k++)await flush()}}
test('B1982 a tile is not built before its map is in: from the elevation alone it stood without a street',async t=>{
  let map
  start(t,async path=>path.startsWith('/tile/')?new Promise(r=>map=r):path.startsWith('/terrain/')?response([7]):{ok:false})
  const a=tile()
  streamTile(a,2,3,false,()=>{})
  await steps(t,4000)
  assert.ok(a.arrived.has('terrain')&&!a.arrived.has('tile'))
  assert.ok(!a.ready&&!a.dirty,'the elevation is in, and its 1.5 s are over')
  map(response({ways:[1]}));await steps(t,250)
  assert.ok(a.ready&&a.dirty);assert.deepEqual(a.pending.tile,{ways:[1]})
  a.dirty=false;await steps(t,2*MAP)
  assert.ok(!a.dirty,'built once')
  a.controller.abort()
})
test('B1982 a map that hangs holds the ground back only so long, and then brings its streets all the same',async t=>{
  let map
  start(t,async path=>path.startsWith('/tile/')?new Promise(r=>map=r):path.startsWith('/terrain/')?response([7]):{ok:false})
  const a=tile()
  streamTile(a,2,3,false,()=>{})
  await steps(t,MAP-250);assert.ok(!a.ready)
  await steps(t,250);assert.ok(a.ready&&a.dirty)
  a.dirty=false;map(response({ways:[1]}));await steps(t,250)
  assert.ok(a.dirty);assert.deepEqual(a.pending.tile,{ways:[1]})
  a.controller.abort()
})
test('B1982 a map that failed is asked for again until it comes, and no more once the tile is left',async t=>{
  let asked=0,good=3
  start(t,async path=>{
    if(!path.startsWith('/tile/'))return path.startsWith('/terrain/')?response([7]):{ok:false}
    asked++
    if(asked===1)throw Error('network')
    return asked<good?{ok:false,status:500}:response({ways:[asked]})
  })
  t.mock.method(console,'warn',()=>{})
  const a=tile()
  streamTile(a,2,3,false,()=>{})
  await steps(t,500);assert.equal(asked,1);assert.ok(!a.arrived.has('tile'))
  await steps(t,1000);assert.equal(asked,2);assert.ok(a.arrived.has('tile'),'the loading screen waits no more');assert.ok(!a.ready)
  await steps(t,5000);assert.equal(asked,3);assert.ok(a.ready&&a.dirty);assert.deepEqual(a.pending.tile,{ways:[3]})
  await steps(t,60000);assert.equal(asked,3)
  a.controller.abort()
  asked=0;good=1e9
  const b=tile()
  streamTile(b,2,3,false,()=>{})
  await steps(t,25000);const n=asked;assert.ok(n>=4&&b.ready)
  b.controller.abort();await steps(t,60000);assert.equal(asked,n)
})
