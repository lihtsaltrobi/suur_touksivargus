// B2297: what lies on the graphics card, without three.js's renderer (docs/own-renderer.md, part 2): the buffers of the corners and the
// instances, the pictures, how they are read, what is drawn into, the ring of the draws' own numbers, the bind groups, reading back.
// Only what has changed is sent, and what the game gives back (dispose) or drops (collected) goes from the card too.
//
// The order the caller keeps in a picture: ask for all that is drawn (buffer, texture, target, ring, group), record the commands,
// flush(), submit them, and end() once everything of the picture is submitted. The commands of a whole picture go out as one, so what is
// written here meanwhile is there before the first of them: an array that changes between two passes gets another buffer for the second.
import {OnKey} from '../on-key.js'
import {nameOf,kindOf,formatOf,bytesOf,drawable,arrayOf,howOf,samplesOf,levelsOf,samplerOf,layoutOf,indexLayout,widened} from './store-rules.js'
export {formatOf,howOf,layoutOf,indexFormat} from './store-rules.js'

// WebGPU's numbers for what a thing is used for (Node has no names for them).
const B={READ:1,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128},P={COPY_SRC:1,COPY_DST:2,READ:4,DRAW:16}
export const STEP=256 // bytes from one draw's numbers to the next
const RING=1<<20,CLOSE=256 // bytes of the first ring; stretches of an array nearer to each other than CLOSE bytes go as one
const FACES=[0,1,3,2,4,5] // a cube whose pictures are turned over has its top and bottom in each other's place
const up=n=>(n+3)&~3

