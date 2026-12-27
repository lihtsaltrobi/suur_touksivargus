// B1837: pixels come back from the graphics card on Chrome's fast way, and nothing in a frame waits for the card.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readback,either,beside,SLOW,OFTEN} from '../public/readback.js'

function card(){
  const log=[],syncs=[];let bound=null,made=0
  const gl={PIXEL_PACK_BUFFER:1,READ_FRAMEBUFFER:2,RGBA:3,UNSIGNED_BYTE:4,STREAM_READ:5,SYNC_STATUS:6,SIGNALED:7,SYNC_GPU_COMMANDS_COMPLETE:8,
    createBuffer:()=>({id:++made,held:null,size:0}),bindBuffer:(_,b)=>{bound=b},bindFramebuffer(){},
    bufferData:(_,size)=>{bound.size=size;log.push('make '+bound.id)},
    readPixels:(x,y,w,h,f,t,at)=>{assert.ok(at+w*h*4<=bound.size,'fits its buffer');(bound.held??={}) [at]=x;log.push('write '+bound.id)},
    fenceSync:()=>{const s={passed:false};syncs.push(s);log.push('fence');return s},deleteSync:s=>{s.gone=true},
    getSyncParameter:s=>s.passed?7:9,
    getBufferSubData:(_,o,bytes)=>{log.push('read '+bound.id);for(const at in bound.held)bytes[at]=bound.held[at]},
    clientWaitSync:()=>assert.fail('waits for the card'),getParameter:()=>assert.fail('asks the card'),getError:()=>assert.fail('asks the card')}
  const renderer={target:null,getRenderTarget(){return this.target},getContext:()=>gl,state:{bindFramebuffer(){}}}
  return {gl,log,syncs,renderer}
}

test('a copy is taken in the frame after the one that saw its fence pass, once', () => {
  const {log,syncs,renderer}=card(),r=readback()
  assert.equal(r.take(),null);assert.equal(r.busy,false)
  assert.equal(r.copy(renderer,[[11,0,2,2],[22,0,1,1]]),true);assert.equal(r.busy,true)
  assert.equal(r.copy(renderer,[[1,1,1,1]]),false,'one at a time')
  assert.equal(r.take(),null);assert.equal(r.take(),null)
  syncs[0].passed=true
  assert.equal(r.take(),null,'seen passed: not in this frame yet');assert.ok(!log.some(l=>l.startsWith('read')))
  const bytes=r.take();assert.equal(bytes.length,20);assert.equal(bytes[0],11);assert.equal(bytes[16],22)
  assert.equal(syncs[0].gone,true);assert.equal(r.busy,false);assert.equal(r.take(),null)
})

test('two buffers take turns, each made once and right before its first write', () => {
  const {log,syncs,renderer}=card(),r=readback()
  for(let i=0;i<4;i++){r.copy(renderer,[[i,0,6,6]]);syncs[i].passed=true;r.take();assert.equal(r.take()[0],i)}
  assert.deepEqual(log,['make 1','write 1','fence','read 1','make 2','write 2','fence','read 2','write 1','fence','read 1','write 2','fence','read 2'])
  r.copy(renderer,[[0,0,2,2]]);assert.equal(log.at(-3),'make 1','another size')
})

test('nothing is copied while a picture beside the screen is bound, and lost graphics are forgotten', () => {
  const {renderer,syncs}=card(),r=readback()
  renderer.target={};assert.equal(r.copy(renderer,[[0,0,1,1]]),false);assert.equal(r.busy,false)
  renderer.target=null;assert.equal(r.copy(renderer,[]),false)
  r.copy(renderer,[[0,0,1,1]]);r.forget();assert.equal(r.busy,false)
  const again=card();assert.equal(r.copy(again.renderer,[[5,0,1,1]]),true);assert.equal(syncs.length,1);assert.equal(again.syncs.length,1)
})
const tick=()=>new Promise(r=>setImmediate(r))
test('B1982: small pictures of the screen are read by a worker, from the top of the picture down', async () => {
  const asked=[],sent=[],worker={postMessage(m){sent.push(m)},terminate(){worker.gone=true}}
  const canvas={width:100,height:50},renderer={target:null,domElement:canvas,getRenderTarget(){return this.target}}
  const r=beside(()=>worker,async(...a)=>{asked.push(a);return {close(){}}})
  assert.equal(r.copy(renderer,[[10,5,6,4],[0,0,2,2]]),true);assert.equal(r.busy,true);assert.equal(r.copy(renderer,[[0,0,1,1]]),false,'one at a time')
  assert.deepEqual(asked,[[canvas,10,41,6,4],[canvas,0,48,2,2]],'asked for in the same task, while the picture is still there')
  await tick();assert.equal(sent.length,1);assert.equal(r.take(),null)
  const bytes=new Uint8Array(8);worker.onmessage({data:{turn:sent[0].turn,bytes}});assert.equal(r.take(),bytes);assert.equal(r.busy,false);assert.equal(r.take(),null)
  r.copy(renderer,[[0,0,1,1]]);await tick();r.forget();worker.onmessage({data:{turn:sent[1].turn,bytes}});assert.equal(r.take(),null,'from before the graphics were lost')
  renderer.target={};assert.equal(r.copy(renderer,[[0,0,1,1]]),false)
})

test('B1982: a way of reading that is slow or broken gives place to the other, once', () => {
  let now=0;const made=[],way=(name,ms)=>()=>{const o={busy:false,broken:false,take(){now+=ms;return name},copy(){now+=ms;return true},forget(){},close(){o.closed=true}};made.push(o);return o}
  const quick=either([way('a',1),way('b',1)],true,()=>now);for(let i=0;i<20;i++)assert.equal(quick.take(),'a')
  const slow=either([way('a',SLOW),way('b',SLOW)],true,()=>now)
  for(let i=0;i<OFTEN;i++)assert.equal(slow.take(),'a')
  for(let i=0;i<9;i++)assert.equal(slow.take(),'b','kept, though slow too')
  assert.equal(made.at(-2).closed,true)
  assert.equal(either([way('a',1),way('b',1)],false,()=>now).take(),'b','elsewhere the old way')
  const broken=either([way('a',0),way('b',0)],true,()=>now);made.at(-1).broken=true;assert.equal(broken.busy,false);assert.equal(broken.way,1)
})
