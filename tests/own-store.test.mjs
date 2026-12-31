// B2297: what lies on the graphics card (public/own/store.js), on a small device that is as strict as a real one about what the store has
// to keep: whole four bytes, room in what is written to, nothing destroyed that submitted commands use. dev/own-store-check.mjs does the
// same with the real one, and looks at the numbers there.
import test from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import * as T from '../public/kit/three.js'
import {CubeTexture,DataArrayTexture,VideoTexture} from '../public/vendor/three.core.min.js' // what the game has no use for, but the renderer can draw
import {makeStore,layoutOf,indexFormat,howOf,formatOf} from '../public/own/store.js'
import {samplerOf,bytesOf} from '../public/own/store-rules.js'

function device({features=[]}={}){
  const log=[],made={buffers:[],textures:[],groups:0,samplers:0}
  class Thing{constructor(d){Object.assign(this,d);this.dead=false}destroy(){assert.ok(!this.dead,'destroyed twice');this.dead=true;log.push('destroy '+this.label)}}
  class Buffer extends Thing{
    constructor(d){super(d);assert.ok(d.size>0&&d.size%4===0,'size '+d.size);this.bytes=new Uint8Array(d.size);this.open=!!d.mappedAtCreation;made.buffers.push(this)}
    getMappedRange(){assert.ok(this.open);return this.bytes.buffer}
    unmap(){this.open=false}
    async mapAsync(){this.open=true}
  }
  class Texture extends Thing{
    constructor(d){super(d);[this.width,this.height,this.layers]=d.size;this.sampleCount=d.sampleCount;this.sent=[];made.textures.push(this)}
    createView(d={}){return {texture:this,...d}}
  }
  const encoder=()=>{
    const uses=new Set(),pass={setPipeline(){},setBindGroup(i,g){for(const e of g.entries)uses.add(e.resource.buffer??e.resource.texture)},draw(){},end(){}}
    return {uses,passes:0,beginRenderPass(d){this.passes++;for(const c of d.colorAttachments)uses.add(c.view.texture);return pass},copyTextureToBuffer(a,b){uses.add(a.texture);uses.add(b.buffer);this.copy=[a,b]},finish(){return this}}
  }
  const queue={
    submit(list){log.push('submit');for(const c of list)for(const u of c.uses)assert.ok(!u?.dead,'a submit uses what is destroyed: '+u?.label)},
    writeBuffer(b,to,data,from=0,count){
      const step=ArrayBuffer.isView(data)?data.BYTES_PER_ELEMENT:1,size=count===undefined?data.byteLength-from*step:count*step
      assert.ok(!b.dead&&to%4===0&&size%4===0&&size>0&&to+size<=b.size,'write '+to+'+'+size+' of '+b.size)
      b.bytes.set(new Uint8Array(data.buffer,data.byteOffset+from*step,size),to);log.push('write '+to+'+'+size)
    },
    writeTexture({texture,origin},data,{bytesPerRow,rowsPerImage},[w,h,d=1]){
      assert.ok(!texture.dead&&w<=texture.width&&h<=texture.height&&data.byteLength>=bytesPerRow*((d-1)*(rowsPerImage??h)+h-1)+w*bytesOf(texture.format))
      texture.sent.push({origin,data:new Uint8Array(data.buffer,data.byteOffset,data.byteLength).slice(),w,h,d});log.push('texture')
    },
    copyExternalImageToTexture(s,t,size){assert.ok(!t.texture.dead&&t.texture.usage&16);t.texture.sent.push({...s,...t,size});log.push('image')}
  }
  return {log,made,queue,features:new Set(features),limits:{maxTextureDimension2D:8192},
    createBuffer:d=>new Buffer(d),createTexture:d=>new Texture(d),createCommandEncoder:encoder,createSampler:d=>(made.samplers++,{...d}),
    createShaderModule:d=>d,createBindGroupLayout:d=>d,createPipelineLayout:d=>d,createRenderPipeline:d=>d,createBindGroup:d=>(made.groups++,d)}
}
const floats=(...v)=>new T.BufferAttribute(new Float32Array(v),3)
const canvas=(width,height)=>({width,height}) // stands for one: the device only hands it on
const wrote=d=>d.log.filter(l=>l.startsWith('write')).splice(0)