// context: the canvas's (configured by the caller; COPY_SRC in its usage, for copyOut(null…)), for target(null).
export function makeStore(device,{context=null}={}){
  // What is known of a thing lies on the thing; a record says of which life of the device it is (lost()).
  const buffers=new OnKey(),pictures=new OnKey(),places=new OnKey(),holders=new OnKey()
  let queue=device.queue,life={},ids=0,picture=0
  const info={buffers:0,textures:0,geometries:0,bytes:0,samplers:0,groups:0,
    sent:0, // bytes sent to the card since the start
    epoch:0, // goes up when anything here is made, replaced or given back: until then no buffer(), texture() or group() has another answer
    looks:0} // the same of pictures alone: tiles bring new buffers all the time on a drive, and a group of pictures has nothing to do with them (B2350)
  const mine=(table,o)=>{const r=table.get(o);return r!==undefined&&r.life===life?r:undefined}

  // ---- giving back ----
  // Commands not yet submitted may still use what goes: it is destroyed at the end of the next picture.
  let leaving=[],left=[]
  function gone(...things){for(const t of things)if(t){leaving.push(t)}info.epoch++;info.looks++}
  function dropped(buffer){if(buffer)leaving.push(buffer);info.epoch++}
  // A thing that is collected without having been given back. (So no record may lead to the thing it is of.)
  const lost=new FinalizationRegistry(r=>{if(r.life===life)r.free()})

  // ---- bind groups ----
  const known=new WeakMap(),groups=new Map(),users=new Map()
  const idOf=o=>{let i=known.get(o);if(i===undefined)known.set(o,i=++ids);return i}
  // Kept until one of the things in it goes. entries: as createBindGroup takes them.
  function group(layout,entries){
    let key=''+idOf(layout)
    for(const {binding,resource:r} of entries)key+=r.buffer?'|'+binding+':'+idOf(r.buffer)+':'+(r.offset||0)+':'+(r.size??''):'|'+binding+':'+idOf(r)
    let g=groups.get(key)
    if(g===undefined){
      g={made:device.createBindGroup({layout,entries}),of:entries.map(({resource:r})=>idOf(r.buffer??r))}
      groups.set(key,g);info.groups++
      for(const i of g.of){let s=users.get(i);if(!s)users.set(i,s=new Set());s.add(key)}
    }
    return g.made
  }
  // The groups that hold this buffer, view or sampler are dropped (of the caller's own things; the store's go by themselves).
  // watch(f): f hears of each buffer, picture and group that goes or gives its place to another (standing.js: what is recorded with it is worth nothing then).
  let watcher=null;const watch=f=>{watcher=f}
  function forget(thing){
    if(watcher)watcher(thing)
    const i=known.get(thing),keys=users.get(i);if(!keys)return
    for(const key of [...keys]){const g=groups.get(key);if(watcher)watcher(g.made);for(const k of g.of){const s=users.get(k);s?.delete(key);if(s&&!s.size)users.delete(k)}groups.delete(key);info.groups--}
  }

  // ---- the corners' numbers ----
  // Who draws with an attribute: its geometry, the instanced mesh. When the last one is given back its buffer goes.
  function onHolder({target}){
    target.removeEventListener('dispose',onHolder)
    const h=mine(holders,target);holders.delete(target)
    if(!h)return
    if(h.geometry){info.geometries--;lost.unregister(h)}
    for(const r of h.all)if(r.gpu&&--r.held<=0)r.free()
  }
  function hold(r,holder){
    let h=mine(holders,holder)
    if(h===undefined){
      if(!holder.hasEventListener?.('dispose',onHolder))holder.addEventListener('dispose',onHolder)
      holders.set(holder,h={life,id:++ids,all:new Set(),sweep:32,geometry:holder.isBufferGeometry===true})
      if(h.geometry){info.geometries++;lost.register(holder,{life,free(){info.geometries--}},h)}
    }
    if(r.by===h.id)return
    r.by=h.id
    if(h.all.has(r))return
    h.all.add(r);r.held++
    // (Attributes that were replaced in a geometry that stays.)
    if(h.all.size>h.sweep){for(const q of h.all)if(!q.gpu)h.all.delete(q);h.sweep=Math.max(32,2*h.all.size)}
  }
  // attribute: a BufferAttribute (also an index or an instanced one) or an InterleavedBufferAttribute. holder: the geometry or the instanced
  // mesh it is drawn with, for its dispose. index: whether it is the corners' order. How it lies there: layoutOf(), indexFormat().
  // place: the same call's own object from the time before ({} at first): while it is the same attribute with the same numbers, nothing is looked up.
  function buffer(attribute,holder=null,index=holder?.index===attribute&&attribute!==undefined,place=null){
    if(place!==null){
      const k=place.r
      if(place.of===attribute&&k.gpu!==null&&k.life===life&&k.version===(attribute.isInterleavedBufferAttribute?attribute.data.version:attribute.version)){k.used=picture;return k.gpu}
    }
    const a=attribute.isInterleavedBufferAttribute?attribute.data:attribute
    let r=mine(buffers,a)
    if(r===undefined||r.gpu===null)r=undefined
    if(r===undefined||r.version!==a.version||index&&!r.index)r=sendBuffer(attribute,a,r,index)
    r.used=picture
    if(holder!==null)hold(r,holder)
    if(place!==null){place.of=attribute;place.r=r}
    return r.gpu
  }
  function sendBuffer(attribute,a,r,index){
    const {array}=a,wide=index?indexLayout(attribute):layoutOf(attribute).wide,size=Math.max(4,up(wide?array.length*wide.to.BYTES_PER_ELEMENT:array.byteLength))
    if(r&&size<=r.size&&r.wide===(wide?wide.to:null)&&(r.index||!index)){
      const ranges=a.updateRanges,again=r.used===picture
      if(again){another(r,attribute);if(ranges.length)a.clearUpdateRanges()}
      if(!ranges.length)write(r,array,wide,0,array.length)
      else{
        // From the first to the last, those that touch as one.
        const list=ranges.length===1?ranges:[...ranges].sort((p,q)=>p.start-q.start),gap=CLOSE/array.BYTES_PER_ELEMENT
        let from=list[0].start,to=from+list[0].count
        for(let i=1;i<list.length;i++){const {start,count}=list[i];if(start<=to+gap)to=Math.max(to,start+count);else{write(r,array,wide,from,to);from=start;to=start+count}}
        write(r,array,wide,from,to)
        a.clearUpdateRanges()
      }
      r.version=a.version;return r
    }
    const gpu=room(attribute,size,index,true)
    const all=wide?widened(array,0,array.length,wide):array
    new Uint8Array(gpu.getMappedRange()).set(new Uint8Array(all.buffer,all.byteOffset,all.byteLength));gpu.unmap()
    info.sent+=size
    if(r){leave(r);info.bytes+=size;r.gpu=gpu;r.size=size}
    else{
      buffers.set(a,r={life,gpu,size,version:0,used:-1,held:0,by:0,wide:null,index:false,spare:[],free(){
        if(!this.gpu)return
        info.buffers--;leave(this);this.gpu=null
      }})
      info.buffers++;info.bytes+=size;info.epoch++;lost.register(a,r)
    }
    r.wide=wide?wide.to:null;r.index=index;r.version=a.version
    if(a.updateRanges.length)a.clearUpdateRanges() // all of it is there
    a.onUploadCallback?.()
    return r
  }
  // (Instances also as an array in the shader: a mesh with no vertex buffer to spare reads its places so.)
  const room=(a,size,index,mappedAtCreation)=>device.createBuffer({label:a.name||'',size,mappedAtCreation,
    usage:B.COPY_SRC|B.COPY_DST|(index?B.INDEX:B.VERTEX)|(a.isInstancedBufferAttribute||a.data?.isInstancedInterleavedBuffer?B.STORAGE:0)})
  function leave(r){
    for(const gpu of [r.gpu,...r.spare.map(q=>q.gpu)]){info.bytes-=r.size;forget(gpu);dropped(gpu)}
    r.spare.length=0
  }
  // An array that was drawn with in this picture has changed: what was drawn keeps its buffer. They take turns, all of one size.
  function another(r,attribute){
    const i=r.spare.findIndex(q=>q.used!==picture);let gpu
    if(i<0){gpu=room(attribute,r.size,r.index,false);info.bytes+=r.size}else gpu=r.spare.splice(i,1)[0].gpu
    if(watcher)watcher(r.gpu)
    r.spare.push({gpu:r.gpu,used:picture});r.gpu=gpu;info.epoch++
  }
  // The numbers from..to of an array. Whole four bytes only; whoever carries the orders to the card copies all it is handed, so no more than that.
  function write(r,array,wide,from,to){
    if(wide?.to===Uint16Array){from=0;to=array.length}
    from=Math.max(0,from);to=Math.min(array.length,to);if(from>=to)return
    if(wide){const all=widened(array,from,to,wide);queue.writeBuffer(r.gpu,from*all.BYTES_PER_ELEMENT,all.buffer.byteLength%4?padded(new Uint8Array(all.buffer)):all);info.sent+=all.byteLength;return}
    const n=array.BYTES_PER_ELEMENT,a=from*n&~3,end=up(to*n),b=Math.min(end,array.byteLength&~3)
    if(b>a)queue.writeBuffer(r.gpu,a,new Uint8Array(array.buffer,array.byteOffset+a,b-a))
    if(end>b){const t=Math.max(a,b);queue.writeBuffer(r.gpu,t,padded(new Uint8Array(array.buffer,array.byteOffset+t,array.byteLength-t)))}
    info.sent+=end-a
  }
  function padded(u){const out=new Uint8Array(up(u.length));out.set(u);return out}

  // ---- pictures ----
  const mixes=()=>!!device.features?.has('float32-filterable');let smooth=mixes()
  // A picture on the card. t: whose it is, or null.
  function make(t,format,w,h,{layers=1,levels=1,samples=1,cube=false,label=t?.name||''}={}){
    const most=device.limits?.maxTextureDimension2D??8192
    if(w>most||h>most)throw new Error('own/store: a picture of '+w+' × '+h+', the most is '+most+': '+(t?nameOf(t):label))
    const depth=format.startsWith('depth'),many=samples>1,usage=many&&!depth?P.DRAW:P.READ|P.COPY_SRC|(many?0:P.COPY_DST)|(depth||drawable(format)?P.DRAW:0)
    const texture=device.createTexture({label,size:[w,h,layers],mipLevelCount:levels,sampleCount:samples,format,usage,...cube?{textureBindingViewDimension:'cube'}:null})
    let bytes=0;for(let i=0;i<levels;i++)bytes+=Math.max(1,w>>i)*Math.max(1,h>>i)
    return {texture,format,w,h,layers,levels,samples,bytes:bytes*layers*samples*bytesOf(format)}
  }
  function seen(p,how){
    const {texture,format}=p,view=texture.createView({dimension:how.viewDimension,...format.includes('stencil')?{aspect:'depth-only'}:null})
    return p.out={texture,view,id:idOf(view),format,how,kind:kindOf(how)}
  }
  function keep(t,p,version){
    const r={life,p,out:p.out,version,fixed:version===null,free(){
      if(!this.p)return
      info.textures--;info.bytes-=this.p.bytes;forget(this.p.out.view);gone(this.p.texture);this.p=this.out=null
    }}
    pictures.set(t,r);info.textures++;info.bytes+=p.bytes;info.epoch++;info.looks++
    if(!t.hasEventListener('dispose',onPicture))t.addEventListener('dispose',onPicture)
    lost.register(t,r)
    return r
  }
  function onPicture({target}){target.removeEventListener('dispose',onPicture);const r=mine(pictures,target);pictures.delete(target);r?.free()}
  // What is not there reads as nothing: 0 in every colour, a depth of 0.
  const blanks=new Map()
  function blank(t){
    const how=t?howOf(t,smooth):{sampleType:'float',viewDimension:'2d',multisampled:false},{sampleType:s,viewDimension:v}=how
    const format=s==='depth'?'depth24plus':s==='uint'||s==='sint'?'rgba8'+s:'rgba8unorm',key=format+v+how.multisampled
    let out=blanks.get(key)
    if(!out)blanks.set(key,out=seen(make(null,format,1,1,{layers:v==='cube'?6:1,cube:v==='cube',samples:how.multisampled?4:1,label:'blank'}),how))
    return out
  }
  // {texture, view, id, format, how, kind}: the same object as long as it is the same picture on the card; id: a number, another one for another picture.
  // A picture that a target draws is there from target() until it is given back, before and after that it is blank.
  function texture(t){
    if(!t)return blank(null)
    const r=mine(pictures,t)
    if(r!==undefined&&r.p!==null){
      if(r.fixed||r.version===t.version)return r.out
      return sendPicture(t,r)
    }
    if(t.isRenderTargetTexture||t.isDepthTexture||t.version===0)return blank(t)
    return sendPicture(t,null)
  }
  const has=o=>{const a=o.isInterleavedBufferAttribute?o.data:o,r=mine(o.isTexture?pictures:buffers,a);return !!r&&!!(r.gpu||r.p)&&(r.fixed===true||r.version===a.version)}
  // What a picture is made of, or null while it is loading (or its canvas was given back).
  function contentOf(image){
    if(!image)return null
    if(image.isDataTexture)image=image.image
    if(image.complete===false)return null
    const width=image.naturalWidth??image.width,height=image.naturalHeight??image.height
    return width>0&&height>0?{image,width,height,data:image.data,bare:image.data===null}:null
  }
  function sendPicture(t,r){
    if(t.isVideoTexture||t.isFramebufferTexture||t.isStorageTexture||t.isExternalTexture||t.isData3DTexture)throw new Error('own/store: a kind of picture that is not known here: '+nameOf(t))
    if(t.mipmaps?.length)throw new Error('own/store: a picture with smaller ones of its own: '+nameOf(t))
    const cube=!!t.isCubeTexture,list=(cube?t.image:[t.image]).map(contentOf),first=list[0],was=r?.out
    if(!first||cube&&(list.length!==6||list.includes(null)))return was??blank(t)
    const format=formatOf(t),{width:w,height:h}=first,layers=cube?6:first.image.depth||1,levels=levelsOf(t,w,h)
    if(levels>1&&!drawable(format)||levels>1&&/32float|int/.test(format))throw new Error('own/store: no smaller pictures of '+format+' can be made: '+nameOf(t))
    let p=r?.p
    if(!p||p.format!==format||p.w!==w||p.h!==h||p.layers!==layers||p.levels!==levels){
      p=make(t,format,w,h,{layers,levels,cube});seen(p,howOf(t,smooth))
      if(r){info.bytes+=p.bytes-r.p.bytes;forget(r.out.view);gone(r.p.texture);r.p=p;r.out=p.out}
      else r=keep(t,p,-1)
    }
    if(t.source.dataReady===false)return r.out // its numbers come later (or were dropped once they were here)
    list.forEach((c,i)=>{
      if(c.width!==w||c.height!==h)throw new Error('own/store: the sides of a cube differ: '+nameOf(t))
      put(t,p,c,cube&&t.flipY?FACES[i]:i)
    })
    if(levels>1)smaller(p)
    r.version=t.version
    t.onUpdate?.(t) // (which may take the canvas's memory back, paper.js)
    return r.out
  }
  function put(t,p,{image,data,bare},layer){
    const {texture,format,w,h}=p
    if(bare)return // room for numbers to come
    if(data!==undefined&&ArrayBuffer.isView(data)){
      const row=w*bytesOf(format),deep=image.depth||1,need=row*h*deep
      if(data.byteLength<need)throw new Error('own/store: '+data.byteLength+' bytes for a picture of '+need+': '+nameOf(t))
      if(t.premultiplyAlpha)throw new Error('own/store: numbers to be multiplied by their alpha: '+nameOf(t))
      let from=new Uint8Array(data.buffer,data.byteOffset,need)
      if(t.flipY){const all=from;from=new Uint8Array(need);for(let k=0;k<deep;k++)for(let y=0;y<h;y++)from.set(all.subarray((k*h+y)*row,(k*h+y+1)*row),(k*h+h-1-y)*row)}
      queue.writeTexture({texture,origin:[0,0,layer]},from,{bytesPerRow:row,rowsPerImage:h},[w,h,deep]);info.sent+=need
      return
    }
    // An ImageBitmap lies as whoever made it wanted (tile-stream.js turns it over itself): WebGL does not turn it either.
    const bitmap=typeof ImageBitmap!=='undefined'&&image instanceof ImageBitmap
    const copy=source=>queue.copyExternalImageToTexture({source,flipY:!!t.flipY&&!bitmap},{texture,origin:[0,0,layer],premultipliedAlpha:!!t.premultiplyAlpha},[w,h])
    try{copy(image)}catch(e){
      // Not every browser takes an <img>: then by way of a canvas.
      if(!(e instanceof TypeError)||typeof HTMLImageElement==='undefined'||!(image instanceof HTMLImageElement))throw e
      const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(image,0,0,w,h);copy(c)
    }
    info.sent+=w*h*bytesOf(format)
  }
  // Only some rectangles of a picture of numbers anew ({x,y,w,h} in texels, the first row of its data being 0): signs on a page (sign-atlas.js).
  // False when all of it has to go: it is not there, or it has changed otherwise too.
  function part(t,rects){
    const r=mine(pictures,t),data=t.image?.data
    if(!r?.p||r.version!==t.version||!data)return false
    const {p}=r,n=bytesOf(p.format),all=new Uint8Array(data.buffer,data.byteOffset,data.byteLength)
    for(const {x,y,w,h} of rects){
      const row=w*n,out=new Uint8Array(row*h);for(let j=0;j<h;j++){const from=((y+j)*p.w+x)*n;out.set(all.subarray(from,from+row),j*row)}
      queue.writeTexture({texture:p.texture,origin:[x,t.flipY?p.h-y-h:y]},t.flipY?turned(out,row,h):out,{bytesPerRow:row},[w,h]);info.sent+=out.length
    }
    if(rects.length&&p.levels>1)smaller(p)
    return true
  }
  function turned(u,row,h){const out=new Uint8Array(u.length);for(let y=0;y<h;y++)out.set(u.subarray(y*row,(y+1)*row),(h-1-y)*row);return out}

  // The smaller pictures of one, each from the one before it, in linear light (the card reads and writes sRGB by the format).
  // Their commands wait for flush(): those of many pictures go out as one.
  let work=null,smallest=null
  const halves=new Map()
  function halfOf(format){
    if(!smallest){
      const module=device.createShaderModule({label:'smaller pictures',code:`@group(0) @binding(0) var img:texture_2d<f32>;
@group(0) @binding(1) var mixed:sampler;
struct Out{@builtin(position) at:vec4<f32>,@location(0) uv:vec2<f32>}
@vertex fn corners(@builtin(vertex_index) i:u32)->Out{
  let p=vec2<f32>(f32((i<<1u)&2u),f32(i&2u));
  return Out(vec4<f32>(p.x*2.-1.,1.-p.y*2.,0.,1.),p);
}
@fragment fn colour(v:Out)->@location(0) vec4<f32>{return textureSampleLevel(img,mixed,v.uv,0.);}`})
      const layout=device.createBindGroupLayout({entries:[{binding:0,visibility:2,texture:{sampleType:'float'}},{binding:1,visibility:2,sampler:{type:'filtering'}}]})
      smallest={module,layout,all:device.createPipelineLayout({bindGroupLayouts:[layout]}),sampler:device.createSampler({magFilter:'linear',minFilter:'linear'})}
    }
    let q=halves.get(format)
    if(!q)halves.set(format,q=device.createRenderPipeline(halving(format)))
    return q
  }
  const halving=format=>({label:'smaller '+format,layout:smallest.all,vertex:{module:smallest.module,entryPoint:'corners'},fragment:{module:smallest.module,entryPoint:'colour',targets:[{format}]},primitive:{topology:'triangle-list'}})
  // Those of the kinds of picture the game has, made without waiting before the first picture of play needs one.
  function prepare(formats){
    halfOf(formats[0])
    for(const f of formats)if(!halves.has(f))device.createRenderPipelineAsync?.(halving(f)).then(q=>{if(!halves.has(f))halves.set(f,q)},()=>{})
  }
  function smaller(p,encoder=work??=device.createCommandEncoder({label:'smaller pictures'})){
    const q=halfOf(p.format),{layout,sampler}=smallest
    for(let k=0;k<p.layers;k++){
      const of=i=>p.texture.createView({dimension:'2d',baseMipLevel:i,mipLevelCount:1,baseArrayLayer:k,arrayLayerCount:1});let from=of(0)
      for(let i=1;i<p.levels;i++){
        const to=of(i),e=encoder.beginRenderPass({colorAttachments:[{view:to,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]})
        e.setPipeline(q);e.setBindGroup(0,device.createBindGroup({layout,entries:[{binding:0,resource:from},{binding:1,resource:sampler}]}));e.draw(3);e.end();from=to
      }
    }
  }

  // ---- how they are read ----
  const samplers=new Map()
  // t: a texture (its own settings) or null; kind: 'smooth' | 'near' | 'compare', as the text has it, or none. sampler('near') without a texture too.
  function sampler(t,kind){
    if(typeof t==='string'){kind=t;t=null}
    // (32 bit floats where the device cannot mix them, and a depth that is not compared.)
    if(kind===undefined&&t){const s=howOf(t,smooth).sampleType;if(s!=='float'&&!(s==='depth'&&t.compareFunction))kind='near'}
    // (A picture's own settings count as they were when it was sent, as with three.js.)
    const r=t?mine(pictures,t):undefined,by=kind??''
    if(r!==undefined){if(r.readAs!==t.version){r.readAs=t.version;r.readers={}}else if(r.readers[by])return r.readers[by]}
    const d=samplerOf(t,kind),key=Object.values(d).join()
    let s=samplers.get(key);if(!s){samplers.set(key,s=device.createSampler(d));info.samplers++}
    if(r!==undefined)r.readers[by]=s
    return s
  }

  // ---- what is drawn into ----
  // {colour:[views], resolve:[views], depth:view|null, formats:{colour:[],depth}, samples, width, height}: the same object while the target is as it was.
  // With several samples it is drawn into pictures of its own (colour) and those the game reads come from them (resolve).
  // samples: of the screen (null); a target has its own. depth: whether the screen needs one.
  function target(rt,samples=1,depth=true){
    if(!rt)return screen(samples>=4?4:1,depth)
    const q=mine(places,rt),n=samplesOf(rt)
    if(q!==undefined&&q.out!==null&&suits(q,rt,n))return q.out
    if(rt.texture&&(rt.texture.isCubeTexture||rt.texture.isData3DTexture||rt.texture.isArrayTexture)||rt.depth>1)throw new Error('own/store: a target that is no plain picture: '+nameOf(rt.texture))
    q?.free()
    const {width,height}=rt,all=[],own=[],out={colour:[],resolve:[],depth:null,formats:{colour:[],depth:null},samples:n,width,height}
    const spare=(format,label)=>{const p=make(null,format,width,height,{samples:n,label});own.push(p);info.bytes+=p.bytes;return p.texture.createView()}
    for(const t of rt.textures){
      drop(t)
      const format=formatOf(t),p=make(t,format,width,height,{levels:levelsOf(t,width,height)});seen(p,howOf(t,smooth))
      const view=p.levels>1?p.texture.createView({baseMipLevel:0,mipLevelCount:1}):p.out.view
      all.push(keep(t,p,null));out.formats.colour.push(format)
      if(n>1){out.colour.push(spare(format,t.name+' ×'+n));out.resolve.push(view)}else out.colour.push(view)
    }
    const d=rt.depthTexture
    if(d){
      drop(d)
      const p=make(d,out.formats.depth=formatOf(d),width,height,{samples:n});seen(p,howOf(d,smooth))
      d.image.width=width;d.image.height=height
      all.push(keep(d,p,null));out.depth=p.format.includes('stencil')?p.texture.createView():p.out.view
    }else if(rt.depthBuffer||rt.stencilBuffer)out.depth=spare(out.formats.depth=rt.stencilBuffer?'depth24plus-stencil8':'depth24plus','depth')
    const r={life,out,all,free(){
      if(!this.out)return
      this.out=null;for(const r of this.all)r.free()
      for(const p of own){info.bytes-=p.bytes;gone(p.texture)}
    }}
    places.set(rt,r);lost.register(rt,r)
    if(!rt.hasEventListener('dispose',onTarget))rt.addEventListener('dispose',onTarget)
    return out
  }
  const drop=t=>mine(pictures,t)?.free(),stands=(t,r,format)=>r.p!==null&&mine(pictures,t)===r&&formatOf(t)===format
  function suits({out,all},rt,n){
    const {textures:list,depthTexture:d}=rt,{colour,depth}=out.formats
    if(out.width!==rt.width||out.height!==rt.height||out.samples!==n||list.length!==colour.length||(all.length>colour.length)!==!!d)return false
    for(let i=0;i<list.length;i++)if(!stands(list[i],all[i],colour[i]))return false
    return d?stands(d,all[list.length],depth):depth===(rt.stencilBuffer?'depth24plus-stencil8':rt.depthBuffer?'depth24plus':null)
  }
  function onTarget({target:rt}){rt.removeEventListener('dispose',onTarget);const q=mine(places,rt);places.delete(rt);q?.free()}
  // The screen: the canvas's picture is another one each time (so the views in the same object are too); its samples and its depth stay.
  let shown=null
  function screen(n,deep){
    if(!context)throw new Error('own/store: no canvas to draw on')
    const now=context.getCurrentTexture(),{width,height,format}=now
    if(!shown||shown.width!==width||shown.height!==height||shown.samples!==n||shown.format!==format||!shown.deep!==!deep){
      freeScreen()
      const one=(f,label)=>{const p=make(null,f,width,height,{samples:n,label});info.bytes+=p.bytes;return p}
      const many=n>1?one(format,'screen ×'+n):null,z=deep?one('depth24plus','screen depth'):null
      shown={width,height,format,samples:n,deep,many,z,now:null,out:{colour:many?[many.texture.createView()]:[],resolve:[],depth:z?z.texture.createView():null,formats:{colour:[format],depth:z?z.format:null},samples:n,width,height}}
    }
    if(shown.now!==now){shown.now=now;shown.out[n>1?'resolve':'colour'][0]=now.createView()}
    return shown.out
  }
  function freeScreen(){if(shown)for(const p of [shown.many,shown.z])if(p){info.bytes-=p.bytes;gone(p.texture)}shown=null}
  // The smaller pictures of a target's (generateMipmaps), right after the pass that drew it, by the encoder of that pass.
  const mips=(t,encoder)=>{const r=mine(pictures,t);if(r?.p?.levels>1)smaller(r.p,encoder)}

  // ---- the draws' own numbers ----
  // One buffer: what is written into it for the next picture waits its turn behind the commands of this one. When it has to grow, the
  // draws before stay in the old one: a draw binds the buffer its place is in.
  let rings=[],now=null
  function grow(size){
    const gpu=device.createBuffer({label:'draws',size,usage:B.UNIFORM|B.COPY_DST}),bytes=new ArrayBuffer(size)
    info.bytes+=size
    rings.push(now={gpu,bytes,size,at:0,sent:0,slots:[]})
  }
  // {buffer, at, view}: room for n numbers of 4 bytes, for one draw (or a camera, the common numbers, a figure's bones), bound at `at` (bytes). view: a
  // Float32Array to be filled before flush(), all of it: it still holds another picture's. The same objects serve every picture.
  function ring(n){
    const size=Math.max(1,Math.ceil(n*4/STEP))*STEP
    if(!now||now.at+size>now.size)grow(Math.max(now?now.size*2:RING,size))
    const {at}=now,i=at/STEP;now.at=at+size
    let s=now.slots[i];if(!s||s.view.length!==n)now.slots[i]=s={at,view:new Float32Array(now.bytes,at,n),buffer:now.gpu}
    return s
  }
  // Before the commands of a picture (or of a part of it) are submitted.
  // Room that a thing keeps from picture to picture: {buffer, at, n, view}, filled as the ring's and told with touch(). What is written goes to the card before the
  // next commands, so what those already drew with it is not to be changed (frame.js). It comes back when its owner is collected, or by free().
  const PAGE=1<<18,pages=[],spare=new Map() // spare: the free places, by how large they are
  const ended=new FinalizationRegistry(k=>{if(k.life===life)free(k)})
  let touched=[],back=[]
  function lease(n,owner){
    const size=Math.max(1,Math.ceil(n*4/STEP))*STEP;let k=spare.get(size)?.pop()
    if(!k){
      let p=pages[pages.length-1]
      if(!p||p.at+size>PAGE){const gpu=device.createBuffer({label:'kept',size:Math.max(PAGE,size),usage:B.UNIFORM|B.COPY_DST});info.bytes+=Math.max(PAGE,size);pages.push(p={gpu,bytes:new ArrayBuffer(Math.max(PAGE,size)),at:0,n:pages.length})}
      k={life,page:p,buffer:p.gpu,at:p.at,size,n,view:null,touched:false};p.at+=size
    }else k={...k,n,touched:false}
    k.view=new Float32Array(k.page.bytes,k.at,n);ended.register(owner,k,k);return k
  }
  // (Given to another only when this picture is on its way: its commands may still draw with it.)
  function free(k){ended.unregister(k);back.push(k)}
  const touch=k=>{if(!k.touched){k.touched=true;touched.push(k)}}
  function sendKept(){
    if(!touched.length)return
    touched.sort((a,b)=>a.page.n-b.page.n||a.at-b.at)
    let p=touched[0].page,from=touched[0].at,to=from
    const send=()=>{queue.writeBuffer(p.gpu,from,new Uint8Array(p.bytes,from,to-from));info.sent+=to-from}
    for(const k of touched){k.touched=false;if(k.page!==p||k.at>to+4*STEP){send();p=k.page;from=k.at}to=k.at+k.size}
    send();touched=[]
  }
  function flush(){
    sendKept()
    for(const r of rings)if(r.at>r.sent){queue.writeBuffer(r.gpu,r.sent,new Uint8Array(r.bytes,r.sent,r.at-r.sent));info.sent+=r.at-r.sent;r.sent=r.at}
    if(work){const e=work;work=null;queue.submit([e.finish()])}
  }
  // After all commands of the picture are submitted.
  function end(){
    flush()
    for(const o of left)o.destroy()
    if(back.length){for(const k of back){let l=spare.get(k.size);if(!l)spare.set(k.size,l=[]);l.push(k)}back=[]}
    left=leaving;leaving=[]
    while(rings.length>1){const r=rings.shift();forget(r.gpu);dropped(r.gpu);info.bytes-=r.size}
    if(now)now.at=now.sent=0
    picture++
  }

  // ---- reading back ----
  // The numbers of a target's first picture, of a texture on the card or (null) of the screen, as they are now: after flush() and the submit of what
  // draws them. Of what is drawn into, x and y are from the bottom left and the rows from the bottom up, as WebGL's readPixels; of any other
  // texture (then also a layer or a level) as its data lies, the first row first. Red first, no gaps between the rows.
  async function copyOut(of,x=0,y=0,w,h,layer=0,level=0){
    flush()
    const t=of===null?context.getCurrentTexture():texture(of.isTexture?of:of.texture).texture,{format}=t
    const W=Math.max(1,t.width>>level),H=Math.max(1,t.height>>level),turn=!of?.isTexture||of.isRenderTargetTexture;w??=W-x;h??=H-y
    if(t.sampleCount>1||/^depth(24|32float-)/.test(format))throw new Error('own/store: '+format+(t.sampleCount>1?' with several samples':'')+' cannot be read back')
    const n=bytesOf(format),row=w*n,step=Math.ceil(row/STEP)*STEP,to=device.createBuffer({label:'read back',size:step*h,usage:B.READ|B.COPY_DST}),e=device.createCommandEncoder({label:'read back'})
    e.copyTextureToBuffer({texture:t,mipLevel:level,origin:[x,turn?H-y-h:y,layer]},{buffer:to,bytesPerRow:step,rowsPerImage:h},[w,h,1]);queue.submit([e.finish()])
    try{
      await to.mapAsync(1)
      const from=new Uint8Array(to.getMappedRange()),out=new Uint8Array(row*h)
      for(let j=0;j<h;j++){const at=(turn?h-1-j:j)*step;out.set(from.subarray(at,at+row),j*row)}
      if(format.startsWith('bgra'))for(let i=0;i<out.length;i+=4){const b=out[i];out[i]=out[i+2];out[i+2]=b}
      to.unmap()
      const Kind=arrayOf(format);return Kind===Uint8Array?out:new Kind(out.buffer)
    }finally{to.destroy()}
  }

  // The device is gone and all on it: nothing of it is remembered. next: the new one, to which everything is sent again as it is asked for.
  // (What the game keeps no copy of, it has to bring again.)
  function forgetAll(next=null){
    life={};leaving=[];left=[];groups.clear();users.clear();blanks.clear();halves.clear();samplers.clear();rings=[];touched=[];back=[];pages.length=0;spare.clear();now=work=smallest=shown=null
    Object.assign(info,{buffers:0,textures:0,geometries:0,bytes:0,samplers:0,groups:0});info.epoch++;info.looks++
    if(next){device=next;queue=next.queue;smooth=mixes()}
  }
  return {prepare,buffer,texture,sampler,target,ring,lease,touch,free,flush,group,forget,part,mips,has,copyOut,info,end,watch,lost:forgetAll,how:t=>howOf(t,smooth)}
}
