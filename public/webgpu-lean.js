// B1982: the same commands to the card with less work of the processor's. Loaded by webgpu-patch.js only.
//
// - slots(): what moves (a car's body, a wheel, a figure's bones) had a buffer of its own for its place, and each was sent by itself:
//   some 200 copies a picture. Here such things lie side by side in a few large buffers, and what has changed goes out in one
//   piece or a few, just before the commands that read it.
// - groups(): a pass that reads two pictures by turns (taa.js: the last one and this one) had its bind group made anew in every picture.
//   Those made before are kept and used again while everything in them is the same.
// - draws(): three.js's draw() without what the game never asks of it, and nothing set twice. What was drawn by the same commands some
//   times is recorded, each thing by itself, and those that follow one another are played by one command.
// - passes(): the effects' passes over the whole picture, some fourteen of them, each one triangle: without the search through a scene.
// B1982: 1 kB, not 8: in a drive half of what went out had not changed (48 kB a picture, now 33, for four more copies).
import {drawnTable} from './on-key.js'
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
  const kept=drawnTable(),stats={made:0,again:0,moved:0,settled:0};let now=null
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

// B1982: a thing that moves is drawn by the same commands as in the picture before: only its numbers are others, and they lie in a buffer.
// Yet its program, its two or three groups, its three to five buffers of corners were set anew each time, some 240 things a picture. Now
// what is drawn waits until something else goes into the pass, and is then cut into runs where a thing's own number says so (EACH): one
// that comes or goes, or changes its place in the order, touches the run it is in and no other, and one that has just changed stands by
// itself. A run that is as it was some times is recorded and played by one command; until then each of its things goes by a recording of
// its own. A thing is as it was while all its commands were made of is the same, which is looked at each time: comparisons, without a search.
const SURE=4,OFTEN=32,EACH=8,LONG=40,ONES=6,ALONE=12 // times a run comes alike before it is recorded, at the most so many; things in a run, about and at the most; recordings made in one picture; times a thing is drawn alike before it has its own
export function draws(renderer){
  const {backend}=renderer,full=backend.draw,{pipelineUtils}=backend,told=new WeakSet(),stats={on:!!backend.device?.createRenderBundleEncoder,played:0,runs:0,single:0,made:0,direct:0}
  const {finishRender,copyFramebufferToTexture:copy,delete:drop,beginBundle,finishBundle}=backend;let at=-1,left=0,ids=0
  const none=()=>({attributes:{},bindingGroups:[],pipeline:null,index:null})
  // Whether the note of a thing still holds (tuum-draws.js).
  stats.same=o=>{const p=o.getDrawParameters();return o.one!==undefined&&p!==null&&same(o.one,o,p,o.getIndex())}
  const same=(r,o,p,index)=>{
    if(r.pipe!==o.pipeline||r.program.pipeline!==r.made||r.groups!==o.getBindings()||r.corners!==o.getVertexBuffers()||r.index!==index||r.count!==p.vertexCount||r.instances!==p.instanceCount||r.first!==p.firstVertex||r.held!==null&&r.held.buffer!==r.numbers)return false
    const {sets,bound,shapes,buffers}=r
    for(let i=0;i<sets.length;i++)if(sets[i].group!==bound[i])return false
    for(let i=0;i<shapes.length;i++)if(shapes[i].buffer!==buffers[i])return false
    return true
  }
  function note(o,p,index){
    const r=o.one??={id:++ids,cut:ids%EACH===0,due:false,version:0,age:0,need:ALONE,own:null,run:null,sets:[],bound:[],shapes:[],buffers:[]}
    if(r.own)r.need=Math.min(r.need*2,OFTEN*8)
    r.own=null;r.age=0;r.version++;r.pipe=o.pipeline;r.program=backend.get(o.pipeline);r.made=r.program.pipeline
    r.groups=o.getBindings();r.corners=o.getVertexBuffers();r.index=index;r.count=p.vertexCount;r.instances=p.instanceCount;r.first=p.firstVertex
    r.held=index?backend.get(index):null;r.numbers=r.held?.buffer
    r.sets.length=r.bound.length=r.groups.length;r.shapes.length=r.buffers.length=r.corners.length
    for(let i=0;i<r.groups.length;i++)r.bound[i]=(r.sets[i]=backend.get(r.groups[i])).group
    for(let i=0;i<r.corners.length;i++)r.buffers[i]=(r.shapes[i]=backend.get(r.corners[i])).buffer
    return r
  }
  // The note as it is now, made anew when it no longer holds; null: nothing to draw, or not on the card yet.
  stats.noted=o=>{
    const p=o.getDrawParameters();if(!p||!backend.get(o.pipeline).pipeline)return null
    const index=o.getIndex();if(o.one!==undefined&&same(o.one,o,p,index))return o.one
    for(const c of o.getVertexBuffers())if(!backend.get(c).buffer)return null
    return note(o,p,index)
  }
  // The commands of one thing: what is not set yet and nothing twice.
  function put(e,r,sets){
    const {bindingGroups,attributes}=sets,{groups,bound,corners,buffers,index}=r
    if(sets.pipeline!==r.made)e.setPipeline(sets.pipeline=r.made)
    for(let i=0;i<groups.length;i++){const g=groups[i],k=g.index;if(bindingGroups[k]!==g.id){e.setBindGroup(k,bound[i]);bindingGroups[k]=g.id}}
    for(let i=0;i<corners.length;i++)if(attributes[i]!==corners[i]){e.setVertexBuffer(i,buffers[i]);attributes[i]=corners[i]}
    if(index){
      if(sets.index!==index){e.setIndexBuffer(r.numbers,index.array instanceof Uint16Array?'uint16':'uint32');sets.index=index}
      e.drawIndexed(r.count,r.instances,r.first,0,0)
    }else e.draw(r.count,r.instances,r.first,0)
  }
  function record(list,ctx){
    const {frame}=renderer.info
    if(frame!==at){at=frame;left=ONES}
    if(left<1)return null
    left--;stats.made++
    const e=pipelineUtils.createBundleEncoder(ctx,'run'),sets=none()
    for(const r of list)put(e,r,sets)
    return e.finish()
  }
  // A run by its first thing: its recording, once it has come alike often enough (more often the next time, if that did not last).
  // It knows its things by their numbers only: a thing kept the last run it was the first of, that one its things, each of these a run of its
  // own from before…, a chain with the corners of streets long gone.
  function runOf(list,i,j,ctx){
    const {run}=list[i],n=j-i;let as=run!==null&&run.of.length===n
    for(let k=0;as&&k<n;k++)if(run.of[k]!==list[i+k].id||run.versions[k]!==list[i+k].version)as=false
    if(!as){
      const q=list[i].run??={of:[],versions:[],age:0,need:SURE,bundle:null,played:0}
      if(q.bundle){q.need=q.played>q.need*4?SURE:Math.min(q.need*2,OFTEN);q.bundle=null}
      q.of.length=q.versions.length=n;q.age=q.played=0
      for(let k=0;k<n;k++){q.of[k]=list[i+k].id;q.versions[k]=list[i+k].version}
      return null
    }
    if(run.bundle===null){
      if(++run.age<run.need)return null
      if((run.bundle=record(list.slice(i,j),ctx))===null)return null
    }
    run.played++
    return run.bundle
  }
  // What waits is drawn before anything else goes into its pass.
  const play=[],flush=backend.playOnes=q=>{
    const {waits,currentPass:pass}=q
    if(waits===undefined||!waits.length)return
    const go=()=>{if(play.length){pass.executeBundles(play);play.length=0;q.currentSets=none()}}
    for(let i=0,j;i<waits.length;i=j){
      j=i+1;if(waits[i].age>=SURE)while(j<waits.length&&!waits[j].cut&&waits[j].age>=SURE&&j-i<LONG)j++
      const bundle=j-i>1?runOf(waits,i,j,q.of):null
      if(bundle){play.push(bundle);stats.runs++;stats.played+=j-i;continue}
      for(let k=i;k<j;k++){
        const r=waits[k]
        if(r.own===null&&r.age>=r.need)r.own=record([r],q.of)
        if(r.own!==null){play.push(r.own);stats.single++}
        else{go();put(pass,r,q.currentSets);stats.direct++}
      }
    }
    for(const r of waits)r.due=false
    go();waits.length=0
  }
  if(stats.on){
    backend.finishRender=function(ctx){flush(this.get(ctx));return finishRender.call(this,ctx)}
    backend.copyFramebufferToTexture=function(p,ctx,area){flush(this.get(ctx));return copy.call(this,p,ctx,area)}
    backend.beginBundle=function(ctx){this.get(ctx).recording=true;return beginBundle.call(this,ctx)}
    backend.finishBundle=function(ctx,to){this.get(ctx).recording=false;return finishBundle.call(this,ctx,to)}
    // (What is let go no longer holds its buffer, for those who remember it.)
    backend.delete=function(x){const d=this.data.get(x);if(d!==undefined){d.buffer=undefined;d.group=undefined}if(x===lately)lately=null;return drop.call(this,x)}
  }
  let lately=null,its=null // the last context asked for, and what is known of it
  const dataOf=ctx=>{if(ctx!==lately){its=backend.get(ctx);lately=ctx}return its}
  // Whether it is drawn as the last time. (What makes a thing go three.js's way never changes in one that has gone this one.)
  function again(o,info){
    const r=o.one,at=dataOf(o.context)
    if(!at.currentPass||at.recording===true||at.occlusionQuerySet!==undefined)return false
    const p=o.getDrawParameters()
    if(p===null||!same(r,o,p,o.getIndex()))return false
    r.age++;r.due=true;at.of=o.context;(at.waits??=[]).push(r)
    info.update(o.object,r.count,r.instances)
    return true
  }
  backend.draw=function(o,info){
    if(renderer.quiet)return // webgpu-ahead.js
    if(stats.on&&o.one!==undefined&&again(o,info))return
    const {object,context,material}=o,at=this.get(context),pass=at.currentPass
    if(!pass||at.occlusionQuerySet!==undefined||o.camera.isArrayCamera||object.isBatchedMesh||context.stencil&&material.stencilWrite||o.geometry.indirect){
      if(pass){if(at.recording!==true)flush(at);pipelineUtils._activePipelines.delete(pass);at.currentSets.pipeline=null}
      return full.call(this,o,info)
    }
    const {pipeline}=this.get(o.pipeline);if(!pipeline)return
    const p=o.getDrawParameters();if(!p)return
    const index=o.getIndex(),waits=stats.on&&at.recording!==true;let r=o.one
    if(r===undefined||!same(r,o,p,index)){
      if(r?.due)flush(at) // (drawn before in this pass, by other numbers)
      const corners=o.getVertexBuffers()
      for(let i=0;i<corners.length;i++)if(!this.get(corners[i]).buffer){
        // Never made: without it the corners of the thing before would be drawn.
        renderer._geometries.updateForRender(o)
        if(!this.get(corners[i]).buffer){if(!told.has(object)){told.add(object);console.warn('[webgpu-lean] no corners on the card: '+(object.name||object.type)+'/'+(material.name||material.type))}return}
      }
      r=note(o,p,index)
    }else if(waits)r.age++
    if(waits){at.of=context;r.due=true;(at.waits??=[]).push(r)}
    else put(pass,r,at.currentSets)
    info.update(object,r.count,r.instances)
  }
  return stats
}
// A pass (a scene with onePass set, its one thing drawn into a picture without a depth, over what is there) goes three.js's way until
// it has been drawn so once. After that only its numbers and pictures are looked at and sent, and it is drawn, as long as the
// material, its program and the picture it goes into are the same ones. suits(material): whether it reads the kinds of pictures its
// program was made for. What three.js knows of a pass (its context) is shared by all that go into a like picture, so all that differs
// between them (KEEP) is put there each time.
const KEEP=['textures','depthTexture','width','height','renderTarget','depth','stencil','activeCubeFace','activeMipmapLevel','occlusionQueryCount','viewport','scissor','clearColor','clearDepth','clearStencil','camera','sampleCount']
export function passes(renderer,suits=()=>true){
  const {backend}=renderer,full=renderer.render,kept=new WeakMap(),stats={on:true,screen:true,quick:0,full:0},now={x:0,y:0},was={x:0,y:0}
  const room=v=>{const c=renderer._canvasTarget;v.x=c._width*c._pixelRatio;v.y=c._height*c._pixelRatio;return !c._scissorTest}
  // B1982: and the one that ends on the screen (null): its picture is another each time, which three.js's beginRender() asks for.
  const screen={},laid=[],lay=()=>{const c=renderer._canvasTarget,v=c._viewport,l=laid;l[0]=c;l[1]=v.x;l[2]=v.y;l[3]=v.width;l[4]=v.height;l[5]=renderer.currentSamples;l[6]=renderer.currentToneMapping;l[7]=renderer.currentColorSpace;l[8]=renderer.depth;l[9]=renderer.stencil;return l}
  function stands(e,material,to){
    if(to===null){
      if(!e.o.pipeline||!backend.get(e.o.pipeline).pipeline||e.version!==material.version||!stats.screen||!room(now)||now.x!==e.room.x||now.y!==e.room.y||!suits(material))return false
      const l=lay();for(let i=0;i<l.length;i++)if(l[i]!==e.lay[i])return false
      return true
    }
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
    stats.full++;list.delete(to??screen)
    const ctx=o?.context,state=o?.getNodeBuilderState()
    if(n!==1||o.material!==material||(ctx.renderTarget??null)!==to||ctx.scissor||ctx.clearColor||state.updateBeforeNodes?.length||state.updateAfterNodes?.length||!room(was))return
    const context={};for(const k of KEEP)context[k]=ctx[k]
    if(to===null)list.set(screen,{o,ctx,context,view:ctx.viewportValue.clone(),version:material.version,room:{...was},lay:lay().slice()})
    else list.set(to,{o,ctx,context,view:ctx.viewportValue.clone(),at:to.viewport.clone(),width:to.width,height:to.height,version:material.version,room:{...was}})
  }
  renderer.render=function(scene,camera){
    if(!scene.onePass||!stats.on)return full.call(this,scene,camera)
    const to=this.getRenderTarget(),[mesh]=scene.children
    if(this.autoClear||(to?to.depthBuffer||to.stencilBuffer||to.textures.length!==1:this._getFrameBufferTarget?.()!==null)||scene.children.length!==1||!mesh.visible||backend.trackTimestamp)return full.call(this,scene,camera)
    const {material}=mesh
    let list=kept.get(material);if(!list)kept.set(material,list=new WeakMap())
    const e=list.get(to??screen)
    if(e&&e.o.object===mesh&&e.o.camera===camera&&stands(e,material,to))draw(e,scene);else learn(scene,camera,material,to,list)
  }
  return stats
}
