// B2297: what lies on the graphics card (public/own/store.js) on the real device: one picture of every kind and one buffer of every kind
// is put there, read by a shader or drawn, read back, and the numbers compared with what was put in. Also says every validation error.
// All of it twice: plainly, and with the submits gathered (webgpu-queue.js) as the game has them.
//   node dev/own-store-check.mjs --url http://127.0.0.1:8663
import {parseArgs} from 'node:util'
import {launch} from './shots.mjs'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8663'}}})
const {browser}=await launch({webgpu:true});let bad=0
try{
  const page=await browser.newPage();page.setDefaultTimeout(180000)
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('     '+m.type()+': '+m.text().slice(0,600))})
  await page.goto(o.url+'/style.css') // any file of the game's: an empty page of its address
  for(const gathered of [false,true]){
    const {device,list}=await page.evaluate(inPage,gathered)
    console.log((gathered?'submits gathered':'plainly')+' ('+device+')')
    for(const [ok,name,why] of list){if(!ok)bad++;console.log((ok?'  ok   ':'  BAD  ')+name+(ok?'':': '+why))}
  }
}finally{await browser.close()}
console.log(bad?bad+' wrong':'all as put in');process.exitCode=bad?1:0

async function inPage(gathered){
  const T=await import('/kit/three.js'),{CubeTexture,DataArrayTexture}=await import('/vendor/three.core.min.js'),{makeStore,layoutOf,indexFormat}=await import('/own/store.js')
  const adapter=await navigator.gpu.requestAdapter(),device=await adapter.requestDevice(),list=[],errors=[] // no feature asked for
  device.addEventListener('uncapturederror',e=>{e.preventDefault();errors.push(e.error.message.slice(0,500))})
  if(gathered)(await import('/webgpu-queue.js')).oneSubmit(device)
  const canvas=document.createElement('canvas');canvas.width=16;canvas.height=8
  const context=canvas.getContext('webgpu');context.configure({device,format:navigator.gpu.getPreferredCanvasFormat(),usage:17,alphaMode:'opaque'})
  const s=makeStore(device,{context})
  const same=(a,b,near=1e-6)=>{
    if(a.length!==b.length)return a.length+' numbers for '+b.length
    for(let i=0;i<a.length;i++)if(!(Math.abs(a[i]-b[i])<=near))return 'number '+i+' is '+a[i]+', not '+b[i]+' ('+[...a.slice(i&~3,(i&~3)+8)].map(v=>+v.toFixed(4))+' / '+[...b.slice(i&~3,(i&~3)+8)].map(v=>+v.toFixed(4))+')'
    return ''
  }
  async function check(name,f){
    device.pushErrorScope('validation');errors.length=0
    let why='';try{why=await f()||''}catch(e){why=e.stack||String(e)}
    const e=await device.popErrorScope();await device.queue.onSubmittedWorkDone()
    if(e)why+=' validation: '+e.message.slice(0,500)
    if(errors.length)why+=' errors: '+errors.join(' | ')
    list.push([!why,name,why])
  }
  // ---- a texture's texels as a shader reads them ----
  async function run(code,entries,layout,n){
    const module=device.createShaderModule({code}),to=device.createBuffer({size:n*16,usage:128|4}),back=device.createBuffer({size:n*16,usage:1|8})
    const bgl=device.createBindGroupLayout({entries:[...layout.map((l,i)=>({binding:i,visibility:4,...l})),{binding:layout.length,visibility:4,buffer:{type:'storage'}}]})
    const pipe=device.createComputePipeline({layout:device.createPipelineLayout({bindGroupLayouts:[bgl]}),compute:{module,entryPoint:'main'}})
    const e=device.createCommandEncoder(),c=e.beginComputePass();c.setPipeline(pipe)
    c.setBindGroup(0,s.group(bgl,[...entries.map((resource,binding)=>({binding,resource})),{binding:layout.length,resource:{buffer:to}}]));c.dispatchWorkgroups(1);c.end()
    e.copyBufferToBuffer(to,0,back,0,n*16);s.flush();device.queue.submit([e.finish()]);await back.mapAsync(1)
    const out=new Float32Array(back.getMappedRange().slice(0));s.forget(to);to.destroy();back.destroy();return out
  }
  const typeOf={'2d':'texture_2d<f32>','2d-array':'texture_2d_array<f32>',cube:'texture_cube<f32>'}
  // The texels of a level (of a layer) one by one.
  function texels(q,w,h,{level=0,layer=0,view=q.view,how=q.how}={}){
    const array=how.viewDimension==='2d-array',depth=how.sampleType==='depth',type=depth?how.multisampled?'texture_depth_multisampled_2d':'texture_depth_2d':typeOf[how.viewDimension]
    const read=`textureLoad(img,vec2<u32>(x,y),${array?layer+',':''}${how.multisampled?layer:level})`
    return run(`@group(0) @binding(0) var img:${type};@group(0) @binding(1) var<storage,read_write> res:array<vec4<f32>>;
@compute @workgroup_size(1) fn main(){for(var y=0u;y<${h};y++){for(var x=0u;x<${w};x++){res[y*${w}+x]=${depth?`vec4<f32>(${read},0.,0.,0.)`:read};}}}`,[view],[{texture:how}],w*h)
  }
  // The texture read at some places by its own sampler (or of a kind).
  function samples(t,at,kind){
    const q=s.texture(t),cube=q.how.viewDimension==='cube',d=q.how.sampleType==='depth',near=q.how.sampleType==='unfilterable-float'||kind==='near'
    const p=at.map(v=>(cube||d?'vec3':'vec2')+'<f32>('+v.map(n=>n.toFixed(6))+')'),compare=d&&t.compareFunction
    return run(`@group(0) @binding(0) var img:${d?'texture_depth_2d':typeOf[q.how.viewDimension]};@group(0) @binding(1) var reader:${compare?'sampler_comparison':'sampler'};@group(0) @binding(2) var<storage,read_write> res:array<vec4<f32>>;
@compute @workgroup_size(1) fn main(){${p.map((v,i)=>`res[${i}]=${compare?`vec4<f32>(textureSampleCompareLevel(img,reader,${v}.xy,${v}.z))`:`textureSampleLevel(img,reader,${v},0.)`};`).join('\n')}}`,
      [q.view,s.sampler(t,kind)],[{texture:q.how},{sampler:{type:compare?'comparison':near?'non-filtering':'filtering'}}],at.length)
  }
  const light=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,srgb=(v,i)=>i%4===3?v/255:light(v/255),plain=v=>v/255
  // A canvas with numbers known: w × h, one colour a pixel.
  function painted(w,h,solid=true){
    const c=document.createElement('canvas');c.width=w;c.height=h
    const g=c.getContext('2d',{willReadFrequently:true}),d=g.createImageData(w,h);d.data.forEach((_,i)=>d.data[i]=i%4===3?(solid?255:i%8===3?255:128):(i*37+(i>>4)*11)%256)
    g.putImageData(d,0,0);return {c,data:g.getImageData(0,0,w,h).data}
  }
  const turned=(d,w)=>{const row=w*4,h=d.length/row,out=new d.constructor(d.length);for(let y=0;y<h;y++)out.set(d.subarray(y*row,y*row+row),(h-1-y)*row);return out}
  const half=(v,w,h)=>{const W=w>>1,H=h>>1,out=new Float32Array(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<4;k++){const at=(x,y)=>v[(y*w+x)*4+k];out[(y*W+x)*4+k]=(at(2*x,2*y)+at(2*x+1,2*y)+at(2*x,2*y+1)+at(2*x+1,2*y+1))/4}return out}
  const BIT=1/255+1e-4
  async function levels(t,want,w,h,name){
    const q=s.texture(t);let v=want
    for(let i=0;i<q.texture.mipLevelCount;i++){
      const why=same(await texels(q,w,h,{level:i}),v,i?BIT*(1+i):1/500);if(why)return name+' level '+i+': '+why
      if(w>1&&h>1){v=half(v,w,h);w>>=1;h>>=1}else break
    }
  }
  const pictures=[]
  for(const [name,space,f] of [['sRGB',T.SRGBColorSpace,srgb],['plain numbers','',plain]])await check('canvas, '+name+', turned over, with its smaller ones',()=>{
    const {c,data}=painted(16,16),t=new T.CanvasTexture(c);t.colorSpace=space;pictures.push(t);return levels(t,Float32Array.from(turned(data,16),f),16,16,name)
  })
  await check('canvas, half see-through, not multiplied',async()=>{const {c,data}=painted(8,4,false),t=new T.CanvasTexture(c);pictures.push(t);return same(await texels(s.texture(t),8,4),Float32Array.from(turned(data,8),plain),2/255)})
  await check('canvas painted anew, and one that is given back after it was sent',async()=>{
    const {c}=painted(8,8),t=new T.CanvasTexture(c);t.generateMipmaps=false;t.onUpdate=()=>{c.width=c.height=0};pictures.push(t);const was=s.texture(t).id
    const b=painted(8,8,true);c.width=c.height=8;b.data.forEach((_,i)=>b.data[i]=i%4===3?255:255-b.data[i]);c.getContext('2d').putImageData(new ImageData(b.data,8,8),0,0);t.needsUpdate=true
    const q=s.texture(t);if(q.id!==was)return 'another picture';return c.width?'the canvas stayed':same(await texels(q,8,8),Float32Array.from(turned(b.data,8),plain),1/500)
  })
  await check('ImageBitmap: as whoever made it wanted',async()=>{const {c,data}=painted(8,4),t=new T.Texture(await createImageBitmap(c,{imageOrientation:'flipY'}));t.needsUpdate=true;t.generateMipmaps=false;pictures.push(t);return same(await texels(s.texture(t),8,4),Float32Array.from(turned(data,8),plain),1/500)})
  await check('<img>, blank until it is there',async()=>{
    const {c,data}=painted(8,4);let there;const wait=new Promise(r=>there=r),t=new T.TextureLoader().load(c.toDataURL(),there);t.generateMipmaps=false;pictures.push(t)
    const a=same(await texels(s.texture(t),1,1),[0,0,0,0]);if(a)return 'before: '+a
    await wait;return same(await texels(s.texture(t),8,4),Float32Array.from(turned(data,8),plain),1/500)
  })
  const wanted=(list,n,f)=>{const out=new Float32Array(list.length/n*4);for(let i=0;i<out.length/4;i++)for(let k=0;k<4;k++)out[i*4+k]=k<n?f(list[i*n+k],k):k===3?1:0;return out}
  for(const [f,n] of [['RedFormat',1],['RGFormat',2],['RGBAFormat',4]])for(const [type,K,put,get,name] of [
    [T.UnsignedByteType,Uint8Array,i=>i*13%256,plain,'8 bits'],[T.ByteType,Int8Array,i=>i*13%255-127,v=>Math.max(-1,v/127),'8 bits, signed'],
    [T.HalfFloatType,Uint16Array,i=>T.DataUtils.toHalfFloat(i/4-3),T.DataUtils.fromHalfFloat,'half floats'],[T.FloatType,Float32Array,i=>i/7-3,v=>v,'32 bit floats']])
    await check('numbers, '+f+', '+name,async()=>{const t=new T.DataTexture(Uint8Array.from({length:0}),5,3,T[f],type),d=t.image.data=K.from({length:15*n},(_,i)=>put(i));t.needsUpdate=true;pictures.push(t);return same(await texels(s.texture(t),5,3),wanted(d,n,get))})
  await check('numbers, sRGB, with smaller ones',()=>{const d=painted(8,8).data,t=new T.DataTexture(new Uint8Array(d),8,8);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;pictures.push(t);return levels(t,Float32Array.from(d,srgb),8,8,'')})
  await check('numbers turned over; numbers that come later',async()=>{
    const {data}=painted(3,4),t=new T.DataTexture(null,3,4);t.flipY=true;t.needsUpdate=true;pictures.push(t);const a=same(await texels(s.texture(t),3,4),new Float32Array(48));if(a)return a
    t.image.data=new Uint8Array(data);t.needsUpdate=true;return same(await texels(s.texture(t),3,4),Float32Array.from(turned(data,3),plain))
  })
  await check('a page of signs, a part of it anew, its smaller ones too',async()=>{
    const d=Uint8Array.from({length:16*8*2},(_,i)=>i*7%256),t=new T.DataTexture(d,16,8,T.RGFormat);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;pictures.push(t);s.texture(t)
    for(let y=2;y<6;y++)for(let x=4;x<10;x++)d[(y*16+x)*2]=255-d[(y*16+x)*2];if(!s.part(t,[{x:4,y:2,w:6,h:4}]))return 'refused';return levels(t,wanted(d,2,plain),16,8,'')
  })
  await check('layers of 32 bit floats',async()=>{const d=Float32Array.from({length:3*2*4*4},(_,i)=>i/3),t=new DataArrayTexture(d,3,2,4);t.type=T.FloatType;t.needsUpdate=true;pictures.push(t);for(let i=0;i<4;i++){const why=same(await texels(s.texture(t),3,2,{layer:i}),d.subarray(i*24,i*24+24));if(why)return 'layer '+i+': '+why}})
  await check('a cube, of canvases',async()=>{
    const c=Array.from({length:6},(_,i)=>{const c=document.createElement('canvas');c.width=c.height=4;const g=c.getContext('2d');g.fillStyle=`rgb(${i*40},${255-i*40},7)`;g.fillRect(0,0,4,4);return c}),t=new CubeTexture(c);t.needsUpdate=true;pictures.push(t)
    return same(await samples(t,[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]),[0,1,2,3,4,5].flatMap(i=>[i*40/255,1-i*40/255,7/255,1]),1/500)
  })
  await check('read near and smooth, repeated and held',async()=>{
    const t=new T.DataTexture(new Uint8Array([0,0,0,255,255,0,0,255]),2,1);t.needsUpdate=true;t.wrapS=T.RepeatWrapping;pictures.push(t);const at=[[.25,.5],[.5,.5],[.6,.5],[1.75,.5]]
    let why=same(await samples(t,at),[0,0,0,1, 1,0,0,1, 1,0,0,1, 1,0,0,1]);if(why)return 'near: '+why
    t.minFilter=t.magFilter=T.LinearFilter;t.anisotropy=4;why=same(await samples(t,at),[0,0,0,1, .5,0,0,1, .7,0,0,1, 1,0,0,1],1/200);if(why)return 'smooth: '+why
    why=same(await samples(t,at,'near'),[0,0,0,1, 1,0,0,1, 1,0,0,1, 1,0,0,1]);if(why)return 'near by the text: '+why
    t.wrapS=T.ClampToEdgeWrapping;return same(await samples(t,[[1.25,.5],[-.3,.5]]),[1,0,0,1, 0,0,0,1],1/200)
  })
  await check('32 bit floats read by their own sampler',async()=>{const t=new T.DataTexture(new Float32Array([1,2,3,4,5,6,7,8]),2,1,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;pictures.push(t);return same(await samples(t,[[.2,.5],[.8,.5]]),[1,2,3,4,5,6,7,8])})

  // ---- drawing ----
  // A rectangle from the left edge over a share of the width, at a depth.
  const module=device.createShaderModule({code:`struct U{colour:vec4<f32>,at:vec4<f32>}
@group(0) @binding(0) var<uniform> u:U;
@vertex fn corners(@builtin(vertex_index) i:u32)->@builtin(position) vec4<f32>{let p=vec2<f32>(f32(i&1u),f32((i==2u||i>3u)))*2.-1.;return vec4<f32>(p.x*u.at.y+u.at.z,p.y,u.at.x,1.);}
@fragment fn colour()->@location(0) vec4<f32>{return u.colour;}`})
  const uniform=device.createBindGroupLayout({entries:[{binding:0,visibility:3,buffer:{type:'uniform',hasDynamicOffset:true,minBindingSize:32}}]}),all=device.createPipelineLayout({bindGroupLayouts:[uniform]})
  const pipe=q=>device.createRenderPipeline({layout:all,vertex:{module,entryPoint:'corners'},fragment:{module,entryPoint:'colour',targets:q.formats.colour.map(format=>({format}))},...q.formats.depth?{depthStencil:{format:q.formats.depth,depthWriteEnabled:true,depthCompare:'less'}}:null,multisample:{count:q.samples}})
  // draws: [colour, depth, share of the width]
  function draw(to,draws,samples,clear=[0,0,0,1]){
    const q=s.target(to,samples),e=device.createCommandEncoder(),stencil=q.formats.depth?.includes('stencil')
    const p=e.beginRenderPass({colorAttachments:q.colour.map((view,i)=>({view,resolveTarget:q.resolve[i],loadOp:'clear',storeOp:q.resolve[i]?'discard':'store',clearValue:clear})),
      ...q.depth?{depthStencilAttachment:{view:q.depth,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:1,...stencil?{stencilLoadOp:'clear',stencilStoreOp:'discard'}:null}}:null})
    p.setPipeline(pipe(q))
    for(const [colour,z=.5,share=1] of draws){const u=s.ring(8);u.view.set(colour);u.view.set([z,share,share-1,0],4);p.setBindGroup(0,s.group(uniform,[{binding:0,resource:{buffer:u.buffer,size:32}}]),[u.at]);p.draw(6)}
    p.end();s.flush();device.queue.submit([e.finish()])
  }
  const targets=[],target=(w,h,o)=>{const t=new T.RenderTarget(w,h,o);targets.push(t);return t}
  for(const [name,format,type,back,near] of [['8 bits',T.RGBAFormat,T.UnsignedByteType,v=>v/255,1/500],['half floats',T.RGBAFormat,T.HalfFloatType,T.DataUtils.fromHalfFloat,1e-3],['two half floats',T.RGFormat,T.HalfFloatType,T.DataUtils.fromHalfFloat,1e-3],['one of 8 bits',T.RedFormat,T.UnsignedByteType,v=>v/255,1/500],['32 bit floats',T.RGBAFormat,T.FloatType,v=>v,1e-6]])
    await check('drawn into: '+name+'; read back and read by a shader',async()=>{
      const r=target(5,3,{format,type,depthBuffer:false}),n={[T.RGBAFormat]:4,[T.RGFormat]:2,[T.RedFormat]:1}[format],blank=same(await texels(s.texture(r.texture),1,1),[0,0,0,0]);if(blank)return 'before: '+blank
      draw(r,[[[.2,.4,.6,1]]]);const c=[.2,.4,.6,1],got=await s.copyOut(r),why=same([...got].map(back),Array.from({length:15*n},(_,i)=>c[i%n]),near);if(why)return why
      return same(await texels(s.texture(r.texture),5,3),wanted(Array.from({length:15*n},(_,i)=>c[i%n]),n,v=>v),near)
    })
  await check('read back a part, from the bottom left',async()=>{
    const r=target(4,4,{depthBuffer:false});draw(r,[[[1,0,0,1]],[[0,1,0,1],.5,.5]]) // the left half green
    return same(await s.copyOut(r,1,1,2,1),[0,255,0,255, 255,0,0,255])
  })
  await check('drawn into an sRGB picture',async()=>{const r=target(2,2,{colorSpace:T.SRGBColorSpace,depthBuffer:false});draw(r,[[[.2140411,0,1,1]]]);return same((await s.copyOut(r)).subarray(0,4),[128,0,255,255],1)})
  await check('four samples: an edge is mixed; the depth has four',async()=>{
    const r=target(5,2,{samples:4});r.depthTexture=new T.DepthTexture(5,2);const before=same(await texels(s.texture(r.depthTexture),1,1),[0,0,0,0]);if(before)return before
    draw(r,[[[1,1,1,1],.25,.5]]);const q=await s.copyOut(r);if(q[0]!==255||q[4*4]!==0||!(q[2*4]>40&&q[2*4]<215))return 'a row: '+[...q.subarray(0,20)]
    return same(await texels(s.texture(r.depthTexture),5,1,{layer:3}).then(v=>[v[0],v[4],v[12],v[16]]),[.25,.25,1,1],1e-6)
  })
  await check('depth, read plainly and compared (a shadow map)',async()=>{
    const r=target(4,4,{format:T.RedFormat}),d=r.depthTexture=new T.DepthTexture(4,4);draw(r,[[[1,1,1,1],.5,.5]])
    const why=same(await texels(s.texture(d),4,1).then(v=>[v[0],v[4],v[8],v[12]]),[.5,.5,1,1],1e-6);if(why)return why
    d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter
    return same(await samples(d,[[.2,.5,.4],[.2,.5,.6],[.9,.5,.9],[.5,.5,.7]]).then(v=>[v[0],v[4],v[8],v[12]]),[1,0,1,.5],1e-2)
  })
  await check('depth of 16 bits and of 32, read back; with a stencil',async()=>{
    const a=target(2,2,{}),z=a.depthTexture=new T.DepthTexture(2,2,T.UnsignedShortType);draw(a,[[[1,1,1,1],.25]]);let why=same(await s.copyOut(z),[16384,16384,16384,16384],1);if(why)return why
    const b=target(2,2,{}),f=b.depthTexture=new T.DepthTexture(2,2,T.FloatType);draw(b,[[[1,1,1,1],.25]]);why=same(await s.copyOut(f),[.25,.25,.25,.25]);if(why)return why
    const c=target(2,2,{stencilBuffer:true});draw(c,[[[1,0,0,1],.25],[[0,1,0,1],.5]]);why=same((await s.copyOut(c)).subarray(0,4),[255,0,0,255]);if(why)return why
    const e=target(2,2,{}),g=e.depthTexture=new T.DepthTexture(2,2,T.UnsignedInt248Type,undefined,undefined,undefined,undefined,undefined,undefined,T.DepthStencilFormat);draw(e,[[[1,0,0,1],.75]]);return same((await texels(s.texture(g),1,1)).subarray(0,1),[.75])
  })
  await check('a target of another size, then given back: black',async()=>{
    const r=target(4,4);draw(r,[[[1,1,1,1]]]);r.setSize(2,3);draw(r,[[[0,1,0,1]]]);const q=await s.copyOut(r);if(q.length!==24||q[1]!==255)return 'after: '+q
    r.dispose();return same(await texels(s.texture(r.texture),1,1),[0,0,0,0])
  })
  for(const n of [1,4])await check('the screen, samples: '+n,async()=>{draw(null,[[[1,.5,0,1],.5],[[0,0,1,1],.25,.5]],n);const q=await s.copyOut(null);return same([...q.subarray(0,4),...q.subarray(60,64)],[0,0,255,255,255,128,0,255],1)})

  // ---- the corners' numbers ----
  // Each corner of an attribute becomes a point of a picture of 32 bit floats, in the order an index gives.
  async function corners(g,name,{count,index=null,instances=1}={}){
    const a=g.attributes[name],l=layoutOf(a),b=s.buffer(a,g),x=index&&s.buffer(index,g,true),n=(index?index.count:count??a.count)*instances
    const kind=/uint/.test(l.format)?'u32':/sint/.test(l.format)?'i32':'f32',size=+(/x(\d)/.exec(l.format)?.[1]??1),type=size>1?`vec${size}<${kind}>`:kind,v=size>1?`vec${size}<f32>(v)`:'f32(v)'
    const m=device.createShaderModule({code:`struct Out{@builtin(position) at:vec4<f32>,@location(0) @interpolate(flat) c:vec4<f32>}
struct U{n:vec4<f32>}
@group(0) @binding(0) var<uniform> u:U;
@vertex fn corners(@location(0) v:${type},@location(1) place:f32,@builtin(instance_index) i:u32)->Out{let k=${l.each?'f32(i)':'place'};return Out(vec4<f32>((k+.5)/u.n.x*2.-1.,0.,0.,1.),${size===4?v:`vec4<f32>(${v}${',0.'.repeat(3-size)},1.)`});}
@fragment fn colour(v:Out)->@location(0) vec4<f32>{return v.c;}`})
    const r=new T.RenderTarget(n,1,{type:T.FloatType,depthBuffer:false}),q=s.target(r),most=Math.max(n,index?Math.max(...index.array)+1:0),places=new Float32Array(most)
    if(index)index.array.forEach((v,i)=>places[v]=i);else places.forEach((_,i)=>places[i]=i)
    const pa=new T.BufferAttribute(places,1),pb=s.buffer(pa),p=device.createRenderPipeline({layout:all,vertex:{module:m,entryPoint:'corners',buffers:[{arrayStride:l.stride,stepMode:l.each?'instance':'vertex',attributes:[{format:l.format,offset:l.offset,shaderLocation:0}]},{arrayStride:4,attributes:[{format:'float32',offset:0,shaderLocation:1}]}]},fragment:{module:m,entryPoint:'colour',targets:[{format:'rgba32float'}]},primitive:{topology:'point-list'}})
    const u=s.ring(8);u.view.fill(n);const e=device.createCommandEncoder(),c=e.beginRenderPass({colorAttachments:[{view:q.colour[0],loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]})
    c.setPipeline(p);c.setBindGroup(0,s.group(uniform,[{binding:0,resource:{buffer:u.buffer,size:32}}]),[u.at]);c.setVertexBuffer(0,b);c.setVertexBuffer(1,pb)
    if(x){c.setIndexBuffer(x,indexFormat(index));c.drawIndexed(index.count,instances)}else if(l.each)c.draw(1,n);else c.draw(n)
    c.end();s.flush();device.queue.submit([e.finish()]);const out=await s.copyOut(r);r.dispose();return out
  }
  const shapes=[],shape=a=>{const g=new T.BufferGeometry();for(const n in a)g.setAttribute(n,a[n]);shapes.push(g);return g}
  // As WebGL gives them to a shader: every kind as floats.
  const asked=a=>{const n=a.itemSize,out=new Float32Array(a.count*4);for(let i=0;i<a.count;i++)for(let k=0;k<4;k++)out[i*4+k]=k<n?a.getComponent(i,k):k===3?1:0;return out}
  for(const [K,list] of [[Float32Array,[[1],[2],[3],[4]]],[Uint8Array,[[4],[4,1],[3,1],[1,1],[2,1],[1]]],[Int8Array,[[4,1],[1,1],[3]]],[Uint16Array,[[4],[4,1],[2,1],[3,1],[1]]],[Int16Array,[[4,1],[2],[3,1],[1]]],[Uint32Array,[[1],[2]]],[Int32Array,[[3]]]])
    await check('corners: '+K.name+' × '+list.map(([n,m])=>n+(m?' normalized':'')).join(', '),async()=>{for(const [n,m] of list){
      const signed=/^Int/.test(K.name),a=new T.BufferAttribute(K.from({length:7*n},(_,i)=>K===Float32Array?i/3-2:signed?i*17%200-100:i*29%250),n,!!m),why=same(await corners(shape({v:a}),'v'),asked(a),1e-5);if(why)return n+(m?' normalized':'')+': '+why
      a.setX(2,1);a.setX(5,0);a.addUpdateRange(2*n,1);a.addUpdateRange(5*n,1);a.needsUpdate=true;const later=same(await corners(shape({v:a}),'v'),asked(a),1e-5);if(later)return n+(m?' normalized':'')+', changed: '+later
    }})
  await check('half floats',async()=>{const v=[1,-2,.5,3],a=new T.Float16BufferAttribute(new Uint16Array(v.map(T.DataUtils.toHalfFloat)),2);return same(await corners(shape({v:a}),'v'),[1,-2,0,1,.5,3,0,1])})
  await check('numbers side by side, per corner and per instance',async()=>{
    const d=Float32Array.from({length:35},(_,i)=>i),all=new T.InterleavedBuffer(d,7),a=new T.InterleavedBufferAttribute(all,3,0),b=new T.InterleavedBufferAttribute(all,4,3),g=shape({a,b});let why=same(await corners(g,'a'),asked(a))||same(await corners(g,'b'),asked(b));if(why)return why
    const each=new T.InstancedInterleavedBuffer(d,7,1),c=new T.InterleavedBufferAttribute(each,2,4);return same(await corners(shape({c}),'c'),asked(c))
  })
  await check('places of instances: a stretch of them changed, more of them',async()=>{
    const m=new T.InstancedMesh(new T.BufferGeometry(),null,9),a=m.instanceMatrix,put=i=>m.setMatrixAt(i,new T.Matrix4().makeTranslation(i,2*i,3*i));for(let i=0;i<9;i++)put(i)
    const firsts=async()=>{const g=shape({m:a}),b=s.buffer(a,m),to=device.createBuffer({size:b.size,usage:9}),e=device.createCommandEncoder();e.copyBufferToBuffer(b,0,to,0,b.size);device.queue.submit([e.finish()]);await to.mapAsync(1);const out=new Float32Array(to.getMappedRange().slice(0));to.destroy();const why=same(await corners(g,'m'),Array.from(a.array).filter((_,i)=>i%16<4));return why||same(out,a.array)}
    let why=await firsts();if(why)return why
    a.array[5*16]=44;a.array[5*16+12]=45;a.addUpdateRange(5*16,16);a.needsUpdate=true;why=await firsts();if(why)return 'a stretch: '+why
    a.array[1]=7;a.needsUpdate=true;why=await firsts();m.dispose();return why
  })
  for(const [K,n] of [[Uint16Array,5],[Uint32Array,3],[Uint8Array,5]])await check('the order of corners: '+K.name,async()=>{
    const v=new T.BufferAttribute(Float32Array.from({length:12},(_,i)=>i),2),x=new T.BufferAttribute(K.from([4,0,2,5,1].slice(0,n)),1),g=shape({v});g.setIndex(x);const want=()=>[...x.array].flatMap(i=>[2*i,2*i+1,0,1])
    const why=same(await corners(g,'v',{index:x}),want());if(why)return why;x.array[n-1]=3;x.addUpdateRange(n-1,1);x.needsUpdate=true;return same(await corners(g,'v',{index:x}),want())
  })
  await check('more draws than the first ring has room for',async()=>{
    const r=target(4,4,{depthBuffer:false});draw(r,Array.from({length:4200},(_,i)=>[[i===4199?0:1,i===4199?1:0,0,1]]));const why=same((await s.copyOut(r)).subarray(0,4),[0,255,0,255]);s.end();s.end();if(why)return why
    draw(r,[[[0,0,1,1]]]);return same((await s.copyOut(r)).subarray(0,4),[0,0,255,255])
  })
  await check('an array that changes between two passes of one picture: each pass has its own',async()=>{
    const a=new T.BufferAttribute(new Float32Array([1,2,3,4]),4),to=device.createBuffer({size:32,usage:9}),e=device.createCommandEncoder(),part=i=>{const b=s.buffer(a);e.copyBufferToBuffer(b,0,to,i*16,16)}
    part(0);a.array[0]=9;a.addUpdateRange(0,1);a.needsUpdate=true;part(1);s.flush();device.queue.submit([e.finish()]);s.end();await to.mapAsync(1);const out=new Float32Array(to.getMappedRange().slice(0));to.destroy();return same(out,[1,2,3,4,9,2,3,4])
  })
  await check('a target with smaller pictures',async()=>{const r=target(4,4,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false});draw(r,[[[1,0,0,1]],[[0,1,0,1],.5,.5]]);const e=device.createCommandEncoder();s.mips(r.texture,e);device.queue.submit([e.finish()]);return same(await s.copyOut(r.texture,0,0,1,1,0,2),[128,128,0,255],1)})
  await check('given back while the commands that use it are not submitted yet',async()=>{
    const {c}=painted(8,8),t=new T.CanvasTexture(c),r=target(2,2),q=s.target(r),e=device.createCommandEncoder(),{texture}=s.texture(t)
    const to=device.createBuffer({size:2048,usage:8}),p=e.beginRenderPass({colorAttachments:[{view:q.colour[0],loadOp:'clear',storeOp:'store'}]});p.end();e.copyTextureToBuffer({texture},{buffer:to,bytesPerRow:256},[8,8])
    t.dispose();r.dispose();s.flush();device.queue.submit([e.finish()]);s.end();s.end();to.destroy()
  })
  await check('all given back: nothing is left on the card',()=>{
    for(const t of [...pictures,...targets,...targets.map(r=>r.depthTexture).filter(Boolean),...shapes])t.dispose()
    s.end();s.end();const {buffers,textures,geometries}=s.info
    // (The places of corners() above are nobody's: they go when they are collected.)
    return textures||geometries?textures+' pictures, '+geometries+' geometries, '+buffers+' buffers':''
  })
  const i=adapter.info;device.destroy();return {device:i.vendor+' '+i.architecture+', features: '+[...device.features].join(),list}
}
