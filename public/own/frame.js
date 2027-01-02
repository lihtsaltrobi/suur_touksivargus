// own/frame.js (B2297–B2299, docs/own-renderer.md): the picture, made by the game's own renderer. It takes the place of three.js's WebGPURenderer and answers what the
// game asks of that: render, setRenderTarget, compile, info … It goes through the scene, asks own/text.js for each material's program and own/store.js for what lies on
// the card, and writes the passes. three.js's data classes only; nothing of its renderer.
//
// All passes of one picture go into one list of commands, sent when the page's work for the picture is done (flush). What changes between two of them (the camera, the
// patches' shared values) gets a new place in the ring for each pass, so none of them reads another's.
import * as T from '../kit/three.js'
import {CAMERA,HEAD,ROOM,fillCamera,fillHead,fillOwn,standsSo,refit,sourceOf,squares} from './text.js'
import {layoutOf,indexFormat} from './store-rules.js'
import {castSide,farFirst,fixedOf,lightsOf,partOf,solidFirst,stateKey} from './rules.js'
import {FIRST,firstRoom,inTurn} from '../gpu-patient.js'
import {standing} from './standing.js'
import {ahead} from './ahead.js'
import {caster} from '../shadow-rules.js'

const COMMON=4*ROOM,EYE=CAMERA.size // numbers in the common block and in the camera's
const PLAIN=T.Object3D.prototype.onBeforeRender,AFTER=T.Object3D.prototype.onAfterRender,UNCAST=T.Object3D.prototype.onBeforeShadow,CASTED=T.Object3D.prototype.onAfterShadow
const CASTS=new T.MeshDepthMaterial({blending:T.NoBlending})

