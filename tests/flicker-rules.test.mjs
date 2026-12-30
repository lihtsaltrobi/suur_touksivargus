import test from 'node:test'
import assert from 'node:assert/strict'
import {find} from '../dev/flicker-rules.mjs'
const W=60,H=40,plain=v=>({n:new Uint8Array(W*H).fill(v)}),put=(f,x,y,w,h,v)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)f.n[j*W+i]=v;return f}
test('B2322: a thing that is gone for one picture is found, once, with its place',()=>{
  const row=[0,1,2,3,4,5].map(i=>i===3?plain(90):put(plain(90),20,10,20,10,200)),q=find(row,W,H)
  assert.equal(q.length,1);assert.equal(q[0].at,3);assert.equal(q[0].long,1);assert.equal(q[0].x,30);assert.equal(q[0].size,200)
})
test('B2322: what comes and stays, goes and stays away, or moves by, does not flicker',()=>{
  assert.equal(find([0,1,2,3,4,5].map(i=>i<3?plain(90):put(plain(90),20,10,20,10,200)),W,H).length,0)
  assert.equal(find(Array.from({length:12},(_,i)=>put(plain(90),i*2,10,30,20,200)),W,H).length,0)
})
