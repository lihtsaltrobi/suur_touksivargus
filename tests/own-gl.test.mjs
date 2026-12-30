// B2307 (docs/own-gl.md): the small WebGPU on WebGL2 (public/own/gl-device.js) against a stand-in context that writes down what it is told, and the translator of the
// programs (tuum-gl/). That real cards take the texts and draw the same picture, dev/shots.mjs --renderer own-gl looks at. (All the game's programs: own-text.test.mjs.)
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {translator,parted,beside} from '../public/own/gl-text.js'
import {G,textureFormat,texelBytes,halfOf,cornerFormat,samplerNumbers,pipelineNumbers} from '../public/own/gl-formats.js'
import {makeDevice,glAdapter} from '../public/own/gl-device.js'
import {fingerprint} from '../tuum-gl/build.mjs'

const wasm=readFileSync(new URL('../public/tuum/tuum-gl.wasm',import.meta.url)),module=await WebAssembly.compile(wasm),translate=await translator(module)
const src=n=>readFileSync(new URL('../public/'+n,import.meta.url),'utf8')

// Every call is written down; each kind of thing asked for is an object of its own.
const back=new Map(Object.entries(G).map(([k,v])=>[v,k]))
function context({parameters={},extensions=null,linked=()=>true,finished=()=>true}={}){
  const log=[],made={};let lost=false
  const known={getParameter:n=>({[G.UNIFORM_BUFFER_OFFSET_ALIGNMENT]:256,[G.MAX_TEXTURE_SIZE]:8192,[G.MAX_RENDERBUFFER_SIZE]:8192,[G.MAX_UNIFORM_BLOCK_SIZE]:16384,[G.MAX_TEXTURE_IMAGE_UNITS]:16,[G.MAX_VARYING_VECTORS]:30,...parameters})[n],
    getExtension:n=>!extensions||extensions.includes(n)?{loseContext(){lost=true}}:null,isContextLost:()=>lost,getError:()=>0,checkFramebufferStatus:()=>G.FRAMEBUFFER_COMPLETE,getInternalformatParameter:()=>[8,4,2],
    getProgramParameter:(p,n)=>n===G.LINK_STATUS?linked(p):finished(p),getShaderParameter:()=>false,getShaderInfoLog:()=>'told so',getUniformBlockIndex:(p,n)=>(p.blocks??=[]).push(n)-1,getUniformLocation:(p,n)=>({p,n}),
    getSyncParameter:()=>G.SIGNALED,getBufferSubData(t,at,to){to.fill(7)}}
  const gl=new Proxy({},{get:(_,k)=>typeof k!=='string'?undefined:(...a)=>{
    if(/^(get|check|is)/.test(k))return known[k]?.(...a)
    log.push([k,...a]);if(k.startsWith('create')||k==='fenceSync'){made[k]=(made[k]??0)+1;return {what:k.slice(6),n:made[k]}}
  }})
  return {gl,log,made,calls:n=>log.filter(l=>l[0]===n),clear(){log.length=0},names:()=>log.map(l=>l[0])}
}
const CORNERS=`struct C{see:mat4x4<f32>} @group(0) @binding(0) var<uniform> camera:C; struct O{tint:vec4<f32>,off:vec4<f32>} @group(2) @binding(0) var<uniform> own:O;
@vertex fn main(@location(0) at:vec3<f32>)->@builtin(position) vec4<f32>{return camera.see*vec4(at+own.off.xyz,1.);}`
const PAINT=`struct O{tint:vec4<f32>,off:vec4<f32>} @group(2) @binding(0) var<uniform> own:O; @group(1) @binding(0) var t:texture_2d<f32>; @group(1) @binding(1) var s:sampler;
@fragment fn main(@builtin(position) p:vec4<f32>)->@location(0) vec4<f32>{return own.tint*textureSample(t,s,p.xy/9.);}`
function stage(o={},d={}){
  const c=context(o),later=[],canvas={width:8,height:4,addEventListener(n,f){this.lose=f}}
  const device=makeDevice(c.gl,{canvas,text:{translate},later:f=>later.push(f),...d})
  const tick=async(n=6)=>{while(n--){for(const f of later.splice(0))f();await new Promise(r=>setImmediate(r))}}
  const layouts=[[[0,true]],null,[[0,true]]].map(l=>device.createBindGroupLayout({entries:l?l.map(([binding,hasDynamicOffset])=>({binding,buffer:{hasDynamicOffset}})):[{binding:0,texture:{}},{binding:1,sampler:{}}]}))
  const vm=device.createShaderModule({code:CORNERS,label:'corners'}),fm=device.createShaderModule({code:PAINT,label:'paint'})
  const describe=(more={})=>({label:'thing',layout:'auto',vertex:{module:vm,entryPoint:'main',buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]}]},fragment:{module:fm,entryPoint:'main',targets:[{format:'rgba8unorm'}]},
    primitive:{topology:'triangle-list',cullMode:'back',frontFace:'ccw'},depthStencil:{format:'depth24plus',depthCompare:'less-equal',depthWriteEnabled:true},...more})
  const uniform=device.createBuffer({size:4096,usage:72}),mesh=device.createBuffer({size:144,usage:40}),order=device.createBuffer({size:72,usage:24}),picture=device.createTexture({size:[4,4],format:'rgba8unorm',usage:7})
  const block=(i,size)=>device.createBindGroup({layout:layouts[i],entries:[{binding:0,resource:{buffer:uniform,size}}]}),groups=[block(0,64),device.createBindGroup({layout:layouts[1],entries:[{binding:0,resource:picture.createView()},{binding:1,resource:device.createSampler({magFilter:'linear'})}]}),block(2,32)]
  const colour=device.createTexture({size:[8,4],format:'rgba16float',usage:16,sampleCount:4,label:'colour'}),deep=device.createTexture({size:[8,4],format:'depth24plus',usage:20,sampleCount:4,label:'deep'}),flat=device.createTexture({size:[8,4],format:'rgba16float',usage:20,label:'flat'})
  const target=()=>({colorAttachments:[{view:colour.createView(),resolveTarget:flat.createView(),loadOp:'clear',clearValue:{r:1,g:0,b:0,a:1},storeOp:'discard'}],depthStencilAttachment:{view:deep.createView(),depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'store'}})
  const pass=f=>{const e=device.createCommandEncoder(),p=e.beginRenderPass(target());f(p);p.end();device.queue.submit([e.finish()])}
  const dress=(p,pipe,at=0)=>{p.setPipeline(pipe);p.setBindGroup(0,groups[0],[0]);p.setBindGroup(1,groups[1]);p.setBindGroup(2,groups[2],[at]);p.setVertexBuffer(0,mesh);p.setIndexBuffer(order,'uint16')}
  return {...c,device,canvas,tick,describe,pass,dress,groups,mesh,order,picture,deep,uniform,flat}
}

