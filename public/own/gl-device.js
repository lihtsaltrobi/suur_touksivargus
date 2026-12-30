// own/gl-device.js (B2307, docs/own-gl.md): a small WebGPU on top of WebGL2, for browsers without WebGPU: the calls that the game's own renderer makes of a card
// (store.js, frame.js, standing.js, shadows.js, readback.js), and no others. What is asked for and not here throws with its name.
//
// A picture lies here as WebGPU has it, its first row on top (the programs turn it over, gl-text.js), and is turned back by the last copy to the canvas. Orders are
// written down and carried out by submit(), as the draws' own numbers are sent between the two. A recording is the same list with its corners put together once.
import {G,textureFormat,texelBytes,channels,numbersOf,halfOf,samplerNumbers,cornerFormat,pipelineNumbers} from './gl-formats.js'

const USE={MAP_READ:1,INDEX:16,UNIFORM:64},ALIGN=256,AT_ONCE=8 // AT_ONCE: programs with the driver at the same time
// The orders, each with so many things after it.
const PASS=0,END=1,PIPE=2,GROUP=3,CORNER=4,INDEX=5,DRAW=6,DRAWN=7,VIEW=8,BUNDLE=9,PICTURE=10,NUMBERS=11,ROOM=12
const long=[1,0,1,4,3,1,3,4,4,1,1,1,1]
const EMPTY='#version 300 es\nprecision mediump float;\nvoid main(){}'

// The card as WebGPU's adapter gives it, or null: no WebGL2, or one that cannot draw into the kinds of picture that the game needs.
// text: {translate, beside} (gl-text.js). check: 1 asks for errors after each picture, 2 after each order.
export function glAdapter(canvas,{text,check=0}){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})
  if(!gl||gl.isContextLost())return null
  const floats=gl.getExtension('EXT_color_buffer_float'),ask=n=>gl.getParameter(n)
  if(!floats&&!gl.getExtension('EXT_color_buffer_half_float')||ask(G.UNIFORM_BUFFER_OFFSET_ALIGNMENT)>ALIGN)return null
  gl.getExtension('EXT_float_blend')
  const features=new Set();if(gl.getExtension('OES_texture_float_linear'))features.add('float32-filterable');if(floats)features.add('rg11b10ufloat-renderable')
  const named=gl.getExtension('WEBGL_debug_renderer_info'),info={vendor:'',architecture:'webgl2',description:String((named&&ask(named.UNMASKED_RENDERER_WEBGL))||'')}
  const limits={maxTextureDimension2D:Math.min(ask(G.MAX_TEXTURE_SIZE),ask(G.MAX_RENDERBUFFER_SIZE)),maxBufferSize:1<<28,maxUniformBufferBindingSize:ask(G.MAX_UNIFORM_BLOCK_SIZE),
    maxSampledTexturesPerShaderStage:ask(G.MAX_TEXTURE_IMAGE_UNITS),maxVertexBuffers:8,maxInterStageShaderVariables:Math.min(16,ask(G.MAX_VARYING_VECTORS)),minUniformBufferOffsetAlignment:ALIGN}
  const make=()=>makeDevice(gl,{canvas,text,check,features,info,limits})
  return {isGl:true,features,info,limits,make,requestDevice:async()=>make()}
}

