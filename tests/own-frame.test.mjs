// The picture-making part against a stand-in for the card: which passes, what is drawn in them and in which order.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/kit/three.js'
import {MeshPhongMaterial} from '../public/vendor/three.core.min.js' // what the game has no use for, but the renderer can draw
import {makeRenderer} from '../public/own/frame.js'

const RING={buffer:'ring'},KEPT={buffer:'kept'}
function stage({slow=false,log=[]}={}){
  const waits=[],patience={on:false}
  const pass=d=>({setPipeline:p=>log.push(['pipeline',p.label]),setBindGroup:(i,g,o)=>log.push(['group',i,g.id,o?[...o]:null]),setVertexBuffer(){},setIndexBuffer(){},setViewport(){},draw:(...a)=>log.push(['draw',...a]),drawIndexed:(...a)=>log.push(['indexed',...a]),end:()=>log.push(['end',d.label])})
  const device={limits:{maxVertexBuffers:8},createBindGroupLayout:d=>d,createPipelineLayout:d=>d,createShaderModule:d=>d,createRenderPipeline:d=>d,
    createRenderPipelineAsync:d=>slow?new Promise(r=>waits.push(()=>r(d))):Promise.resolve(d),
    createCommandEncoder:()=>({beginRenderPass:d=>{log.push(['pass',d.label,d.colorAttachments[0]?.loadOp,d.depthStencilAttachment?.depthLoadOp]);return pass(d)},finish:()=>'list'}),queue:{submit:l=>log.push(['submit',l.length])}}
  let at=0,ids=0,kept=0,touched=0;const groups=new Map(),slots={} // (slots: as in own/store.js the same objects serve every picture)
  const store={info:{},ring(n){let b=slots[at];if(b?.view.length!==n)b=slots[at]={buffer:RING,at,view:new Float32Array(n)};at+=Math.ceil(n*4/256)*256;return b},lease(n){const b={buffer:KEPT,at:kept,view:new Float32Array(n)};kept+=Math.ceil(n*4/256)*256;return b},touch(){touched++},free(){},flush(){},end(){at=0},buffer:a=>a,texture:t=>({id:t?.id??0}),sampler:k=>k,
    group(l,e){const k=JSON.stringify([l.label,e.map(q=>q.resource)]);let g=groups.get(k);if(!g)groups.set(k,g={id:++ids});return g},
    target:r=>({colour:['view'],resolve:[],depth:'deep',formats:{colour:['rgba16float'],depth:'depth24plus'},samples:4,width:4,height:4})}
  const tint={value:1},programs=new Map(),asks={n:0}
  const programOf=(m,o,s,p)=>{asks.n++;const key=m.type+p.kind+(o.isSkinnedMesh?'bones':'');let q=programs.get(key);if(!q)programs.set(key,q={key,vertex:'v',fragment:'f',attributes:[{name:'position',each:false,parts:[{format:'float32x3',location:0,offset:0}]}],commons:[{name:'tint',wrapper:tint,type:'float',at:0}],textures:[],own:{size:28,fields:[]},bones:o.isSkinnedMesh?32:0});return q}
  const canvas={width:4,height:4},later=[]
  const r=makeRenderer({canvas,context:null,device,store,text:{programOf,enter(){},write(d){const n=d[0]!==tint.value;d[0]=tint.value;return n?[0,1]:null}},later:f=>later.push(f),patience,say:{error:e=>log.push(['error',e])}})
  return {r,sent:()=>touched,patience,log,waits,later,tint,asks,done(){later.splice(0).forEach(f=>f())}}
}
const box=(z,m=new T.MeshBasicMaterial())=>{const o=new T.Mesh(new T.BoxGeometry(),m);o.position.z=z;return o}
const settle=()=>new Promise(r=>setTimeout(r))

