// B2002: one submit a frame under WebGPU. A small device that does what a real one does: writes work at once, commands when
// they are submitted; so the order that three.js asked for can be compared with the order that comes out.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {oneSubmit,STORE} from '../public/webgpu-queue.js'

function world(){
  const log=[],listeners=[]
  class GPUBuffer{
    constructor(d){this.label=d.label;this.bytes=new Uint8Array(d.size)}
    destroy(){log.push('destroy '+this.label)}
    mapAsync(){log.push('map '+this.label);return Promise.resolve()}
  }
  class GPUTexture{destroy(){log.push('destroy texture')}}
  const queue={
    submit(list){log.push('submit '+list.length);for(const c of list)for(const f of c)f()},
    writeBuffer(b,to,data,from=0,count){
      const view=ArrayBuffer.isView(data),step=view?data.BYTES_PER_ELEMENT:1,size=count===undefined?data.byteLength-from*step:count*step
      b.bytes.set(new Uint8Array(view?data.buffer:data,(view?data.byteOffset:0)+from*step,size),to)
    },
    writeTexture(){log.push('texture')},copyExternalImageToTexture(){log.push('image')},onSubmittedWorkDone(){log.push('done');return Promise.resolve()}
  }
  const device={queue,createBuffer:d=>new GPUBuffer(d),addEventListener:(n,f)=>listeners.push(f),
    createCommandEncoder(){const c=[];return {copyBufferToBuffer(a,from,b,to,size){c.push(()=>b.bytes.set(a.bytes.subarray(from,from+size),to))},finish:()=>c}}}
  let end=null
  const one=oneSubmit(device,{later:f=>{end=f},classes:{GPUBuffer,GPUTexture}})
  const seen=[],b=new GPUBuffer({label:'b',size:STORE*2}),draw=()=>queue.submit([[()=>seen.push(new Float32Array(b.bytes.buffer)[0])]])
  return {log,queue,device,one,b,seen,draw,listeners,GPUBuffer,GPUTexture,frame(){const f=end;end=null;f?.()}}
}
const n=v=>new Float32Array([v])

test('each pass sees the numbers written before it, in one submit',()=>{
  const w=world()
  for(const v of [1,2,3]){w.queue.writeBuffer(w.b,0,n(v));w.draw()}
  assert.deepEqual(w.seen,[],'nothing goes out before the end of the frame')
  w.queue.writeBuffer(w.b,0,n(4));w.frame()
  assert.deepEqual(w.seen,[1,2,3]);assert.equal(w.log.filter(l=>l.startsWith('submit')).length,1)
  w.draw();w.frame();assert.equal(w.seen.at(-1),4,'a write after the last pass counts for the next frame')
  for(const v of [5,6]){w.queue.writeBuffer(w.b,0,n(v));w.draw()}
  w.frame();assert.deepEqual(w.seen,[1,2,3,4,5,6],'the stores are used again')
})
test('offsets and lengths count numbers of an array and bytes of the rest',()=>{
  const w=world(),all=new Float32Array([9,1,2,3,9])
  w.draw();w.queue.writeBuffer(w.b,4,all.subarray(1),1,2);w.queue.writeBuffer(w.b,16,all.buffer,4,8);w.queue.writeBuffer(w.b,32,new DataView(all.buffer,4),4,4);w.frame()
  const f=new Float32Array(w.b.bytes.buffer);assert.deepEqual([...f.subarray(0,9)],[0,2,3,0,1,2,0,0,2])
})
test('a large or crooked write goes straight out, after all that waits; many small ones take more stores',()=>{
  let w=world();w.queue.writeBuffer(w.b,0,n(1));w.draw();w.queue.writeBuffer(w.b,0,new Float32Array(STORE/4+1).fill(7))
  assert.deepEqual(w.seen,[1]);w.draw();w.frame();assert.deepEqual(w.seen,[1,7])
  w=world();w.draw();for(const v of [1,2,3]){w.queue.writeBuffer(w.b,0,new Float32Array(STORE/8+8).fill(v));w.draw()}
  w.frame();assert.deepEqual(w.seen,[0,1,2,3])
})
test('what waits goes out before a buffer is read or given back and before a picture is written',()=>{
  for(const f of [w=>w.b.mapAsync(1),w=>w.b.destroy(),w=>new w.GPUTexture().destroy(),w=>w.queue.writeTexture(),w=>w.queue.copyExternalImageToTexture(),w=>w.queue.onSubmittedWorkDone(),w=>w.one.send()]){
    const w=world();w.draw();f(w);assert.equal(w.log[0],'submit 1');assert.equal(w.seen.length,1);w.frame();assert.equal(w.seen.length,1)
  }
})
test('after a refused submit each goes out by itself again',()=>{
  const w=world(),warn=console.warn;console.warn=()=>{}
  try{w.listeners[0]({error:{message:'something else'}});assert.equal(w.one.on,true);w.draw();w.listeners[0]({error:{message:'Destroyed texture used in a submit.'}})}finally{console.warn=warn}
  assert.equal(w.one.on,false);assert.equal(w.seen.length,1);w.draw();assert.equal(w.seen.length,2)
})
test('whoever copies the canvas sends first',()=>{
  for(const [f,re] of [['hair.js',/plain\(renderer,scene,camera[^\n]*\n\s*renderer\.oneSubmit\?\.send\(\)/],['snaps.js',/renderer\.oneSubmit\?\.send\(\)[^\n]*\n[^]*?drawImage/]])assert.match(readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),re)
})
