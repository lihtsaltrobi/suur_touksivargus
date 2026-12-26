// B1982: the same commands to the card with less work of the processor's. Loaded by webgpu-patch.js only.
//
// - slots(): what moves (a car's body, a wheel, a figure's bones) had a buffer of its own for its place, and each was sent by itself:
//   some 200 copies a picture. Here such things lie side by side in a few large buffers, and what has changed goes out in one
//   piece or a few, just before the commands that read it.
// - groups(): a pass that reads two pictures by turns (taa.js: the last one and this one) had its bind group made anew in every picture.
//   Those made before are kept and used again while everything in them is the same.
// - draws(): three.js's draw() without what the game never asks of it, and nothing set twice.
const ROOM=1<<18,NEAR=8192 // bytes of one large buffer; two changed places nearer than this go out as one piece
const UNIFORM=64,COPY_DST=8

export function slots(device,{room=ROOM,gone=globalThis.FinalizationRegistry}={}){
  const step=device.limits?.minUniformBufferOffsetAlignment??256,pages=[],free=new Map(),stats={slots:0,writes:0,bytes:0}
  const back=gone?new gone(s=>{free.get(s.size)?.push(s)??free.set(s.size,[s])}):null
  let any=false
  // owner: when it is gone its place is free again.
  function take(bytes,owner){
    const size=Math.ceil(bytes/16)*16,had=free.get(size)?.pop()
    let s=had
    if(!s){
      const wide=Math.ceil(size/step)*step
      if(wide>room)return null
      let p=pages.at(-1)
      if(!p||p.used+wide>room)pages.push(p={gpu:device.createBuffer({label:'places '+pages.length,size:room,usage:UNIFORM|COPY_DST}),bytes:new ArrayBuffer(room),used:0,dirty:new Uint8Array(room/step),from:Infinity,to:-1})
      s={page:p,gpu:p.gpu,at:p.used,size,data:new Float32Array(p.bytes,p.used,size/4),cell:p.used/step,cells:wide/step}
      p.used+=wide;stats.slots++
    }
    back?.register(owner,s)
    return s
  }
  function touch(s){const p=s.page;p.dirty[s.cell]=1;if(s.cell<p.from)p.from=s.cell;if(s.cell+s.cells>p.to)p.to=s.cell+s.cells;p.dirty.fill(1,s.cell,s.cell+s.cells);any=true}
  // An array into its place; whether anything in it was new.
  function put(s,array){
    const {data}=s,n=Math.min(array.length,data.length);let fresh=false
    for(let i=0;i<n;i++)if(data[i]!==array[i]){data[i]=array[i];fresh=true}
    if(fresh)touch(s)
    return fresh
  }
  function flush(){
    if(!any)return
    any=false
    const near=NEAR/step
    for(const p of pages){
      if(p.to<0)continue
      const {dirty}=p
      for(let i=p.from;i<p.to;){
        if(!dirty[i]){i++;continue}
        let end=i+1;for(let k=end;k<p.to&&k-end<near;k++)if(dirty[k])end=k+1
        device.queue.writeBuffer(p.gpu,i*step,p.bytes,i*step,(end-i)*step);stats.writes++;stats.bytes+=(end-i)*step
        i=end
      }
      dirty.fill(0,p.from,p.to);p.from=Infinity;p.to=-1
    }
  }
  // All that is written during a render has to be there before its commands, and after those handed over earlier.
  const {queue}=device,submit=queue.submit
  queue.submit=function(list){flush();return submit.call(this,list)}
  return {take,touch,put,flush,stats}
}

