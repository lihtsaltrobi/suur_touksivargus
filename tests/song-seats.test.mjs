import test from 'node:test'
import assert from 'node:assert/strict'
import {benches,place,square} from '../public/song-arch.js'

test('the festival audience faces the stage and leaves the dance floor and central aisle clear',()=>{
  assert.equal(new Set(benches.map(b=>b.row)).size,11)
  for(const b of benches){
    const q=place.local(b.x,b.z)
    assert.ok(q.z-b.w/2>square.to)
    assert.ok(Math.abs(q.x)-b.w/2>2)
    assert.ok((place.x-b.x)*-Math.sin(b.a)+(place.z-b.z)*-Math.cos(b.a)>0)
  }
})