// B2002: one submit a frame under WebGPU. three.js submits the commands of every render by itself: the shadow map, the
// city, each of bloom's small passes, some 16 times a frame, and each time the browser and the driver have work of their
// own with it. Here the finished commands wait and go out together, in the order they came.
//
// What made that unsafe: queue.writeBuffer() works at once, before all commands that are submitted later. The passes write
// their numbers into the same buffers in turn, so commands held back would all have seen the last ones. So as long as
// commands wait, a write waits with them: its bytes go into one buffer of our own (the store), and a copy from there into
// the right place stands between the commands before it and those after it. The order is the one three.js asked for.
//
// All goes out at the end of the frame's work (a microtask: the page's code has run, and the canvas is not yet shown) or
// before whatever must not overtake it: a texture written, a buffer or texture given back, a buffer to be read, and
// send() before the canvas is copied into another one.
export const STORE=1<<20 // bytes of one store; a larger write goes straight out, after all that waits
const COPY_SRC=4,COPY_DST=8
// classes: GPUBuffer and GPUTexture of this page; later: when the frame's work is done. Both for the tests.
export function oneSubmit(device,{later=f=>queueMicrotask(f),classes=globalThis}={}){
  const {queue}=device,plain=(o,n)=>{const f=o[n];return f&&function(...a){return f.apply(this,a)}}
  const submit=plain(queue,'submit').bind(queue),write=plain(queue,'writeBuffer').bind(queue)
  // submits: those that went out; held: the lists three.js handed over; writes, bytes: those that waited.
  const stats={submits:0,held:0,writes:0,bytes:0}
  const stores=[]
  let waiting=[],copies=null,at=0,asked=false,on=true
  function send(){
    if(!waiting.length)return
    if(copies){waiting.push(copies.finish());copies=null}
    // Queued behind the frames before, which have read the stores by then: the same ones serve every frame.
    for(const s of stores)if(s.used){write(s.buffer,0,s.bytes,0,s.used);s.used=0}
    const all=waiting;waiting=[];at=0;stats.submits++
    submit(all)
  }
  function storeFor(size){
    for(;;at++){
      const s=stores[at]??=({used:0,bytes:new Uint8Array(STORE),buffer:device.createBuffer({label:'store '+at,size:STORE,usage:COPY_SRC|COPY_DST})})
      if(s.used+size<=STORE)return s
    }
  }
  queue.submit=list=>{
    if(!on)return submit(list)
    if(copies){waiting.push(copies.finish());copies=null}
    for(const c of list)waiting.push(c)
    stats.held++
    if(!asked){asked=true;later(()=>{asked=false;send()})}
  }
  queue.writeBuffer=(buffer,to,data,from=0,count)=>{
    if(!waiting.length)return write(buffer,to,data,from,count)
    // Offsets and lengths count elements for an array of numbers and bytes for the rest, as the browser takes them.
    const view=ArrayBuffer.isView(data),step=view&&data.BYTES_PER_ELEMENT||1,size=count===undefined?data.byteLength-from*step:count*step
    if(size>STORE||size%4||to%4){send();return write(buffer,to,data,from,count)}
    if(!size)return
    const s=storeFor(size)
    s.bytes.set(new Uint8Array(view?data.buffer:data,(view?data.byteOffset:0)+from*step,size),s.used)
    copies??=device.createCommandEncoder({label:'writes that waited'})
    copies.copyBufferToBuffer(s.buffer,s.used,buffer,to,size)
    s.used+=size;stats.writes++;stats.bytes+=size
  }
  // What the commands that wait may still need as it was, or what needs them done.
  const first=(o,names)=>{for(const n of names){const f=plain(o,n);if(f)o[n]=function(...a){if(waiting.length)send();return f.apply(this,a)}}}
  first(queue,['writeTexture','copyExternalImageToTexture','onSubmittedWorkDone'])
  if(classes.GPUBuffer)first(classes.GPUBuffer.prototype,['destroy','mapAsync'])
  if(classes.GPUTexture)first(classes.GPUTexture.prototype,['destroy'])
  // One bad command refuses all that goes out with it, the whole frame instead of one pass: then each goes by itself again.
  device.addEventListener?.('uncapturederror',e=>{
    if(!on||!/submit/i.test(e.error?.message||''))return
    on=false;send();console.warn('[webgpu-queue] a submit was refused; from now on each render goes out by itself')
  })
  return {send,stats,get on(){return on},set on(v){if(!v)send();on=!!v}}
}
