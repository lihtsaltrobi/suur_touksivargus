// own/frame.js (B2297–B2299, docs/own-renderer.md): the picture, made by the game's own renderer. It takes the place of three.js's WebGPURenderer and answers what the
// game asks of that: render, setRenderTarget, compile, info … It goes through the scene, asks own/text.js for each material's program and own/store.js for what lies on
// the card, and writes the passes. three.js's data classes only; nothing of its renderer.
//
// All passes of one picture go into one list of commands, sent when the page's work for the picture is done (flush). What changes between two of them (the camera, the
// patches' shared values) gets a new place in the ring for each pass, so none of them reads another's.
import * as T from '../vendor/three.core.min.js'
import {squares} from '../webgpu-points.js'
import {fit,refit} from '../vertex-fit.js'
import {layoutOf,indexFormat} from './store-rules.js'
import {castSide,farFirst,fixedOf,lay,lightsOf,partOf,solidFirst,stateKey} from './rules.js'

const COMMON=512*4,EYE=64 // numbers in the common block and in the camera's
const PLAIN=T.Object3D.prototype.onBeforeRender,AFTER=T.Object3D.prototype.onAfterRender

export function makeRenderer({canvas,context,device,store,programOf,format='bgra8unorm',later=f=>queueMicrotask(f),say=console,counts={count:0,waiting:0},noted=()=>{},patience={on:false}}){
  const info={frame:0,calls:0,autoReset:true,programs:[],memory:store.info,render:{frame:0,calls:0,frameCalls:0,drawCalls:0,triangles:0,points:0,lines:0},
    update(object,count,instances=1){
      const r=info.render;r.drawCalls++;r.calls++
      if(object.isPoints)r.points+=count*instances;else if(object.isLineSegments)r.lines+=instances*count/2;else if(object.isLine)r.lines+=instances*(count-1);else r.triangles+=instances*(count/3)
    },
    reset(){const r=info.render;r.calls=r.frameCalls=r.drawCalls=r.triangles=r.points=r.lines=0}}
  let width=canvas.width,height=canvas.height,ratio=1,target=null,encoder=null,asked=false,depthWanted=true,samplesWanted=4,viewport=null
  const clearing={color:new T.Color(0),alpha:1},stats={passes:0,draws:0,held:0,later:0,stood:0,failed:0,left:{}}
  const groups=new Map() // the layouts of the binding groups, by what is in them
  const told=new Set()

  // ---- commands ----
  function commands(){
    if(!encoder){
      encoder=device.createCommandEncoder({label:'picture'})
      if(!asked){asked=true;later(()=>{asked=false;flush()})}
    }
    return encoder
  }
  // Out to the card with all that was written for this picture.
  function flush(){
    if(!encoder)return
    const list=encoder.finish();encoder=null
    store.flush();device.queue.submit([list]);store.end?.();flushes++ // (the ring begins anew: what was laid in it is asked for again)
  }

  // ---- layouts ----
  const MOVING={type:'uniform',hasDynamicOffset:true}
  const passLayout=device.createBindGroupLayout({label:'pass',entries:[{binding:0,visibility:3,buffer:MOVING},{binding:1,visibility:3,buffer:MOVING}]})
  const drawLayout=device.createBindGroupLayout({label:'draw',entries:[{binding:0,visibility:3,buffer:MOVING}]})
  const boneLayout=device.createBindGroupLayout({label:'bones',entries:[{binding:0,visibility:1,buffer:MOVING}]})
  const VIEWS={'2d':'2d',cube:'cube','2d-array':'2d-array',depth:'2d','depth-ms':'2d'}
  function textureLayout(list){
    const key=list.map(t=>t.binding+t.kind+t.sampler).join()
    let g=groups.get(key)
    if(!g){
      const entries=[]
      for(const t of list){
        const depth=t.kind==='depth'||t.kind==='depth-ms'
        if(!VIEWS[t.kind])throw new Error('own renderer: no kind of texture '+t.kind)
        entries.push({binding:t.binding,visibility:3,texture:{sampleType:depth?'depth':t.sampler==='near'||!t.sampler?'unfilterable-float':'float',viewDimension:VIEWS[t.kind],multisampled:t.kind==='depth-ms'}})
        if(t.sampler)entries.push({binding:t.binding+1,visibility:3,sampler:{type:t.sampler==='compare'?'comparison':t.sampler==='near'||depth?'non-filtering':'filtering'}})
      }
      groups.set(key,g=device.createBindGroupLayout({label:'textures '+key,entries}))
    }
    return g
  }

  // ---- programs and pipelines ----
  // What a program needs of the renderer, once: its layout and its shader modules.
  function dressed(program){
    if(program.dress)return program.dress
    const textures=textureLayout(program.textures),d=program.dress={textures,
      layout:device.createPipelineLayout({bindGroupLayouts:[passLayout,textures,drawLayout,...(program.bones?[boneLayout]:[])]}),
      vertex:device.createShaderModule({label:'v '+program.key.slice(0,60),code:program.vertex}),fragment:program.fragment?device.createShaderModule({label:'f '+program.key.slice(0,60),code:program.fragment}):null,pipelines:new Map()}
    info.programs.push(program)
    for(const c of program.commons)commonsKnown.set(c.at,c)
    return d
  }
  const attributeOf=(a,object,geometry)=>a.name==='instanceMatrix'?object.instanceMatrix:a.name==='instanceColor'?object.instanceColor:geometry.attributes[a.name]
  function corners(program,object,geometry){
    return program.attributes.map(a=>{
      const q=attributeOf(a,object,geometry);if(!q)throw new Error('no attribute '+a.name)
      return {stepMode:a.each?'instance':'vertex',arrayStride:layoutOf(q).stride,attributes:a.parts.map(p=>({format:p.format,offset:p.offset,shaderLocation:p.location}))}
    })
  }
  // The pipeline of a thing; not made yet: {ready:false}. now: it is made here and the picture waits for it (a pass of our own over the whole picture).
  function pipelineOf(program,geometry,material,side,turned,object,to,now){
    const d=dressed(program),buffers=corners(program,object,geometry),key=stateKey(material,side,turned,object,to)+buffers.map(b=>b.arrayStride).join()
    let p=d.pipelines.get(key)
    if(p&&(p.ready||!now))return p
    const f=fixedOf(material,side,turned,object,to)
    const what={label:program.key.slice(0,60),layout:d.layout,vertex:{module:d.vertex,entryPoint:'main',buffers},primitive:f.primitive,multisample:f.multisample,...(f.depthStencil?{depthStencil:f.depthStencil}:{}),
      ...(d.fragment?{fragment:{module:d.fragment,entryPoint:'main',targets:f.targets}}:{})}
    if(!p)d.pipelines.set(key,p={ready:false,gpu:null,failed:false,promise:null})
    counts.count++
    if(now||!device.createRenderPipelineAsync){p.gpu=device.createRenderPipeline(what);p.ready=true;return p}
    counts.waiting++
    p.promise=device.createRenderPipelineAsync(what).then(g=>{p.gpu=g;p.ready=true},e=>{p.failed=true;stats.failed++;wrong(material,e)}).then(()=>{counts.waiting--;if(to.shadow)later(()=>city?.shadows())})
    noted(p.promise);return p
  }
  function wrong(material,e){
    const line=(material.name||material.type)+': '+(e?.message??e)
    if(!told.has(line)){told.add(line);say.error('[own renderer] '+line)}
  }

  // ---- the shared values ----
  const commonsKnown=new Map() // by their place
  const common=new Float32Array(COMMON),before=new Float32Array(COMMON);let commonAt=null,commonOf=-1,flushes=0
  function commonBlock(){
    common.set(before)
    for(const c of commonsKnown.values())lay(common,c.at,c.type,c.wrapper.value)
    let same=commonOf===flushes&&commonAt!==null
    for(let i=0;same&&i<COMMON;i++)if(common[i]!==before[i])same=false
    if(same)return commonAt
    before.set(common);const b=store.ring(COMMON);b.view.set(common);commonOf=flushes
    return commonAt=b
  }
  const seen=new T.Matrix4()
  // view, projection, both, the camera's place in the world, the picture's size, near and far (own/text.js reads them so).
  function eyeBlock(camera,w,h){
    const b=store.ring(EYE),{view}=b
    view.set(camera.matrixWorldInverse.elements,0);view.set(camera.projectionMatrix.elements,16);view.set(seen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements,32)
    const e=camera.matrixWorld.elements;view[48]=e[12];view[49]=e[13];view[50]=e[14];view[51]=info.frame;view[52]=w;view[53]=h;view[54]=camera.near;view[55]=camera.far
    return b
  }

  // ---- the walk ----
  const spare=[];let used=0
  const point=new T.Vector4(),frustum=new T.Frustum()
  const listOf=()=>({opaque:[],transparent:[],lights:[],n:0,push(object,geometry,material,groupOrder,z,group){
    const i=spare[used++]??={};i.id=object.id;i.object=object;i.geometry=geometry;i.material=material;i.groupOrder=groupOrder;i.renderOrder=object.renderOrder;i.z=z;i.group=group??null
    ;(material.transparent===true?this.transparent:this.opaque).push(i)
  },pushLight(l){this.lights.push(l)}})
  // Into the list goes what draws by itself. (draw-list.js puts its own search in this one's place for the game's scene.)
  function project(o,camera,groupOrder,list,clipping){
    if(!o.visible)return
    if(o.layers.test(camera.layers)){
      if(o.isGroup)groupOrder=o.renderOrder
      else if(o.isLOD){if(o.autoUpdate===true)o.update(camera)}
      else if(o.isLight)list.pushLight(o)
      else if(o.isSprite){
        if(!o.frustumCulled||frustum.intersectsSprite(o)){point.setFromMatrixPosition(o.matrixWorld).applyMatrix4(seen);if(o.material.visible)list.push(o,o.geometry,o.material,groupOrder,point.z,null,clipping)}
      }else if(o.isMesh||o.isLine||o.isPoints){
        if(!o.frustumCulled||frustum.intersectsObject(o)){
          const {geometry,material}=o
          const s=o.boundingSphere!==undefined?(o.boundingSphere===null&&o.computeBoundingSphere(),o.boundingSphere):(geometry.boundingSphere===null&&geometry.computeBoundingSphere(),geometry.boundingSphere)
          if(s)point.set(s.center.x,s.center.y,s.center.z,1);else point.set(0,0,0,1)
          point.applyMatrix4(o.matrixWorld).applyMatrix4(seen)
          if(Array.isArray(material)){for(const group of geometry.groups){const m=material[group.materialIndex];if(m?.visible)list.push(o,geometry,m,groupOrder,point.z,group,clipping)}}
          else if(material.visible)list.push(o,geometry,material,groupOrder,point.z,null,clipping)
        }
      }
    }
    for(let i=0;i<o.children.length;i++)project(o.children[i],camera,groupOrder,list,clipping)
  }

  // ---- what is not there yet ----
  // B1674: no picture waits for a program while one plays. A thing of the city that is met for the first time is left out until its own is there; one that
  // changed its looks is drawn as it was; a road and the ground have a stand-in. The texts made for one picture take MOST ms at most (gpu-patient.js FIRST).
  const MOST=3
  let city=null,spent=0,spentAt=-1
  const inCity=scene=>!!city&&(scene===city.scene||scene.isShadowStage===true)
  const gone=new WeakSet(),leaves=e=>gone.add(e.target) // materials that were given back: their pictures are too
  const waits=scene=>patience.on&&inCity(scene)
  const full=()=>{if(spentAt!==info.frame){spentAt=info.frame;spent=0}return spent>=MOST}
  // The state it was last drawn with whose pipeline is there still.
  const former=(object,s,turn)=>states.get(object)?.find(q=>q!==s&&q.kind===s.kind&&q.part===s.part&&q.drawn&&q.pipes[turn]?.ready&&q.geometry===object.geometry&&!gone.has(q.material))

  // ---- a thing ----
  const states=new WeakMap() // by the thing: its state for each material and kind of pass
  function stateOf(object,material,kind,part){
    let all=states.get(object);if(!all)states.set(object,all=[])
    for(let i=0;i<all.length;i++){const s=all[i];if(s.material===material&&s.kind===kind&&s.part===part)return s}
    const s={material,kind,part,program:null,version:-1,geometry:null,attributes:0,tint:null,takes:null,passKey:'',pipes:[null,null],sides:[-1,-1],turned:false,to:'',looks:-1,drawn:false}
    if(all.length>8)all.shift() // one that changes its material all the time
    if(!material.hasEventListener?.('dispose',leaves))material.addEventListener?.('dispose',leaves)
    all.push(s);return s
  }
  const most=device.limits?.maxVertexBuffers??8
  const room=o=>o.isInstancedMesh?most-(o.instanceColor?1:0)-1:most,count=g=>{let n=0;for(const _ in g.attributes)n++;return n}
  const fresh=(s,object,geometry,material,pass)=>!!s.program&&s.version===material.version&&s.geometry===geometry&&s.attributes===count(geometry)&&s.tint===(object.instanceColor??null)&&s.takes===object.receiveShadow&&s.passKey===pass.key
  // Its program, asked for again only when something it is made of has changed.
  function programFor(s,object,geometry,material,scene,pass){
    if(fresh(s,object,geometry,material,pass))return s.program
    const free=room(object)
    if(geometry.packed===undefined||geometry.packedAt!==count(geometry)||free<geometry.packedFor)fit(geometry,free)
    s.program=programOf(material,object,scene,pass)
    s.version=material.version;s.geometry=geometry;s.attributes=count(geometry);s.tint=object.instanceColor??null;s.takes=object.receiveShadow;s.passKey=pass.key;s.pipes[0]=s.pipes[1]=null
    return s.program
  }
  const bones=new WeakMap() // the ring's block of a skeleton in this picture
  function bonesOf(skeleton,room){
    let b=bones.get(skeleton)
    if(b&&b.of===flushes&&b.frame===info.frame&&b.room===room)return b
    skeleton.update();b=store.ring(room*16);const from=skeleton.boneMatrices;b.view.set(from.length>room*16?from.subarray(0,room*16):from)
    b.of=flushes;b.frame=info.frame;b.room=room;bones.set(skeleton,b);return b
  }
  const eye={camera:null,scene:null,renderer:null},drawn={count:0,first:0,instances:1},offsets=[0]
  const square=squares(()=>target?.height??height,()=>ratio)
  function draw(at,item,scene,camera,pass){
    let {object,geometry,material}=item
    if(object.isPoints&&material.isPointsMaterial){object=square(object);geometry=object.geometry;material=object.material}
    if(object.onBeforeRender!==PLAIN)object.onBeforeRender(api,scene,camera,geometry,material,item.group)
    object.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,object.matrixWorld);object.normalMatrix.getNormalMatrix(object.modelViewMatrix)
    const over=scene.overrideMaterial;if(over)material=over
    if(pass.kind==='shadow')material=object.customDepthMaterial??material
    try{
      if(material.transparent===true&&material.side===T.DoubleSide&&material.forceSinglePass===false&&pass.kind!=='shadow'){one(at,item,object,geometry,material,scene,camera,pass,T.BackSide,0);one(at,item,object,geometry,material,scene,camera,pass,T.FrontSide,1)}
      else one(at,item,object,geometry,material,scene,camera,pass,pass.kind==='shadow'?castSide(object.material.isMaterial?object.material:material):material.side,0)
    }catch(e){wrong(material,e);stats.left[material.name||material.type]=(stats.left[material.name||material.type]??0)+1}
    if(object.onAfterRender!==AFTER)object.onAfterRender(api,scene,camera,geometry,material,item.group)
  }
  // The pipeline a thing is drawn with, or null while it is on its way.
  function readyPipe(s,object,geometry,material,scene,pass,side,turn){
    const wait=waits(scene)
    if(!fresh(s,object,geometry,material,pass)){
      if(wait&&full()){stats.later++;return null}
      const t=performance.now();try{programFor(s,object,geometry,material,scene,pass)}finally{full();spent+=performance.now()-t}
    }
    const turned=object.isMesh===true&&object.matrixWorld.determinant()<0,looks=looksOf(material)
    let p=s.pipes[turn]
    // Behind the loading screen nothing waits, and nobody sees what is left out; in play the passes over the picture must be whole.
    const now=patience.on&&!inCity(scene)
    if(!p||s.turned!==turned||s.sides[turn]!==side||s.to!==pass.to.key||s.looks!==looks||now&&!p.ready){
      if(s.turned!==turned||s.to!==pass.to.key||s.looks!==looks)s.pipes[0]=s.pipes[1]=null
      p=s.pipes[turn]=pipelineOf(s.program,geometry,material,side,turned,object,pass.to,now);s.turned=turned;s.sides[turn]=side;s.to=pass.to.key;s.looks=looks
    }
    return p.ready?p:null
  }
  function one(at,item,object,geometry,material,scene,camera,pass,side,turn){
    if(!partOf(object,geometry,item.group,drawn))return
    let s=stateOf(object,material,pass.kind,item.group?item.group.start:-1),p=readyPipe(s,object,geometry,material,scene,pass,side,turn)
    if(!p){
      stats.held++
      const was=former(object,s,turn)
      if(was){s=was;p=was.pipes[turn];material=was.material;stats.stood++}
      else{
        const plain=pass.kind==='colour'&&patience.on&&city?.hasStandIn?.(material)?city.standIn(material,info.frame):null;if(!plain)return
        s=stateOf(object,plain,pass.kind,-1);p=readyPipe(s,object,geometry,plain,scene,pass,plain.side,turn);if(!p)return
        material=plain;stats.stood++
      }
    }
    const {program}=s;s.drawn=true
    if(geometry.packed)refit(geometry)
    const {gpu}=at
    if(at.pipeline!==p.gpu)gpu.setPipeline(at.pipeline=p.gpu)
    if(!at.head){gpu.setBindGroup(0,store.group(passLayout,[whole(0,at.eye,EYE),whole(1,at.common,COMMON)]),[at.eye.at,at.common.at]);at.head=true}
    const things=store.group(program.dress.textures,entriesOf(program,material,object))
    if(at.things!==things)gpu.setBindGroup(1,at.things=things)
    const own=store.ring(Math.max(program.own.size,4));eye.camera=camera;eye.scene=scene
    for(const f of program.own.fields)lay(own.view,f.at,f.type,f.read(object,material,eye))
    offsets[0]=own.at;gpu.setBindGroup(2,store.group(drawLayout,[whole(0,own,Math.max(program.own.size,4))]),offsets)
    if(program.bones){const b=bonesOf(object.skeleton,program.bones);offsets[0]=b.at;gpu.setBindGroup(3,store.group(boneLayout,[whole(0,b,program.bones*16)]),offsets)}
    program.attributes.forEach((a,i)=>{
      const q=attributeOf(a,object,geometry);if(!q)throw new Error('no attribute '+a.name)
      const b=store.buffer(q,q===object.instanceMatrix||q===object.instanceColor?object:geometry,false),from=q.data?q.offset*q.data.array.BYTES_PER_ELEMENT:0
      if(at.corners[i]!==b||at.froms[i]!==from){gpu.setVertexBuffer(i,b,from);at.corners[i]=b;at.froms[i]=from}
    })
    const {index}=geometry
    if(index){const b=store.buffer(index,geometry,true);if(at.index!==b)gpu.setIndexBuffer(at.index=b,indexFormat(index));gpu.drawIndexed(drawn.count,drawn.instances,drawn.first,0,0)}
    else gpu.draw(drawn.count,drawn.instances,drawn.first,0)
    info.update(object,drawn.count,drawn.instances);stats.draws++
  }
  // What of a material may change without a new version and still needs another pipeline.
  const looksOf=m=>(m.blending<<8)+(+m.transparent<<7)+(+m.depthWrite<<6)+(+m.depthTest<<5)+(+m.colorWrite<<4)+m.depthFunc
  // A block of the ring as a group takes it: the buffer from its start, as long as the block is; where it lies is told with the draw.
  const whole=(binding,b,n)=>({binding,resource:{buffer:b.buffer,offset:0,size:Math.ceil(n/4)*16}})
  const entries=[]
  function entriesOf(program,material,object){
    entries.length=0
    for(const t of program.textures){const q=t.read(material,object)??null;entries.push({binding:t.binding,resource:store.texture(q).view});if(t.sampler)entries.push({binding:t.binding+1,resource:store.sampler(q,t.sampler)})}
    return entries
  }

  // ---- a pass ----
  const toOf=r=>{
    const views=store.target(r,samplesWanted,depthWanted),{formats:{colour,depth},samples}=views
    return {views,formats:colour,depth,samples,key:views.key??=[colour.join('+'),depth??'',samples].join()}
  }
  const painted=new T.Color()
  let depth=0
  function render(scene,camera){
    if(depth>8)throw new Error('own renderer: pictures within pictures without end')
    depth++;info.calls++;info.render.frameCalls++
    try{
      if(camera.coordinateSystem!==T.WebGPUCoordinateSystem){camera.coordinateSystem=T.WebGPUCoordinateSystem;camera.updateProjectionMatrix()}
      if(scene.matrixWorldAutoUpdate===true)scene.updateMatrixWorld()
      if(camera.parent===null&&camera.matrixWorldAutoUpdate===true)camera.updateMatrixWorld()
      const into=target
      if(scene.isScene===true)scene.onBeforeRender(api,scene,camera,into)
      const from=used,list=listOf();search(scene,camera,list)
      const to=toOf(into),pass=passOf(scene,list,to,into)
      paint(scene,camera,list,to,pass,into)
      if(depth===1){for(let i=0;i<used;i++){const q=spare[i];q.object=q.geometry=q.material=q.group=null}used=0}else used=Math.max(used,from)
      if(into)for(const t of into.textures)if(t.generateMipmaps)store.mips(t,commands())
      if(scene.isScene===true)scene.onAfterRender(api,scene,camera,into)
    }finally{depth--}
  }
  function search(scene,camera,list){
    seen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(seen,camera.coordinateSystem,camera.reversedDepth)
    api._projectObject(scene,camera,0,list,null)
  }
  function passOf(scene,list,to,into){
    const shadow=scene.isShadowStage===true,lights=shadow?NOLIGHTS:lightsOf(list.lights),screen=!into
    const p={kind:shadow?'shadow':'colour',target:into,screen,samples:to.samples,tone:screen?api.toneMapping:0,srgb:screen&&api.outputColorSpace===T.SRGBColorSpace,fog:shadow?null:scene.fog,lights,to:shadow?{...to,shadow:true}:to,key:''}
    p.key=[p.kind,+screen,p.tone,+p.srgb,p.fog?p.fog.isFogExp2?2:1:0,lights.key,to.key].join('|');return p
  }
  const NOLIGHTS=lightsOf([])
  function paint(scene,camera,list,to,pass,into){
    const {views}=to,shadow=pass.kind==='shadow',back=shadow?null:scene.background
    let clear=api.autoClear,colour=clearing.color,alpha=clearing.alpha
    if(back?.isColor){colour=pass.srgb?painted.copy(back).convertLinearToSRGB():back;alpha=1;clear=true}else if(back)throw new Error('own renderer: no background '+back.constructor.name)
    const emptyColour=clear&&api.autoClearColor,emptyDepth=clear&&api.autoClearDepth
    if(shadow){list.opaque.push(...list.transparent);list.transparent.length=0}
    else{list.opaque.sort(solidFirst);list.transparent.sort(farFirst)}
    const w=into?into.width:width,h=into?into.height:height
    const gpu=commands().beginRenderPass({label:pass.kind,
      colorAttachments:views.colour.map((view,i)=>({view,...(views.resolve?.[i]?{resolveTarget:views.resolve[i]}:{}),clearValue:{r:colour.r*alpha,g:colour.g*alpha,b:colour.b*alpha,a:alpha},loadOp:emptyColour?'clear':'load',storeOp:'store'})),
      ...(views.depth?{depthStencilAttachment:{view:views.depth,depthClearValue:1,depthLoadOp:emptyDepth?'clear':'load',depthStoreOp:'store'}}:{})})
    stats.passes++
    const v=into?into.viewport:viewport
    if(v&&(v.x||v.y||v.z!==w||v.w!==h))gpu.setViewport(v.x,v.y,v.z,v.w,0,1)
    const at={pass:true,gpu,pipeline:null,things:null,head:false,index:null,corners:[],froms:[],eye:null,common:null}
    // (Each shared value is read here, after the scene's own hooks have set it and before anything is drawn.)
    tellScene(scene,camera,pass);at.eye=eyeBlock(camera,w,h)
    // A program that is met for the first time may bring new shared values: they are laid before the block goes out.
    makeReady(list,scene,camera,pass);at.common=commonBlock()
    try{
      for(const i of list.opaque)draw(at,i,scene,camera,pass)
      for(const i of list.transparent)draw(at,i,scene,camera,pass)
    }finally{gpu.end()}
  }
  function makeReady(list,scene,camera,pass){
    for(const l of [list.opaque,list.transparent])for(const item of l){
      const {object}=item,own=pass.kind==='shadow'?object.customDepthMaterial??scene.overrideMaterial??item.material:scene.overrideMaterial??item.material
      if(object.isPoints&&own.isPointsMaterial)continue
      const s=stateOf(object,own,pass.kind,item.group?item.group.start:-1)
      if(fresh(s,object,item.geometry,own,pass)||waits(scene)&&full())continue
      const t=performance.now();try{dressed(programFor(s,object,item.geometry,own,scene,pass))}catch(e){wrong(own,e)}finally{full();spent+=performance.now()-t}
    }
  }
  // What own/text.js's shared values read of the scene that is drawn now.
  const now={scene:null,camera:null,pass:null,exposure:1}
  function tellScene(scene,camera,pass){now.scene=scene;now.camera=camera;now.pass=pass;now.exposure=api.toneMappingExposure}

  // The programs and pipelines of what is in `part`, for the scene it will be drawn in; the promise answers when all are there.
  function compileAsync(part,camera,scene=part){
    const into=target,to=toOf(into),lights=listOf(),made=[]
    scene.traverseVisible(o=>{if(o.isLight)lights.pushLight(o)})
    const pass=passOf(scene,lights,to,into)
    part.traverse(o=>{
      if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite))return
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        let object=o,geometry=o.geometry,material=m
        if(o.isPoints&&m.isPointsMaterial){object=square(o);geometry=object.geometry;material=object.material}
        try{
          const s=stateOf(object,material,pass.kind,-1),program=programFor(s,object,geometry,material,scene,pass),turned=object.isMesh===true&&object.matrixWorld.determinant()<0
          for(const side of material.transparent&&material.side===T.DoubleSide&&!material.forceSinglePass?[T.BackSide,T.FrontSide]:[material.side])made.push(pipelineOf(program,geometry,material,side,turned,object,to,false))
        }catch(e){wrong(material,e)}
      }
    })
    return Promise.all(made.map(p=>p.promise)).then(()=>part)
  }

  const kept=new WeakMap()
  const api={
    isWebGPURenderer:true,isOwnRenderer:true,domElement:canvas,info,stats,
    autoClear:true,autoClearColor:true,autoClearDepth:true,autoClearStencil:true,
    toneMapping:T.NoToneMapping,toneMappingExposure:1,outputColorSpace:T.SRGBColorSpace,coordinateSystem:T.WebGPUCoordinateSystem,reversedDepthBuffer:false,
    localClippingEnabled:false,clippingPlanes:[],sortObjects:true,shadowMap:{enabled:false,type:T.PCFShadowMap,autoUpdate:true,needsUpdate:false},debug:{checkShaderErrors:false},
    backend:{device,isWebGPUBackend:true},store,now,flush,commands,
    capabilities:{getMaxAnisotropy:()=>16,maxTextureSize:device.limits?.maxTextureDimension2D??8192,isWebGL2:false},
    // GLSL's depth for the passes that go from the picture back into the world (taa.js, speed-blur.js).
    glDepth:new T.Matrix4().set(1,0,0,0,0,1,0,0,0,0,2,-1,0,0,0,1),
    _projectObject:project,render,compileAsync,compile(part,camera,scene){compileAsync(part,camera,scene);return new Set()},
    getContext:()=>context,getMaxAnisotropy:()=>16,
    setRenderTarget(t){target=t??null},getRenderTarget:()=>target,
    setPixelRatio(r){if(r!==ratio){const w=width/ratio,h=height/ratio;ratio=r;api.setSize(w,h,false)}},getPixelRatio:()=>ratio,
    setSize(w,h,style=true){
      width=Math.max(1,Math.floor(w*ratio));height=Math.max(1,Math.floor(h*ratio));viewport=null
      if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height
      if(style&&canvas.style){canvas.style.width=w+'px';canvas.style.height=h+'px'}
    },
    getSize:v=>v.set(width/ratio,height/ratio),getDrawingBufferSize:v=>v.set(width,height).floor(),
    setViewport(x,y,w,h){if(x.isVector4)({x,y,z:w,w:h}=x);viewport=new T.Vector4(x,y,w,h).multiplyScalar(ratio)},getViewport:v=>v.copy(viewport??new T.Vector4(0,0,width/ratio,height/ratio)),
    setClearColor(c,a=1){clearing.color.set(c);clearing.alpha=a},getClearColor:c=>c.copy(clearing.color),setClearAlpha(a){clearing.alpha=a},getClearAlpha:()=>clearing.alpha,
    clear(colour=true,deep=true){
      const {views}=toOf(target),{color:c,alpha:a}=clearing
      commands().beginRenderPass({label:'clear',colorAttachments:views.colour.map((view,i)=>({view,...(views.resolve?.[i]?{resolveTarget:views.resolve[i]}:{}),clearValue:{r:c.r*a,g:c.g*a,b:c.b*a,a},loadOp:colour?'clear':'load',storeOp:'store'})),
        ...(views.depth?{depthStencilAttachment:{view:views.depth,depthClearValue:1,depthLoadOp:deep?'clear':'load',depthStoreOp:'store'}}:{})}).end()
    },
    clearColor(){api.clear(true,false)},clearDepth(){api.clear(false,true)},
    initTexture(t){store.texture(t)},
    // The canvas smoothed (4×) and with a depth, for a scene drawn straight to it, or plain, for a last pass that only fills it (bloom.js, plain.js).
    smoothCanvas(on){samplesWanted=on?4:1;depthWanted=on},
    properties:{get(o){let q=kept.get(o);if(!q)kept.set(o,q={});return q}},
    state:{},setTransparentSort(){},setOpaqueSort(){},
    // One picture of the page begins.
    next(){info.frame++;if(info.autoReset)info.reset()},
    // The pipelines met so far, and whether all are there (the loading screen waits for them).
    get busy(){return counts.waiting>0},
    // The game's scene and what is told when a shadow that was left out of a kept map can be drawn (patient.js).
    city(scene,shadows,patient,stand){city={scene,shadows,stats:patient,...stand}},
    firsts:{get spent(){return spent}},
    dispose(){flush();store.lost?.()}
  }
  eye.renderer=api
  return api
}
