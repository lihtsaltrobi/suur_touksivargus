// B1982: what a tile worker answers, as one row of numbers, and made again on the page a little in each picture.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {write,read,buffers} from '../public/tape.js'
import {finish} from '../public/build-steps.js'
import {bits,tick,hurry} from '../public/bit-by-bit.js'
const over=d=>{const t=write(d);return finish(read(structuredClone(t,{transfer:buffers(t)})))}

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
  const f=Float32Array.of(1,2,3),t=write({attributes:[['position',3,f]],at:[1,2]}),u=finish(read(structuredClone(t,{transfer:[f.buffer,...buffers(t)]})))
  assert.deepEqual([...u.attributes[0][2]],[1,2,3]);assert.deepEqual(u.at,[1,2]);assert.equal(f.length,0)
})
test('shared points stay shared',()=>{
  const q=[1.5,2.5],way={line:[q,[3,4]]},u=over({ways:[way],joined:[{line:way.line},{line:[q]}],way})
  assert.equal(u.ways[0].line,u.joined[0].line);assert.equal(u.ways[0].line[0],u.joined[1].line[0]);assert.equal(u.way,u.ways[0])
})
test('the worker writes every answer down, the page has it whole before anyone reads it',()=>{
  const text=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const w=text('tile-worker.js');assert.equal(w.match(/self\.postMessage\(/g).length,5,'in answer(), and the far country\'s squares, which are plain lists of numbers (B2422)')
  assert.ok(text('tile-pool.js').includes('m.tape=null;m.data=data;p.resolve(m)'))
})
test('all that a message may hold comes over as it was; what holds itself is left to the browser',()=>{
  const d=()=>({n:null,u:undefined,yes:true,no:false,word:'õ',nan:NaN,minus:-0,far:Infinity,deep:[[['a',1],[]],[null,undefined]],map:new Map([['k',{x:1}],[2,[3,4]]]),empty:{},bytes:Uint8Array.of(1,2)})
  assert.deepEqual(over(d()),d());for(const v of ['x',7,null,true,[1,2],[]])assert.deepEqual(over(v),v)
  const self={};self.self=self;assert.equal(write(self),null)
})
test('made again in steps: it stops where it is told to and goes on from there',()=>{
  const d={rows:Array.from({length:500},(_,i)=>({line:[[i,i+.5],[i,1]],name:'n'+i%7}))},steps=read(write(d),()=>true);let n=0,q
  while(!(q=steps.next()).done)n++
  assert.ok(n>10,n+' steps');assert.deepEqual(q.value,d)
})
test('jobs share a picture: one after another, a part in each, and a timer where there are no pictures',async()=>{
  const said=[],job=(name,n)=>function*(){for(let i=0;i<n;i++){const until=performance.now()+1.2;while(performance.now()<until);yield}said.push(name);return name}
  hurry(false);tick();const a=bits(job('a',6)),b=bits(job('b',1));tick();assert.deepEqual(said,[],'not in one picture')
  for(let i=0;i<12;i++)tick();assert.deepEqual(said,['a','b']);assert.equal(await a,'a');assert.equal(await b,'b')
  await assert.rejects(bits(function*(){throw Error('broken')}),/broken/);assert.equal(await bits(job('c',30)),'c');hurry(true)
})
