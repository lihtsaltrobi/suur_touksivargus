// B2297: what the core chooses is what draw-list.js finds in the picture; what it writes for a pass comes to the card as what webgpu-lean.js would call for the
// same things in three.js's order; and the numbers of what is drawn lie and are sent as there. With a core built from this source: this computer's
// (node tuum/build.mjs here) or the browser's.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import * as T from '../public/vendor/three.module.min.js'
import {fromNative,fromWasm} from '../public/tuum.js'
import {before,behind} from '../public/straight-rules.js'
import {draws,slots} from '../public/webgpu-lean.js'
import {placeOf,learn} from '../public/webgpu-bundles.js'
import {orders,pages,names,given,play,drawn,matrixOf,suits,KIND,SOLID,CLEAR} from '../public/tuum-orders.js'
const at=p=>new URL('../'+p,import.meta.url),cores=[]
const here=at('tuum/target/tuum-here.node'),web=process.env.TUUM_WASM??at('public/tuum/tuum.wasm')
if(existsSync(here))cores.push(['machine code',fromNative(createRequire(import.meta.url)(fileURLToPath(here)))])
if(existsSync(web))cores.push(['WebAssembly',await fromWasm(readFileSync(web))])
const each=(name,f)=>{for(const [kind,core] of cores)test(kind+': '+name,{skip:!core?.calls.orders_choose&&'built before the orders (node tuum/build.mjs)'},()=>f(core))}
let seed=5;const chance=()=>(seed=seed*1103515245+12345>>>0)/2**32,whole=n=>chance()*n|0
const sortedNumbers=l=>[...l].sort((a,b)=>a-b)
const anywhere=(far=400)=>new T.Matrix4().compose(new T.Vector3((chance()-.5)*far,chance()*30,(chance()-.5)*far),new T.Quaternion().setFromEuler(new T.Euler(chance()*6,chance()*6,0)),new T.Vector3(1+chance(),1,1+chance()*2))
const eyeOf=()=>new T.Matrix4().makePerspective(-.1,.1,.1,-.1,.1,900).multiply(new T.Matrix4().makeRotationY(.7).setPosition(3,-2,8))
const inWorld=(c,e)=>[e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12],e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13],e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14]]
// The rows of a scene as tuum-scene.js has them. (WebAssembly's memory moves when it grows: its windows are opened anew.)
function rows(core,n){
  const at=core.calls.scene_new(n),flags=()=>core.row(Uint8Array,core.calls.scene_at(at,3),n);let W=[];flags().fill(128)
  return {at,gone:i=>{flags()[i]=0},set(i,m){if(!W.length)W=core.row(Float64Array,core.calls.scene_at(at,2),n*16);W.set(m.elements,i*16)},drop:()=>core.calls.scene_drop(at)}
}
// A pass that writes down what it is told, the arguments nobody gave filled in.
const tape=()=>{const log=[],say=(...a)=>{log.push(a.map(x=>x?.name??x).join(' '))};return {log,
  setPipeline:p=>say('pipeline',p),setBindGroup:(i,g,o,a=0,n=o?.length??0)=>say('group',i,g,...(o?[...o.slice(a,a+n)]:[])),setVertexBuffer:(s,b,o=0,z='all')=>say('corners',s,b,o,z),
  setIndexBuffer:(b,f,o=0,z='all')=>say('index',b,f,o,z),draw:(n,k=1,a=0,b=0)=>say('draw',n,k,a,b),drawIndexed:(n,k=1,a=0,v=0,b=0)=>say('indexed',n,k,a,v,b)}}