export function makeDevice(gl,{canvas=null,text,check=0,features=new Set(),info={},limits={},later=(f,ms)=>setTimeout(f,ms)}){
  const beside=gl.getExtension('KHR_parallel_shader_compile'),slant=gl.getExtension('EXT_texture_filter_anisotropic')?gl.getParameter(34047):0
  const stats={programs:0,failed:0,submits:0,draws:0,corners:0,frames:0,glErrors:0}
  let ids=0,dead=false

  // ---- what goes wrong ----
  const ears=new Set()
  function say(message){for(const f of ears)f({type:'uncapturederror',error:{message}});if(check||!ears.size)console.error('[own/gl] '+message)}
  function errors(where){for(let e=gl.getError(),n=0;e&&n<8&&e!==37442;e=gl.getError(),n++){stats.glErrors++;say('WebGL error '+e+' in '+where)}}
  let lose;const lost=new Promise(yes=>lose=yes),lostNow=()=>new Error('own/gl: the context is lost')
  function end(reason,message){if(dead)return;dead=true;for(const p of [...waiting,...making])p.no(lostNow());waiting.length=making.length=0;lose({reason,message})}
  // (The browser's word comes later than the first question that has no answer.)
  const gone=()=>{if(!dead&&gl.isContextLost())end('unknown','WebGL: the context was lost');return dead}
  canvas?.addEventListener?.('webglcontextlost',()=>end('unknown','WebGL: the context was lost'))

  // ---- what the context has set now ----
  // Only what differs is told to it. Everything that touches these goes through the functions here.
  const S={program:null,vao:null,front:0,cull:0,test:false,compare:0,write:true,bias:0,slope:0,offset:false,blending:false,blend:null,mask:15,through:false,x:-1,y:-1,w:-1,h:-1,read:null,draw:null,unit:0}
  const switched=(what,on)=>on?gl.enable(what):gl.disable(what)
  const writes=on=>{if(S.write!==on)gl.depthMask(S.write=on)},masks=m=>{if(S.mask!==m){S.mask=m;gl.colorMask(!!(m&1),!!(m&2),!!(m&4),!!(m&8))}}
  const reads=f=>{if(S.read!==f)gl.bindFramebuffer(G.READ_FRAMEBUFFER,S.read=f)},into=f=>{if(S.draw!==f)gl.bindFramebuffer(G.DRAW_FRAMEBUFFER,S.draw=f)}
  const corners=v=>{if(S.vao!==v)gl.bindVertexArray(S.vao=v)}
  const windowed=(x,y,w,h)=>{if(S.x!==x||S.y!==y||S.w!==w||S.h!==h)gl.viewport(S.x=x,S.y=y,S.w=w,S.h=h)}
  gl.disable(G.DITHER);gl.pixelStorei(G.UNPACK_ALIGNMENT,1);gl.pixelStorei(G.PACK_ALIGNMENT,1)

  // ---- buffers ----
  // The numbers of the corners' order may lie in no other kind of buffer (WebGL's rule), and binding one changes the corners bound now.
  const bind=b=>{if(b.target===G.ELEMENT_ARRAY_BUFFER)corners(null);gl.bindBuffer(b.target,b.gl)}
  const unbind=b=>{if(b.target===G.PIXEL_PACK_BUFFER)gl.bindBuffer(b.target,null)} // (else every reading of pixels goes into it)
  class Buffer{
    constructor({size,usage,mappedAtCreation=false,label=''}){
      this.label=label;this.size=size;this.usage=usage;this.id=++ids;this.vaos=null;this.later=null;this.gl=gl.createBuffer()
      this.target=usage&USE.INDEX?G.ELEMENT_ARRAY_BUFFER:usage&USE.UNIFORM?G.UNIFORM_BUFFER:usage&USE.MAP_READ?G.PIXEL_PACK_BUFFER:G.ARRAY_BUFFER
      this.map=mappedAtCreation?new ArrayBuffer(size):null;this.fresh=mappedAtCreation;this.hint=usage&USE.MAP_READ?G.STREAM_READ:G.DYNAMIC_DRAW
      // The ring is laid anew from its start for each picture (store.js): with new room the card need not have done the picture before.
      this.streams=label==='draws'
      if(!mappedAtCreation){bind(this);gl.bufferData(this.target,size,this.hint);unbind(this)}
    }
    getMappedRange(){if(!this.map)throw new Error('own/gl: a buffer that is not mapped');return this.map}
    unmap(){if(this.fresh){bind(this);gl.bufferData(this.target,new Uint8Array(this.map),G.STATIC_DRAW);unbind(this);this.fresh=false}this.map=null}
    async mapAsync(){
      await passed();if(!this.gl)throw new Error('own/gl: the buffer was destroyed')
      const map=new ArrayBuffer(this.size);bind(this);gl.getBufferSubData(this.target,0,new Uint8Array(map));unbind(this)
      if(this.later){for(const f of this.later)f(map);this.later=null}
      this.map=map
    }
    destroy(){if(!this.gl)return;if(this.vaos)for(const v of [...this.vaos])dropVao(v);gl.deleteBuffer(this.gl);this.gl=this.map=null}
  }
  function writeBuffer(b,at,data,from=0,n){
    bind(b);if(b.streams&&at===0)gl.bufferData(b.target,b.size,b.hint)
    if(ArrayBuffer.isView(data))gl.bufferSubData(b.target,at,data,from,n??data.length-from);else gl.bufferSubData(b.target,at,new Uint8Array(data,from,n??data.byteLength-from))
  }

  // ---- pictures ----
  // All that is drawn into together has as many samples as the least of these can have.
  let many=-1
  const most=inner=>gl.getInternalformatParameter(G.RENDERBUFFER,inner,G.SAMPLES)?.[0]??0,samples=()=>many<0?many=Math.min(4,most(32856),most(34842),most(33190)):many
  class Texture{
    // textureBindingViewDimension: WebGL has to know a cube when it is made (WebGPU's compatibility mode asks for the same word).
    constructor({size,format,usage=0,mipLevelCount:levels=1,sampleCount=1,label='',textureBindingViewDimension:how}){
      const [w,h,layers]=sizeOf(size),f=textureFormat(format)
      Object.assign(this,{label,id:++ids,width:w,height:h,depthOrArrayLayers:layers,mipLevelCount:levels,sampleCount,format,usage,f,name:null,room:null,fbos:null,whole:null,stale:false,base:0,top:levels-1,deep:format.startsWith('depth'),cube:how==='cube'})
      this.target=this.cube?G.TEXTURE_CUBE_MAP:layers>1||how==='2d-array'?G.TEXTURE_2D_ARRAY:G.TEXTURE_2D
      if(sampleCount>1){this.room=gl.createRenderbuffer();gl.bindRenderbuffer(G.RENDERBUFFER,this.room);gl.renderbufferStorageMultisample(G.RENDERBUFFER,samples(),f[0],w,h)}
      // WebGL cannot read one with several samples: whoever reads its depth gets a copy with one, made when it is asked for (stale).
      if(sampleCount===1||usage&4){
        this.name=gl.createTexture();hold(this)
        if(this.target===G.TEXTURE_2D_ARRAY)gl.texStorage3D(this.target,levels,f[0],w,h,layers);else gl.texStorage2D(this.target,levels,f[0],w,h)
      }
      if(check)errors('a picture of '+format+' '+w+' × '+h+' '+label)
    }
    createView({dimension,baseMipLevel:base=0,mipLevelCount:n=this.mipLevelCount-base,baseArrayLayer:layer=0}={}){return {texture:this,id:++ids,dimension,base,top:base+n-1,layer}}
    destroy(){
      if(this.fbos)for(const k of [...this.fbos])dropFbo(k)
      if(this.name){for(let u=0;u<units.length;u++)if(units[u]===this)units[u]=null;gl.deleteTexture(this.name)}
      if(this.room)gl.deleteRenderbuffer(this.room)
      this.name=this.room=null
    }
  }
  const units=[],readers=[] // the texture and the sampler of each unit
  const unit=u=>{if(S.unit!==u)gl.activeTexture(G.TEXTURE0+(S.unit=u))}
  const hold=t=>{if(units[S.unit]!==t){gl.bindTexture(t.target,t.name);units[S.unit]=t}}
  class Sampler{constructor(d){this.id=++ids;this.d=d;this.from=null;this.gl=gl.createSampler();for(const [k,v] of samplerNumbers(d,slant))k===G.TEXTURE_MAX_ANISOTROPY?gl.samplerParameterf(this.gl,k,v):gl.samplerParameteri(this.gl,k,v)}}
  const nearest=new Sampler({}) // for what is only loaded
  // One smaller picture is chosen by the sampler, not by the texture's first level: the ANGLE of WebKit 26 and Firefox 142 (seen on Direct3D) measures the whole picture from the first level, and
  // where that does not come out even (453 → 226 → 452) it lays the texture anew and loses the largest. What is only loaded has no sampler, but nobody loads from a smaller one.
  const fromLevel=(s,n)=>(s.from??=[])[n]??=new Sampler({...s.d,mipmapFilter:'nearest',lodMinClamp:n})
  function put(u,view,sampler){
    const t=view.texture;let base=view.base
    if(t.stale)settle(t)
    if(base>0&&base===view.top&&sampler!==nearest){sampler=fromLevel(sampler,base);base=0}
    if(units[u]!==t){unit(u);hold(t)}
    // (The smaller pictures are drawn from each other: what is read may not be what is drawn into.)
    if(t.base!==base||t.top!==view.top){unit(u);gl.texParameteri(t.target,G.TEXTURE_BASE_LEVEL,t.base=base);gl.texParameteri(t.target,G.TEXTURE_MAX_LEVEL,t.top=view.top)}
    if(readers[u]!==sampler){gl.bindSampler(u,sampler.gl);readers[u]=sampler}
  }
  const placeOf=o=>Array.isArray(o)?[o[0]??0,o[1]??0,o[2]??0]:o?[o.x??0,o.y??0,o.z??0]:[0,0,0]
  function sizeOf(s){return Array.isArray(s)?[s[0],s[1]??1,s[2]??1]:[s.width,s.height??1,s.depthOrArrayLayers??1]}
  const sideOf=(t,z)=>t.cube?G.TEXTURE_CUBE_MAP_POSITIVE_X+z:t.target
  function writeTexture({texture:t,mipLevel=0,origin},data,{offset=0,bytesPerRow,rowsPerImage}={},size){
    const [x,y,z]=placeOf(origin),[w,h,deep]=sizeOf(size),[,format,type]=t.f,n=texelBytes(t.f),row=(bytesPerRow??w*n)/n
    const all=numbersOf(type,ArrayBuffer.isView(data)?new Uint8Array(data.buffer,data.byteOffset+offset,data.byteLength-offset):new Uint8Array(data,offset))
    hold(t);if(row!==w)gl.pixelStorei(G.UNPACK_ROW_LENGTH,row)
    if(t.target===G.TEXTURE_2D_ARRAY){
      const high=rowsPerImage&&rowsPerImage!==h;if(high)gl.pixelStorei(G.UNPACK_IMAGE_HEIGHT,rowsPerImage)
      gl.texSubImage3D(t.target,mipLevel,x,y,z,w,h,deep,format,type,all);if(high)gl.pixelStorei(G.UNPACK_IMAGE_HEIGHT,0)
    }else gl.texSubImage2D(sideOf(t,z),mipLevel,x,y,w,h,format,type,all)
    if(row!==w)gl.pixelStorei(G.UNPACK_ROW_LENGTH,0)
  }
  function copyExternalImageToTexture({source,flipY=false},{texture:t,mipLevel=0,origin,premultipliedAlpha=false},size){
    const [x,y,z]=placeOf(origin),[w,h]=sizeOf(size),[,format,type]=t.f
    hold(t);if(flipY)gl.pixelStorei(G.UNPACK_FLIP_Y,true);if(premultipliedAlpha)gl.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA,true)
    try{
      if(t.target===G.TEXTURE_2D_ARRAY)gl.texSubImage3D(t.target,mipLevel,x,y,z,w,h,1,format,type,source)
      else gl.texSubImage2D(sideOf(t,z),mipLevel,x,y,w,h,format,type,source)
    }finally{if(flipY)gl.pixelStorei(G.UNPACK_FLIP_Y,false);if(premultipliedAlpha)gl.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA,false)}
  }

  // ---- what is drawn into ----
  const fbos=new Map();let scratch=null
  function dropFbo(key){const q=fbos.get(key);if(!q)return;fbos.delete(key);for(const t of q.of)t.fbos.delete(key);if(S.read===q.gl)S.read=null;if(S.draw===q.gl)S.draw=null;gl.deleteFramebuffer(q.gl)}
  // plain: the readable copy of one with several samples.
  function attach(at,{texture:t,base,layer},plain){
    if(t.room&&!plain)gl.framebufferRenderbuffer(G.DRAW_FRAMEBUFFER,at,G.RENDERBUFFER,t.room)
    else if(t.target===G.TEXTURE_2D_ARRAY)gl.framebufferTextureLayer(G.DRAW_FRAMEBUFFER,at,t.name,base,layer)
    else gl.framebufferTexture2D(G.DRAW_FRAMEBUFFER,at,sideOf(t,layer),t.name,base)
  }
  const keyOf=v=>v.texture.id+'.'+v.base+'.'+v.layer
  function fboOf(colour,depth,plain=false){
    // A smaller picture is drawn once: no frame of its own for each.
    if(colour.length===1&&!depth&&colour[0].base>0){scratch??=gl.createFramebuffer();into(scratch);attach(G.COLOR_ATTACHMENT0,colour[0],false);return scratch}
    let key=plain?'=':'';for(const v of colour)key+=keyOf(v)+'+';if(depth)key+='|'+keyOf(depth)
    let q=fbos.get(key)
    if(!q){
      q={gl:gl.createFramebuffer(),of:[...new Set([...colour,...depth?[depth]:[]].map(v=>v.texture))]};fbos.set(key,q);for(const t of q.of)(t.fbos??=new Set()).add(key)
      into(q.gl);colour.forEach((v,i)=>attach(G.COLOR_ATTACHMENT0+i,v,plain));if(depth)attach(depth.texture.f[1]===G.DEPTH_STENCIL?G.DEPTH_STENCIL_ATTACHMENT:G.DEPTH_ATTACHMENT,depth,plain)
      gl.drawBuffers(colour.length?colour.map((_,i)=>G.COLOR_ATTACHMENT0+i):[G.NONE])
      if(!colour.length){const was=S.read;reads(q.gl);gl.readBuffer(G.NONE);reads(was)}
      if(check){const s=gl.checkFramebufferStatus(G.DRAW_FRAMEBUFFER);if(s!==G.FRAMEBUFFER_COMPLETE)say('a target that cannot be drawn into: '+s+' '+q.of.map(t=>t.format+' ×'+t.sampleCount+' '+t.label).join(', '))}
    }
    return q.gl
  }
  const wholeOf=t=>t.whole??=t.createView({mipLevelCount:1})
  function blit(from,to,w,h,what){masks(15);writes(true);reads(from);into(to);gl.blitFramebuffer(0,0,w,h,0,0,w,h,what,G.NEAREST)}
  // (In the midst of a pass: what it had set is set again.)
  function settle(t){t.stale=false;const {draw,mask,write}=S,v=wholeOf(t);blit(fboOf([],v),fboOf([],v,true),t.width,t.height,G.DEPTH_BUFFER_BIT);into(draw);masks(mask);writes(write)}

  // ---- the canvas ----
  let shown=null,dirty=false;const old=[]
  const context={isGl:true,device:null,configure(){},unconfigure(){},isContextLost:()=>gl.isContextLost(),getExtension:n=>gl.getExtension(n),getParameter:n=>gl.getParameter(n),
    // The same picture each time, until the canvas has another size. (Orders on their way may still draw into the one before.)
    getCurrentTexture(){
      const {width:w,height:h}=canvas
      if(!shown||shown.width!==w||shown.height!==h){if(shown)old.push(shown);shown=new Texture({label:'canvas',size:[w,h],format:'rgba8unorm',usage:17})}
      return shown
    }}
  function present(){dirty=false;const {width:w,height:h}=shown;masks(15);reads(fboOf([wholeOf(shown)],null));into(null);gl.blitFramebuffer(0,0,w,h,0,h,w,0,G.COLOR_BUFFER_BIT,G.NEAREST);stats.frames++}
  // A context draws into its own canvas only, so another canvas has another one, with a card of its own (start.js second()). Null: the browser gives no more.
  function windowOn(c){
    if(c===canvas)return context
    const card=glAdapter(c,{text,check});if(!card)throw new Error('own/gl: no WebGL2 for another canvas')
    return card.make().context
  }

  // ---- groups ----
  // Each place of numbers has its own binding point, the same in every program: what stays the same from draw to draw stays bound.
  const points=new Map(),pointOf=(group,binding)=>{const k=group*16+binding;let p=points.get(k);if(p===undefined)points.set(k,p=points.size);return p},bound=[],starts=[],lengths=[]
  function createBindGroup({layout,entries}){
    const g={id:++ids,buffers:[],views:[],samplers:[],pictures:false},moving=new Map(layout.entries.map(e=>[e.binding,!!e.buffer?.hasDynamicOffset]))
    for(const {binding,resource:r} of entries){
      if(r.buffer)g.buffers.push({binding,buffer:r.buffer,offset:r.offset??0,size:r.size??r.buffer.size-(r.offset??0),moving:moving.get(binding)})
      else if(r instanceof Sampler)g.samplers[binding]=r
      else{if(r.dimension==='2d'&&r.texture.target!==G.TEXTURE_2D)throw new Error('own/gl: one side of a cube or a pile, read by itself: '+r.texture.label);g.views[binding]=r;g.pictures=true}
    }
    g.buffers.sort((a,b)=>a.binding-b.binding);return g
  }
  function numbers(i,g,first,second){
    const all=g.buffers;let k=0
    for(let j=0;j<all.length;j++){
      const b=all[j],{buffer,size}=b,p=pointOf(i,b.binding),at=b.offset+(b.moving?k++?second:first:0)
      if(bound[p]!==buffer||starts[p]!==at||lengths[p]!==size){gl.bindBufferRange(G.UNIFORM_BUFFER,p,buffer.gl,at,size);bound[p]=buffer;starts[p]=at;lengths[p]=size}
    }
  }

  // ---- programs ----
  // A text of ours; `out` is what became of it, as long as a program is being made of it: for the corners, for the pixels (store.js has one text for both).
  class Module{
    constructor({code,label=''}){this.code=code;this.label=label;this.made=new Map();this.free()}
    now(vertex,entry){return this.out[+vertex]??=text.translate(this.code,vertex,entry)}
    soon(vertex,entry){const i=+vertex,{out,asked}=this;return out[i]?Promise.resolve(out[i]):asked[i]??=(text.beside?text.beside.ask(this.code,vertex,entry):new Promise(yes=>yes(text.translate(this.code,vertex,entry)))).then(o=>out[i]=o)}
    free(){this.out=[null,null];this.asked=[null,null]}
  }
  const nothing={glsl:EMPTY,blocks:[],pictures:[]},NONE={label:'',now:()=>nothing,soon:async()=>nothing,free(){}}
  // A program is its two texts; pipelines that only lay it on the picture in another way share it. state: 0 asked for, 1 with the driver, 2 there, 3 failed.
  function programOf(d){
    const vm=d.vertex.module,fm=d.fragment?.module??NONE;let p=vm.made.get(fm)
    if(!p)vm.made.set(fm,p={vm,fm,ve:d.vertex.entryPoint??'main',fe:d.fragment?.entryPoint??'main',label:d.label||vm.label,state:0,gl:null,pictures:null,shaders:null,wrong:null,ready:null,yes(){},no(){}})
    return p
  }
  function failed(p,e){p.state=3;p.wrong=e;stats.failed++}
  function begin(p){
    const v=p.vm.now(true,p.ve),f=p.fm.now(false,p.fe),of=(kind,s)=>{const o=gl.createShader(kind);gl.shaderSource(o,s);gl.compileShader(o);return o}
    p.gl=gl.createProgram();p.shaders=[of(G.VERTEX_SHADER,v.glsl),of(G.FRAGMENT_SHADER,f.glsl)];for(const s of p.shaders)gl.attachShader(p.gl,s);gl.linkProgram(p.gl);p.state=1
  }
  // The driver has it: its names are asked once. (Before that each question waits for it.)
  function finish(p){
    const {gl:q,shaders}=p,all=[p.vm.now(true,p.ve),p.fm.now(false,p.fe)]
    if(!gl.getProgramParameter(q,G.LINK_STATUS)){
      const said=shaders.map(s=>gl.getShaderParameter(s,G.COMPILE_STATUS)?'':gl.getShaderInfoLog(s)).filter(Boolean).join('\n')||gl.getProgramInfoLog(q)||'no reason given'
      failed(p,new Error('own/gl: a program was refused ('+p.label+'): '+said.slice(0,1500)))
    }else{
      const seen=new Map();p.pictures=[]
      for(const {blocks,pictures} of all){
        for(const b of blocks){const i=gl.getUniformBlockIndex(q,b.name);if(i<100)gl.uniformBlockBinding(q,i,pointOf(b.group,b.binding))} // (a block that the driver has left out has no number)
        for(const t of pictures){
          const at=gl.getUniformLocation(q,t.name);if(!at)continue
          const k=t.group+'.'+t.binding+'.'+t.sampler;let u=seen.get(k)
          if(u===undefined){seen.set(k,u=p.pictures.length);p.pictures.push({unit:u,group:t.group,binding:t.binding,sampler:t.sampler})}
          if(S.program!==q)gl.useProgram(S.program=q)
          gl.uniform1i(at,u)
        }
      }
      p.state=2;stats.programs++
    }
    for(const s of shaders)gl.deleteShader(s) // (they go with the program)
    if(p.state===3){gl.deleteProgram(q);p.gl=null}
    p.shaders=null;p.vm.free();p.fm.free()
    if(check)errors('the program '+p.label)
  }
  const waiting=[],making=[];let watching=false
  const answer=p=>p.state===2?p.yes(p):p.no(p.wrong)
  function watch(){
    watching=false;if(gone())return
    let n=0
    for(let i=0;i<making.length&&n<(beside?4:1);){
      const p=making[i]
      if(p.state===1&&beside&&!gl.getProgramParameter(p.gl,G.COMPLETION_STATUS)){i++;continue}
      making.splice(i,1);if(p.state===1){finish(p);n++}answer(p)
    }
    while(waiting.length&&making.length<(beside?AT_ONCE:1)){
      // (What the picture wants now goes before what is made for later.)
      const now=waiting.findIndex(q=>!q.beforehand),[p]=waiting.splice(Math.max(0,now),1);try{if(p.state===0)begin(p);making.push(p)}catch(e){failed(p,e);answer(p)}
    }
    if(making.length||waiting.length){watching=true;later(watch,8)}
  }
  function soon(p){
    if(p.state===2)return Promise.resolve(p)
    if(p.state===3)return Promise.reject(p.wrong)
    if(!p.ready){
      p.ready=new Promise((yes,no)=>{p.yes=yes;p.no=no})
      Promise.all([p.vm.soon(true,p.ve),p.fm.soon(false,p.fe)]).then(()=>{if(dead)return p.no(lostNow());if(p.state>1)return answer(p);waiting.push(p);if(!watching)watch()},e=>{if(p.state<2)failed(p,e);answer(p)})
    }
    return p.ready
  }
  function atOnce(p){if(gone())throw lostNow();if(p.state===0)try{begin(p)}catch(e){failed(p,e)}if(p.state===1)finish(p);if(p.state===3)throw p.wrong;return p}

  // ---- pipelines ----
  // The same corners, the same blending: the same object, so that comparing costs nothing.
  const layouts=new Map(),blends=new Map(),same=(all,v)=>{if(v===null)return null;const k=JSON.stringify(v);let q=all.get(k);if(!q)all.set(k,q=v);return q}
  function pipeline(d,program){
    const n=pipelineNumbers(d);n.blend=same(blends,n.blend)
    const list=[];(d.vertex.buffers??[]).forEach((b,slot)=>{for(const a of b?.attributes??[])list.push({slot,location:a.shaderLocation,offset:a.offset,stride:b.arrayStride,each:b.stepMode==='instance'?1:0,...cornerFormat(a.format)})})
    return {id:++ids,program,...n,corners:same(layouts,list)}
  }
  function wear(p){
    if(S.program!==p.program.gl)gl.useProgram(S.program=p.program.gl)
    if(S.front!==p.front)gl.frontFace(S.front=p.front)
    if(S.cull!==p.cull){if(!p.cull)gl.disable(G.CULL_FACE);else{if(!S.cull)gl.enable(G.CULL_FACE);gl.cullFace(p.cull)}S.cull=p.cull}
    if(S.test!==p.test)switched(G.DEPTH_TEST,S.test=p.test)
    if(p.test&&S.compare!==p.compare)gl.depthFunc(S.compare=p.compare)
    writes(p.write)
    const offset=p.bias!==0||p.slope!==0;if(S.offset!==offset)switched(G.POLYGON_OFFSET_FILL,S.offset=offset)
    if(offset&&(S.bias!==p.bias||S.slope!==p.slope))gl.polygonOffset(S.slope=p.slope,S.bias=p.bias)
    const b=p.blend;if(S.blending!==(b!==null))switched(G.BLEND,S.blending=b!==null)
    if(b!==null&&S.blend!==b){S.blend=b;gl.blendEquationSeparate(b[0],b[1]);gl.blendFuncSeparate(b[2],b[3],b[4],b[5])}
    masks(p.mask);if(S.through!==p.through)switched(G.SAMPLE_ALPHA_TO_COVERAGE,S.through=p.through)
  }

  // ---- corners ----
  function point(q,b,from){
    gl.bindBuffer(G.ARRAY_BUFFER,b.gl)
    if(q.whole)gl.vertexAttribIPointer(q.location,q.size,q.type,q.stride,from+q.offset);else gl.vertexAttribPointer(q.location,q.size,q.type,q.normalized,q.stride,from+q.offset)
  }
  // What is drawn by itself shares one set of corners, in which only what differs is told; `now` is what it has.
  const live=gl.createVertexArray(),now={on:0,of:[],from:[],as:[],each:[],index:null}
  function lay(list,bufs,froms,index){
    corners(live);let on=0
    for(let i=0;i<list.length;i++){
      const q=list[i],l=q.location,b=bufs[q.slot],from=froms[q.slot];on|=1<<l
      if(now.of[l]!==b||now.from[l]!==from||now.as[l]!==q){point(q,b,from);now.of[l]=b;now.from[l]=from;now.as[l]=q}
      if((now.each[l]??0)!==q.each)gl.vertexAttribDivisor(l,now.each[l]=q.each)
    }
    if(on!==now.on){for(let l=0,d=on^now.on;d;l++,d>>>=1)if(d&1)on>>l&1?gl.enableVertexAttribArray(l):gl.disableVertexAttribArray(l);now.on=on}
    if(index&&now.index!==index)gl.bindBuffer(G.ELEMENT_ARRAY_BUFFER,(now.index=index).gl)
  }
  // A recording's corners are put together once and kept as long as the buffers in them.
  const vaos=new Map(),listIds=new Map()
  function dropVao(v){vaos.delete(v.key);for(const b of v.of)b.vaos?.delete(v);if(S.vao===v.gl)S.vao=null;gl.deleteVertexArray(v.gl);stats.corners--}
  function vaoOf(list,bufs,froms,index){
    let id=listIds.get(list);if(id===undefined)listIds.set(list,id=listIds.size)
    const slots=[...new Set(list.map(q=>q.slot))];let key=id+(index?'i'+index.id:'');for(const s of slots)key+='|'+bufs[s].id+'+'+froms[s]
    let v=vaos.get(key);if(v)return v
    v={key,gl:gl.createVertexArray(),of:new Set(slots.map(s=>bufs[s]))};if(index)v.of.add(index)
    corners(v.gl);for(const q of list){gl.enableVertexAttribArray(q.location);point(q,bufs[q.slot],froms[q.slot]);if(q.each)gl.vertexAttribDivisor(q.location,q.each)}
    if(index)gl.bindBuffer(G.ELEMENT_ARRAY_BUFFER,index.gl)
    vaos.set(key,v);stats.corners++;for(const b of v.of)(b.vaos??=new Set()).add(v)
    if(check)errors('the corners of a recording')
    return v
  }

  // ---- orders ----
  const idle=[] // lists that were carried out, for the next ones
  class Orders{
    constructor(list,n=0){this.list=list;this.n=n;this.wide=G.UNSIGNED_SHORT;this.from=0}
    setPipeline(p){const l=this.list;l[this.n++]=PIPE;l[this.n++]=p}
    setBindGroup(i,g,at){
      if(at&&at.length>2)throw new Error('own/gl: more than two moving places in a group')
      const l=this.list;l[this.n++]=GROUP;l[this.n++]=i;l[this.n++]=g;l[this.n++]=at?.[0]??0;l[this.n++]=at?.[1]??0
    }
    setVertexBuffer(i,b,from=0){const l=this.list;l[this.n++]=CORNER;l[this.n++]=i;l[this.n++]=b;l[this.n++]=from}
    setIndexBuffer(b,format,from=0){this.wide=format==='uint32'?G.UNSIGNED_INT:G.UNSIGNED_SHORT;this.from=from;const l=this.list;l[this.n++]=INDEX;l[this.n++]=b}
    draw(count,instances=1,first=0,begin=0){if(begin)throw new Error('own/gl: instances that begin later');const l=this.list;l[this.n++]=DRAW;l[this.n++]=count;l[this.n++]=first;l[this.n++]=instances}
    drawIndexed(count,instances=1,first=0,base=0,begin=0){
      if(base||begin)throw new Error('own/gl: corners or instances that begin later')
      const l=this.list;l[this.n++]=DRAWN;l[this.n++]=count;l[this.n++]=this.wide;l[this.n++]=this.from+first*(this.wide===G.UNSIGNED_INT?4:2);l[this.n++]=instances
    }
  }
  class Pass extends Orders{
    constructor(of,d){super(of.list,of.n);this.of=of;this.list[this.n++]=PASS;this.list[this.n++]=d}
    setViewport(x,y,w,h){const l=this.list;l[this.n++]=VIEW;l[this.n++]=x;l[this.n++]=y;l[this.n++]=w;l[this.n++]=h}
    executeBundles(all){const l=this.list;for(const b of all){l[this.n++]=BUNDLE;l[this.n++]=b}}
    end(){this.list[this.n++]=END;this.of.n=this.n}
  }
  class Encoder{
    constructor(){this.list=idle.pop()??[];this.n=0}
    beginRenderPass(d){return new Pass(this,d)}
    copyTextureToTexture(from,to,size){this.list[this.n++]=PICTURE;this.list[this.n++]={from,to,size:sizeOf(size)}}
    copyTextureToBuffer(from,to,size){this.list[this.n++]=NUMBERS;this.list[this.n++]={from,to,size:sizeOf(size)}}
    finish(){return this}
  }
  // The corners of each draw become one thing, and a list that is played again and again has no holes.
  function recording({list:l,n}){
    const out=[],bufs=[],froms=[];let index=null,pipe=null,had=null
    for(let i=0;i<n;i+=1+long[l[i]]){
      const op=l[i]
      if(op===CORNER){bufs[l[i+1]]=l[i+2];froms[l[i+1]]=l[i+3];continue}
      if(op===INDEX){index=l[i+1];continue}
      if(op===PIPE)pipe=l[i+1]
      if(op===DRAW||op===DRAWN){const v=vaoOf(pipe.corners,bufs,froms,op===DRAWN?index:null);if(v!==had)out.push(ROOM,had=v)}
      for(let k=0;k<=long[op];k++)out.push(l[i+k])
    }
    return {list:out,n:out.length}
  }
  function createRenderBundleEncoder(){const o=new Orders([]);o.finish=()=>recording(o);return o}

  // ---- carrying them out ----
  const groups=[],bufs=[],froms=[],four=new Float32Array(4),one=new Float32Array(1)
  let pass=null,pipe=null,index=null,moved=false,news=false // moved: the corners, news: the pictures are others than those bound
  function clears({colorAttachments:c=[],depthStencilAttachment:z}){
    const {texture:t,base}=(c[0]??z).view
    into(fboOf(c.map(a=>a.view),z?.view));windowed(0,0,Math.max(1,t.width>>base),Math.max(1,t.height>>base))
    for(let i=0;i<c.length;i++)if(c[i].loadOp==='clear'){const v=c[i].clearValue;if(Array.isArray(v))four.set(v);else{four[0]=v?.r??0;four[1]=v?.g??0;four[2]=v?.b??0;four[3]=v?.a??0}masks(15);gl.clearBufferfv(G.COLOR,i,four)}
    if(z?.depthLoadOp==='clear'){writes(true);one[0]=z.depthClearValue??1;gl.clearBufferfv(G.DEPTH,0,one)}
  }
  function ends({colorAttachments:c=[],depthStencilAttachment:z}){
    const drawn=S.draw
    for(const {view,resolveTarget:to} of c){
      if(to){const t=view.texture,from=c.length===1?drawn:fboOf([view],null);blit(from,fboOf([to],null),t.width,t.height,G.COLOR_BUFFER_BIT)}
      if((to??view).texture===shown)dirty=true
    }
    const t=z?.view.texture;if(t?.room&&t.name)t.stale=true
  }
  function dress(){news=false;const all=pipe.program.pictures;for(let i=0;i<all.length;i++){const q=all[i],g=groups[q.group];put(q.unit,g.views[q.binding],q.sampler<0?nearest:g.samplers[q.sampler])}}
  const ready=()=>{if(moved){lay(pipe.corners,bufs,froms,index);moved=false}if(news)dress();stats.draws++}
  function run(l,n){
    for(let i=0;i<n;i+=1+long[l[i]]){
      switch(l[i]){
        case PIPE:{const p=l[i+1];if(p!==pipe){if(!pipe||p.program!==pipe.program)news=true;if(!pipe||p.corners!==pipe.corners)moved=true;pipe=p;wear(p)}break}
        case GROUP:{const at=l[i+1],g=l[i+2];if(g.pictures&&groups[at]!==g)news=true;groups[at]=g;if(g.buffers.length)numbers(at,g,l[i+3],l[i+4]);break}
        case CORNER:bufs[l[i+1]]=l[i+2];froms[l[i+1]]=l[i+3];moved=true;break
        case INDEX:index=l[i+1];moved=true;break
        case ROOM:corners(l[i+1].gl);moved=false;break
        case DRAW:ready();if(l[i+3]===1)gl.drawArrays(pipe.mode,l[i+2],l[i+1]);else gl.drawArraysInstanced(pipe.mode,l[i+2],l[i+1],l[i+3]);break
        case DRAWN:ready();if(l[i+4]===1)gl.drawElements(pipe.mode,l[i+1],l[i+2],l[i+3]);else gl.drawElementsInstanced(pipe.mode,l[i+1],l[i+2],l[i+3],l[i+4]);break
        case BUNDLE:{const b=l[i+1];pipe=null;run(b.list,b.n);pipe=null;moved=news=true;break}
        case PASS:pass=l[i+1];pipe=index=null;moved=news=true;clears(pass);break
        case END:ends(pass);pass=null;break
        case VIEW:windowed(l[i+1],l[i+2],l[i+3],l[i+4]);break
        case PICTURE:copyPicture(l[i+1]);break
        case NUMBERS:copyNumbers(l[i+1]);break
        default:throw new Error('own/gl: no order '+l[i])
      }
      if(check>1)errors('order '+l[i]+(pipe?' with '+pipe.program.label:''))
    }
  }
  const viewOf=(t,base,layer)=>base||layer?t.createView({baseMipLevel:base,mipLevelCount:1,baseArrayLayer:layer}):wholeOf(t)
  function copyPicture({from:{texture:a,mipLevel:la=0,origin:oa},to:{texture:b,mipLevel:lb=0,origin:ob},size:[w,h]}){
    const [ax,ay,az]=placeOf(oa),[bx,by,bz]=placeOf(ob),va=viewOf(a,la,az),vb=viewOf(b,lb,bz)
    if(la&&lb)throw new Error('own/gl: from one smaller picture to another')
    if(a.stale)settle(a)
    const from=a.deep?fboOf([],va,true):fboOf([va],null),to=b.deep?fboOf([],vb,true):fboOf([vb],null)
    masks(15);writes(true);reads(from);into(to);gl.blitFramebuffer(ax,ay,ax+w,ay+h,bx,by,bx+w,by+h,a.deep?G.DEPTH_BUFFER_BIT:G.COLOR_BUFFER_BIT,G.NEAREST);if(b===shown)dirty=true
  }
  // Numbers read back: straight where the card gives this kind, else by way of four wide ones, made narrow when they are asked for (mapAsync).
  function copyNumbers({from:{texture:t,mipLevel:level=0,origin},to:{buffer,offset=0,bytesPerRow},size:[w,h]}){
    const [x,y,z]=placeOf(origin),[,format,type]=t.f,n=texelBytes(t.f),row=bytesPerRow??w*n,PACK=G.PIXEL_PACK_BUFFER,wide=type===G.HALF_FLOAT?G.FLOAT:type
    if(t.deep||format===G.RGB||wide!==G.FLOAT&&wide!==G.UNSIGNED_BYTE)throw new Error('own/gl: '+t.format+' cannot be read back')
    reads(fboOf([viewOf(t,level,z)],null))
    if(format===G.RGBA&&wide===type){
      gl.bindBuffer(PACK,buffer.gl);gl.pixelStorei(G.PACK_ROW_LENGTH,row/n);gl.readPixels(x,y,w,h,format,type,offset);gl.pixelStorei(G.PACK_ROW_LENGTH,0);gl.bindBuffer(PACK,null);return
    }
    const k=channels(format),all=wide===G.FLOAT?new Float32Array(w*h*4):new Uint8Array(w*h*4),aside=gl.createBuffer()
    gl.bindBuffer(PACK,aside);gl.bufferData(PACK,all.byteLength,G.STREAM_READ);gl.readPixels(x,y,w,h,G.RGBA,wide,0);gl.bindBuffer(PACK,null)
    ;(buffer.later??=[]).push(map=>{
      gl.bindBuffer(PACK,aside);gl.getBufferSubData(PACK,0,all);gl.bindBuffer(PACK,null);gl.deleteBuffer(aside)
      for(let j=0;j<h;j++){const line=numbersOf(type,new Uint8Array(map,offset+j*row,w*n));for(let i=0;i<w;i++)for(let c=0;c<k;c++){const v=all[4*(j*w+i)+c];line[i*k+c]=type===G.HALF_FLOAT?halfOf(v):v}}
    })
  }
  function submit(lists){
    if(gone())return
    stats.submits++
    try{for(const e of lists)run(e.list,e.n)}
    finally{pass=null;for(const e of lists){if(e.n<1e5&&idle.length<8)idle.push(e.list);e.list=null}}
    if(dirty)present()
    while(old.length)old.pop().destroy()
    if(check)errors('a picture')
  }
  // When the card has done what it was given.
  function passed(){
    const f=gl.fenceSync(G.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()
    return new Promise((yes,no)=>{const look=()=>{if(dead||!f)return no(lostNow());if(gl.getSyncParameter(f,G.SYNC_STATUS)===G.SIGNALED){gl.deleteSync(f);yes()}else later(look,4)};later(look,0)})
  }

  return context.device={isGl:true,gl,context,windowOn,features,limits,adapterInfo:info,stats,lost,
    queue:{submit,writeBuffer,writeTexture,copyExternalImageToTexture,onSubmittedWorkDone:passed},
    createBuffer:d=>new Buffer(d),createTexture:d=>new Texture(d),createSampler:(d={})=>new Sampler(d),
    createBindGroupLayout:({entries})=>({entries}),createPipelineLayout:({bindGroupLayouts})=>({bindGroupLayouts}),createBindGroup,
    createShaderModule:d=>new Module(d),createRenderPipeline:d=>pipeline(d,atOnce(programOf(d))),createRenderPipelineAsync:d=>{const p=programOf(d);if(!p.ready)p.beforehand=d.beforehand===true;return soon(p).then(p=>pipeline(d,p))},
    sooner(d){programOf(d).beforehand=false},halts:!beside, // halts: the page stands still while the browser makes a program (Firefox 142)
    createCommandEncoder:()=>new Encoder(),createRenderBundleEncoder,
    addEventListener(type,f){if(type==='uncapturederror')ears.add(f)},removeEventListener(type,f){ears.delete(f)},
    // The context is given back too: a browser has only so many.
    destroy(){end('destroyed','the device was destroyed');gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