export function makeRenderer({canvas,context,device,store,text,format='bgra8unorm',later=f=>queueMicrotask(f),say=console,counts={count:0,waiting:0},noted=()=>{},patience={on:false}}){
  const info={frame:0,calls:0,autoReset:true,programs:[],memory:store.info,render:{frame:0,calls:0,frameCalls:0,drawCalls:0,triangles:0,points:0,lines:0},
    update(object,count,instances=1){
      const r=info.render;r.drawCalls++;r.calls++
      if(object.isPoints)r.points+=count*instances;else if(object.isLineSegments)r.lines+=instances*count/2;else if(object.isLine)r.lines+=instances*(count-1);else r.triangles+=instances*(count/3)
    },
    last:null, // the counts of the picture before this one, for whoever asks between two (pace.js)
    reset(){const r=info.render;if(r.drawCalls)info.last={...r};r.calls=r.frameCalls=r.drawCalls=r.triangles=r.points=r.lines=0}}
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
        entries.push({binding:t.binding,visibility:3,texture:{sampleType:depth?'depth':t.sampler?'float':'unfilterable-float',viewDimension:VIEWS[t.kind],multisampled:t.kind==='depth-ms'}})
        if(t.sampler)entries.push({binding:t.binding+1,visibility:3,sampler:{type:t.sampler==='compare'?'comparison':'filtering'}})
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
    return d
  }
  function corners(program,object,geometry){
    return program.attributes.map(a=>{
      const q=sourceOf(a.name,object,geometry);if(!q)throw new Error('no attribute '+a.name)
      return {stepMode:a.each?'instance':'vertex',arrayStride:layoutOf(q).stride,attributes:a.parts.map(p=>({format:p.format,offset:p.offset,shaderLocation:p.location}))}
    })
  }
  // B2456: the driver makes what it is asked for in turn, and a first picture asks for a hundred at once. The ground and the roads, which are
  // drawn with a plain stand-in until then, came 66th and were plain the longest; of what one picture asks for they go first.
  let asks=null;const plains=new WeakSet() // (and what stands in for them before them, as in play)
  function order(what,first){
    if(!city||patience.on)return device.createRenderPipelineAsync(what) // (in play the stand-in is asked for first, then what it stands for)
    if(!asks){asks=[];queueMicrotask(()=>{const all=asks;asks=null;for(const a of inTurn(all))try{device.createRenderPipelineAsync(a.what).then(a.done,a.not)}catch(e){a.not(e)}})}
    return new Promise((done,not)=>asks.push({what,first,done,not}))
  }
  // The pipeline of a thing; not made yet: {ready:false}. now: it is made here and the picture waits for it (a pass of our own over the whole picture).
  function pipelineOf(program,geometry,material,side,turned,object,to,now){
    // (What casts writes its depth whatever its own material says: a villa's shadow is cast by a mesh that nobody sees.)
    const look=to.shadow?CASTS:material,d=dressed(program),buffers=corners(program,object,geometry),key=stateKey(look,side,turned,object,to)+buffers.map(b=>b.arrayStride).join()
    let p=d.pipelines.get(key)
    if(p?.what&&!bare){device.sooner?.(p.what);p.what=null} // (asked for beforehand, and now wanted)
    if(p&&(p.ready||!now))return p
    const f=fixedOf(look,side,turned,object,to)
    const what={label:(look.name||look.type)+' '+program.key.slice(0,60),layout:d.layout,vertex:{module:d.vertex,entryPoint:'main',buffers},primitive:f.primitive,multisample:f.multisample,...(f.depthStencil?{depthStencil:f.depthStencil}:{}),
      ...(d.fragment?{fragment:{module:d.fragment,entryPoint:'main',targets:f.targets}}:{})}
    if(!p)d.pipelines.set(key,p={ready:false,gpu:null,failed:false,promise:null})
    counts.count++
    if(now||!device.createRenderPipelineAsync){p.gpu=device.createRenderPipeline(what);p.ready=true;return p}
    counts.waiting++;tell('programs');if(city)city.stats.waiting=counts.waiting
    if(bare){what.beforehand=true;p.what=what}
    p.promise=order(what,!bare&&(plains.has(material)||!!city?.hasStandIn?.(material))).then(g=>{p.gpu=g;p.ready=true},e=>{p.failed=true;stats.failed++;wrong(material,e)}).then(()=>{counts.waiting--;if(city)city.stats.waiting=counts.waiting;if(to.shadow)later(()=>city?.shadows())})
    noted(p.promise);return p
  }
  function wrong(material,e){
    const line=(material.name||material.type)+': '+(e?.message??e)
    if(!told.has(line)){told.add(line);say.error('[own renderer] '+line)}
  }

  // ---- the shared values ----
  // The block all programs read (own/places.js): laid anew only when a number of it has changed since the pass before.
  const common=new Float32Array(COMMON);let commonAt=null,commonOf=-1,flushes=0,castFor=-1,changes=0
  function commonBlock(pass,scene){
    // The sun's maps of one picture are drawn one after another, and nothing their programs read changes between them.
    const cast=pass.kind==='shadow'
    if(cast&&castFor===info.frame&&commonOf===flushes)return commonAt
    castFor=cast?info.frame:-1
    const same=!text.write(common);if(!same)changes++
    // The city's picture and the sun's maps have it in a place of its own, which their recordings know (standing.js).
    const at=cast?ownPlace(shadowPlaces,'common',COMMON):recorded(scene)?ownPlace(picturePlaces,'common',COMMON):null
    if(at&&(at.version===changes||at.used!==flushes)){ // (changed within one picture: the first ones keep what they have)
      if(at.version!==changes){at.place.view.set(common);store.touch(at.place);at.version=changes}
      at.used=commonOf=flushes;return commonAt=at.place
    }
    if(same&&commonAt&&commonOf===flushes)return commonAt
    commonAt=store.ring(COMMON);commonAt.view.set(common);commonOf=flushes
    return commonAt
  }
  // Blocks that keep their place from picture to picture: by what they are of.
  const picturePlaces=new Map(),shadowPlaces=new Map(),recorded=scene=>!!api.bundles?.on&&!!city&&scene===city.scene&&api.bundles.now()
  function ownPlace(all,of,size){let q=all.get(of);if(!q)all.set(of,q={place:store.lease(size,all),used:-1,version:-1});return q}
  const seen=new T.Matrix4()
  const eyeNow=new Float32Array(EYE)
  function eyeBlock(camera,w,h,all,into){
    if(!all){const b=store.ring(EYE);fillCamera(b.view,camera,w,h);return b}
    fillCamera(eyeNow,camera,w,h)
    const q=ownPlace(all,into??'screen',EYE),v=q.place.view;let same=q.used>=0
    for(let i=0;same&&i<EYE;i++)if(v[i]!==eyeNow[i])same=false
    // (Two cameras into one target in one picture: the second has no place of its own.)
    if(!same&&q.used===flushes){const b=store.ring(EYE);b.view.set(eyeNow);return b}
    if(!same){v.set(eyeNow);store.touch(q.place)}
    q.used=flushes;return q.place
  }

  // ---- the walk ----
  const spare=[];let used=0
  const point=new T.Vector4(),frustum=new T.Frustum()
  const listOf=()=>({opaque:[],transparent:[],lights:[],n:0,push(object,geometry,material,groupOrder,z,group){
    const i=spare[used++]??={};i.id=object.id;i.object=object;i.geometry=geometry;i.material=material;i.groupOrder=groupOrder;i.renderOrder=object.renderOrder;i.z=z;i.group=group??null;i.state=null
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
  // changed its looks is drawn as it was; a road and the ground have a stand-in. The texts made for one picture take `most` ms at most (gpu-patient.js FIRST).
  let city=null,keep=null,spent=0,spentAt=-1,most=FIRST,behind=0,leftAt=-1,news=0,early=null,quiet=false,there=false,bare=false
  // Counted here and in what the game shows of it (test.patient): the pictures of dev/shots.mjs wait until nothing is held.
  const tell=n=>{stats[n]=(stats[n]??0)+1;if(city)city.stats[n]=(city.stats[n]??0)+1}
  const inCity=scene=>!!city&&(scene===city.scene||scene.isShadowStage===true||scene.beside===true) // beside: the mirrors' (cab-mirror.js, B2114)
  const gone=new WeakSet(),leaves=e=>gone.add(e.target) // materials that were given back: their pictures are too
  const waits=scene=>patience.on&&inCity(scene)
  const full=()=>{if(spentAt!==info.frame){spentAt=info.frame;spent=news=firsts.made=0;behind=leftAt===info.frame-1?behind+1:0}return spent>=most}
  // The state it was last drawn with whose pipeline is there still.
  // Also in another shape than it had then (a car that was hit), where that one's numbers lie the same way.
  const former=(object,s,turn,scene,pass)=>states.get(object)?.find(q=>q!==s&&q.kind===s.kind&&q.part===s.part&&q.drawn&&q.to===pass.to.key&&q.pipes[turn]?.ready&&!gone.has(q.material)&&(q.geometry===object.geometry||text.known?.(q.material,object,scene,pass)===q.program))

  // ---- a thing ----
  const states=new WeakMap() // by the thing: its state for each material and kind of pass
  const STATES=32 // of one thing at most: the triangle of the glow (bloom.js) has ten in every picture, and with fewer places each was made anew each time
  function stateOf(object,material,kind,part){
    let all=states.get(object);if(!all)states.set(object,all=[])
    for(let i=0;i<all.length;i++){const s=all[i];if(s.material===material&&s.kind===kind&&s.part===part)return s}
    const s={material,kind,part,program:null,version:-1,geometry:null,attributes:0,tint:null,takes:null,passKey:'',pipes:[null,null],sides:[-1,-1],turned:false,to:'',looks:-1,drawn:false,own:null,things:null,dress:null,restless:0,changes:0,count:0,first:0,many:0,seen:[],epoch:-1,corners:[],numbers:{of:null,r:null},old:null}
    if(all.length>=STATES)all.shift() // one that changes its material all the time
    if(!material.hasEventListener?.('dispose',leaves))material.addEventListener?.('dispose',leaves)
    all.push(s);return s
  }
  const count=g=>{let n=0;for(const _ in g.attributes)n++;return n}
  const fresh=(s,object,geometry,material,pass)=>!!s.program&&s.version===material.version&&s.geometry===geometry&&s.attributes===count(geometry)&&s.tint===(object.instanceColor??null)&&s.takes===object.receiveShadow&&s.passKey===pass.key
  // Its program, asked for again only when something it is made of has changed.
  function programFor(s,object,geometry,material,scene,pass){
    if(fresh(s,object,geometry,material,pass))return s.program
    s.program=text.programOf(material,object,scene,pass);text.remember?.()
    if(!s.drawn)news++
    settled(s,object,geometry,material,pass);return s.program
  }
  // As it was drawn until now: it is drawn so until its new pipeline is there. (A thing whose paint changes while it is looked at must not be gone
  // for some pictures: Firefox makes a program slowly.) Whatever its program, the common numbers lie the same way.
  function hold(s){
    if(s.drawn&&(s.pipes[0]?.ready||s.pipes[1]?.ready))s.old={...s,pipes:[...s.pipes],own:null,things:null,dress:null,seen:[],corners:[],numbers:{of:null,r:null},old:null}
  }
  function letGo(s){const {own}=s.old;if(own)store.free(own.place);s.old=null}
  // (Its own pipeline there and not used: there was no time in this picture to ask for the new program.)
  const asItWas=(s,object,geometry,turn,pass)=>{const q=s.drawn&&s.pipes[turn]?.ready?s:s.old;return q&&q.to===pass.to.key&&q.pipes[turn]?.ready&&q.geometry===geometry&&q.attributes<=count(geometry)&&(q.tint===null||!!object.instanceColor)&&!gone.has(q.material)?q:null}
  function settled(s,object,geometry,material,pass){
    hold(s)
    s.version=material.version;s.geometry=geometry;s.attributes=count(geometry);s.tint=object.instanceColor??null;s.takes=object.receiveShadow;s.passKey=pass.key;s.pipes[0]=s.pipes[1]=null
  }
  const bones=new WeakMap() // the ring's block of a skeleton in this picture
  function bonesOf(skeleton,room){
    let b=bones.get(skeleton)
    // (The ring hands the same places out again in every picture, so one of ours may be another figure's by now.)
    if(b&&b.whose===skeleton&&b.of===flushes&&b.frame===info.frame&&b.room===room)return b
    skeleton.update();b=store.ring(room*16);const from=skeleton.boneMatrices;b.view.set(from.length>room*16?from.subarray(0,room*16):from)
    b.whose=skeleton;b.of=flushes;b.frame=info.frame;b.room=room;bones.set(skeleton,b);return b
  }
  const eye={camera:null,scene:null,pass:null,renderer:null},drawn={count:0,first:0,instances:1},offsets=[0],places2=[0,0]
  const square=squares(()=>target?.height??height,()=>ratio)
  function draw(at,item,scene,camera,pass){
    let {object,geometry,material}=item;const casts=pass.kind==='shadow'
    if(object.isPoints&&material.isPointsMaterial){object=square(object);geometry=object.geometry;material=object.material}
    let went=null
    // B2325: of a square that came where nothing stood, what there was no time to make ready comes a few things a picture, not fifty at once.
    const loose=!casts&&!quiet&&early!==null&&patience.on&&early.loose.has(object),since=loose?performance.now():0
    if(loose){if(item.state?.drawn)early.loose.delete(object);else if(full()){leftAt=info.frame;return null}}
    if(object.onBeforeRender!==PLAIN)object.onBeforeRender(api,scene,camera,geometry,material,item.group)
    const over=scene.overrideMaterial;if(over)material=over
    // (Some cast with less of themselves than is drawn, or with more: a roof's edge, a grove far off.)
    if(casts&&object.onBeforeShadow!==UNCAST)object.onBeforeShadow(api,object,camera,camera,geometry,CASTS,item.group)
    try{
      if(material.transparent===true&&material.side===T.DoubleSide&&material.forceSinglePass===false&&pass.kind!=='shadow'){one(at,item,object,geometry,material,scene,camera,pass,T.BackSide,0);one(at,item,object,geometry,material,scene,camera,pass,T.FrontSide,1)}
      else went=one(at,item,object,geometry,material,scene,camera,pass,pass.kind==='shadow'?castSide(object.material.isMaterial?object.material:material):material.side,0)
    }catch(e){wrong(material,e);stats.left[material.name||material.type]=(stats.left[material.name||material.type]??0)+1}
    if(casts&&object.onAfterShadow!==CASTED)object.onAfterShadow(api,object,camera,camera,geometry,CASTS,item.group)
    if(object.onAfterRender!==AFTER)object.onAfterRender(api,scene,camera,geometry,material,item.group)
    if(loose)spent+=performance.now()-since
    return went
  }
  // The pipeline a thing is drawn with, or null while it is on its way.
  function readyPipe(s,object,geometry,material,scene,pass,side,turn){
    const wait=waits(scene)
    if(!fresh(s,object,geometry,material,pass)){
      // (A shadow's text costs little, and one left out has the kept maps drawn anew: gpu-patient.js.)
      // B2322: with the time up, one whose program is there all the same is drawn: a car in a new shape, another of a kind, was gone for a picture or more.
      if(wait&&pass.kind!=='shadow'&&full()){
        const t=performance.now(),q=spent<most+KNOWN?text.known?.(material,object,scene,pass)??null:null;spent+=performance.now()-t
        if(!q){if(!quiet){tell('later');leftAt=info.frame}return null}
        s.program=q;settled(s,object,geometry,material,pass)
      }else{
        const t=performance.now();try{programFor(s,object,geometry,material,scene,pass)}finally{full();spent+=performance.now()-t}
        if(quiet&&wait&&pass.kind!=='shadow'&&performance.now()-t>PART){firsts.parted=true;return null} // B2325: what it draws with is sent in the next picture
      }
    }
    const turned=object.isMesh===true&&object.matrixWorld.determinant()<0,looks=looksOf(material)
    let p=s.pipes[turn]
    // Behind the loading screen nothing waits, and nobody sees what is left out; in play the passes over the picture must be whole.
    const now=patience.on&&!inCity(scene)
    if(!p||s.turned!==turned||s.sides[turn]!==side||s.to!==pass.to.key||s.looks!==looks||now&&!p.ready){
      if(s.turned!==turned||s.to!==pass.to.key||s.looks!==looks){hold(s);s.pipes[0]=s.pipes[1]=null}
      p=s.pipes[turn]=pipelineOf(s.program,geometry,material,side,turned,object,pass.to,now);s.turned=turned;s.sides[turn]=side;s.to=pass.to.key;s.looks=looks
    }
    return p.ready?p:null
  }
  // Answers its state if it was drawn with its own program out of its kept place: it can be recorded so.
  function one(at,item,object,geometry,material,scene,camera,pass,side,turn){
    if(!bare&&!partOf(object,geometry,item.group,drawn)){there=true;return null} // (none of it now: nothing to wait for)
    let s=item.state?.material===material&&item.state.kind===pass.kind?item.state:stateOf(object,material,pass.kind,item.group?item.group.start:-1)
    // B2423: what stands in for it is asked for first, in this thing's own shape: behind all the large programs it came too late on an Xbox, and the houses had no walls.
    if(!s.drawn&&s.pipes[turn]===null&&!bare&&pass.kind==='colour'&&inCity(scene)&&city.hasStandIn?.(material)){const q=city.standIn(material,info.frame);if(q)plains.add(q);if(q)readyPipe(stateOf(object,q,pass.kind,-1),object,geometry,q,scene,pass,q.side,turn)}
    let p=readyPipe(s,object,geometry,material,scene,pass,side,turn)
    if(bare){there=p!==null||!!s.pipes[turn];return null} // (asked for: the driver makes it by itself)
    let past=false
    if(p){if(s.old!==null&&!(s.pipes[1-turn]&&!s.pipes[1-turn].ready))letGo(s)}else{
      if(quiet)return null
      tell('held')
      const old=asItWas(s,object,geometry,turn,pass),was=old??(!city||inCity(scene)?former(object,s,turn,scene,pass):null);past=old!==null // (a pass over the picture is no other pass: that one may read what this one draws into)
      if(was){s=was;p=was.pipes[turn];material=was.material;tell('stood')}
      // One that was never drawn, in a look that another stands in for (a wreck: as the car was painted).
      else if(material.like&&pass.kind==='colour'){
        const as=stateOf(object,material.like,pass.kind,s.part);p=readyPipe(as,object,geometry,material.like,scene,pass,side,turn);if(!p)return null
        s=as;material=material.like;tell('stood')
      }else{
        const plain=pass.kind==='colour'&&patience.on&&city?.hasStandIn?.(material)?city.standIn(material,info.frame):null;if(!plain){if(states.get(object).some(q=>q.drawn&&q.kind===s.kind&&q.part===s.part))tell('gone');return null}
        s=stateOf(object,plain,pass.kind,-1);p=readyPipe(s,object,geometry,plain,scene,pass,plain.side,turn);if(!p)return null
        material=plain;tell('stood')
      }
    }
    const {program}=s,parts=quiet&&patience.on&&pass.kind!=='shadow',since=parts?performance.now():0,had=s.drawn;s.drawn=there=true
    // B2325: of a house with many corners each kind of number goes in a picture of its own, till the thing is seen: all at once were 5 ms on an Xbox.
    const later=()=>{if(!parts||performance.now()-since<PART)return false;s.drawn=had;there=false;return firsts.parted=true}
    if(geometry.packed)refit(geometry)
    const {gpu}=at
    if(at.pipeline!==p.gpu)gpu.setPipeline(at.pipeline=p.gpu)
    if(!at.head){places2[0]=at.eye.at;places2[1]=at.common.at;gpu.setBindGroup(0,passGroup(at.eye,at.common),places2);at.head=true}
    const things=thingsOf(s,program,material,object)
    if(at.things!==things)gpu.setBindGroup(1,at.things=things)
    const own=ownOf(s,program,object,material)
    offsets[0]=own.at;gpu.setBindGroup(2,drawGroup(own,program.own.size),offsets)
    if(program.bones){const b=bonesOf(object.skeleton,program.bones);offsets[0]=b.at;gpu.setBindGroup(3,drawGroup(b,program.bones*16,boneGroups,boneLayout),offsets)}
    for(let i=0;i<program.attributes.length;i++){
      if(i&&later())return null
      const a=program.attributes[i],q=sourceOf(a.name,object,geometry);if(!q)throw new Error('no attribute '+a.name)
      const b=store.buffer(q,q===object.instanceMatrix||q===object.instanceColor?object:geometry,false,s.corners[i]??={of:null,r:null}),from=q.data?q.offset*q.data.array.BYTES_PER_ELEMENT:0
      if(at.corners[i]!==b||at.froms[i]!==from){gpu.setVertexBuffer(i,b,from);at.corners[i]=b;at.froms[i]=from}
    }
    const {index}=geometry
    if(index){if(later())return null;const b=store.buffer(index,geometry,true,s.numbers);if(at.index!==b)gpu.setIndexBuffer(at.index=b,indexFormat(index));gpu.drawIndexed(drawn.count,drawn.instances,drawn.first,0,0)}
    else gpu.draw(drawn.count,drawn.instances,drawn.first,0)
    info.update(object,drawn.count,drawn.instances);stats.draws++
    s.count=drawn.count;s.first=drawn.first;s.many=drawn.instances
    return !past&&s.own!==null&&own===s.own.place?s:null // (one drawn as it was is not kept so)
  }
  // What of a material may change without a new version and still needs another pipeline.
  const looksOf=m=>(m.blending<<8)+(+m.transparent<<7)+(+m.depthWrite<<6)+(+m.depthTest<<5)+(+m.colorWrite<<4)+m.depthFunc
  const PART=1 // ms: how much of one thing that is not seen yet a picture does before the rest waits for the next
  const KNOWN=2 // ms more for those whose program is there
  const HEADS=2 // the fields that fillHead() writes
  // A block of the ring as a group takes it: the buffer from its start, as long as the block is; where it lies is told with the draw.
  const whole=(binding,b,n)=>({binding,resource:{buffer:b.buffer,offset:0,size:Math.ceil(n/4)*16}})
  // What a thing keeps on the card is written only when it is another than before: most of the city stands. What moves all the time has its place in the ring, and is tried again
  // now and then. What the commands of this picture have drawn with already stays as it is: another value then goes into the ring too.
  const MOVES=4,AGAIN=64
  let trial=new Float32Array(1024)
  function ownOf(s,program,object,material){
    const {size,fields}=program.own;let k=s.own
    if(k&&k.program!==program){store.free(k.place);k=s.own=null}
    if(!api.keeps||k&&k.moved>=MOVES&&(info.frame+k.turn)%AGAIN){
      const r=store.ring(size);fillHead(r.view,0,object.matrixWorld);if(fields.length>HEADS)fillOwn(program,r.view,0,object,material,eye);return r
    }
    const e=object.matrixWorld.elements
    if(!k){
      k=s.own={program,place:store.lease(size,s),used:-1,frame:-1,moved:0,turn:object.id%AGAIN,live:fields.length>HEADS&&fields.some((f,i)=>i>=HEADS&&!f.still),each:fields.some(f=>f.each)}
      const v=k.place.view;fillHead(v,0,object.matrixWorld);if(fields.length>HEADS)fillOwn(program,v,0,object,material,eye)
      store.touch(k.place);k.used=flushes;return k.place
    }
    const v=k.place.view;let same=standsSo(v,e)
    if(k.live){
      if(trial.length<size)trial=new Float32Array(size*2)
      // (The fields leave holes between them, which are as they were.)
      trial.set(v);fillOwn(program,trial,0,object,material,eye);for(let i=HEAD;same&&i<size;i++)if(trial[i]!==v[i])same=false
    }
    if(same){if(k.frame!==info.frame){k.frame=info.frame;k.moved=0}k.used=flushes;return k.place}
    if(k.frame!==info.frame){k.frame=info.frame;k.moved++}
    if(k.used===flushes){const r=store.ring(size);r.view.set(k.live?trial.subarray(0,size):v);fillHead(r.view,0,object.matrixWorld);return r}
    if(k.live)v.set(trial.subarray(0,size));fillHead(v,0,object.matrixWorld);store.touch(k.place);k.used=flushes;return k.place
  }
  // Groups of a block in the ring or in a kept place, by the buffer, then by how long the block is; where it lies is told with the draw.
  const drawGroups=new WeakMap(),boneGroups=new WeakMap(),passGroups=new WeakMap()
  function drawGroup(own,size,all=drawGroups,layout=drawLayout){
    let by=all.get(own.buffer);if(!by)all.set(own.buffer,by=[])
    const n=Math.ceil(size/4);return by[n]??=store.group(layout,[whole(0,own,size)])
  }
  function passGroup(eye,common){
    let by=passGroups.get(eye.buffer);if(!by)passGroups.set(eye.buffer,by=new WeakMap())
    let g=by.get(common.buffer);if(!g)by.set(common.buffer,g=store.group(passLayout,[whole(0,eye,EYE),whole(1,common,COMMON)]))
    return g
  }
  // Its pictures as a group: the one of the last time while each of them is the same and nothing on the card was made or given back.
  function thingsOf(s,program,material,object){
    const {textures}=program,{seen:was}=s,epoch=store.info.looks;let same=api.keeps&&s.things!==null&&s.epoch===epoch&&s.of===program
    for(let i=0;i<textures.length;i++){const q=textures[i].read(material,object)??null,n=q?q.version:-1;if(was[i*2]!==q||was[i*2+1]!==n){same=false;was[i*2]=q;was[i*2+1]=n}}
    if(same)return s.things
    // B2358: a picture written over (the walls' light, some times a second) is mostly the same one on the card, and things of one material mostly have the
    // same pictures: the group of before is right then, and no list and no name of it is made to look it up.
    const n=textures.length*2;while(views.length<n)views.push(null)
    for(let i=0;i<textures.length;i++){const t=textures[i],q=was[i*2];views[i*2]=store.texture(q).view;views[i*2+1]=t.sampler?store.sampler(q,t.sampler):null}
    let d=api.keeps&&s.of===program?s.dress:null
    if(!wears(d,n)){
      const by=dresses.get(program)??dresses.set(program,new WeakMap()).get(program);d=api.keeps?by.get(material):null
      if(!wears(d,n)){
        const entries=[];for(let i=0;i<textures.length;i++){entries.push({binding:textures[i].binding,resource:views[i*2]});if(views[i*2+1])entries.push({binding:textures[i].binding+1,resource:views[i*2+1]})}
        d={of:views.slice(0,n),group:store.group(program.dress.textures,entries)};by.set(material,d)
      }
    }
    s.dress=d;s.things=d.group;s.of=program;s.epoch=store.info.looks;return s.things
  }
  const views=[],dresses=new WeakMap() // of a program, by material: the group its last thing had, and the pictures and samplers in it
  function wears(d,n){if(!d||d.of.length!==n)return false;for(let i=0;i<n;i++)if(d.of[i]!==views[i])return false;return true}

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
      if(depth===1){for(let i=0;i<used;i++){const q=spare[i];q.object=q.geometry=q.material=q.group=q.state=null}used=0}else used=Math.max(used,from)
      if(into)for(const t of into.textures)if(t.generateMipmaps)store.mips(t,commands())
      if(scene.isScene===true)scene.onAfterRender(api,scene,camera,into)
    }finally{depth--}
  }
  function search(scene,camera,list){
    seen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(seen,camera.coordinateSystem,camera.reversedDepth)
    api._projectObject(scene,camera,0,list,null)
  }
  function passOf(scene,list,to,into){
    const shadow=scene.isShadowStage===true,lights=shadow?NOLIGHTS:lightsOf(list.lights),screen=!into||into.asScreen===true // (bloom.js draws the city as the screen is)
    const p={kind:shadow?'shadow':'colour',target:into,screen,samples:to.samples,tone:screen?api.toneMapping:0,srgb:screen&&api.outputColorSpace===T.SRGBColorSpace,fog:shadow?null:scene.fog,lights,to:shadow?{...to,shadow:true}:to,shade:api.shade,shadows:api.shadowMap.enabled,smoothFloats:!!device.features?.has?.('float32-filterable'),key:''}
    p.key=[p.kind,+screen,p.tone,+p.srgb,p.fog?p.fog.isFogExp2?2:1:0,lights.key,to.key,+p.shadows,scene.userData?.skylight?1:0].join('|');return p
  }
  const NOLIGHTS=lightsOf([])
  function paint(scene,camera,list,to,pass,into){
    const {views}=to,shadow=pass.kind==='shadow',back=shadow?null:scene.background
    let clear=api.autoClear,colour=clearing.color,alpha=clearing.alpha
    if(back?.isColor){colour=pass.srgb?painted.copy(back).convertLinearToSRGB():back;alpha=1;clear=true}else if(back)throw new Error('own renderer: no background '+back.constructor.name)
    const emptyColour=clear&&api.autoClearColor,emptyDepth=clear&&api.autoClearDepth
    if(shadow){for(const i of list.transparent)list.opaque.push(i);list.transparent.length=0}
    const w=into?into.width:width,h=into?into.height:height
    const gpu=commands().beginRenderPass({label:pass.kind,
      colorAttachments:views.colour.map((view,i)=>({view,...(views.resolve?.[i]?{resolveTarget:views.resolve[i]}:{}),clearValue:{r:colour.r*alpha,g:colour.g*alpha,b:colour.b*alpha,a:alpha},loadOp:emptyColour?'clear':'load',storeOp:'store'})),
      ...(views.depth?{depthStencilAttachment:{view:views.depth,depthClearValue:1,depthLoadOp:emptyDepth?'clear':'load',depthStoreOp:'store'}}:{})})
    stats.passes++
    const v=into?into.viewport:viewport
    if(v&&(v.x||v.y||v.z!==w||v.w!==h))gpu.setViewport(v.x,v.y,v.z,v.w,0,1)
    const at={pass:true,gpu,pipeline:null,things:null,head:false,index:null,corners:[],froms:[],eye:null,common:null}
    const plays=shadow?api.bundles?.on&&keep?.cast!=null:recorded(scene)
    at.eye=eyeBlock(camera,w,h,plays?shadow?shadowPlaces:picturePlaces:null,into)
    // A program that is met for the first time may bring new shared values: they are laid before the block goes out.
    makeReady(list,scene,camera,pass);eye.camera=camera;eye.scene=scene;eye.pass=pass;text.enter(pass,eye);at.common=commonBlock(pass,scene)
    let recordings=null,next=0
    if(plays){
      const own=at.eye.page&&at.common.page?at:null
      if(shadow)recordings=api.bundles.cast(list,own,scene,camera,pass)
      else{api.bundles.before(list,pass,own);recordings=api.bundles.picture(list,own,camera,pass)}
    }
    if(!shadow){list.opaque.sort(solidFirst);list.transparent.sort(farFirst)}
    try{
      for(const i of list.opaque){
        if(recordings!==null&&next<recordings.length)next=api.bundles.play(gpu,at,recordings,next,i.groupOrder,i.renderOrder)
        draw(at,i,scene,camera,pass)
      }
      if(recordings!==null)api.bundles.play(gpu,at,recordings,next,Infinity,0)
      for(const i of list.transparent)draw(at,i,scene,camera,pass)
      // (The sun's maps are drawn from within the city's picture, before it.)
      if(early&&city&&(shadow||depth===1)){if(shadow)readyMap(at,scene,camera,pass);else if(scene===city.scene)readyPicture(at,scene,camera,pass)}
    }finally{gpu.end()}
  }

  // ---- what will be seen in a moment ----
  // B2322: a new square's things, and what moves and comes near, go through their first drawing before they are shown (own/ahead.js), at the end of the
  // city's picture and of each map of the sun: all but the commands. Without it they came one by one into a square that stood there already.
  const firsts={
    made:0,parted:false,get news(){full();return news},
    left(share){full();return (patience.on?most:BEHIND)*share-spent}, // (nobody sees how long a picture behind the loading screen takes)
    knows:(o,into)=>!!states.get(o)?.some(s=>s.drawn&&(into===2?s.kind==='shadow':into===4?s.material!==o.material:s.kind!=='shadow'&&s.material===o.material)),
    // All of it counts, once. True: its program is there.
    quietly(f){
      full();firsts.parted=false;const had=spent,t=performance.now(),r=info.render,{drawCalls,triangles,calls,points,lines}=r;quiet=true;there=false;firsts.made++
      try{f()}finally{quiet=false;spent=had+performance.now()-t;r.drawCalls=drawCalls;r.triangles=triangles;r.calls=calls;r.points=points;r.lines=lines}
      return there
    }
  }
  const BEHIND=60
  const UNSEEN={setPipeline(){},setBindGroup(){},setVertexBuffer(){},setIndexBuffer(){},draw(){},drawIndexed(){}}
  const nobody=at=>({pass:true,gpu:UNSEEN,pipeline:null,things:null,head:false,index:null,corners:[],froms:[],eye:at.eye,common:at.common})
  const soon={id:0,object:null,geometry:null,material:null,groupOrder:0,renderOrder:0,z:0,group:null,state:null}
  const within=(o,top)=>{for(;o;o=o.parent)if(o===top)return true;return false}
  // False: it is no longer in the city, so there is nothing to wait for.
  function readied(at,o,scene,camera,pass){
    if(!within(o,city.scene))return false
    soon.object=o;soon.geometry=o.geometry;soon.material=o.material;soon.state=null
    try{draw(at,soon,scene,camera,pass)}finally{soon.object=soon.geometry=soon.material=soon.state=null}
  }
  function readyPicture(at,scene,camera,pass){
    if(!early.busy&&!early.comers.length)return
    const to=nobody(at)
    early.picture(c=>{
      // (What it will look like in a moment; or, as it is.)
      const {object:o=c.o??c,material=o.material,geometry=o.geometry}=c.o||c.object?c:{},was=o.material,had=o.geometry
      o.material=material;o.geometry=geometry;bare=c.bare===true // (its program only)
      try{return readied(to,o,scene,camera,pass)}finally{o.material=was;o.geometry=had;bare=false}
    })
  }
  const around=new T.Sphere()
  function readyMap(at,scene,camera,pass){
    if(!early.busy&&!early.shades.length)return
    const to=nobody(at),far=camera.userData.cascade>0
    const cast=o=>{const {castShadow}=o;o.castShadow=true;try{return readied(to,o,scene,camera,pass)}finally{o.castShadow=castShadow}}
    if(early.shades.length&&!far)early.shade(c=>cast(c.o))
    if(!early.busy)return
    seen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(seen,camera.coordinateSystem,camera.reversedDepth)
    early.map(camera,o=>{
      const flag=o.userData.farShadow,{boundingSphere:q}=o.geometry
      if(o.matrixAutoUpdate||o.material.transparent&&!o.castShadow)return false
      if(far?!caster({flag:flag??(o.castShadow?undefined:false),instanced:!!o.isInstancedMesh,radius:q?.radius??0},2):!o.castShadow)return false
      const ball=o.boundingSphere??q
      return !ball||frustum.intersectsSphere(around.copy(ball).applyMatrix4(o.matrixWorld))
    },cast)
  }
  function makeReady(list,scene,camera,pass){
    for(const l of [list.opaque,list.transparent])for(const item of l){
      const {object}=item,own=scene.overrideMaterial??item.material
      if(object.isPoints&&own.isPointsMaterial)continue
      const s=item.state=stateOf(object,own,pass.kind,item.group?item.group.start:-1)
      if(fresh(s,object,item.geometry,own,pass)||waits(scene)&&full())continue // (readyPipe() looks whether it is there)
      const t=performance.now();try{dressed(programFor(s,object,item.geometry,own,scene,pass))}catch(e){wrong(own,e)}finally{full();spent+=performance.now()-t}
    }
  }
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
    isWebGPURenderer:true,isOwnRenderer:true,keeps:true, // keeps: false has everything asked for and sent in every picture, to compare with
    domElement:canvas,info,stats,
    autoClear:true,autoClearColor:true,autoClearDepth:true,autoClearStencil:true,
    toneMapping:T.NoToneMapping,toneMappingExposure:1,outputColorSpace:T.SRGBColorSpace,coordinateSystem:T.WebGPUCoordinateSystem,reversedDepthBuffer:false,
    localClippingEnabled:false,clippingPlanes:[],sortObjects:true,shadowMap:{enabled:false,type:T.PCFShadowMap,autoUpdate:true,needsUpdate:false},debug:{checkShaderErrors:false},
    backend:{device,isWebGPUBackend:true},store,text,shade:null,flush,commands,
    capabilities:{getMaxAnisotropy:()=>16,maxTextureSize:device.limits?.maxTextureDimension2D??8192,isWebGL2:false},
    // GLSL's depth for the passes that go from the picture back into the world (taa.js, speed-blur.js).
    glDepth:new T.Matrix4().set(1,0,0,0,0,1,0,0,0,0,2,-1,0,0,0,1),
    // What stands still as recordings (standing.js), once draw-list.js has said how it chooses.
    bundles:null,standing(scene,how){
      keep=how
      api.bundles=standing({scene,keep,store,info,drawn:draw,
        // The numbers a thing has of its material (with its place left 0), and those it has now sent to where it keeps them.
        numbers(s,to){to.fill(0);fillOwn(s.program,to,0,s.object,s.object.material,eye);return to},renew:s=>ownOf(s,s.program,s.object,s.object.material),
        // (its own: own/ahead.js)
        fresh(at){at.pipeline=at.things=at.index=null;at.head=false;const {corners,froms}=at;for(let i=0;i<corners.length;i++){corners[i]=null;froms[i]=-1}},
        encoder:to=>device.createRenderBundleEncoder({label:'standing',colorFormats:to.formats,...(to.depth?{depthStencilFormat:to.depth}:{}),sampleCount:to.samples})})
      early=api.bundles.ahead=ahead(firsts)
    },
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
    firsts:{get spent(){return spent},room(before,drawing,usual){most=firstRoom(before,drawing,usual,behind)}},
    dispose(){flush();store.lost?.()}
  }
  eye.renderer=api
  return api
}