const KEPT=4
const alike=(a,b)=>{const x=a.resource,y=b.resource;return x===y||!!x.buffer&&x.buffer===y.buffer&&x.offset===y.offset&&x.size===y.size}
export function groups(backend,places){
  const {device,bindingUtils:utils}=backend,create=utils.createBindGroup,make=device.createBindGroup,write=utils.updateBinding
  const kept=new WeakMap(),stats={made:0,again:0,moved:0};let now=null
  device.createBindGroup=function(d){
    const g=now;if(!g)return make.call(device,d)
    const {entries}=d
    for(let i=0;i<entries.length;i++){const b=g.bindings[i],s=b.isUniformBuffer&&backend.get(b).slot;if(s)entries[i].resource={buffer:s.gpu,offset:s.at,size:s.size}}
    let list=kept.get(g);if(!list)kept.set(g,list=[])
    for(const k of list)if(k.layout===d.layout&&k.entries.length===entries.length&&k.entries.every((e,i)=>alike(e,entries[i]))){stats.again++;return k.made}
    const made=make.call(device,d);stats.made++
    if(list.length===KEPT)list.shift()
    list.push({layout:d.layout,entries,made});return made
  }
  utils.createBindGroup=function(group,layout){const was=now;now=group;try{return create.call(this,group,layout)}finally{now=was}}
  utils.updateBinding=function(binding){
    const {slot}=backend.get(binding)
    if(!slot)return write.call(this,binding)
    places.put(slot,binding.buffer);if(binding.updateRanges.length)binding.clearUpdateRanges()
  }
  // Moves blocks of a thing's (its place, its bones) into the shared buffers, for good. of: [block, what its place belongs to]:
  // blocks of the same owner share one (a figure's bones, read by its skin, its outline and its shadows).
  const owned=new WeakMap()
  function adopt(o,of){
    const list=o.getBindings()
    for(const [b,owner] of of){
      const d=backend.get(b);if(d.slot)continue
      let s=owned.get(owner)
      if(!s||s.size<b.byteLength){s=places.take(b.byteLength,owner);if(!s)continue;owned.set(owner,s)}
      d.slot=s;places.put(s,b.buffer);places.touch(s)
      const g=list.find(g=>g.bindings.includes(b)),q=backend.get(g)
      q.groups=q.versions=undefined;q.group=utils.createBindGroup(g,q.layout.layoutGPU);stats.moved++
    }
  }
  return {adopt,stats}
}

export function draws(renderer){
  const {backend}=renderer,full=backend.draw,{pipelineUtils}=backend,told=new WeakSet()
  backend.draw=function(o,info){
    const {object,context,material}=o,at=this.get(context),pass=at.currentPass
    if(!pass||at.occlusionQuerySet!==undefined||o.camera.isArrayCamera||object.isBatchedMesh||context.stencil&&material.stencilWrite||o.geometry.indirect){
      if(pass){pipelineUtils._activePipelines.delete(pass);at.currentSets.pipeline=null}
      return full.call(this,o,info)
    }
    const {pipeline}=this.get(o.pipeline);if(!pipeline)return
    const p=o.getDrawParameters();if(!p)return
    const sets=at.currentSets,{bindingGroups,attributes}=sets
    const corners=o.getVertexBuffers()
    for(let i=0;i<corners.length;i++)if(attributes[i]!==corners[i]&&!this.get(corners[i]).buffer){
      // Never made: without it the corners of the thing before would be drawn.
      renderer._geometries.updateForRender(o)
      if(!this.get(corners[i]).buffer){if(!told.has(object)){told.add(object);console.warn('[webgpu-lean] no corners on the card: '+(object.name||object.type)+'/'+(material.name||material.type))}return}
    }
    if(sets.pipeline!==pipeline){pass.setPipeline(pipeline);sets.pipeline=pipeline}
    const groups=o.getBindings()
    for(let i=0;i<groups.length;i++){const g=groups[i],k=g.index;if(bindingGroups[k]!==g.id){pass.setBindGroup(k,this.get(g).group);bindingGroups[k]=g.id}}
    for(let i=0;i<corners.length;i++){const c=corners[i];if(attributes[i]!==c){pass.setVertexBuffer(i,this.get(c).buffer);attributes[i]=c}}
    const index=o.getIndex(),{vertexCount,instanceCount,firstVertex}=p
    if(index){
      if(sets.index!==index){pass.setIndexBuffer(this.get(index).buffer,index.array instanceof Uint16Array?'uint16':'uint32');sets.index=index}
      pass.drawIndexed(vertexCount,instanceCount,firstVertex,0,0)
    }else pass.draw(vertexCount,instanceCount,firstVertex,0)
    info.update(object,vertexCount,instanceCount)
  }
}