test('one picture: a pass, near things first, see-through ones last, one submit',async()=>{
  const {r,log,done}=stage(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100)
  const far=box(-20),near=box(-5),glass=box(-3,new T.MeshLambertMaterial({transparent:true}));far.geometry.setDrawRange(0,30);near.geometry.setDrawRange(0,33);glass.geometry.setDrawRange(0,3);scene.add(far,glass,near)
  r.render(scene,camera);done();await settle();log.length=0
  r.render(scene,camera);assert.deepEqual(log.filter(l=>l[0]==='indexed').map(l=>l[1]),[33,30,3])
  assert.deepEqual(log[0],['pass','colour','clear','clear']);assert.equal(log.filter(l=>l[0]==='pipeline').length,2)
  done();assert.deepEqual(log.at(-1),['submit',1]);assert.equal(r.info.render.triangles,(33+30+3)/3+0)
})
test('a thing whose pipeline is not there yet is left out, and drawn once it is',async()=>{
  const {r,log,waits,done}=stage({slow:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);scene.add(box(-5))
  r.render(scene,camera);assert.equal(log.filter(l=>l[0]==='indexed').length,0);assert.ok(r.busy)
  waits.forEach(f=>f());await settle();done();assert.ok(!r.busy);r.render(scene,camera);assert.equal(log.filter(l=>l[0]==='indexed').length,1)
})
test('a thing whose program changes is drawn as it was until the new one is there',async()=>{
  const {r,log,waits,done}=stage({slow:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100),o=box(-5);scene.add(o)
  const drawn=()=>{log.length=0;r.render(scene,camera);done();return log.filter(l=>l[0]==='indexed').length},there=async()=>{waits.splice(0).forEach(f=>f());await settle()}
  drawn();await there();assert.equal(drawn(),1)
  // Other looks: see-through now.
  o.material.transparent=true;assert.equal(drawn(),1);assert.equal(r.stats.stood,1);assert.equal(waits.length,1);assert.equal(drawn(),1)
  await there();assert.equal(drawn(),1);assert.equal(r.stats.stood,2);assert.equal(r.stats.gone??0,0)
  // In another shape the old numbers would not fit: it waits.
  o.geometry=new T.BoxGeometry(2,2,2);o.material.transparent=false;drawn();await there();assert.equal(drawn(),1)
})
test('B2184: figures keep their own bones when they are drawn in another order than in the picture before',async()=>{
  const {r,log,done}=stage(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100)
  const figure=z=>{const g=new T.BoxGeometry(),n=g.attributes.position.count;g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(4*n),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(new Float32Array(4*n),4))
    const o=new T.SkinnedMesh(g,new T.MeshBasicMaterial());o.bind(new T.Skeleton([new T.Bone()]),new T.Matrix4());o.position.z=z;o.frustumCulled=false;scene.add(o);return o}
  const a=figure(-5),b=figure(-9),places=()=>{log.length=0;r.render(scene,camera);done();return log.filter(l=>l[0]==='group'&&l[1]===3).map(l=>l[3][0])}
  places();await settle();assert.equal(new Set(places()).size,2)
  a.position.z=-9;b.position.z=-5;assert.equal(new Set(places()).size,2)
})
test('compileAsync answers when all are there',async()=>{
  const {r,waits}=stage({slow:true}),scene=new T.Scene();scene.add(box(-5));let there=false
  const p=r.compileAsync(scene,new T.PerspectiveCamera()).then(()=>{there=true});await settle();assert.ok(!there);waits.forEach(f=>f());await p;assert.ok(there)
})
test('a shared value that changes between two passes of a picture gets a place of its own',async()=>{
  const {r,log,tint,done}=stage(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);scene.add(box(-5))
  r.render(scene,camera);done();await settle();log.length=0
  r.render(scene,camera);r.render(scene,camera);tint.value=2;r.render(scene,camera)
  const at=log.filter(l=>l[0]==='group'&&l[1]===0).map(l=>l[3][1]);assert.equal(at[0],at[1]);assert.notEqual(at[1],at[2])
})
test('nothing is asked for twice while it stays as it is; a new version is',async()=>{
  const {r,asks,done}=stage(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100),o=box(-5);scene.add(o)
  r.render(scene,camera);done();await settle();const n=asks.n;r.render(scene,camera);assert.equal(asks.n,n);o.material.needsUpdate=true;r.render(scene,camera);assert.equal(asks.n,n+1)
})
test('a two-sided see-through thing: its far sides, then its near ones; out of the picture: nothing',async()=>{
  const {r,log,done}=stage(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);scene.add(box(-5,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,forceSinglePass:false})),box(50))
  r.render(scene,camera);done();await settle();log.length=0;r.render(scene,camera);assert.equal(log.filter(l=>l[0]==='indexed').length,2);assert.equal(log.filter(l=>l[0]==='pipeline').length,2)
})
test('what cannot be drawn is named once and the rest is drawn',async()=>{
  const {r,log,done}=stage(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);scene.add(box(-5,new T.MeshBasicMaterial({name:'odd',blending:T.MultiplyBlending})),box(-6))
  r.render(scene,camera);done();await settle();r.render(scene,camera);assert.equal(log.filter(l=>l[0]==='error').length,1);assert.match(log.find(l=>l[0]==='error')[1],/odd/);assert.equal(log.filter(l=>l[0]==='indexed').length,1)
})
test("our own renderer never reaches for three.js's",async()=>{
  const {readFileSync,readdirSync}=await import('node:fs'),at=new URL('../public/own/',import.meta.url)
  for(const f of readdirSync(at))assert.ok(!/three\.webgpu/.test(readFileSync(new URL(f,at),'utf8').replace(/^\s*\/\/.*$/gm,'')),f)
})
test('in play a thing met for the first time waits for its program without holding the picture, and keeps its old looks meanwhile',async()=>{
  const log=[],{r,waits,done,patience}=stage({slow:true,log}),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100),o=box(-5);scene.add(o)
  let told=0;r.city(scene,()=>told++,{});patience.on=true
  const drawn=()=>{log.length=0;r.render(scene,camera);done();return log.filter(l=>l[0]==='indexed').length}
  assert.equal(drawn(),0);waits.splice(0).forEach(f=>f());await settle();assert.equal(drawn(),1)
  o.material=new T.MeshLambertMaterial();assert.equal(drawn(),1);assert.equal(r.stats.stood,1);waits.splice(0).forEach(f=>f());await settle();assert.equal(drawn(),1);assert.equal(r.stats.stood,1)
  // A pass over the picture is not of the city: it is whole at once.
  const pass=new T.Scene();pass.add(box(-5,new MeshPhongMaterial()));log.length=0;r.render(pass,camera);assert.equal(log.filter(l=>l[0]==='indexed').length,1)
})
test('what casts a shadow writes its depth, whatever its own material says; a shadow is never put off for want of time',async()=>{
  const {r,log,patience,done}=stage(),made=[],make=r.backend.device.createRenderPipelineAsync;r.backend.device.createRenderPipelineAsync=d=>{made.push(d);return make(d)}
  const scene=new T.Scene(),stand=new T.Scene();stand.isShadowStage=true;let drawn=0,again=0
  r.city(scene,()=>again++,{});patience.on=true;r.firsts.room(1e3,1e3,0)
  for(let i=0;i<6;i++)stand.add(box(-5,new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false,name:'unseen '+i})))
  r.setRenderTarget(new T.RenderTarget(4,4));r.render(stand,new T.OrthographicCamera(-9,9,9,-9,.1,100));await settle();done();r.next()
  assert.ok(made.length>0);assert.ok(made.every(d=>d.depthStencil.depthWriteEnabled&&d.depthStencil.depthCompare==='less-equal'));assert.ok(again>0)
  log.length=0;r.render(stand,new T.OrthographicCamera(-9,9,9,-9,.1,100));drawn=log.filter(l=>l[0]==='indexed').length;assert.equal(drawn,6)
})
test('the numbers of what stands go to the card once; of what moves, in every picture',async()=>{
  const {r,done,sent,log}=stage(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100),a=box(-5),b=box(-9);scene.add(a,b)
  r.render(scene,camera);done();await settle()
  for(let i=0;i<3;i++){r.next();r.render(scene,camera);done()}
  const n=sent();r.next();r.render(scene,camera);done();assert.equal(sent(),n)
  b.position.x=.5;r.next();r.render(scene,camera);done();assert.equal(sent(),n+1)
  // Moved between two passes of one picture: what is drawn already keeps its place.
  r.next();r.render(scene,camera);b.position.x=.6;log.length=0;r.render(scene,camera);done();assert.equal(sent(),n+1)
  assert.equal(log.filter(l=>l[0]==='indexed').length,2)
})
test('what casts with less of itself than is drawn, or with more, does so in our maps too, and is whole again after',async()=>{
  const {r,log,done}=stage(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100),o=box(-5);scene.isShadowStage=true;scene.add(o)
  o.onBeforeShadow=()=>o.geometry.setDrawRange(0,6);o.onAfterShadow=()=>o.geometry.setDrawRange(0,Infinity)
  r.render(scene,camera);done();await settle();log.length=0;r.render(scene,camera)
  assert.deepEqual(log.filter(l=>l[0]==='indexed').map(l=>l[1]),[6]);assert.equal(o.geometry.drawRange.count,Infinity)
})
// 01.01.2027: the glow's own passes: behind the loading screen one was drawn with another's material, which read the very picture drawn into.
test('a pass over the picture waits for its own program: no other pass stands in for it, as a thing of the city has its old looks',async()=>{
  for(const [inCity,want] of [[false,0],[true,1]]){
    const {r,log,waits,done}=stage({slow:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100),o=box(-5);scene.add(o)
    r.city(inCity?scene:new T.Scene(),()=>{},{})
    r.render(scene,camera);await settle();waits.splice(0).forEach(f=>f());await settle();done();r.render(scene,camera);done();log.length=0
    o.material=new T.MeshLambertMaterial();r.render(scene,camera);assert.equal(log.filter(l=>l[0]==='indexed').length,want,'in the city: '+inCity)
  }
})
test('a triangle that is drawn with ten materials in every picture asks for none of their programs again',async()=>{
  const {r,asks,done}=stage(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100),o=box(-5),all=Array.from({length:10},()=>new T.MeshBasicMaterial());scene.add(o)
  const picture=()=>{for(const m of all){o.material=m;r.render(scene,camera)}done()}
  picture();await settle();picture();const n=asks.n;picture();picture();assert.equal(asks.n,n)
})
test('B2423: what stands in for a thing is asked for before the thing itself, in its own shape, and drawn till that is there',async()=>{
  const {r,log,waits,patience,done}=stage({slow:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100)
  const wall=new T.MeshStandardMaterial({name:'wall'}),plain=new T.MeshBasicMaterial({name:'plain'}),o=box(-5,wall);scene.add(o)
  r.city(scene,()=>{},{},{hasStandIn:m=>m===wall,standIn:m=>m===wall?plain:null})
  const drawn=()=>{log.length=0;r.render(scene,camera);done();return log.filter(l=>l[0]==='indexed').length}
  // Behind the loading screen already: two asked for, the small one first.
  assert.equal(drawn(),0);await settle();assert.equal(waits.length,2);waits[0]();await settle()
  patience.on=true;assert.equal(drawn(),1);assert.match(log.find(l=>l[0]==='pipeline')[1],/^plain/)
  waits[1]();await settle();assert.equal(drawn(),1);assert.match(log.find(l=>l[0]==='pipeline')[1],/^wall/);assert.equal(waits.length,2)
})
