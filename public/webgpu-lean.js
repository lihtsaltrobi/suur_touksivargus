// B1982: the same commands to the card with less work of the processor's. Loaded by webgpu-patch.js only.
//
// - slots(): what moves (a car's body, a wheel, a figure's bones) had a buffer of its own for its place, and each was sent by itself:
//   some 200 copies a picture. Here such things lie side by side in a few large buffers, and what has changed goes out in one
//   piece or a few, just before the commands that read it.
// - groups(): a pass that reads two pictures by turns (taa.js: the last one and this one) had its bind group made anew in every picture.
//   Those made before are kept and used again while everything in them is the same.
// - draws(): three.js's draw() without what the game never asks of it, and nothing set twice.
// - passes(): the effects' passes over the whole picture, some fourteen of them, each one triangle: without the search through a scene.
// B1982: 1 kB, not 8: in a drive half of what went out had not changed (48 kB a picture, now 33, for four more copies).
const ROOM=1<<18,NEAR=1024 // bytes of one large buffer; two changed places nearer than this go out as one piece
const UNIFORM=64,COPY_DST=8,READ=1,STAND=2 // (and 0: what moves)

export function slots(device,{room=ROOM,gone=globalThis.FinalizationRegistry}={}){
  const step=device.limits?.minUniformBufferOffsetAlignment??256,pages=[],last=[],free=new Map(),stats={slots:0,writes:0,bytes:0}
  const back=gone?new gone(s=>{const k=s.size+s.kind;free.get(k)?.push(s)??free.set(k,[s])}):null
  let any=false
  // owner: when it is gone its place is free again. kind: those of one kind lie together, in large buffers of their own.
  function take(bytes,owner,kind=0){
    const size=Math.ceil(bytes/16)*16,had=free.get(size+kind)?.pop()
    let s=had
    if(!s){
      const wide=Math.ceil(size/step)*step
      if(wide>room)return null
      let p=last[kind]
      if(!p||p.used+wide>room)pages.push(p=last[kind]={gpu:device.createBuffer({label:'places '+pages.length,size:room,usage:UNIFORM|COPY_DST}),bytes:new ArrayBuffer(room),used:0,dirty:new Uint8Array(room/step),from:Infinity,to:-1})
      s={page:p,gpu:p.gpu,at:p.used,size,kind,data:new Float32Array(p.bytes,p.used,size/4),cell:p.used/step,cells:wide/step}
      p.used+=wide;stats.slots++
    }
    back?.register(owner,s)
    return s
  }
  function touch(s){const p=s.page;p.dirty[s.cell]=1;if(s.cell<p.from)p.from=s.cell;if(s.cell+s.cells>p.to)p.to=s.cell+s.cells;p.dirty.fill(1,s.cell,s.cell+s.cells);any=true}
  // An array into its place; whether anything in it was new. (Of a wide one only the parts with something new go out.)
  const per=step/4
  function put(s,array){
    const {data,page:p}=s,n=Math.min(array.length,data.length);let end=-1
    for(let i=0;i<n;i++)if(data[i]!==array[i]){
      data[i]=array[i]
      if(i>=end){const c=s.cell+Math.floor(i/per);end=(c-s.cell+1)*per;p.dirty[c]=1;if(c<p.from)p.from=c;if(c>=p.to)p.to=c+1}
    }
    if(end<0)return false
    return any=true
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
// common(binding): whether it is an array that all programs share.
export function groups(backend,places,common=()=>false){
  const {device,bindingUtils:utils}=backend,create=utils.createBindGroup,make=device.createBindGroup,write=utils.updateBinding
  const kept=new WeakMap(),stats={made:0,again:0,moved:0,settled:0};let now=null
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
  // B1982: a block of numbers (a program's, a material's, a thing's place) and an array that all programs share lie there from the first:
  // some twenty of them were sent one by one in every picture. What came out the same does not go at all, and no new thing needs a
  // buffer of its own made. What all things of a program read is written in nearly every picture, so that lies together (READ); what is a
  // thing's own lies with others that stand (STAND) until it moves (adopt), so that the movers' places are side by side.
  // (Whole numbers stay out: their bytes may not be taken as fractions.)
  const whole=u=>/^(u?int|[iu]vec)/.test(u.getType?.())
  function settle(group){
    for(const b of group.bindings){
      if(!b.isUniformBuffer||!(b.isUniformsGroup?!b.uniforms.some(whole):common(b)))continue
      const d=backend.get(b);if(d.buffer)continue
      const s=places.take(b.byteLength,b,group.name==='render'?READ:STAND);if(!s)continue
      d.slot=s;d.buffer=s.gpu;places.put(s,b.buffer);stats.settled++
    }
  }
  utils.createBindGroup=function(group,layout){settle(group);const was=now;now=group;try{return create.call(this,group,layout)}finally{now=was}}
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
      const d=backend.get(b);if(d.slot&&d.slot.kind!==STAND)continue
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
    if(renderer.quiet)return // webgpu-ahead.js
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
// A pass (a scene with onePass set, its one thing drawn into a picture without a depth, over what is there) goes three.js's way until
// it has been drawn so once. After that only its numbers and pictures are looked at and sent, and it is drawn, as long as the
// material, its program and the picture it goes into are the same ones. suits(material): whether it reads the kinds of pictures its
// program was made for. What three.js knows of a pass (its context) is shared by all that go into a like picture, so all that differs
// between them (KEEP) is put there each time.
const KEEP=['textures','depthTexture','width','height','renderTarget','depth','stencil','activeCubeFace','activeMipmapLevel','occlusionQueryCount','viewport','scissor','clearColor','clearDepth','clearStencil','camera','sampleCount']
export function passes(renderer,suits=()=>true){
  const {backend}=renderer,full=renderer.render,kept=new WeakMap(),stats={on:true,quick:0,full:0},now={x:0,y:0},was={x:0,y:0}
  const room=v=>{const c=renderer._canvasTarget;v.x=c._width*c._pixelRatio;v.y=c._height*c._pixelRatio;return !c._scissorTest}
  function stands(e,material,to){
    const {o}=e,q=renderer._textures.get(to),t=to.texture,p=renderer._textures.get(t),program=o.pipeline&&backend.get(o.pipeline).pipeline
    return !!program&&e.version===material.version&&e.width===to.width&&e.height===to.height&&q.width===to.width&&q.height===to.height&&e.context.textures===q.textures&&q.sampleCount===e.context.sampleCount
      &&p.initialized===true&&p.version===t.version&&room(now)&&now.x===e.room.x&&now.y===e.room.y&&e.at.equals(to.viewport)&&suits(material)
  }
  function draw({o,ctx,context,view},scene){
    const {info,_nodes:nodes}=renderer,{nodeFrame}=nodes,id=nodeFrame.renderId,outer=renderer._currentRenderContext
    info.calls++;info.render.calls++;info.render.frameCalls++;nodeFrame.renderId=info.calls
    for(let i=0;i<KEEP.length;i++)ctx[KEEP[i]]=context[KEEP[i]]
    ctx.viewportValue.copy(view);ctx.viewportValue.minDepth=0;ctx.viewportValue.maxDepth=1
    renderer._currentRenderContext=ctx
    try{
      backend.beginRender(ctx)
      nodes.updateForRender(o);renderer._bindings.updateForRender(o)
      backend.draw(o,info)
      backend.finishRender(ctx)
    }finally{nodeFrame.renderId=id;renderer._currentRenderContext=outer}
    stats.quick++
  }
  // Drawn three.js's way, and looked at how.
  function learn(scene,camera,material,to,list){
    const {draw}=backend;let o=null,n=0
    backend.draw=function(q,info){if(q.scene===scene){o=q;n++}return draw.call(this,q,info)}
    try{full.call(renderer,scene,camera)}finally{backend.draw=draw}
    stats.full++;list.delete(to)
    const ctx=o?.context,state=o?.getNodeBuilderState()
    if(n!==1||o.material!==material||ctx.renderTarget!==to||ctx.scissor||ctx.clearColor||state.updateBeforeNodes?.length||state.updateAfterNodes?.length||!room(was))return
    const context={};for(const k of KEEP)context[k]=ctx[k]
    list.set(to,{o,ctx,context,view:ctx.viewportValue.clone(),at:to.viewport.clone(),width:to.width,height:to.height,version:material.version,room:{...was}})
  }
  renderer.render=function(scene,camera){
    if(!scene.onePass||!stats.on)return full.call(this,scene,camera)
    const to=this.getRenderTarget(),[mesh]=scene.children
    if(!to||this.autoClear||to.depthBuffer||to.stencilBuffer||to.textures.length!==1||scene.children.length!==1||!mesh.visible||backend.trackTimestamp)return full.call(this,scene,camera)
    const {material}=mesh
    let list=kept.get(material);if(!list)kept.set(material,list=new WeakMap())
    const e=list.get(to)
    if(e&&e.o.object===mesh&&e.o.camera===camera&&stands(e,material,to))draw(e,scene);else learn(scene,camera,material,to,list)
  }
  return stats
}