test('B2297: a buffer is sent once, and again only when its attribute says so',()=>{
  const d=device(),s=makeStore(d),g=new T.BufferGeometry(),a=floats(1,2,3,4,5,6)
  g.setAttribute('position',a)
  const b=s.buffer(a,g)
  assert.deepEqual([...new Float32Array(b.bytes.buffer)],[1,2,3,4,5,6])
  a.array[0]=9;assert.equal(s.buffer(a,g),b);assert.equal(wrote(d).length,0,'the shadows and the picture ask in turn')
  s.end();a.needsUpdate=true;s.buffer(a,g);s.buffer(a,g)
  assert.deepEqual(wrote(d),['write 0+24']);assert.equal(new Float32Array(b.bytes.buffer)[0],9)
  assert.equal(s.info.buffers,1);assert.equal(s.info.bytes,24)
})
test('B2297: of a long array only the stretches that were changed are sent, near ones as one',()=>{
  const d=device(),s=makeStore(d),a=new T.InstancedBufferAttribute(new Float32Array(16*100),16),b=s.buffer(a)
  a.array[16*50]=5;a.addUpdateRange(16*50,16);a.array[3]=7;a.addUpdateRange(0,16);a.addUpdateRange(16,16);a.needsUpdate=true;s.end()
  s.buffer(a);assert.deepEqual(wrote(d),['write 0+128','write 3200+64']);assert.equal(a.updateRanges.length,0)
  const f=new Float32Array(b.bytes.buffer);assert.equal(f[3],7);assert.equal(f[800],5)
  assert.ok(b.usage&128,'instances may be read as an array too')
  // One past the end is cut (a mesh that is filled anew says more than there is).
  s.end();d.log.length=0;a.addUpdateRange(1590,100);a.needsUpdate=true;s.buffer(a);assert.deepEqual(wrote(d),['write 6360+40'])
  // Ranges from before the first sending are of no use after it.
  const c=new T.BufferAttribute(new Float32Array(8),4);c.addUpdateRange(0,4);c.needsUpdate=true;s.buffer(c);assert.equal(c.updateRanges.length,0)
})
test('B2297: arrays whose bytes are no multiple of four go whole all the same',()=>{
  const d=device(),s=makeStore(d),g=new T.BufferGeometry(),x=new T.BufferAttribute(new Uint16Array([1,2,3,4,5]),1);g.setIndex(x)
  const b=s.buffer(x,g);assert.equal(indexFormat(x),'uint16');assert.equal(b.size,12);assert.ok(b.usage&16)
  assert.deepEqual([...new Uint16Array(b.bytes.buffer)],[1,2,3,4,5,0])
  s.end();x.array[4]=50;x.array[1]=20;x.addUpdateRange(1,1);x.addUpdateRange(4,1);x.needsUpdate=true;s.buffer(x,g)
  assert.deepEqual([...new Uint16Array(b.bytes.buffer)],[1,20,3,4,50,0])
  // A view of a file's buffer that begins anywhere.
  const file=new Int8Array([0,0,1,2,3,4,5,6,7,8]),n=new T.BufferAttribute(file.subarray(2),4,true),c=s.buffer(n)
  assert.deepEqual([...new Int8Array(c.bytes.buffer)],[1,2,3,4,5,6,7,8]);assert.deepEqual(layoutOf(n),{format:'snorm8x4',stride:4,offset:0,each:0,columns:1,wide:null})
  assert.equal(indexFormat(new T.BufferAttribute(new Uint8Array(3),1)),'uint16')
  const e=new T.BufferAttribute(new Uint8Array([7,8,9]),1),eb=s.buffer(e,null,true);assert.deepEqual([...new Uint16Array(eb.bytes.buffer)],[7,8,9,0])
  s.end();e.array[2]=4;e.addUpdateRange(2,1);e.needsUpdate=true;s.buffer(e,null,true);assert.deepEqual([...new Uint16Array(eb.bytes.buffer)],[7,8,4,0])
})
test('B2297: what WebGPU cannot step over becomes 32 bit numbers on the card, not in the game',()=>{
  const d=device(),s=makeStore(d),fade=new T.Int8BufferAttribute([127,-128,0],1,true),colour=new T.BufferAttribute(new Uint8Array([255,0,51,0,255,0]),3,true)
  assert.equal(layoutOf(fade).format,'float32');assert.equal(layoutOf(colour).format,'float32x3');assert.equal(layoutOf(colour).stride,12)
  assert.deepEqual([...new Float32Array(s.buffer(fade).bytes.buffer)],[1,-1,0]);assert.ok(fade.array instanceof Int8Array)
  const b=s.buffer(colour);assert.ok(Math.abs(new Float32Array(b.bytes.buffer)[2]-.2)<1e-6)
  s.end();colour.array[4]=0;colour.addUpdateRange(3,3);colour.needsUpdate=true;s.buffer(colour)
  assert.deepEqual(wrote(d),['write 12+12']);assert.equal(new Float32Array(b.bytes.buffer)[4],0)
  const list=(a,n,norm)=>layoutOf(new T.BufferAttribute(a,n,norm)).format
  assert.equal(list(new Uint16Array(4),4),'uint16x4');assert.equal(list(new Uint16Array(4),4,true),'unorm16x4');assert.equal(list(new Uint16Array(1),1),'uint32')
  assert.equal(list(new Int16Array(3),3),'sint32x3');assert.equal(list(new Uint8Array(4),4),'uint8x4');assert.equal(list(new Uint8Array(2),2,true),'float32x2')
  assert.equal(list(new Uint32Array(1),1),'uint32');assert.equal(list(new Float32Array(2),2),'float32x2')
  assert.throws(()=>list(new Float64Array(3),3),/Float64Array/);assert.throws(()=>list(new Float32Array(9),9),/9 numbers/)
  const m=layoutOf(new T.InstancedMesh(new T.BufferGeometry(),null,2).instanceMatrix);assert.deepEqual([m.format,m.stride,m.columns,m.each],['float32x4',64,4,1])
})
test('B2297: numbers side by side share one buffer, sent once',()=>{
  const d=device(),s=makeStore(d),all=new T.InstancedInterleavedBuffer(new Float32Array(16),8,1),p=new T.InterleavedBufferAttribute(all,4,0),q=new T.InterleavedBufferAttribute(all,4,4)
  assert.equal(s.buffer(p),s.buffer(q));assert.equal(d.made.buffers.length,1)
  assert.deepEqual(layoutOf(q),{format:'float32x4',stride:32,offset:16,each:1,columns:1,wide:null})
  s.end();all.needsUpdate=true;s.buffer(p);s.buffer(q);assert.equal(wrote(d).length,1)
})
test('B2297: a buffer goes with the last geometry that is drawn with it',()=>{
  const d=device(),s=makeStore(d),a=floats(1,2,3),one=new T.BufferGeometry(),two=new T.BufferGeometry(),own=floats(4,5,6)
  s.buffer(a,one);s.buffer(a,two);s.buffer(own,one);s.buffer(a,one);assert.equal(s.info.geometries,2)
  one.dispose();assert.equal(s.info.buffers,1);assert.equal(s.info.geometries,1);assert.ok(s.has(a)&&!s.has(own))
  s.buffer(a,one);two.dispose();assert.equal(s.info.buffers,1,'drawn again by the first')
  one.dispose();assert.deepEqual([s.info.buffers,s.info.bytes,s.info.geometries],[0,0,0])
  one.dispose()
  // An instanced mesh tells for its places and colours.
  const mesh=new T.InstancedMesh(one,null,4);s.buffer(mesh.instanceMatrix,mesh);assert.equal(s.info.geometries,0);mesh.dispose();assert.equal(s.info.buffers,0)
  // One that is given back and drawn again is there again.
  assert.deepEqual([...new Float32Array(s.buffer(a,one).bytes.buffer)],[1,2,3]);assert.equal(s.info.buffers,1)
})
test('B2297: an array that changes between two passes of a picture has another buffer for the second',()=>{
  const d=device(),s=makeStore(d),a=floats(1,2,3),num=b=>[...new Float32Array(b.bytes.buffer)],one=s.buffer(a)
  a.array[0]=5;a.addUpdateRange(0,1);a.needsUpdate=true;const two=s.buffer(a);assert.notEqual(two,one);assert.deepEqual([num(one),num(two)],[[1,2,3],[5,2,3]])
  // In the next pictures the two take turns.
  for(let i=0;i<5;i++){s.end();const all=[];for(const v of [10+i,20+i]){a.array[1]=v;a.addUpdateRange(1,1);a.needsUpdate=true;all.push(s.buffer(a))}assert.notEqual(all[0],all[1]);assert.deepEqual(all.map(b=>num(b)),[[5,10+i,3],[5,20+i,3]])}
  assert.equal(d.made.buffers.length,2);assert.equal(s.info.bytes,24);const g=new T.BufferGeometry();s.buffer(a,g);g.dispose();s.end();s.end();assert.ok(one.dead&&two.dead);assert.equal(s.info.bytes,0)
})
test('B2297: an array that has grown gets another buffer, and what goes is destroyed only when no commands can use it',()=>{
  const d=device(),s=makeStore(d),a=floats(1,2,3),was=s.buffer(a),{epoch}=s.info
  const e=d.createCommandEncoder();e.uses.add(was)
  a.array=new Float32Array([1,2,3,4,5,6]);a.needsUpdate=true;const b=s.buffer(a)
  assert.notEqual(b,was);assert.ok(s.info.epoch>epoch);assert.equal(s.info.bytes,24)
  assert.ok(!was.dead);d.queue.submit([e]);s.end();assert.ok(!was.dead,'the commands may still wait their turn');s.end();assert.ok(was.dead)
  // The game drops its own copy once the card has it (middle.js).
  a.array=new Float32Array(0);assert.equal(s.buffer(a),b);assert.ok(s.has(a))
})
test('B2297: what is collected without having been given back goes from the card too',async()=>{
  v8.setFlagsFromString('--expose-gc');const gc=vm.runInNewContext('gc')
  const d=device(),s=makeStore(d)
  ;(()=>{for(let i=0;i<20;i++){
    const g=new T.BufferGeometry(),a=floats(1,2,3),t=new T.DataTexture(new Uint8Array(4),1,1);g.setAttribute('position',a);t.needsUpdate=true
    s.buffer(a,g);s.texture(t);const r=new T.RenderTarget(4,4,{samples:4});r.depthTexture=new T.DepthTexture(4,4);s.target(r)
  }})()
  assert.deepEqual([s.info.buffers,s.info.geometries,s.info.textures],[20,20,60])
  for(let i=0;i<20&&s.info.buffers+s.info.textures+s.info.geometries;i++){gc();await new Promise(r=>setTimeout(r,10))}
  assert.deepEqual([s.info.buffers,s.info.geometries,s.info.textures,s.info.bytes],[0,0,0,0])
  s.end();s.end();assert.ok([...d.made.buffers,...d.made.textures].every(o=>o.dead))
})
test('B2297: a picture is sent once for each version, with its smaller ones, and tells when it is there',()=>{
  const d=device(),s=makeStore(d),t=new T.CanvasTexture(canvas(8,4));t.colorSpace=T.SRGBColorSpace;let told=0;t.onUpdate=()=>told++
  const p=s.texture(t);assert.equal(p.format,'rgba8unorm-srgb');assert.equal(p.texture.mipLevelCount,4);assert.equal(p.texture.sent.length,1);assert.equal(p.texture.sent[0].flipY,true)
  assert.equal(s.texture(t),p);assert.equal(told,1);assert.equal(s.info.bytes,4*(32+8+2+1))
  assert.ok(!d.log.includes('submit'));s.flush();assert.equal(d.log.filter(l=>l==='submit').length,1,'the smaller ones of all pictures go as one')
  t.needsUpdate=true;assert.equal(s.texture(t),p,'the same place, other contents');assert.equal(p.texture.sent.length,2);s.flush()
  t.image=canvas(16,4);t.needsUpdate=true;const q=s.texture(t);assert.notEqual(q.id,p.id);assert.ok(!p.texture.dead);s.end();s.end();assert.ok(p.texture.dead)
  t.dispose();assert.equal(s.info.textures,0);assert.equal(s.info.bytes,0);t.dispose()
})
test('B2297: a picture that is still loading, or whose canvas was given back, reads as nothing',()=>{
  const d=device(),s=makeStore(d),t=new T.Texture(),none=s.texture(t)
  assert.equal(none,s.texture(null));assert.equal(s.info.textures,0)
  const image={complete:false,naturalWidth:0,naturalHeight:0,width:0,height:0};t.image=image;t.needsUpdate=true;assert.equal(s.texture(t),none)
  Object.assign(image,{complete:true,naturalWidth:4,naturalHeight:4});const p=s.texture(t);assert.notEqual(p,none);assert.equal(p.texture.width,4)
  Object.assign(image,{naturalWidth:0,naturalHeight:0});t.needsUpdate=true;assert.equal(s.texture(t),p,'what was there stays')
  t.dispose();assert.equal(s.texture(t),none)
  // Numbers to come: there is room for them, all 0; dropped later (middle.js) they stay on the card.
  const n=new T.DataTexture(null,2,2);n.needsUpdate=true;const q=s.texture(n);assert.equal(q.texture.sent.length,0);n.image.data=new Uint8Array(16).fill(3);n.needsUpdate=true
  assert.equal(s.texture(n),q);assert.equal(q.texture.sent.length,1);n.image.data=null;n.source.dataReady=false;assert.equal(s.texture(n),q)
})
test('B2297: numbers as pictures: formats, turned over, layers, cubes; what is not known throws with its name',()=>{
  const d=device(),s=makeStore(d),of=(data,w,h,f,type)=>{const t=new T.DataTexture(data,w,h,f,type);t.needsUpdate=true;return t}
  for(const [f,n] of [[T.RedFormat,1],[T.RGFormat,2],[T.RGBAFormat,4]])for(const [type,K,name] of [[T.UnsignedByteType,Uint8Array,'8unorm'],[T.HalfFloatType,Uint16Array,'16float'],[T.FloatType,Float32Array,'32float']]){
    const p=s.texture(of(new K(3*2*n),3,2,f,type));assert.equal(p.format,['r','rg','','rgba'][n-1]+name);assert.equal(p.texture.sent[0].data.length,3*2*n*K.BYTES_PER_ELEMENT)
    assert.equal(p.how.sampleType,name==='32float'?'unfilterable-float':'float')
  }
  const t=of(new Uint8Array([1,2,3,4,5,6]),2,3,T.RedFormat);t.flipY=true;assert.deepEqual([...s.texture(t).texture.sent[0].data],[5,6,3,4,1,2])
  const many=new DataArrayTexture(new Float32Array(2*2*3*4),2,2,3);many.type=T.FloatType;many.needsUpdate=true;const m=s.texture(many);assert.equal(m.how.viewDimension,'2d-array');assert.equal(m.texture.sent[0].d,3)
  const cube=new CubeTexture(Array.from({length:6},()=>canvas(4,4)));cube.needsUpdate=true;const c=s.texture(cube);assert.equal(c.how.viewDimension,'cube');assert.deepEqual(c.texture.sent.map(q=>q.origin[2]),[0,1,2,3,4,5])
  assert.throws(()=>s.texture(of(new Uint8Array(3),2,2)),/3 bytes for a picture of 16/)
  const v=new VideoTexture({requestVideoFrameCallback(){}});v.name='telekas';v.needsUpdate=true;assert.throws(()=>s.texture(v),/telekas/)
  const wide=new T.CanvasTexture(canvas(9000,1));wide.name='lai';assert.throws(()=>s.texture(wide),/9000.*lai/)
  assert.throws(()=>formatOf(Object.assign(new T.Texture(),{format:T.AlphaFormat})),/format/)
  assert.equal(howOf(of(null,1,1,T.RGBAFormat,T.FloatType),true).sampleType,'float')
})
test('B2297: parts of a page of signs go by themselves',()=>{
  const d=device(),s=makeStore(d),data=new Uint8Array(8*4*2).map((_,i)=>i),t=new T.DataTexture(data,8,4,T.RGFormat);t.generateMipmaps=true;t.needsUpdate=true
  assert.equal(s.part(t,[{x:0,y:0,w:1,h:1}]),false,'never sent: all of it has to go')
  const {texture}=s.texture(t);assert.equal(s.part(t,[{x:2,y:1,w:2,h:2}]),true)
  assert.deepEqual([...texture.sent[1].data],[20,21,22,23,36,37,38,39]);assert.deepEqual(texture.sent[1].origin,[2,1])
  t.needsUpdate=true;assert.equal(s.part(t,[]),false)
})
test('B2297: what is drawn into: samples, depth, sizes; a picture not drawn yet or given back reads as black',()=>{
  const d=device(),s=makeStore(d),r=new T.RenderTarget(8,6,{samples:4,type:T.HalfFloatType});r.depthTexture=new T.DepthTexture(8,6)
  const before=s.texture(r.texture),deep=s.texture(r.depthTexture);assert.equal(before.texture.label,'blank');assert.equal(deep.kind,'depth-ms');assert.equal(deep.texture.sampleCount,4)
  const q=s.target(r);assert.equal(s.target(r),q);assert.deepEqual(q.formats,{colour:['rgba16float'],depth:'depth24plus'});assert.equal(q.samples,4)
  const p=s.texture(r.texture);assert.equal(q.resolve[0],p.view);assert.equal(q.colour[0].texture.sampleCount,4);assert.equal(p.texture.sampleCount,1);assert.equal(s.texture(r.depthTexture).view,q.depth)
  assert.equal(s.info.textures,2);assert.equal(s.info.bytes,8*6*(8+8*4+4*4))
  r.setSize(4,4);assert.equal(s.texture(r.texture),before);const n=s.target(r);assert.equal(n.width,4);assert.notEqual(s.texture(r.texture).id,p.id);assert.equal(r.depthTexture.image.width,4)
  r.dispose();assert.equal(s.texture(r.texture),before);assert.equal(s.texture(r.depthTexture),deep);assert.deepEqual([s.info.textures,s.info.bytes],[0,0])
  const plain=new T.RenderTarget(4,4),o=s.target(plain);assert.deepEqual([o.colour.length,o.resolve.length,o.formats.depth],[1,0,'depth24plus'])
  const flat=new T.RenderTarget(4,4,{depthBuffer:false});assert.equal(s.target(flat).depth,null)
  flat.texture.type=T.FloatType;assert.equal(s.target(flat).formats.colour[0],'rgba32float')
  s.end();s.end();assert.ok(p.texture.dead)
})
test('B2297: the screen: another picture each time, its samples and depth stay',()=>{
  const d=device(),screen=(w,h)=>d.createTexture({label:'canvas',size:[w,h,1],sampleCount:1,format:'bgra8unorm',usage:17});let now=screen(8,8)
  const s=makeStore(d,{context:{getCurrentTexture:()=>now}}),a=s.target(null,4),{depth}=a,[many]=a.colour
  assert.equal(a.resolve[0].texture,now);now=screen(8,8);const b=s.target(null,4);assert.equal(b.resolve[0].texture,now);assert.equal(b.colour[0],many);assert.equal(b.depth,depth)
  now=screen(10,8);assert.equal(s.target(null,4).width,10);const c=s.target(null,1,false);assert.equal(c.colour[0].texture,now);assert.equal(c.depth,null);assert.equal(s.info.bytes,0)
  assert.throws(()=>makeStore(d).target(null),/no canvas/)
})
test('B2297: the draws\' own numbers go in one write a picture, in places of 256 bytes',()=>{
  const d=device(),s=makeStore(d),a=s.ring(25),b=s.ring(75),c=s.ring(16)
  assert.deepEqual([a.at,b.at,c.at],[0,256,768]);a.view[0]=1;b.view[74]=2;c.view[15]=3
  s.flush();assert.deepEqual(wrote(d),['write 0+1024']);const f=new Float32Array(a.buffer.bytes.buffer);assert.deepEqual([f[0],f[64+74],f[192+15]],[1,2,3])
  const e=s.ring(4);assert.equal(e.at,1024);s.flush();assert.equal(wrote(d).at(-1),'write 1024+256','a second part of the picture, only its own');s.flush();assert.equal(wrote(d).length,2)
  s.end();assert.equal(s.ring(25),a,'the same objects each picture')
  // More than there is room for: the draws before stay where they are.
  d.log.length=0;const some=[];for(let i=0;i<4100;i++){const q=s.ring(4);q.view[0]=i;some.push(q)}
  s.flush();const at=q=>new Float32Array(q.buffer.bytes.buffer)[q.at/4];assert.ok(some.every((q,i)=>at(q)===i));assert.equal(new Set(some.map(q=>q.buffer)).size,2);assert.equal(wrote(d).length,2)
  s.end();assert.equal(s.ring(16).buffer,some.at(-1).buffer);s.end();s.end();assert.ok(a.buffer.dead)
})
test('B2297: a bind group stays until one of its things is another',()=>{
  const d=device(),s=makeStore(d),t=new T.CanvasTexture(canvas(4,4)),layout={},other={},of=l=>s.group(l,[{binding:0,resource:s.texture(t).view},{binding:1,resource:s.sampler(t)},{binding:2,resource:{buffer:s.ring(16).buffer,size:256}}])
  const g=of(layout);assert.equal(of(layout),g);assert.notEqual(of(other),g);assert.equal(s.info.groups,2)
  t.needsUpdate=true;assert.equal(of(layout),g,'new contents, the same picture')
  t.dispose();assert.equal(s.info.groups,0);assert.notEqual(of(layout),g)
  const b=d.createBuffer({size:16,label:'own'});s.group(layout,[{binding:0,resource:{buffer:b}}]);s.forget(b);assert.equal(s.info.groups,1);s.forget({})
})
test('B2297: one sampler for each setting',()=>{
  const d=device(),s=makeStore(d),a=new T.Texture(),b=new T.Texture();assert.equal(s.sampler(a),s.sampler(b));b.wrapS=T.RepeatWrapping;b.anisotropy=4;assert.notEqual(s.sampler(a),s.sampler(b))
  assert.equal(samplerOf(b).maxAnisotropy,4);b.magFilter=T.NearestFilter;assert.equal(samplerOf(b).maxAnisotropy,1)
  assert.deepEqual({...s.sampler('near')},{...samplerOf(null,'near')});assert.equal(s.sampler(b,'near').addressModeU,'repeat')
  const z=new T.DepthTexture(1,1);assert.equal(s.sampler(z).minFilter,'nearest');z.compareFunction=T.LessEqualCompare;z.minFilter=z.magFilter=T.LinearFilter;assert.equal(s.sampler(z).compare,'less-equal');assert.equal(s.sampler(z).minFilter,'linear')
  const f=new T.DataTexture(null,1,1,T.RGBAFormat,T.FloatType);f.minFilter=f.magFilter=T.LinearFilter;assert.equal(s.sampler(f).minFilter,'nearest','32 bit floats cannot be mixed everywhere')
  assert.equal(makeStore(device({features:['float32-filterable']})).sampler(f).minFilter,'linear')
})
test('B2297: a device that is lost takes all with it; the next one gets all anew',()=>{
  const d=device(),s=makeStore(d),g=new T.BufferGeometry(),a=floats(1,2,3),t=new T.CanvasTexture(canvas(4,4)),r=new T.RenderTarget(4,4)
  s.buffer(a,g);s.texture(t);s.target(r);s.ring(16)
  const next=device();s.lost(next);assert.deepEqual([s.info.buffers,s.info.textures,s.info.bytes,s.info.groups],[0,0,0,0])
  a.version=t.version;s.buffer(a,g);s.texture(t);s.target(r);s.ring(16);s.flush();s.end();s.end()
  assert.equal(next.made.buffers.length,2);assert.equal(next.made.textures.length,3);assert.ok(!d.log.includes('destroy '))
  g.dispose();t.dispose();r.dispose();assert.deepEqual([s.info.buffers,s.info.textures,s.info.geometries],[0,0,0])
})
test('B2297: reading back: from the bottom left, rows from the bottom up, red first, without the gaps',async()=>{
  const d=device(),now=d.createTexture({label:'canvas',size:[3,2,1],sampleCount:1,format:'bgra8unorm',usage:17}),s=makeStore(d,{context:{getCurrentTexture:()=>now}})
  const make=d.createBuffer;d.createBuffer=q=>{const b=make(q);if(q.label==='read back')b.bytes.forEach((_,i)=>b.bytes[i]=(i>>8)*100+i%256);return b}
  const out=await s.copyOut(null,0,0,3,2);assert.equal(out.length,24);assert.deepEqual([...out.slice(0,4)],[102,101,100,103]);assert.deepEqual([...out.slice(12,16)],[2,1,0,3])
  const many=new T.RenderTarget(4,4);s.target(many);assert.equal((await s.copyOut(many,1,1,2,2)).length,16)
  await assert.rejects(s.copyOut(many.texture&&Object.assign(new T.DepthTexture(1,1))),/cannot be read back/)
})
test('B2299: a buffer asked for from the same place again is not looked up, and is anew once its numbers are',()=>{
  const store=makeStore(device()),a=new T.BufferAttribute(new Float32Array(9),3),g=new T.BufferGeometry().setAttribute('position',a),place={of:null,r:null}
  const first=store.buffer(a,g,false,place);assert.equal(store.buffer(a,g,false,place),first)
  const was=store.info.sent;a.needsUpdate=true;store.buffer(a,g,false,place);assert.equal(store.info.sent,was+36)
  g.dispose();assert.notEqual(store.buffer(a,g,false,place),first)
})
test('B2350: new buffers do not touch the count that groups of pictures go by; a picture made or given back does',()=>{
  const d=device(),s=makeStore(d),t=new T.DataTexture(new Uint8Array([1,2,3,4]),1,1);t.needsUpdate=true
  let was=s.info.looks;s.buffer(floats(1,2,3));assert.equal(s.info.looks,was);assert.ok(s.info.epoch>0)
  s.texture(t);assert.ok(s.info.looks>was);was=s.info.looks;s.texture(t);assert.equal(s.info.looks,was)
  t.dispose();assert.ok(s.info.looks>was)
})
