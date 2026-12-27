// B1982: the same commands to the card with less work (webgpu-lean.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {slots,groups,draws,passes} from '../public/webgpu-lean.js'

function card(){
  const log=[],device={limits:{minUniformBufferOffsetAlignment:256},createBuffer:d=>({label:d.label,bytes:new Uint8Array(d.size)}),createBindGroup:d=>{log.push('group');return {d}},
    queue:{submit(l){for(const f of l)f()},writeBuffer(b,to,data,from,n){log.push('write '+n);b.bytes.set(new Uint8Array(data,from,n),to)}}}
  return {device,log}
}
const read=s=>[...new Float32Array(s.gpu.bytes.buffer,s.at,s.size/4)]

test('each render sees the numbers written before it was handed over, all in one piece',()=>{
  const {device,log}=card(),q=slots(device,{gone:null}),a=q.take(64,{}),b=q.take(64,{}),far=[];for(let i=0;i<60;i++)far.push(q.take(64,{}))
  assert.equal(b.at-a.at,256,'as the card wants them to begin')
  const seen=[],look=s=>()=>seen.push(read(s)[0])
  q.put(a,[1,...Array(15).fill(0)]);q.put(b,[2]);device.queue.submit([look(a),look(b)]);assert.deepEqual(seen,[1,2]);assert.equal(log.length,1,'side by side: one write')
  q.put(a,[3]);device.queue.submit([look(a),look(b)]);assert.deepEqual(seen.slice(2),[3,2])
  log.length=0;assert.equal(q.put(a,[3]),false,'as it was');device.queue.submit([]);assert.equal(log.length,0)
  q.put(a,[4]);q.put(far[59],[5]);device.queue.submit([look(a),look(far[59])]);assert.deepEqual(seen.slice(4),[4,5]);assert.equal(log.length,2,'far apart: two')
  log.length=0;q.put(a,[6]);q.put(far[2],[7]);device.queue.submit([look(a),look(far[2])]);assert.deepEqual(log,['write 1280'],'a few that stand between them go along')
  log.length=0;q.put(a,[8]);q.put(far[5],[9]);device.queue.submit([look(a),look(far[5])]);assert.deepEqual(log,['write 256','write 256'],'not seven');assert.deepEqual(seen.slice(-2),[8,9])
})
test('the place of what is gone is used again; what does not fit has a buffer of its own',()=>{
  let end=null;const {device}=card(),q=slots(device,{room:1024,gone:class{constructor(f){end=f}register(o,s){o.s=s}}}),o={},a=q.take(64,o)
  end(o.s);assert.equal(q.take(64,{}),a);assert.notEqual(q.take(64,{}).at,a.at);assert.equal(q.take(4096,{}),null)
  const big=q.take(1000,{});assert.notEqual(big.gpu,a.gpu,'the first one is full')
})
function world(){
  const c=card(),data=new WeakMap(),get=o=>{let d=data.get(o);if(!d)data.set(o,d={});return d}
  const bindingUtils={createBindGroup(g,layout){return c.device.createBindGroup({layout,entries:g.bindings.map((b,binding)=>({binding,resource:b.isUniformBuffer?{buffer:get(b).buffer??=c.device.createBuffer({size:b.byteLength})}:b.view}))})},updateBinding(b){c.log.push('own write')}}
  const backend={device:c.device,bindingUtils,get},places=slots(c.device,{gone:null})
  return {...c,backend,places,get,lean:groups(backend,places)}
}
const block=n=>({isUniformBuffer:true,byteLength:n*4,buffer:new Float32Array(n),updateRanges:[]})
test('a bind group of the same things is used again, one with another picture is another',()=>{
  const {backend,log}=world(),one={},two={},t={view:one},g={bindings:[t,block(16)]},make=()=>backend.bindingUtils.createBindGroup(g,'layout')
  const a=make();t.view=two;const b=make();assert.notEqual(a,b);t.view=one;assert.equal(make(),a);t.view=two;assert.equal(make(),b);assert.equal(log.filter(l=>l==='group').length,2)
  t.view={};assert.notEqual(make(),a);assert.notEqual(backend.bindingUtils.createBindGroup({bindings:g.bindings},'layout'),b,"another thing's own")
})
test('a mover moves into the shared buffer with its numbers, and later writes land there; bones are shared by all drawn with them',()=>{
  const {backend,lean,get,device,log}=world(),skeleton={},layout={layoutGPU:'l'}
  const thing=()=>{const place=block(20),bones=block(32),g={bindings:[place,bones]};place.buffer[0]=7;bones.buffer[0]=9;get(g).layout=layout;get(g).group=backend.bindingUtils.createBindGroup(g,'l');return {place,bones,g,getBindings:()=>[g]}}
  const skin=thing(),shade=thing(),old=get(skin.g).group;for(const o of [skin,shade])lean.adopt(o,[[o.place,o.place],[o.bones,skeleton]])
  assert.notEqual(get(skin.g).group,old);assert.equal(get(skin.bones).slot,get(shade.bones).slot);assert.notEqual(get(skin.place).slot,get(shade.place).slot)
  const [p,b]=get(skin.g).group.d.entries.map(e=>e.resource);assert.equal(p.size,80);assert.equal(p.offset%256,0);assert.equal(b.size,128)
  device.queue.submit([]);assert.equal(read(get(skin.place).slot)[0],7);assert.equal(read(get(skin.bones).slot)[0],9)
  skin.place.buffer[0]=8;backend.bindingUtils.updateBinding(skin.place);device.queue.submit([]);assert.equal(read(get(skin.place).slot)[0],8);assert.equal(read(get(shade.place).slot)[0],7)
  assert.ok(!log.includes('own write'));backend.bindingUtils.updateBinding(block(4));assert.ok(log.includes('own write'),'the rest as before')
})
test('blocks of numbers lie side by side from the first, those all things of a program read together; bones, whole numbers and arrays of a thing stay out',()=>{
  const {device,log}=card(),data=new WeakMap(),get=o=>{let d=data.get(o);if(!d)data.set(o,d={});return d},made=[]
  const bindingUtils={createBindGroup(g,layout){return device.createBindGroup({layout,entries:g.bindings.map((b,binding)=>{const d=get(b);if(!d.buffer){d.buffer=device.createBuffer({size:b.byteLength});made.push(b)}return {binding,resource:{buffer:d.buffer}}})})},updateBinding(b){log.push('own write')}}
  const places=slots(device,{gone:null}),shared=block(16),lean=groups({device,bindingUtils,get},places,b=>b===shared),of=(type,n=16)=>({...block(n),isUniformsGroup:true,uniforms:[{getType:()=>type}]})
  const own=of('mat4'),bones=block(16),whole=of('int'),all=of('vec4'),more=of('float'),make=(name,...bindings)=>bindingUtils.createBindGroup({name,bindings},'l')
  all.buffer[0]=5;const a=make('object',own,bones,whole),b=make('render',all,shared),c=make('render',more)
  assert.deepEqual(made,[bones,whole]);assert.equal(lean.stats.settled,4)
  const at=(g,i)=>g.d.entries[i].resource;assert.equal(at(a,0).size,64);assert.equal(at(a,1).offset,undefined)
  assert.equal(at(b,0).buffer,at(c,0).buffer);assert.notEqual(at(a,0).buffer,at(b,0).buffer);assert.deepEqual([at(b,0).offset,at(b,1).offset,at(c,0).offset],[0,256,512])
  device.queue.submit([]);assert.equal(read(get(all).slot)[0],5,'what it held when it was made is there')
  const before=get(own).slot,g={name:'object',bindings:[own]};get(g).layout={layoutGPU:'l'};lean.adopt({getBindings:()=>[g]},[[own,own]]);own.buffer[0]=4;bindingUtils.updateBinding(own);device.queue.submit([])
  assert.notEqual(get(own).slot.gpu,before.gpu,'one that moves goes to the movers');assert.equal(read(get(own).slot)[0],4);assert.equal(get(g).group.d.entries[0].resource.buffer,get(own).slot.gpu)
  log.length=0;for(const q of [all,shared,more]){q.buffer[1]=3;bindingUtils.updateBinding(q)}
  device.queue.submit([]);assert.deepEqual(log,['write 768'],'one write')
  log.length=0;for(const q of [all,shared,more])bindingUtils.updateBinding(q);device.queue.submit([]);assert.deepEqual(log,[],'nothing new')
})
test('of a wide array only the parts with something new go out',()=>{
  const {device,log}=card(),q=slots(device,{gone:null}),s=q.take(8192,{}),v=new Float32Array(2048);v[0]=v[64]=1;v[2047]=2;q.put(s,v);device.queue.submit([])
  assert.deepEqual(log,['write 512','write 256']);assert.deepEqual([read(s)[64],read(s)[2047]],[1,2])
})
test('a draw sets what is not set yet and nothing twice, also after a recording; a missing buffer is made first',()=>{
  const log=[],data=new WeakMap(),get=o=>{let d=data.get(o);if(!d)data.set(o,d={});return d},ctx={},pass=Object.fromEntries(['setPipeline','setBindGroup','setVertexBuffer','setIndexBuffer','drawIndexed','draw'].map(n=>[n,(...a)=>log.push([n,...a].join(' '))]))
  const none=()=>({attributes:{},bindingGroups:[],pipeline:null,index:null}),backend={get,draw(){log.push('three')},pipelineUtils:{_activePipelines:new WeakMap()}}
  draws({backend,_geometries:{updateForRender(o){log.push('made');for(const c of o.corners)get(c).buffer??='new'}}})
  get(ctx).currentPass=pass;get(ctx).currentSets=none()
  const pipe={},g0={index:0,id:1},g1=[{index:1,id:2},{index:1,id:3}],at={},x={array:new Uint16Array(3)},info={update(){}};get(pipe).pipeline='P';get(g0).group='A';get(g1[0]).group='B';get(g1[1]).group='C';get(at).buffer='V';get(x).buffer='I'
  const o=(i,more={})=>({object:{},context:ctx,material:{},camera:{},geometry:{indirect:null},pipeline:pipe,corners:[at],getDrawParameters:()=>({vertexCount:3,instanceCount:1,firstVertex:0}),getVertexBuffers(){return this.corners},getBindings:()=>[g0,g1[i]],getIndex:()=>x,...more})
  backend.draw(o(0),info);assert.deepEqual(log,['setPipeline P','setBindGroup 0 A','setBindGroup 1 B','setVertexBuffer 0 V','setIndexBuffer I uint16','drawIndexed 3 1 0 0 0'])
  log.length=0;backend.draw(o(1),info);assert.deepEqual(log,['setBindGroup 1 C','drawIndexed 3 1 0 0 0'])
  log.length=0;get(ctx).currentSets=none();backend.draw(o(1),info);assert.equal(log[0],'setPipeline P');assert.equal(log.length,6)
  log.length=0;backend.draw(o(1,{corners:[{}],getIndex:()=>null}),info);assert.deepEqual(log,['made','setVertexBuffer 0 new','draw 3 1 0 0'])
  log.length=0;backend.draw(o(1,{getDrawParameters:()=>null}),info);assert.equal(log.length,0)
  backend.draw(o(1,{object:{isBatchedMesh:true}}),info);assert.deepEqual(log,['three']);backend.draw(o(1),info);assert.equal(log[1],'setPipeline P','three.js set its own meanwhile')
})
test("a pass over the whole picture is looked for once, then drawn with its own picture's numbers while nothing about it is another",()=>{
  const data=new WeakMap(),of=o=>{let d=data.get(o);if(!d)data.set(o,d={});return d},log=[]
  const V=(...v)=>({v,clone(){return V(...this.v)},copy(q){this.v=[...q.v];return this},equals(q){return this.v.join()===q.v.join()}})
  const picture=n=>{const texture={version:1},to={texture,textures:[texture],width:n,height:n,samples:0,viewport:V(0,0,n,n)};of(texture).initialized=true;of(texture).version=1;Object.assign(of(to),{width:n,height:n,textures:to.textures,sampleCount:1});return to}
  const ctx={viewportValue:V()},pipe={},mesh={visible:true,material:{version:0}},scene={onePass:true,children:[mesh]},lens={}
  const o={object:mesh,camera:lens,scene,context:ctx,pipeline:pipe,getNodeBuilderState:()=>({})};of(pipe).pipeline='made'
  let to=null
  const renderer={autoClear:false,info:{calls:0,render:{calls:0,frameCalls:0}},_canvasTarget:{_width:9,_height:9,_pixelRatio:1,_scissorTest:false},_textures:{get:of},_bindings:{updateForRender(){log.push('sent')}},
    _nodes:{nodeFrame:{renderId:0},updateForRender(){}},getRenderTarget:()=>to,
    backend:{get:of,beginRender:c=>log.push('begin '+c.width),draw(q){log.push('draw '+q.context.renderTarget.width)},finishRender(){log.push('end')}},
    render(s){log.push('search');Object.assign(ctx,{textures:to.textures,width:to.width,height:to.height,renderTarget:to,sampleCount:1,scissor:false,clearColor:false,viewport:true});ctx.viewportValue.v=[...to.viewport.v];o.material=mesh.material;this.backend.draw(o)}}
  let fits=true;const stats=passes(renderer,()=>fits),go=t=>{to=t;log.length=0;renderer.render(scene,lens);return log.join()}
  const a=picture(8),b=picture(4)
  assert.equal(go(a),'search,draw 8');assert.equal(go(b),'search,draw 4')
  assert.equal(go(a),'begin 8,sent,draw 8,end');assert.deepEqual(ctx.viewportValue.v,[0,0,8,8]);assert.equal(go(b),'begin 4,sent,draw 4,end');assert.equal(renderer._nodes.nodeFrame.renderId,0)
  b.texture.version=2;assert.match(go(b),/search/,'its picture is to be made anew');of(b.texture).version=2;assert.match(go(b),/begin/)
  mesh.material.version=1;assert.match(go(a),/search/);assert.match(go(a),/begin/)
  fits=false;assert.match(go(a),/search/,'it reads pictures of another kind');fits=true
  delete of(pipe).pipeline;assert.match(go(a),/search/);of(pipe).pipeline='made'
  renderer.autoClear=true;assert.match(go(a),/search/);renderer.autoClear=false;go(a);assert.match(go(a),/begin/)
  assert.ok(stats.quick>=6)
})
