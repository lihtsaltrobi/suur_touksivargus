// B1674: under WebGPU no frame waits for a render pipeline (public/gpu-patient.js), on a backend of the test's own.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {patience} from '../public/patient-rules.js'

const src=readFileSync(new URL('../public/gpu-patient.js',import.meta.url),'utf8')
// The module with the stand-ins of the test: the real ones need the game's page.
const load=async(kinds=new Map())=>{
  globalThis.__standins={asked:[],standIn(m,frame){globalThis.__standins.asked.push(frame);return kinds.get(m)??null},hasStandIn:m=>kinds.has(m)}
  const text=src.replace("import {patience} from './patient-rules.js'",`import {patience} from '${new URL('../public/patient-rules.js',import.meta.url)}'`).replace("import {standIn,hasStandIn} from './stand-in.js'",'const {standIn,hasStandIn}=globalThis.__standins')
  return (await import('data:text/javascript,'+encodeURIComponent(text+'\n//'+Math.random())))
}
load.whole=load
const scene={},view={},sun={isOrthographicCamera:true}
async function stage(kinds){
  const data=new Map(),drawn=[],pending=[],stats={programs:0,held:0,stood:0};let shadows=0
  const backend={
    get(k){if(!data.has(k))data.set(k,{});return data.get(k)},
    createRenderPipeline(o,promises){const q=this.get(o.pipeline);if(!promises){q.pipeline='now';return}promises.push(new Promise(r=>pending.push(ok=>{if(ok)q.pipeline='later';r()})))},
    draw(o){drawn.push([o.object,o.material])},
  }
  const renderer={backend,info:{frame:7,render:{calls:0}},_renderObjectDirect(object,material,scene,camera){show({object,material,scene,camera,pipeline:{}})}}
  const show=o=>{if(!data.has(o.pipeline))backend.createRenderPipeline(o,null);backend.draw(o,{})}
  const module=await load(kinds);module.gpuPatient(renderer,scene,()=>shadows++,stats)
  return {renderer,ask:module.ask,show,drawn,stats,done:async(ok=true)=>{pending.splice(0).forEach(f=>f(ok));await new Promise(r=>setTimeout(r))},shadows:()=>shadows}
}
const thing=(o={})=>({object:{},material:{},scene,camera:view,pipeline:{},...o})

