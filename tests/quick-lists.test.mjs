// B1982: the lists of numbers a tile worker sends, packed and made again on the page.
import test from 'node:test'
import assert from 'node:assert/strict'
import {posted} from './posted.mjs'
import {readFileSync} from 'node:fs'
import {pack,unpack,buffers,thin,thick} from '../public/quick-lists.js'
const over=d=>{const [p,back]=pack(d),got=structuredClone(p,{transfer:buffers(p)});back();return unpack(got)}

test('what comes out is what went in',()=>{
  const d=()=>({ways:[{line:[[1.5,2],[3,-4.25]],name:'A',w:7},{line:[],bans:[[1,2,3]],t:null}],roofs:[1,2,3,4.5,6],mixed:[1,'b',null],pairs:[[1,[2,3]],['x',4]],deep:[[[[.1,.2]]]],none:undefined,on:true})
  assert.deepEqual(over(d()),d());assert.deepEqual(over([1,2,3]),[1,2,3]);assert.deepEqual(over([]),[]);assert.deepEqual(over([[1,2]]),[[1,2]])
  const m=()=>({index:new Map([['0,0',[[[1.5,2],[3,4]]]],['1,0',[5,6]]])});assert.deepEqual(over(m()),m())
})
test("the worker's own lists are whole again after an answer: a board's size serves the next tile too",()=>{
  const SIZE=[1.2,1.8],CORNERS=[[0,0],[1.5,2]],job=()=>({boards:[{size:SIZE,at:[3,4.5]},{size:SIZE}],corners:CORNERS})
  const first=over(job()),second=over(job());assert.deepEqual(second,first);assert.deepEqual(SIZE,[1.2,1.8]);assert.deepEqual(CORNERS,[[0,0],[1.5,2]])
})
test('typed arrays pass untouched, a buffer handed over too',()=>{
  const f=Float32Array.of(1,2,3),[p]=pack({attributes:[['position',3,f]],at:[1,2]}),u=unpack(structuredClone(p,{transfer:[f.buffer,...buffers(p)]}))
  assert.deepEqual([...u.attributes[0][2]],[1,2,3]);assert.deepEqual(u.at,[1,2]);assert.equal(f.length,0)
})
test('shared points stay shared',()=>{
  const q=[1.5,2.5],way={line:[q,[3,4]]},u=over({ways:[way],joined:[{line:way.line},{line:[q]}],way})
  assert.equal(u.ways[0].line,u.joined[0].line);assert.equal(u.ways[0].line[0],u.joined[1].line[0]);assert.equal(u.way,u.ways[0])
})
test('the worker packs every answer, the page unpacks it before anyone reads it',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const w=read('tile-worker.js');assert.equal(w.match(/self\.postMessage\(/g).length,2,'only in answer()')
  assert.ok(read('tile-pool.js').includes('if(m.packed)m.data=unpack(m.data);p.resolve(m)'))
})
test("a job's streets go to the worker with their points in one buffer, and the page's own are whole at once",()=>{
  const way={line:[[1.5,2],[3,-4.25]],name:'A',width:7},job=()=>({ways:[way,{line:[[.1,.2],[.3,.4],[5,6]]},{line:[]},{line:[[1,2,3]]},{name:'without'}],joined:[way],forks:[{way,at:[1,2]}],lines:[[[1,2]]],x:3,none:null})
  const d=job(),{lines,over,put}=thin(d),m=structuredClone({job:d,lines},{transfer:over});put()
  assert.deepEqual(d,job());assert.equal(lines.numbers.length,0,'handed over')
  thick(m.lines);assert.deepEqual(m.job,job());assert.equal(m.job.forks[0].way,m.job.ways[0]);assert.equal(m.job.joined[0],m.job.ways[0])
  // A line that something else in the job knows, as a key too, is that one there still.
  const line=[[1,2],[3,4]],known={blocks:[{line},{line}],over:{gaps:new Map([[line,['gap']]])},ends:[{houses:[{line}]}]},got=posted(known)
  assert.deepEqual(got,known);assert.deepEqual(got.over.gaps.get(got.blocks[0].line),['gap']);assert.equal(got.blocks[1].line,got.blocks[0].line);assert.equal(got.ends[0].houses[0].line,got.blocks[0].line);assert.equal(known.blocks[0].line,line)
})
test('what is frozen or an accident on the way leaves the page its streets',()=>{
  const row={line:Object.freeze([[1,2],[3,4]])},{lines,put}=thin({a:[row]});assert.equal(lines.rows.length,0);put();assert.equal(row.line.length,2)
  assert.match(readFileSync(new URL('../public/tile-pool.js',import.meta.url),'utf8'),/finally\{put\(\)\}/)
})