test('tuum-gl.wasm is made of the sources that lie here',()=>{
  assert.equal(JSON.parse(src('tuum/tuum-gl.json')).source,fingerprint(),'build it again: node tuum-gl/build.mjs')
})
test('a program as GLSL: its first row on top, numbers and pictures by name, naga\'s own words when it cannot',async()=>{
  const v=translate(CORNERS,true,'main',true),f=translate(PAINT,false,'main',true)
  assert.match(v.glsl,/^#version 300 es/);assert.match(v.glsl,/gl_Position\.yz = vec2\(-gl_Position\.y/)
  assert.deepEqual(v.blocks.map(b=>[b.group,b.binding]),[[0,0],[2,0]]);assert.deepEqual(f.pictures.map(t=>[t.group,t.binding,t.sampler]),[[1,0,1]])
  for(const b of [...v.blocks,...f.pictures])assert.ok((v.glsl+f.glsl).includes(b.name),b.name)
  assert.throws(()=>translate('fn main( {',true),/\S/);assert.throws(()=>translate(CORNERS,true,'nobody'),/\S/)
  assert.deepEqual(parted('\nvoid main(){}'),{glsl:'void main(){}',blocks:[],pictures:[]})
  // A depth that is only loaded is read as an ordinary picture: GLSL ES has no other way.
  const deep=translate('@group(0) @binding(0) var d:texture_depth_multisampled_2d; @fragment fn main(@builtin(position) p:vec4<f32>)->@location(0) vec4<f32>{return vec4(textureLoad(d,vec2<i32>(p.xy),0));}',false,'main',true)
  assert.match(deep.glsl,/sampler2D /);assert.equal(deep.pictures[0].sampler,-1)
})
test('the worker beside the page; without one, or when it dies, the page does it itself',async()=>{
  const sent=[],w={postMessage:m=>sent.push(m),terminate(){}},b=beside(module,translate,()=>w)
  const one=b.ask('a',true),two=b.ask(CORNERS,true);assert.equal(sent[0].module,module);w.onmessage({data:{id:sent[1].id,answer:'done'}});assert.equal(await one,'done')
  w.onerror();assert.match((await two).glsl,/gl_Position/);assert.equal(b.busy,0)
  assert.match((await beside(module,translate,()=>{throw Error('none')}).ask(PAINT,false)).glsl,/void main/)
})
test('formats',()=>{
  for(const [f,n] of [['rgba8unorm',4],['rgba8unorm-srgb',4],['r8unorm',1],['rg8unorm',2],['rgba16float',8],['rgba32float',16],['rg11b10ufloat',4]])assert.equal(texelBytes(textureFormat(f)),n,f)
  assert.throws(()=>textureFormat('bc7-rgba-unorm'),/bc7/);assert.throws(()=>cornerFormat('float64'),/float64/)
  assert.equal(halfOf(1),0x3c00);assert.equal(halfOf(-2),0xc000);assert.equal(halfOf(0),0);assert.equal(halfOf(65504),0x7bff)
  assert.deepEqual(cornerFormat('float32x3'),{size:3,type:G.FLOAT,normalized:false,whole:false});assert.equal(cornerFormat('unorm8x4').normalized,true);assert.equal(cornerFormat('uint16x4').whole,true)
  assert.equal(new Map(samplerNumbers({compare:'less-equal'},1)).get(G.TEXTURE_COMPARE_MODE),G.COMPARE_REF_TO_TEXTURE)
  // The picture lies the other way up, so the near side goes round the other way.
  const n=pipelineNumbers({vertex:{},primitive:{topology:'triangle-list',frontFace:'ccw',cullMode:'back'}});assert.equal(n.front,G.CW);assert.equal(n.cull,G.BACK)
})
test('the card: what it can do is asked of the context; one that cannot do enough is none',async()=>{
  const card=o=>glAdapter({getContext:()=>context(o).gl,addEventListener(){}},{text:{translate}})
  const a=card();assert.equal(a.limits.maxUniformBufferBindingSize,16384);assert.equal(a.limits.maxTextureDimension2D,8192);assert.ok(a.features.has('float32-filterable'));assert.ok((await a.requestDevice()).isGl)
  assert.equal(card({extensions:[]}),null);assert.equal(card({parameters:{[G.UNIFORM_BUFFER_OFFSET_ALIGNMENT]:512}}),null)
  assert.ok(!card({extensions:['EXT_color_buffer_half_float']}).features.has('rg11b10ufloat-renderable'))
  assert.equal(glAdapter({getContext:()=>null},{text:{translate}}),null)
})
test('only what differs is set: the second draw of the same thing sets nothing, another place sets one place',()=>{
  const s=stage(),p=s.device.createRenderPipeline(s.describe());s.pass(q=>{s.dress(q,p);q.drawIndexed(36)});s.clear()
  s.pass(q=>{s.dress(q,p);q.drawIndexed(36);s.dress(q,p);q.drawIndexed(36);s.dress(q,p,256);q.drawIndexed(36)})
  assert.equal(s.calls('drawElements').length,3)
  for(const n of ['useProgram','vertexAttribPointer','enableVertexAttribArray','bindTexture','bindSampler','frontFace','cullFace','depthFunc','enable','disable','createFramebuffer'])assert.equal(s.calls(n).length,0,n)
  const moved=s.calls('bindBufferRange');assert.equal(moved.length,1);assert.deepEqual(moved[0].slice(4),[256,32]);assert.equal(s.device.stats.draws,4)
})
test('orders are carried out when they are submitted, after what was written in between',()=>{
  const s=stage(),p=s.device.createRenderPipeline(s.describe()),e=s.device.createCommandEncoder(),q=e.beginRenderPass({colorAttachments:[{view:s.device.context.getCurrentTexture().createView(),loadOp:'load'}]});s.clear()
  s.dress(q,p);q.drawIndexed(36);q.end();assert.equal(s.log.length,0)
  s.device.queue.writeBuffer(s.uniform,0,new Float32Array(8));s.device.queue.submit([e.finish()]);const n=s.names()
  assert.ok(n.indexOf('bufferSubData')<n.indexOf('drawElements'));assert.equal(s.calls('clearBufferfv').length,0)
  // The canvas is a copy, turned over, last of all.
  assert.deepEqual(s.calls('blitFramebuffer').at(-1).slice(1,9),[0,0,8,4,0,4,8,0]);assert.ok(n.lastIndexOf('blitFramebuffer')>n.indexOf('drawElements'))
})
test('a recording puts its corners together once, and what is drawn after it is dressed anew',()=>{
  const s=stage(),p=s.device.createRenderPipeline(s.describe()),b=s.device.createRenderBundleEncoder({});s.dress(b,p);b.drawIndexed(36);s.dress(b,p,256);b.drawIndexed(30);const made=b.finish()
  assert.equal(s.device.stats.corners,1);assert.equal(s.calls('drawElements').length,0);s.clear()
  s.pass(q=>{q.executeBundles([made,made]);s.dress(q,p);q.drawIndexed(6)});assert.deepEqual(s.calls('drawElements').map(l=>l[2]),[36,30,36,30,6]);assert.equal(s.calls('createVertexArray').length,0)
  const at=s.log.map((l,i)=>l[0]==='drawElements'?i:-1).filter(i=>i>=0);assert.ok(s.log.slice(at[3],at[4]).some(l=>l[0]==='bindVertexArray'),'its own corners again')
  s.mesh.destroy();assert.equal(s.device.stats.corners,0,'they go with the buffer in them')
})
test('several samples: into a renderbuffer, one sample of colour at the end of the pass, of the depth when somebody reads it',()=>{
  const s=stage(),p=s.device.createRenderPipeline(s.describe());assert.equal(s.calls('renderbufferStorageMultisample').length,2);assert.ok(s.calls('renderbufferStorageMultisample').every(l=>l[2]===4))
  s.clear();s.pass(q=>{s.dress(q,p);q.drawIndexed(3)});assert.deepEqual(s.calls('blitFramebuffer').map(l=>l[9]),[G.COLOR_BUFFER_BIT]);assert.ok(s.deep.stale)
  const own=s.calls('bindFramebuffer').filter(l=>l[1]===G.DRAW_FRAMEBUFFER).at(-1)[2],reads=s.device.createBindGroup({layout:{entries:[]},entries:[{binding:0,resource:s.deep.createView()},{binding:1,resource:s.device.createSampler()}]})
  s.clear();const e=s.device.createCommandEncoder(),q=e.beginRenderPass({colorAttachments:[{view:s.flat.createView(),loadOp:'load'}]});s.dress(q,p);q.setBindGroup(1,reads);q.drawIndexed(3);q.end();s.device.queue.submit([e.finish()])
  assert.deepEqual(s.calls('blitFramebuffer').map(l=>l[9]),[G.DEPTH_BUFFER_BIT]);assert.ok(!s.deep.stale)
  const last=s.log.slice(0,s.names().indexOf('drawElements')).filter(l=>l[0]==='bindFramebuffer'&&l[1]===G.DRAW_FRAMEBUFFER);assert.ok(last.length>1);assert.equal(last.at(-1)[2],own,'and back into the pass\'s own')
})
test('programs are made beside the picture, eight at a time; pipelines that differ only in how they lie share one',async()=>{
  let done=false;const s=stage({finished:()=>done}),ways=[{},{primitive:{topology:'triangle-list',cullMode:'none',frontFace:'ccw'}}].map(m=>s.device.createRenderPipelineAsync(s.describe(m)))
  const others=Array.from({length:12},(_,i)=>s.device.createRenderPipelineAsync(s.describe({vertex:{...s.describe().vertex,module:s.device.createShaderModule({code:CORNERS+'//'+i})}})))
  await s.tick();assert.equal(s.calls('linkProgram').length,8);let there=0;ways[0].then(()=>there++);await s.tick(2);assert.equal(there,0)
  done=true;await s.tick(12);const [a,b]=await Promise.all(ways);await Promise.all(others);assert.equal(a.program,b.program);assert.equal(s.calls('linkProgram').length,13);assert.equal(s.device.stats.programs,13)
  assert.equal(s.device.createRenderPipeline(s.describe()).program,a.program,'at once, as it is there')
})
test('one text with both stages (the store\'s smaller pictures) becomes two',async()=>{
  const code=CORNERS.replace('fn main','fn corners')+PAINT.replace(/struct O.*?own:O;/,'').replace('fn main','fn colour'),s=stage(),d=s.device,module=d.createShaderModule({code}),of=()=>({vertex:{module,entryPoint:'corners'},fragment:{module,entryPoint:'colour',targets:[{format:'rgba8unorm'}]}})
  const texts=()=>s.calls('shaderSource').map(l=>/gl_Position/.test(l[2]));d.createRenderPipeline(of());assert.deepEqual(texts(),[true,false])
  const t=stage(),again=t.device.createShaderModule({code}),wait=t.device.createRenderPipelineAsync({...of(),vertex:{module:again,entryPoint:'corners'},fragment:{module:again,entryPoint:'colour',targets:[]}});await t.tick();await wait
  assert.deepEqual(t.calls('shaderSource').map(l=>/gl_Position/.test(l[2])),[true,false])
})
test('a program that the card refuses, or that cannot be translated, says why and which',async()=>{
  const s=stage({linked:()=>false}),wait=s.device.createRenderPipelineAsync(s.describe());wait.catch(()=>{});await s.tick();await assert.rejects(wait,/thing.*told so/s);assert.throws(()=>s.device.createRenderPipeline(s.describe()),/told so/);assert.equal(s.device.stats.failed,1)
  const t=stage(),bad=t.device.createRenderPipelineAsync(t.describe({fragment:{module:t.device.createShaderModule({code:'no'}),targets:[]}}));bad.catch(()=>{});await t.tick();await assert.rejects(bad);assert.equal(t.device.stats.failed,1)
})
test('a lost context ends as WebGPU\'s does: device.lost, and nobody waits for ever',async()=>{
  const s=stage({finished:()=>false}),wait=s.device.createRenderPipelineAsync(s.describe());wait.catch(()=>{});await s.tick();s.canvas.lose();assert.equal((await s.device.lost).reason,'unknown');await assert.rejects(wait,/lost/)
  s.clear();s.device.queue.submit([s.device.createCommandEncoder().finish()]);assert.equal(s.log.length,0)
  // Before the browser has said so: no program is called refused.
  const u=stage({finished:()=>false}),w=u.device.createRenderPipelineAsync(u.describe());w.catch(()=>{});await u.tick();u.gl.getExtension('WEBGL_lose_context').loseContext();await u.tick();await assert.rejects(w,/lost/);assert.equal(u.device.stats.failed,0);await u.device.lost
  const t=stage();t.device.destroy();assert.equal((await t.device.lost).reason,'destroyed');assert.ok(t.device.context.isContextLost(),'the context is given back')
})
test('pictures: cubes and piles are known when they are made; rows with a rest; numbers read back',async()=>{
  const s=stage(),{device:d}=s;s.clear();d.createTexture({size:[4,4,6],format:'rgba16float',usage:6,textureBindingViewDimension:'cube',mipLevelCount:3});assert.equal(s.calls('texStorage2D')[0][1],G.TEXTURE_CUBE_MAP)
  const pile=d.createTexture({size:[2,2,3],format:'r8unorm',usage:6});assert.equal(s.calls('texStorage3D')[0][1],G.TEXTURE_2D_ARRAY)
  d.queue.writeTexture({texture:pile,origin:[0,0,1]},new Uint8Array(1024),{bytesPerRow:256,rowsPerImage:2},[2,2,2]);assert.deepEqual(s.calls('texSubImage3D')[0].slice(2,9),[0,0,0,1,2,2,2])
  assert.deepEqual(s.calls('pixelStorei').filter(l=>l[1]===G.UNPACK_ROW_LENGTH).map(l=>l[2]),[256,0])
  const b=d.createBuffer({size:512,usage:9}),e=d.createCommandEncoder();e.copyTextureToBuffer({texture:s.flat},{buffer:b,bytesPerRow:256},[8,2]);d.queue.submit([e.finish()]);assert.equal(s.calls('readPixels').length,1)
  const m=b.mapAsync();await s.tick();await m;assert.equal(b.getMappedRange().byteLength,512)
})
test('a smaller picture is chosen by the sampler: the texture\'s first level stays (Safari and Firefox lose the largest otherwise)',()=>{
  const s=stage(),d=s.device,p=d.createRenderPipeline(s.describe({depthStencil:undefined})),t=d.createTexture({size:[6,14],format:'rgba8unorm',usage:22,mipLevelCount:4}),sampler=d.createSampler({magFilter:'linear',minFilter:'linear'}),e=d.createCommandEncoder();s.clear()
  for(let i=1;i<4;i++){
    const q=e.beginRenderPass({colorAttachments:[{view:t.createView({baseMipLevel:i,mipLevelCount:1}),loadOp:'clear'}]});s.dress(q,p)
    q.setBindGroup(1,d.createBindGroup({layout:{entries:[]},entries:[{binding:0,resource:t.createView({baseMipLevel:i-1,mipLevelCount:1})},{binding:1,resource:sampler}]}));q.drawIndexed(3);q.end()
  }
  d.queue.submit([e.finish()]);const set=n=>s.calls('texParameteri').filter(l=>l[2]===n).map(l=>l[3]);assert.deepEqual(set(G.TEXTURE_BASE_LEVEL).filter(Boolean),[]);assert.deepEqual(set(G.TEXTURE_MAX_LEVEL),[0,1,2],'what is drawn into is never among what is read')
  assert.deepEqual(s.calls('samplerParameteri').filter(l=>l[2]===G.TEXTURE_MIN_LOD).map(l=>l[3]),[1,2])
  const cube=d.createTexture({size:[4,4,6],format:'rgba8unorm',usage:4,textureBindingViewDimension:'cube',label:'sky'});assert.throws(()=>d.createBindGroup({layout:{entries:[]},entries:[{binding:0,resource:cube.createView({dimension:'2d'})}]}),/sky/)
})
test('another canvas has a context of its own, that is given back by itself',()=>{
  const s=stage(),other=context(),c={width:3,height:3,getContext:()=>other.gl,addEventListener(){}};assert.equal(s.device.windowOn(s.canvas),s.device.context)
  const w=s.device.windowOn(c);assert.notEqual(w.device,s.device);w.device.destroy();assert.ok(other.gl.isContextLost());assert.ok(!s.gl.isContextLost())
  assert.throws(()=>s.device.windowOn({getContext:()=>null}),/no WebGL2/)
})
test('it is fetched only when it draws, and no shader or picture knows of it',()=>{
  const files=readdirSync(new URL('../public/own/',import.meta.url)).filter(f=>f.endsWith('.js')&&!f.startsWith('gl-'))
  for(const f of files)assert.doesNotMatch(src('own/'+f),/from '\.\/gl-|import\('\.\/gl-/,f)
  const r=src('renderer.js');assert.match(r,/import\('\.\/own\/gl-start\.js'\)/);assert.doesNotMatch(r,/^import .*gl-/m)
})