each('chosen is what draw-list.js finds in the picture, of what stands and what moves',core=>{
  const N=900,scene=rows(core,N),store=orders(core,given),frustum=new T.Frustum().setFromProjectionMatrix(eyeOf()),planes=frustum.planes.flatMap(p=>[p.normal.x,p.normal.y,p.normal.z,p.constant]),all=[]
  const make=i=>{
    const m=anywhere(),c=new T.Vector3(chance()*3,chance(),chance()),radius=i%50===0?Infinity:Math.fround(chance()*9),moves=i%3===0,passes=1+whole(7),e=m.elements,p=inWorld(c,e)
    // draw-list.js ballAt().
    const r=radius*Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]))
    scene.set(i,m)
    // (What stands is told in the world, its radius rounded up to 32 bits: so here to the same.)
    const q={i,p,r:moves?r:Math.fround(r)<r?r*(1+1e-7):r,edge:r,moves,passes};return [q,{pipeline:{$:1},count:3,row:moves?i:-1,middle:moves?c.toArray():p,radius:moves?radius:r,passes}]
  }
  const right=(mask,room,least)=>{
    const n=store.choose(scene.at,planes,{mask,room,least}),got=new Set(store.chosen);assert.equal(got.size,n);assert.equal(store.skip.length,n);assert.ok(store.skip.every(b=>b===0));let seen=0
    for(const {p,edge,passes,number} of all){
      let out=!(passes&mask)||edge<least,close=Math.abs(edge-least)<1e-5
      for(let k=0;k<24;k+=4){const d=planes[k]*p[0]+planes[k+1]*p[1]+planes[k+2]*p[2]+planes[k+3];if(d<-(edge+room))out=true;if(Math.abs(d+edge+room)<1e-5)close=true}
      if(!close)assert.equal(got.has(number),!out);if(!out)seen++
    }
    return seen
  }
  for(let i=0;i<N;i++){const [q,r]=make(i);all.push(q);q.number=store.add(r)}
  assert.ok(right(1,0,0)>60);right(2,5,0);right(4,0,4);right(7,0,0);assert.equal(right(8,0,0),0)
  // Moved, changed into one that stands or moves, taken away and added.
  for(let t=0;t<20;t++){
    for(let k=0;k<30;k++){const i=whole(all.length),n=all[i].number,[q,r]=make(all[i].i);q.number=n;all[i]=q;assert.ok(store.change(n,r))}
    for(let k=0;k<20;k++){const i=whole(all.length),[gone]=all.splice(i,1);assert.ok(store.take(gone.number));const [q,r]=make(gone.i);q.number=store.add(r);if(k%2)all.push(q);else store.take(q.number)}
    right(1,t%3,0)
  }
  // A row given back: its thing is not in the scene any more.
  const gone=all.find(q=>q.moves&&q.edge===Infinity&&q.passes&1);if(gone){scene.gone(gone.i);store.choose(scene.at,planes);assert.ok(!store.chosen.includes(gone.number))}
  // The host strikes some out; the rest are sorted.
  const n=store.choose(scene.at,planes),chosen=[...store.chosen],skip=store.skip;for(let i=0;i<n;i+=3)skip[i]=1
  assert.equal(store.sort(null,{scene:scene.at,eye:eyeOf().elements}),n-Math.ceil(n/3));assert.deepEqual(sortedNumbers(store.order),sortedNumbers(chosen.filter((_,i)=>i%3)))
  store.drop();scene.drop()
})
each('a pass of 300 things of all kinds is the pass three.js would have drawn',core=>{
  const data=new WeakMap(),get=o=>{let d=data.get(o);if(!d)data.set(o,d={});return d},ctx={},info={frame:0,update(){}}
  const backend={get,draw(){assert.fail('the old way')},pipelineUtils:{_activePipelines:new WeakMap()}};draws({backend,info,_geometries:{updateForRender(){}}})
  let ids=0;const named=(kind,more)=>{const x={id:++ids,...more};get(x)[kind]={name:kind+ids};return x}
  const pipes=Array.from({length:9},()=>named('pipeline')),shared=named('group',{index:0}),shapes=Array.from({length:20},(_,k)=>({corners:Array.from({length:1+k%4},()=>named('buffer')),index:k%3?named('buffer',{array:k%2?new Uint16Array(3):new Uint32Array(3)}):null}))
  const v=eyeOf().elements
  // Every other one moves: it has a row in the core's scene; the rest stand.
  const N=300,scene=rows(core,N),name=names(),store=orders(core,name),items=[]
  for(let i=0;i<N;i++){
    const twin=i%25===7?items[i-1]:null,m=twin?.m??anywhere(),c=twin?.c??new T.Vector3(chance(),chance()*3,chance()),shape=shapes[whole(20)],material={id:whole(12)},own=named('group',{index:1}),third=chance()<.4?named('group',{index:2}):null
    const e=m.elements,p=inWorld(c,e),z=v[2]*p[0]+v[6]*p[1]+v[10]*p[2]+v[14] // (draw-list.js hand(), three.js _projectObject)
    const n=[0,1,1,1,5][whole(5)],from=whole(3)*3,groups=third?[shared,own,third]:[shared,own],moves=i%2===0
    const o={object:{},context:ctx,material,camera:{},geometry:{},pipeline:pipes[whole(9)],getDrawParameters:()=>n?{vertexCount:36,instanceCount:n,firstVertex:from}:null,getVertexBuffers:()=>shape.corners,getBindings:()=>groups,getIndex:()=>shape.index}
    scene.set(i,m);items.push({o,m,c,z,id:i,clear:chance()<.3,material,groupOrder:whole(2),renderOrder:whole(3)*.5-.5,moves,middle:moves?c.toArray():p,n})
  }
  const old=list=>{const t=tape();get(ctx).currentPass=t;get(ctx).currentSets={attributes:{},bindingGroups:[],pipeline:null,index:null};for(const i of list)backend.draw(i.o,info);return t.log}
  old(items) // (each drawn once the old way)
  for(const i of items)i.number=store.add({...(i.o.one?drawn(i.o.one):{pipeline:get(pipes[0]).pipeline,count:0}),clear:i.clear,material:i.material.id,id:i.id,groupOrder:i.groupOrder,renderOrder:i.renderOrder,row:i.moves?i.id:-1,middle:i.middle})
  const list=items.map(i=>i.number);for(let i=N;i--;){const k=whole(i+1);[list[i],list[k]]=[list[k],list[i]]}
  const solid=items.filter(i=>!i.clear&&i.n).sort(before),clear=items.filter(i=>i.clear&&i.n).sort(behind)
  const told=(how,from,n,of=list)=>{store.sort(of,{scene:scene.at,eye:v,how});const t=tape(),w=store.write(3,from,n);play(t,w,w.length,name.things);return t.log}
  assert.ok(solid.length>100&&clear.length>50)
  assert.deepEqual(told(0),old([...solid,...clear]));assert.deepEqual([...store.order],[...solid,...clear].map(i=>i.number))
  assert.deepEqual(told(SOLID),old(solid));assert.deepEqual(told(CLEAR|KIND),old(clear))
  assert.deepEqual(told(0,40,30),old([...solid,...clear].slice(40,70)))
  // And as they are chosen: all of them are in the picture, no radius was told.
  assert.equal(store.choose(scene.at,Array(24).fill(0)),N);assert.deepEqual(told(0,0,undefined,null),old([...solid,...clear]))
  // By kind: the same things, their orders kept, less for the card to set.
  const kinds=told(KIND|SOLID);assert.ok(kinds.length<old(solid).length);const byKind=[...store.order],of=new Map(items.map(i=>[i.number,i]))
  assert.deepEqual(sortedNumbers(byKind),sortedNumbers(solid.map(i=>i.number)))
  for(let k=1;k<byKind.length;k++){const a=of.get(byKind[k-1]),b=of.get(byKind[k]);assert.ok((a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder)<=0)}
  // One with other instances, one that is another thing now, one taken away: what they held is let go.
  const [a,b,c]=solid,held=name.size;store.draws(a.number,36,9,3);assert.ok(told(0).some(l=>l==='indexed 36 9 3 0 0'||l==='draw 36 9 3 0'))
  get(b.o.getBindings()[1]).group={name:'other'};old([b]);assert.ok(store.change(b.number,{...drawn(b.o.one),id:b.id,middle:b.middle}));assert.equal(name.size,held);assert.ok(told(0).some(l=>l==='group 1 other'))
  assert.ok(store.take(c.number)&&!store.take(c.number));assert.ok(name.size<held);assert.equal(store.sort(list,{scene:scene.at,eye:v}),solid.length+clear.length-1)
  for(const i of items)store.take(i.number);assert.equal(name.size,0);assert.equal(store.sort(list),0);assert.equal(store.write().length,0);assert.equal(store.sort([]),0);assert.equal(store.order.length,0)
  assert.equal(store.choose(0,Array(24).fill(0)),0);assert.equal(store.chosen.length+store.skip.length+store.sort(),0)
  store.drop();scene.drop()
})
each('offsets, pieces of buffers and a base vertex come through; what does not fit is refused; the app has its own numbers',core=>{
  const store=orders(core),B=n=>({name:n}),n=store.add({pipeline:B('P'),groups:[,{group:B('G'),offsets:[256,4294967040]}],corners:[,{buffer:B('V'),offset:16,size:64}],index:{buffer:B('X'),wide:true,offset:4,size:12},count:3,instances:2,first:1,base:-7,firstInstance:4})
  store.sort([n]);const t=tape(),w=store.write();play(t,w,w.length,store.name.things)
  assert.deepEqual(t.log,['pipeline P','group 1 G 256 4294967040','corners 1 V 16 64','index X uint32 4 12','indexed 3 2 1 -7 4'])
  assert.equal(store.add({pipeline:null}),-1);assert.equal(store.add({pipeline:{},groups:Array(5).fill({}),count:3}),-1);assert.equal(store.add({pipeline:{},corners:Array(9).fill({}),count:3}),-1);assert.equal(store.name.size,4)
  assert.throws(()=>play(tape(),[99],1,[]))
  // The far side of a two-sided thing before the near one, whichever came first.
  const near=store.add({pipeline:B('near'),count:3,clear:true,id:8,part:1}),far=store.add({pipeline:B('far'),count:3,clear:true,id:8,part:0});store.sort([near,far]);assert.deepEqual([...store.order],[far,near])
  store.drop();assert.equal(store.name.size,0)
  // The words as gpu.mjs writes them, by the numbers its objects have.
  const app=orders(core,given),id=$=>({$});app.sort([app.add({pipeline:id(11),groups:[id(12)],corners:[id(13)],index:{buffer:id(14)},count:6})])
  assert.deepEqual([...app.write(77)].map(x=>x|0),[1,77,11,2,77,0,12,4,77,0,13,0,-1,5,77,14,0,0,-1,7,77,6,1,0,0,0]);app.drop()
})
function card(){
  const log=[],device={limits:{minUniformBufferOffsetAlignment:256},createBuffer:d=>({label:d.label,bytes:new Uint8Array(d.size)}),queue:{submit(){},writeBuffer(b,to,data,from,n){log.push([b.label,to,n].join(' '));b.bytes.set(new Uint8Array(data,from,n),to)}}}
  return {device,log}
}
each('the places of what is drawn: the same ones, sent in the same pieces, as in webgpu-lean.js',core=>{
  const a=card(),b=card(),end=[],gone=()=>class{constructor(f){end.push(f)}register(){}}
  const one=slots(a.device,{gone:gone()}),two=pages(core,b.device,{gone:gone()}),all=[]
  for(let t=0;t<120;t++){
    for(let k=whole(12);k--;){const size=[64,80,208,1000,8192,60000][whole(6)],kind=whole(3),s=one.take(size,{},kind),q=two.take(size,{},kind);assert.deepEqual([q.at,q.size,q.gpu.label],[s.at,s.size,s.gpu.label]);all.push([s,q])}
    for(let k=whole(30);k--&&all.length;){const [s,q]=all[whole(all.length)],v=new Float32Array(whole(s.size/4+8));for(let i=whole(9);i<v.length;i+=1+whole(200))v[i]=whole(3);assert.equal(two.put(q,v),one.put(s,v))}
    if(all.length&&chance()<.3){const [s,q]=all[whole(all.length)];one.touch(s);two.touch(q)}
    if(all.length&&chance()<.5){const [s,q]=all.splice(whole(all.length),1)[0];end[0](s);end[1](q)}
    a.device.queue.submit([]);b.device.queue.submit([]);assert.deepEqual(b.log,a.log)
  }
  assert.ok(a.log.length>200);assert.deepEqual({...two.stats},{...one.stats});assert.equal(two.take(1<<19,{}),null)
  for(const [s,q] of all)assert.deepEqual(q.gpu.bytes.subarray(q.at,q.at+q.size),s.gpu.bytes.subarray(s.at,s.at+s.size))
})
each("a thing's matrix and that of its normals are the numbers three.js puts there, bit for bit",core=>{
  const {device,log}=card(),store=orders(core,given),room=pages(core,device,{gone:null}),N=80,scene=rows(core,N),list=[],all=[]
  for(let i=0;i<N;i++){
    const o=new T.Object3D(),turn=i%3===0?-1:i%2?0:20,matrix=turn?0:12;o.scale.set(1+chance(),i%7?1:-2,.1+chance());if(i===9)o.scale.y=0
    // The block as three.js lays it: a number of the material's beside them.
    const values=new Float32Array(36);values[33]=i+1;const slot=room.take(144,{});room.put(slot,values)
    all.push({o,slot,turn,matrix,i});list.push(store.add({pipeline:{$:1},count:3,row:i,slot,matrix,turn}))
  }
  const plainZero=x=>x+0 // (-0 and 0 are the same to the card and to webgpu-lean.js)
  const right=()=>{for(const {o,slot,turn,matrix,i} of all){
    const want=new Float32Array(36);want[33]=i+1;want.set(o.matrixWorld.elements,matrix);if(turn>=0){const m=new T.Matrix3().getNormalMatrix(o.matrixWorld).elements;for(let k=0;k<9;k++)want[turn+k+(k/3|0)]=m[k]}
    assert.deepEqual(new Float32Array(slot.gpu.bytes.buffer,slot.at,36).map(plainZero),want.map(plainZero),'thing '+i)}}
  const move=l=>{for(const {o,i} of l){o.position.set(chance()*9e3,chance(),chance()*9e3);o.rotation.set(chance()*6,chance()*6,chance());o.updateMatrixWorld();scene.set(i,o.matrixWorld)}}
  move(all);assert.equal(store.place(list,scene.at,room),N);device.queue.submit([]);right();assert.equal(log.at(-1),'places 0 0 '+N*256)
  log.length=0;assert.equal(store.place(list,scene.at,room),0);device.queue.submit([]);assert.equal(log.length,0)
  move(all.slice(3,5));assert.equal(store.place(list,scene.at,room),2);device.queue.submit([]);assert.deepEqual(log,['places 0 768 512']);right()
  // What moved while it was not in the picture is sent when it comes back; without a list, what was sorted.
  move(all.slice(50,60));store.sort(list.slice(0,50));assert.equal(store.place(null,scene.at,room),0);store.sort(list);assert.equal(store.place(null,scene.at,room),10);device.queue.submit([]);right()
  store.drop();scene.drop()
})
test('which things can be a record, and where their matrices lie by what webgpu-bundles.js has learned',()=>{
  const plain=T.Object3D.prototype,o=(object={},more={})=>({object:Object.assign(new T.Mesh(),object),geometry:{},material:{},context:{},camera:{},...more}),hook=()=>{};assert.ok(suits(o(),plain))
  for(const q of [o({isBatchedMesh:true}),o({onBeforeRender:hook}),o({onAfterRender:hook}),o({},{geometry:{indirect:{}}}),o({},{camera:{isArrayCamera:true}}),o({},{context:{stencil:true},material:{stencilWrite:true}})])assert.ok(!suits(q,plain))
  assert.ok(suits(o({onBeforeRender:Object.assign(()=>{},{place:true})}),plain))
  const make=(turns,object=new T.Mesh())=>{
    object.position.set(1,2,3);object.rotation.y=.4;object.updateMatrixWorld();const e=object.matrixWorld.elements,values=Array(32).fill(0);for(let i=0;i<16;i++)values[12+i]=e[i]
    const m=new T.Matrix3().getNormalMatrix(object.matrixWorld).elements;for(let i=0;i<9;i++)values[i+(i/3|0)]=m[i]
    const block={isUniformsGroup:true,values,buffer:new Float32Array(values),uniforms:[...Array.from({length:turns},()=>({isMatrix3Uniform:true,offset:0})),{isMatrix4Uniform:true,offset:12}]}
    const q=placeOf({object,getNodeBuilderState:()=>({}),getBindings:()=>[{name:'object',bindings:[block]}]});assert.equal(matrixOf(q),null,'not known yet');for(let i=0;i<9;i++)learn(q,e);return matrixOf(q)
  }
  assert.deepEqual(make(1),{matrix:12,turn:0});assert.deepEqual(make(0),{matrix:12,turn:-1});assert.equal(make(2),null);assert.equal(matrixOf(null),null)
  assert.equal(drawn({made:{},groups:[],bound:[],buffers:[undefined],index:null}),null)
})
