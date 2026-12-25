// B1982: only so many shader programs at the graphics driver at once (public/program-queue.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import {queue,room} from '../public/program-queue.js'

const DONE=0x91B1,LINKED=0x8B82
function card(){
  const sent=[],built=new Set(),timers=[]
  const gl={sent,built,lost:false,tick(){for(const f of timers.splice(0))f()},timers,isContextLost(){return this.lost},getExtension:()=>({}),
    linkProgram(p){sent.push(p)},getProgramParameter:(p,n)=>n===DONE?built.has(p):true,useProgram(){},getUniformLocation:()=>1,deleteProgram(){}}
  return gl
}
test('half of the threads stay free for the page itself, never fewer than two programs at once',()=>{
  assert.equal(room(16),8);assert.equal(room(8),4);assert.equal(room(2),2);assert.equal(room(undefined),2)
})
test('the rest wait for their turn, in order, and say they are not built',()=>{
  const gl=card(),stats=queue(gl,2,f=>gl.timers.push(f)),p=[...'abcde'].map(name=>({name}))
  p.forEach(q=>gl.linkProgram(q))
  assert.deepEqual(gl.sent,p.slice(0,2));assert.equal(gl.getProgramParameter(p[3],DONE),false)
  gl.tick();assert.equal(gl.sent.length,2)
  gl.built.add(p[0]);gl.tick();assert.deepEqual(gl.sent,p.slice(0,3))
  gl.built.add(p[1]).add(p[2]);gl.tick();assert.deepEqual(gl.sent,p)
  assert.equal(gl.timers.length,0,'nobody waits: no more asking');assert.equal(stats.held,3)
})
test('one that is needed now is not kept back, one that is gone is not sent',()=>{
  const gl=card(),stats=queue(gl,1,f=>gl.timers.push(f)),[a,b,c,d]=[...'abcd'].map(name=>({name}))
  for(const q of [a,b,c,d])gl.linkProgram(q)
  gl.useProgram(c);assert.deepEqual(gl.sent,[a,c])
  assert.equal(gl.getProgramParameter(d,LINKED),true);assert.deepEqual(gl.sent,[a,c,d]);assert.equal(stats.hurried,2)
  gl.deleteProgram(b);for(const q of [a,c,d])gl.built.add(q)
  gl.tick();assert.deepEqual(gl.sent,[a,c,d]);assert.equal(gl.timers.length,0)
})
test('a lost context forgets them all; without the extension nothing changes',()=>{
  const gl=card();queue(gl,1,f=>gl.timers.push(f))
  gl.linkProgram({});gl.linkProgram({});gl.lost=true;gl.tick();assert.equal(gl.sent.length,1);assert.equal(gl.timers.length,0)
  const old=card(),link=old.linkProgram;old.getExtension=()=>null
  assert.equal(queue(old),null);assert.equal(old.linkProgram,link)
})