test('a new thing is left out until its pipeline is there, then drawn',async()=>{
  const s=await stage(),o=thing()
  s.show(o);assert.equal(s.drawn.length,0);assert.equal(s.stats.held,1)
  await s.done();s.show(o);assert.equal(s.drawn.length,1);assert.equal(s.stats.waiting,0)
})
test('what was in the picture and got another program is not taken out of it',async()=>{
  const s=await stage(),o=thing()
  s.show(o);await s.done();s.show(o)
  s.show({...o,pipeline:{}});assert.equal(s.drawn.length,2)
})
const own=()=>({at:[],addEventListener(k,f){this.at.push(f)},dispose(){for(const f of this.at)f({target:this})}})
test('what changes its material keeps the one it had until the new pipeline is there',async()=>{
  const s=await stage(),plain=own(),faded=own(),o=thing({material:plain})
  s.show(o);await s.done();s.show(o)
  const other={...o,material:faded,pipeline:{}}
  s.show(other);assert.deepEqual(s.drawn.map(q=>q[1]),[plain,plain]);assert.equal(s.stats.waiting,1)
  await s.done();s.show(other);assert.equal(s.drawn[2][1],faded)
  // One that was thrown away cannot be drawn with: the new one is made at once.
  faded.dispose();s.show({...o,material:own(),pipeline:{}});assert.equal(s.drawn.length,4);assert.equal(s.stats.waiting,0)
})
test('the shadow of a walker waits for another pipeline too, that of a house does not',async()=>{
  const s=await stage()
  for(const [object,n] of [[{isSkinnedMesh:true},1],[{},2]]){
    const o=thing({object,camera:sun}),from=s.drawn.length
    s.show(o);await s.done();s.show(o);s.show({...o,pipeline:{}});assert.equal(s.drawn.length-from,n);await s.done()
  }
})
test('a shadow waits by itself, and the kept maps are drawn anew when it is ready',async()=>{
  const s=await stage(),o=thing()
  s.show(o);await s.done();s.show(o);assert.equal(s.shadows(),0)
  const shade={...o,scene:{isShadowStage:true},camera:sun,pipeline:{}}
  s.show(shade);assert.equal(s.drawn.length,1);await s.done();assert.equal(s.shadows(),1);s.show(shade);assert.equal(s.drawn.length,2)
})
test('a road is drawn with its stand-in meanwhile, which itself never waits',async()=>{
  const road={},plain={},s=await stage(new Map([[road,plain]])),o=thing({material:road})
  s.show(o);assert.deepEqual(s.drawn,[[o.object,plain]]);assert.equal(s.stats.stood,1)
  // By this number it follows the light: without one the grass kept a day's brightness into the night.
  assert.deepEqual(globalThis.__standins.asked,[7])
  await s.done();s.show(o);assert.equal(s.drawn[1][1],road)
})
test('full-screen passes are made at once in play; behind the loading screen nothing is waited for, a road has no stand-in',async()=>{
  const road={},s=await stage(new Map([[road,{}]]));s.show(thing({scene:{}}));assert.equal(s.drawn.length,1)
  patience.on=false;try{s.show(thing({scene:{}}));s.show(thing({material:road}))}finally{patience.on=true}
  assert.equal(s.drawn.length,1);assert.equal(s.stats.waiting,2);assert.equal(s.stats.stood,0)
})
test('behind the loading screen the stand-in is made too, once a kind',async()=>{
  const road={},s=await stage(new Map([[road,{name:'plain'}]])),o=thing({material:road})
  patience.on=false
  try{s.show(o);await s.done();s.show(o);assert.equal(s.stats.stood,1);assert.equal(s.stats.waiting,1);s.show(thing({material:road,pipeline:o.pipeline}));assert.equal(s.stats.stood,1)}finally{patience.on=true}
})
test('ask() makes what is drawn by it without waiting, and tells when it is there',async()=>{
  const s=await stage();let there=false
  const m=await import('../public/patient-rules.js');assert.equal(m.patience.on,true)
  s.ask(()=>s.show(thing({scene:{}}))).then(()=>{there=true})
  assert.equal(patience.on,true);assert.equal(s.drawn.length,0);await s.done();assert.equal(there,true)
})
test('the first picture is drawn until it asks for hardly a new pipeline and has them',async()=>{
  await stage();const m={count:0,waiting:0},q=(await load.whole()).firstPicture(m,3)
  assert.equal(q.ready(),false);assert.equal(q.draws(),true)
  m.count=49;m.waiting=49;assert.equal(q.draws(),false);assert.equal(q.ready(),false)
  m.waiting=0;assert.equal(q.ready(),false);assert.equal(q.draws(),true)
  m.count=51;m.waiting=2;assert.equal(q.ready(),true) // two more walked in: they come during play
  q.add();assert.equal(q.ready(),false);assert.equal(q.draws(),true);assert.equal(q.ready(),true);assert.equal(q.draws(),false)
})
test('a pipeline that failed is not asked for again and does not stop the frame',async()=>{
  const s=await stage(),o=thing();s.show(o);await s.done(false);s.show(o);s.show(o);assert.equal(s.stats.programs,1)
})
test('the vendored three.js still has what this leans on',()=>{
  const three=readFileSync(new URL('../public/vendor/three.webgpu.min.js',import.meta.url),'utf8')
  assert.match(three,/createRenderPipeline\(e,t\)\{/);assert.match(three,/_renderObjectDirect\(e,t,r,s,i,n,a,o\)\{/);assert.match(three,/draw\(e,t\)\{const\{object:r,material:s,context:i,pipeline:n\}=e/);assert.match(three,/this\.info\.frame=this\.nodes\.nodeFrame\.frameId/)
})
test('a frame spends only so long on what it draws for the first time; the rest comes in the next ones',async()=>{
  const built=new Set(),drawn=[],data=new Map(),info={frame:1};let shadows=0
  const slow=(object,material,from,camera)=>{const t=performance.now();while(!built.has(material)&&performance.now()-t<5);built.add(material);drawn.push([object,material]);renderer.backend.draw({object,material,scene:from,camera,pipeline:'p'},info)}
  const renderer={info,backend:{get(k){if(!data.has(k))data.set(k,{pipeline:'now'});return data.get(k)},createRenderPipeline(){},draw(){}},_renderObjectDirect:slow,_handleObjectFunction:slow,
    _objects:{get:(object,material)=>({material})},_nodes:{get:()=>({}),nodeBuilderCache:built,getForRenderCacheKey:o=>o.material}}
  const stats={};(await load()).gpuPatient(renderer,scene,()=>shadows++,stats)
  const show=(o,camera=view,from=scene)=>renderer._handleObjectFunction(o.object,o.material,from,camera,null,null,null,undefined)
  const things=Array.from({length:6},()=>({object:{},material:own()}))
  for(const o of things)show(o)
  const first=drawn.length;assert.ok(first>=1&&first<6);assert.equal(stats.later,6-first)
  for(let i=0;i<6&&built.size<6;i++){info.frame++;for(const o of things)show(o)}
  assert.equal(built.size,6)
  // What was drawn before is never left out; with a new material it keeps the old one meanwhile.
  info.frame++;const more=Array.from({length:3},()=>({object:{},material:own()}));for(const o of more)show(o)
  const from=drawn.length,faded={object:things[0].object,material:own()};show(things[1]);show(faded)
  assert.deepEqual(drawn.slice(from).map(q=>q[1]),[things[1].material,things[0].material])
  // A shadow that was put off has the kept maps drawn again.
  show({object:{},material:own()},sun,{isShadowStage:true});assert.equal(shadows,0);await new Promise(r=>setTimeout(r,5));assert.equal(shadows,1)
})
test('the text of a program is made in parts; meanwhile the thing keeps what it had, and a road its stand-in',async()=>{
  const built=new Set(),drawn=[],data=new Map(),info={frame:1},parts=new Map()
  const direct=(object,material,from,camera)=>{assert.ok(built.has(material),'drawn before its text was there');drawn.push([object,material]);renderer.backend.draw({object,material,scene:from,camera,pipeline:'p'},info)}
  const renderer={info,backend:{get(k){if(!data.has(k))data.set(k,{pipeline:'now'});return data.get(k)},createRenderPipeline(){},draw(){}},_renderObjectDirect:direct,_handleObjectFunction:direct,
    _objects:{get:(object,material)=>({material})},_nodes:{get:()=>({}),nodeBuilderCache:built,getForRenderCacheKey:o=>o.material,
      advance({material:m},until){assert.ok(until>performance.now()-1);const n=(parts.get(m)||0)+1;parts.set(m,n);if(n<3)return false;built.add(m);return true}}}
  const stats={};(await load()).gpuPatient(renderer,scene,()=>{},stats)
  const show=o=>renderer._handleObjectFunction(o.object,o.material,scene,view,null,null,null,undefined)
  const one={object:{},material:own()}
  for(let i=0;i<3;i++){assert.equal(drawn.length,0);show(one);info.frame++}
  assert.deepEqual(drawn.map(q=>q[1]),[one.material])
  const faded={object:one.object,material:own()}
  for(let i=0;i<3;i++){show(faded);info.frame++}
  assert.deepEqual(drawn.slice(1).map(q=>q[1]),[one.material,one.material,faded.material])
})
test('what is made ready beforehand leaves no trace in what a thing was last drawn with, and never waits for the driver',async()=>{
  const s=await stage(),plain=own(),faded=own(),o=thing({material:plain}),{firsts}=s.renderer
  s.show(o);await s.done();s.show(o)
  const other={...o,material:faded,pipeline:{}}
  assert.equal(firsts.quietly(()=>s.show(other)),false);assert.equal(s.stats.waiting,1);assert.equal(s.renderer.quiet,false)
  await s.done();assert.equal(firsts.quietly(()=>s.show(other)),true)
  // Its next material still finds the one it was really seen in.
  const n=s.drawn.length;s.show({...o,material:own(),pipeline:{}});assert.deepEqual(s.drawn.slice(n).map(q=>q[1]),[plain])
  // A disposed one and all: beside the picture there is no reason to make it at once.
  const p=await stage(),q=thing();p.show(q);await p.done();p.show(q);assert.equal(p.renderer.firsts.quietly(()=>p.show({...q,pipeline:{}})),false);assert.equal(p.stats.waiting,1)
})
test('a new thing is not even looked at once the time of a picture is spent, but the ground is, and what was seen',async()=>{
  const road={},s=await stage(new Map([[road,{}]])),{firsts}=s.renderer,o=thing();s.show(o);await s.done();s.show(o)
  const skips=(q,camera=view)=>firsts.skips(q.object,q.scene,camera,q.material)
  assert.equal(skips(thing()),false);firsts.spend(50)
  assert.equal(skips(thing()),true);assert.equal(skips(o),false);assert.equal(skips(thing({material:road})),false)
  assert.equal(skips(thing(),sun),false);assert.equal(skips(thing({scene:{}})),false)
  patience.on=false;try{assert.equal(skips(thing()),false)}finally{patience.on=true}
  s.renderer.info.frame++;assert.equal(skips(thing()),false)
})
test('a small new thing comes in a picture that has no other new one, and a small part\'s shadow over the kept map too',async()=>{
  const s=await stage(),{renderer}=s,{firsts}=renderer,unit=(x=0,y=0,z=0)=>({elements:[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]})
  const {SMALL,SMALL_CAST,LONGEST,pixels}=await load(),eye={matrixWorld:unit(),projectionMatrix:unit()};eye.projectionMatrix.elements[5]=2
  renderer.domElement={height:1000};renderer.autoClear=true;renderer._nodes={get:()=>({nodeBuilderState:{}})};renderer._objects={get:()=>({})}
  const at=(px,q={})=>thing({object:{matrixWorld:unit(0,0,-100),geometry:{boundingSphere:{center:{x:0,y:0,z:0},radius:px/20}}},...q})
  assert.ok(Math.abs(pixels(at(6).object,at(6).object.geometry,eye,1000)-6)<1e-9)
  const skips=q=>firsts.skips(q.object,q.scene,q.camera,q.material),comes=o=>renderer._renderObjectDirect(o.object,o.material,o.scene,o.camera)
  const small=at(SMALL-1),large=at(SMALL+1);assert.equal(skips(small),false);comes(thing());assert.equal(firsts.news,1)
  assert.equal(skips(small),false,'no picture yet to be small in');firsts.eye=eye
  assert.equal(skips(small),true);assert.equal(skips(large),false)
  renderer.info.frame++;assert.equal(skips(small),false,'nothing else is new now');comes(small);assert.equal(skips(at(1)),true,'one of them a picture')
  comes(thing());assert.equal(skips(small),false,'three.js knows it already')
  const shade=at(SMALL_CAST-1,{scene:{isShadowStage:true},camera:sun});assert.equal(skips(shade),false,'the kept part is drawn whole')
  renderer.autoClear=false;assert.equal(skips(shade),true);assert.equal(skips(at(SMALL_CAST+1,{scene:shade.scene,camera:sun})),false)
  // Nor any mover's shadow once the picture's time for new things is spent; one of the kept part does come.
  const big=at(500,{scene:shade.scene,camera:sun});assert.equal(skips(big),false);firsts.spend(50);assert.equal(skips(big),true);renderer.autoClear=true;assert.equal(skips(big),false)
  const late=at(1);let n=0;for(;n<100;n++){renderer.info.frame++;comes(thing());if(!skips(late))break}
  assert.equal(n,LONGEST+1,'none waits for ever')
})
test('B1982: the corners of a large shape go to the card in parts while it is made ready, and one given up halfway is let go',async()=>{
  const {sendPart,PART}=await load(),sent=new Map(),known=new Set(),log=[]
  const renderer={_attributes:{has:a=>sent.has(a),update(a,type){if(!sent.has(a)){sent.set(a,type);log.push(a)}}},_geometries:{has:o=>known.has(o.geometry),initGeometry(o){known.add(o.geometry)},getIndex:o=>o.geometry.index}}
  const buffer=mb=>({array:{byteLength:mb*1e6}}),shape=(sizes,index=null)=>{const all=sizes.map(buffer),geometry={index};return {geometry,all,getAttributes:()=>all}}
  // As a tile's roads: three of 1.3 MB, three of 1, an index.
  const road=shape([1.3,1.3,1.3,1,1,1],buffer(.5));let pictures=0,most=0
  for(;;){const from=log.length,more=sendPart(renderer,road);most=Math.max(most,log.slice(from).reduce((n,a)=>n+a.array.byteLength,0));pictures++;assert.ok(known.has(road.geometry),'three.js will let go of it');if(!more)break;assert.ok(pictures<20)}
  assert.equal(log.length,6,'the last bit is left to three.js, with the drawing');assert.equal(most,1.3e6);assert.equal(pictures,7);assert.equal(sent.get(road.all[0]),1)
  assert.equal(sendPart(renderer,road),false,'nothing more');assert.equal(log.length,6);const ground=shape([.6],buffer(1.2));assert.equal(sendPart(renderer,ground),true);assert.equal(sendPart(renderer,ground),false);const lines=shape([.6],buffer(.7));assert.equal(sendPart(renderer,lines,5e5),true);assert.equal(sendPart(renderer,lines,5e5),false);assert.equal(sent.get(lines.geometry.index),2);assert.equal(log.length,10)
  // A usual shape is left to three.js; so is what is left of one that is nearly there. What several read of one buffer counts once.
  const small=shape([.3,.3]);assert.equal(sendPart(renderer,small),false);assert.equal(log.length,10);assert.equal(known.has(small.geometry),false)
  const data=buffer(.8),shared={geometry:{index:null},getAttributes:()=>[1,2,3].map(()=>({isInterleavedBufferAttribute:true,data}))};assert.equal(sendPart(renderer,shared),false);assert.equal(log.length,10)
  assert.ok(PART>=5e5&&PART<=2e6)
  // The names three.js has them by.
  const three=readFileSync(new URL('../public/vendor/three.webgpu.min.js',import.meta.url),'utf8')
  assert.match(three,/initGeometry\(e\)\{/);assert.match(three,/updateAttributes\(e\)\{/);assert.match(three,/ry=1,sy=2,iy=3,ny=4/);assert.match(three,/super\.has\(t\)&&!0===this\.get\(t\)\.initialized/)
})
test('B1982: a large shape is not drawn, nor known as drawn, before its last part; then it is, and in the picture itself it comes whole',async()=>{
  const s=await stage(),{renderer}=s,{firsts}=renderer,sent=new Set(),known=new Set(),geometry={index:null},all=[1,2,3].map(()=>({array:{byteLength:9e5}})),q={geometry,getAttributes:()=>all}
  renderer._nodes={get:()=>({nodeBuilderState:{}})};renderer._objects={get:()=>q}
  renderer._attributes={has:a=>sent.has(a),update:a=>sent.add(a)};renderer._geometries={has:()=>known.has(geometry),initGeometry(){known.add(geometry)},getIndex:()=>null}
  const o=thing(),make=()=>firsts.quietly(()=>renderer._renderObjectDirect(o.object,o.material,o.scene,o.camera)),programs=s.stats.programs
  for(let n=1;n<3;n++){assert.equal(make(),false);assert.equal(firsts.parted,true);assert.equal(sent.size,n);assert.equal(firsts.knows(o.object,1),false);renderer.info.frame++}
  assert.equal(s.stats.programs,programs);make();assert.equal(firsts.parted,false);assert.equal(sent.size,2);assert.equal(firsts.knows(o.object,1),true);assert.equal(s.stats.programs,programs+1)
  sent.clear();const other=thing();renderer._renderObjectDirect(other.object,other.material,other.scene,other.camera);assert.equal(sent.size,0,'three.js sends it');assert.equal(firsts.knows(other.object,1),true)
})

test('B1982: first drawings get what a picture has to spare, less where it is full, and never nothing',async()=>{
  const {firstRoom,FIRST,TIGHT}=await import('../public/gpu-patient.js')
  assert.equal(firstRoom(2,5,7),FIRST,'a light picture')
  assert.equal(firstRoom(9,6,14),TIGHT,'a full one')
  const some=firstRoom(6,6,10);assert.ok(some>TIGHT&&some<FIRST,'between them '+some)
  assert.ok(firstRoom(9,6,14,10)>TIGHT,'what has waited long gets more');assert.equal(firstRoom(9,6,14,1000),FIRST)
  assert.equal(firstRoom(9,9,18),1.5,'where every picture is over the goal: against what is usual there')
})
