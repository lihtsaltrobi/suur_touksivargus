// B1982: a tile made by a worker and one the page had to make itself (a slow machine, no workers) are the same town to the last digit:
// both count with the same Math (quick-hypot.js), from their first module on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Worker} from 'node:worker_threads'

const first=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8').split(/\r?\n/).find(l=>l.startsWith('import '))
test('the page and a tile worker take the same Math before anything else',()=>{
  for(const name of ['main.js','tile-worker.js'])assert.equal(first(name),"import './quick-hypot.js'",name)
})
test('a worker thread measures as the page does',async()=>{
  const inside=`import(${JSON.stringify(new URL('../public/tile-worker.js',import.meta.url).href)}).then(()=>{let s=1;const r=()=>(s=s*16807%2147483647)/2147483647*600-300
    require('node:worker_threads').parentPort.postMessage(Float64Array.from({length:3000},(_,i)=>i%2?Math.hypot(r(),r()):Math.hypot(r(),r(),r())))})`
  const w=new Worker('globalThis.self=globalThis;'+inside,{eval:true})
  const there=await new Promise((f,no)=>{w.once('message',f);w.once('error',no)});await w.terminate()
  const own=()=>{let s=1;const r=()=>(s=s*16807%2147483647)/2147483647*600-300;return Float64Array.from({length:3000},(_,i)=>i%2?Math.hypot(r(),r()):Math.hypot(r(),r(),r()))}
  const plain=own();await import('../public/quick-numbers.js')
  assert.deepEqual(there,own());assert.notDeepEqual(plain,own(),'and it is not the slow one')
})
