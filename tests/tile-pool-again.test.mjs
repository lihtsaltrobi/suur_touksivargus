import {test} from 'node:test'
import assert from 'node:assert/strict'

// B1982: a tile worker that ran out of memory gets a new one in its place; one that never worked leaves the work to the page.
const made=[]
globalThis.Worker=class{constructor(){this.got=[];made.push(this)}postMessage(m){this.got.push(m)}terminate(){this.gone=true}}
const pool=await import('../public/tile-pool.js')
const run=g=>{let r;do r=g.next();while(!r.done);return r.value}
const warn=console.warn
test('a worker that has worked is made anew, and only its own job goes to the page',()=>{
  console.warn=()=>{}
  const first=run(pool.streets({lots:[]})),n=made.length,a=first.w
  a.onmessage({data:{id:first.id,data:{ok:1}}})
  assert.equal(first.done,true);assert.deepEqual(first.data,{ok:1})
  const jobs=[run(pool.streets({})),run(pool.streets({}))],mine=jobs.filter(j=>j.w===a),others=jobs.filter(j=>j.w!==a)
  a.onerror({message:'out of memory'})
  assert.equal(a.gone,true);assert.equal(made.length,n+1)
  assert.ok(mine.length&&mine.every(j=>j.done&&!j.data));assert.ok(others.every(j=>!j.done))
  assert.equal(pool.rounds(first,[1]).done,true) // the streets it had kept are gone with it
  const next=[run(pool.streets({})),run(pool.streets({}))]
  assert.ok(next.some(j=>j.w===made.at(-1)&&!j.done))
  a.onerror({message:'late'});assert.equal(made.length,n+1) // the old one's word no longer counts
})
test('a busy worker is waited for with the ground as with the houses: the page would hold a picture up for all of it',()=>{
  const now=performance.now(),g=pool.ground({}),h=run(pool.houses({}))
  assert.equal(g.done,false);assert(g.late-now>19000);assert(Math.abs(g.late-h.late)<1000)
})
test('one that never worked: the page does it all',()=>{
  const w=made.at(-1),j=run(pool.dents({}));w.onerror({message:'no modules'})
  assert.equal(run(pool.streets({})).done,true);assert.equal(j.done,true)
  console.warn=warn
})
