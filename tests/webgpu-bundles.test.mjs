// B1674: the standing city as recorded commands (webgpu-bundles.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import * as T from '../public/vendor/three.module.min.js'
import {stamp,OTHER,MOVED,STANDS,squareOf,cellOf,arrange,union,bundles,placeOf,learn,ready,put,TURNS,SETTLE,SAME,ALL,IDLE} from '../public/webgpu-bundles.js'
import {castChoice} from '../public/keep-rules.js'

test('a thing at another place is followed; one with another geometry or material is another',()=>{
  const m=new T.MeshBasicMaterial(),g=new T.BoxGeometry(),o=new T.InstancedMesh(g,m,4),s={},is=(mat=m,geo=g)=>stamp(s,o,mat,geo)
  assert.equal(is(),OTHER);assert.equal(is(),STANDS)
  const then=(want,...of)=>{assert.equal(is(...of),want);assert.equal(is(...of),STANDS)}
  o.matrixWorld.elements[12]=1;then(MOVED)
  o.count=3;then(MOVED)
  o.instanceMatrix.needsUpdate=true;then(MOVED)
  g.setDrawRange(0,6);then(MOVED)
  g.attributes.position.needsUpdate=true;then(MOVED)
  g.setAttribute('position',g.attributes.position.clone());then(OTHER)
  m.needsUpdate=true;then(OTHER)
  o.receiveShadow=true;then(OTHER)
  then(OTHER,new T.MeshBasicMaterial());then(OTHER)
})
test('squares lie side by side on both sides of the middle',()=>{
  assert.notEqual(squareOf(1,1),squareOf(-1,1));assert.notEqual(squareOf(1,1),squareOf(1,-1));assert.equal(squareOf(1,1),squareOf(79,79))
})
test('a recording is made of what has been there for some frames, and holds while the rest of it is only out of the picture',()=>{
  const a={was:-1},c={was:-1},d={was:-1},cell=cellOf(),none=()=>false,away=()=>true
  const go=(now,gone=none)=>{cell.now=now;return arrange(cell,gone)},record=()=>{cell.members=union(cell);cell.bundle={};for(const s of cell.members)s.bundle=cell.bundle;cell.loose.length=0}
  let n=1;while(!go([a,c])&&n<50)n++
  assert.equal(n,SAME+1);assert.equal(cell.loose.length,2);record()
  assert.ok(!go([a,c]));assert.equal(cell.loose.length,0)
  assert.ok(!go([a],away));assert.ok(cell.bundle,'one out of the picture');assert.equal(cell.loose.length,0)
  // One more comes: drawn beside the recording till it has stayed; the one outside goes into the next recording too.
  n=1;while(!go([a,d],away)&&n<50){assert.deepEqual(cell.loose,[d]);n++}
  assert.equal(n,SAME+1);record();assert.equal(cell.members.length,3)
  // One is missing and not outside: the recording is of no use, and the others have been there long enough for the next.
  assert.ok(go([a,d]));assert.equal(cell.bundle,null);assert.deepEqual(cell.loose,[a,d]);record();assert.deepEqual(cell.members,[a,d])
  // One of them has changed.
  a.bundle=null;assert.ok(go([d],away));assert.equal(cell.bundle,null)
})
// A renderer of the few parts that the module touches: what it draws, and by which way, is written down.
function stage(more={}){
  const log=[],data=new WeakMap(),get=o=>{let d=data.get(o);if(!d)data.set(o,d={});return d},scene={fogNode:null,overrideMaterial:null},ctx={}
  const pass={executeBundles:l=>{for(const b of l)log.push(...b.map(n=>'played '+n))}};let tape=null;get(ctx).currentPass=pass
  const monitor={renderId:0},objects=new WeakMap(),dirty=new Set(),frame={renderId:0,updateNode:n=>sent.push(n.name)},none=()=>{},sent=[],updateNodes=[{name:'eye of the map',getUpdateType:()=>'render'},{name:'own',getUpdateType:()=>'object'}]
  const renderer={
    info:{render:{drawCalls:0,triangles:0}},_currentRenderContext:ctx,
    backend:{get,utils:{getSampleCountRenderContext:()=>4,getCurrentDepthStencilFormat:()=>'d',getCurrentColorFormats:()=>['c']},
      beginBundle(){tape=[]},finishBundle(c,to){get(to).bundleGPU=tape;tape=null},
      draw(o,info){info.render.drawCalls++;if(tape)tape.push(o.object.name);else log.push(o.object.name)}},
    _nodes:{needsRefresh:o=>{const first=monitor.renderId!==frame.renderId;monitor.renderId=frame.renderId;return dirty.delete(o.object)||first},getNodeFrameForRender:()=>frame,updateBefore:none,updateForRender:none,updateAfter:none},_geometries:{updateForRender:none},_bindings:{updateForRender:none,_update:g=>sent.push(g.name)},
    _renderObjects(list,camera,from){for(const {object,material} of list){let o=objects.get(object);if(!o){objects.set(object,o={object,material,scene:from,context:ctx,pipeline:{},getMonitor:()=>material.monitor??monitor,getNodeBuilderState:()=>({updateNodes}),getBindings:()=>object.blocks??[]});get(o.pipeline).pipeline={}}this._nodes.needsRefresh(o);this.backend.draw(o,this.info)}}
  }
  const commons={epoch:0,calm:()=>true},stats=bundles(renderer,scene,{commons,plain:T.Object3D.prototype,packed:g=>g.written?(g.written=0,1):0,...more}),g=new T.BoxGeometry(),m=new T.MeshBasicMaterial();g.computeBoundingSphere()
  const eye=new T.PerspectiveCamera(60,1,1,1000);eye.position.z=50;eye.updateMatrixWorld()
  const thing=(name,x=0)=>{const o=new T.Mesh(g,m);o.name=name;o.position.x=x;o.updateMatrixWorld();return o}
  const draw=things=>{log.length=0;renderer._renderObjects(things.map(object=>({object,geometry:object.geometry,material:object.material,groupOrder:0,renderOrder:object.renderOrder,group:null})),eye,scene,null,null);return [...log]}
  return {eye,scene,draw,thing,dirty,commons,stats,renderer,frame,sent}
}
test('whatever the way, each thing is drawn exactly once in each frame, and a standing one is played back in the end',()=>{
  const {draw,thing,renderer}=stage(),a=thing('a'),b=thing('b'),far=thing('far',500),walker=thing('walker'),over=thing('over');over.renderOrder=1
  const names=l=>l.map(n=>n.replace('played ','')).sort().join(),all=[a,b,far,walker,over]
  let last;for(let i=0;i<40;i++){walker.position.x+=.1;walker.updateMatrixWorld();const was=renderer.info.render.drawCalls;last=draw(all);assert.equal(names(last),'a,b,far,over,walker');assert.equal(renderer.info.render.drawCalls-was,5)}
  assert.deepEqual(last.filter(n=>n.startsWith('played')).sort(),['played a','played b','played far','played over'])
  assert.equal(last.at(-1),'played over','a later order stays last')
  assert.equal(names(draw([a,far,walker])),'a,far,walker','b went out of the picture: the recording with it is not played')
  assert.equal(names(draw(all)),'a,b,far,over,walker')
})
test('a thing that is only outside the picture leaves the recording in use, one that comes is drawn beside it',()=>{
  const {draw,thing,scene,stats,renderer}=stage(),a=thing('a'),out=thing('out',79),c=thing('c');for(const o of [a,out,c])o.parent=scene
  for(let i=0;i<20;i++)draw([a,out])
  const made=stats.recorded,was=renderer.info.render.drawCalls
  for(let i=0;i<5;i++)assert.deepEqual(draw([a]).sort(),['played a','played out'])
  assert.equal(stats.recorded,made);assert.ok(renderer.info.render.drawCalls>was)
  assert.deepEqual(draw([a,c]).sort(),['c','played a','played out'])
  for(let i=0;i<20;i++)draw([a,c]);assert.deepEqual(draw([a,c]).sort(),['played a','played c','played out']);assert.equal(stats.recorded,made+1)
  out.matrixWorld.setPosition(0,0,0);assert.deepEqual(draw([a,c]).sort(),['played a','played c'],'it has moved into the picture, yet nobody asks for it')
  out.matrixWorld.setPosition(79,0,0);for(let i=0;i<99;i++)draw([a,out,c]);out.parent=null;assert.deepEqual(draw([a,c]).sort(),['played a','played c'],'taken out of the city')
})
test('a changed thing is seen: at once by its place, in some frames by its colour; another shared texture renews all',()=>{
  const {draw,thing,dirty,commons,stats}=stage(),a=thing('a'),b=thing('b'),run=n=>{let l;for(let i=0;i<n;i++)l=draw([a,b]);return l}
  assert.ok(run(30).every(n=>n.startsWith('played')))
  a.position.x=2;a.updateMatrixWorld();assert.ok(run(1).includes('a'))
  assert.ok(run(30).every(n=>n.startsWith('played')))
  dirty.add(b);const was=stats.changed;run(17);assert.equal(stats.changed,was+1);assert.equal(dirty.size,0)
  run(60);commons.epoch++;assert.deepEqual(run(1).sort(),['a','b'],'drawn three.js\'s way, which binds the new one')
  assert.ok(run(30+SETTLE).every(n=>n.startsWith('played')))
})
test('into a map of the sun goes each caster once, one that stands without the questions, and what casts nothing not at all',()=>{
  const {thing,renderer,stats,frame,dirty,eye}=stage(),sun={isShadowStage:true},[a,b,car,flat]=['a','b','car','flat'].map(n=>thing(n))
  for(const o of [a,b,car])o.castShadow=true
  const list=[a,b,car,flat].map(object=>({object,geometry:object.geometry,material:object.material,groupOrder:0,renderOrder:0,group:null}))
  const map=()=>{frame.renderId++;car.position.x+=1;car.updateMatrixWorld();dirty.add(car);const was=[stats.cast,stats.castStraight,renderer.info.render.drawCalls];renderer._renderObjects(list,eye,sun,null,null);return [stats.cast-was[0],stats.castStraight-was[1],renderer.info.render.drawCalls-was[2]]}
  assert.deepEqual(map(),[3,0,3]);for(let i=0;i<40;i++)assert.equal(map()[2],3)
  assert.deepEqual(map(),[0,3,3]);assert.ok(dirty.has(car),'the mover is sent and drawn without a question')
  a.material=new T.MeshBasicMaterial();list[0].material=a.material;assert.deepEqual(map(),[1,2,3],'another material')
})
test('a tree that draws less of itself into a map does so on the short way too, and is whole again after it',()=>{
  const {thing,renderer,stats,frame,eye}=stage(),sun={isShadowStage:true},tree=thing('tree'),seen=[];tree.castShadow=true;tree.count=9
  tree.onBeforeShadow=(r,o,c,light)=>{tree.count=light.wide?9:2};tree.onAfterShadow=()=>{tree.count=9}
  Object.defineProperty(tree,'name',{get(){seen.push(tree.count);return 'tree'}}) // (read when it is drawn)
  const list=[{object:tree,geometry:tree.geometry,material:tree.material,groupOrder:0,renderOrder:0,group:null}]
  const map=(camera=eye)=>{frame.renderId++;renderer._renderObjects(list,camera,sun,null,null);assert.equal(tree.count,9)}
  for(let i=0;i<20;i++)map()
  assert.ok(stats.castStraight>10);assert.ok(stats.castPlayed>5);assert.equal(seen.at(-1),2,'recorded so, too');map(Object.assign(eye.clone(),{wide:true}));assert.equal(seen.at(-1),9)
})
// A thing's own block on the card with one matrix, and one with its material's numbers.
const block=(n,matrix)=>({isUniformsGroup:true,uniforms:[{isMatrix4Uniform:matrix}],values:Array(n).fill(0),buffer:new Float32Array(n)})
const drawn=(place,colour,more={})=>({object:null,getNodeBuilderState:()=>({}),getBindings:()=>[{name:'render',bindings:[block(4,true)]},{name:'object',bindings:[colour,place]}],...more})
test('a block with nothing but the place is written straight once three.js has filled it so for some rounds, and asked again now and then',()=>{
  const place=block(16,true),colour=block(4,false),q=placeOf(drawn(place,colour)),e=new T.Matrix4().makeTranslation(3,0,0).elements
  assert.equal(q.place,place);assert.deepEqual(q.others,[colour])
  learn(q,e);assert.ok(!ready(q),'the block holds something else')
  place.values.splice(0,16,...e);for(let i=0;i<=SETTLE;i++)learn(q,e)
  let n=0;while(ready(q))n++;assert.equal(n,TURNS-1);learn(q,e);assert.ok(ready(q))
  colour.values[1]=.5;learn(q,e);assert.ok(!ready(q),'its colour changes: every time by three.js');for(let i=0;i<SETTLE;i++)learn(q,e);assert.ok(!ready(q),'and for longer than at first')
  assert.equal(placeOf(drawn(place,{isUniformBuffer:true})),null,'bones')
  assert.equal(placeOf({...drawn(place,colour),getNodeBuilderState:()=>({updateBeforeNodes:[1]})}),null)
})
test('the matrix of the normals in the block follows the place, as three.js would have written it',()=>{
  const o=new T.Object3D(),turn=new T.Matrix3(),place={isUniformsGroup:true,uniforms:[{isMatrix4Uniform:true,offset:0},{isMatrix3Uniform:true,offset:16}],values:Array(28).fill(0),buffer:new Float32Array(28)}
  const q=placeOf({...drawn(place,block(4,false)),object:o}),e=o.matrixWorld.elements
  const go=x=>{o.position.x=x;o.rotation.set(x,x/2,0);o.scale.set(1,1+x,2);o.updateMatrixWorld()}
  const full=()=>{const v=[...e],m=turn.getNormalMatrix(o.matrixWorld).elements;for(let i=0;i<9;i+=3)v.push(m[i],m[i+1],m[i+2],0);return v}
  const fill=()=>place.values.splice(0,28,...full())
  for(let i=0;i<=SETTLE;i++){go(i);fill();learn(q,e)}
  assert.ok(ready(q),'that it turned is no reason to wait');go(9);assert.equal(put(q,e),1)
  assert.deepEqual(place.values,full());assert.deepEqual([...place.buffer],full().map(Math.fround));assert.equal(put(q,e),0)
  // Three numbers of another kind there: three.js's way while they change.
  for(let i=0;i<3;i++){go(i);fill();place.values[16]=i;learn(q,e)}
  assert.ok(!ready(q))
})
test('of a figure its place, the two matrices it was bound by and its bones are followed; while two of them are alike it goes three.js\'s way',()=>{
  const o=new T.Object3D();Object.assign(o,{isSkinnedMesh:true,bindMatrix:new T.Matrix4(),bindMatrixInverse:new T.Matrix4()})
  const place={isUniformsGroup:true,uniforms:[0,16,32].map(offset=>({isMatrix4Uniform:true,offset})),values:Array(48).fill(0),buffer:new Float32Array(48)},bones={isUniformBuffer:true}
  const q=placeOf({...drawn(place,bones),object:o}),e=o.matrixWorld.elements
  assert.equal(q.bones,bones)
  const fill=()=>[o.bindMatrix,o.matrixWorld,o.bindMatrixInverse].forEach((m,i)=>place.values.splice(i*16,16,...m.elements))
  const walk=x=>{o.position.x=x;o.updateMatrixWorld();o.bindMatrixInverse.copy(o.matrixWorld).invert()}
  walk(0);fill();for(let i=0;i<=SETTLE;i++)learn(q,e)
  assert.ok(ready(q));assert.equal(put(q,e),0);walk(3);assert.equal(put(q,e),-1,'all three were alike: which is which?')
  fill();learn(q,e);assert.ok(ready(q),'that something moved is no reason to wait')
  walk(5);assert.equal(put(q,e),1)
  const now=[...place.buffer];fill();assert.deepEqual(place.values.slice(16),now.slice(16),'what three.js would have written')
  assert.equal(put(q,e),0)
})
test('a lit car, one with bones and corners packed together need not go three.js\'s way',()=>{
  const {draw,thing,stats}=stage(),car=thing('car'),man=thing('man'),kit=thing('kit',500),all=[car,man,kit];let lit=0
  car.onBeforeRender=()=>{car.matrixWorld.elements[3]=lit};car.onBeforeRender.place=true
  man.isSkinnedMesh=true;kit.geometry=kit.geometry.clone();kit.geometry.packed={}
  let l;for(let i=0;i<40;i++)l=draw(all)
  assert.equal(stats.normal,0);assert.deepEqual(l.sort(),['man','played car','played kit'],'bones are sent in every frame')
  lit=1e-9;assert.ok(draw(all).includes('car'),'its lamps went on');kit.geometry.written=1;assert.ok(draw(all).includes('kit'))
  car.onBeforeRender=()=>{};const other=thing('other');other.onBeforeRender=()=>{};for(let i=0;i<9;i++)draw([...all,other]);assert.equal(stats.normal,1,'any other hook is three.js\'s to run')
})
test('what is seen through keeps its order from far to near, whichever way each goes, and fades at once',()=>{
  const {draw,thing,dirty,stats,renderer}=stage(),glass=(name,more)=>{const o=thing(name);o.material=Object.assign(new T.MeshBasicMaterial({transparent:true}),more);return o}
  const all=[glass('far'),glass('both',{side:T.DoubleSide,forceSinglePass:false}),glass('mid'),glass('near')],sprite=glass('sprite');sprite.isSprite=true;all.splice(3,0,sprite)
  let updates=0;const send=renderer._bindings.updateForRender;renderer._bindings.updateForRender=function(...a){updates++;return send.apply(this,a)}
  const house=[thing('house')];draw(house);draw(house) // (the city comes first in each picture)
  for(let i=0;i<30;i++)assert.deepEqual(draw(all),['far','both','mid','sprite','near'])
  assert.equal(stats.clear,5);assert.equal(stats.clearNormal,1,'the one drawn twice')
  dirty.add(sprite);draw(all);assert.ok(!dirty.has(sprite),'a sprite is asked in every picture')
  const was=updates;dirty.add(all[2]);draw(all);assert.ok(updates>was);assert.equal(dirty.size,0,'in the same picture')
  all.reverse();assert.deepEqual(draw(all),['near','sprite','mid','both','far'])
})
test('B1982: the rain\'s drops go as the squares drawn for them, the short way after the first time',()=>{
  const {draw,thing,stats,renderer}=stage(),drops=thing('drops'),squares=thing('squares');drops.isPoints=true;drops.isMesh=false
  drops.material=new T.PointsMaterial({transparent:true});squares.material=new T.ShaderMaterial({transparent:true})
  const house=[thing('house')];draw(house);draw(house)
  draw([drops]);assert.equal(stats.clearNormal,1,'nothing to put in its place: three.js\'s way')
  renderer.square=o=>{assert.equal(o,drops);return squares}
  draw([drops]);assert.equal(stats.clearNormal,1,'not drawn yet: three.js is handed the points and does the same exchange')
  draw([squares]);draw([squares]);assert.equal(stats.clearNormal,0,'drawn once, it is known');assert.deepEqual(draw([drops]),['squares']);assert.equal(stats.clearNormal,0)
})
test('B1982: once a map what its things share is sent, and nothing of the first thing\'s own, whether it stands or moves',()=>{
  const {thing,renderer,stats,frame,dirty,eye,sent}=stage(),sun={isShadowStage:true},[a,b,car]=['a','b','car'].map(n=>thing(n));let whole=0
  for(const o of [a,b,car]){o.castShadow=true;o.blocks=[{name:'render',bindings:[]},{name:'object',bindings:[]}]}
  renderer._nodes.updateForRender=()=>{whole++}
  const list=[a,b,car].map(object=>({object,geometry:object.geometry,material:object.material,groupOrder:0,renderOrder:0,group:null})),map=()=>{frame.renderId++;sent.length=0;whole=0;renderer._renderObjects(list,eye,sun,null,null);return [whole,sent.join()]}
  for(let i=0;i<40;i++)map()
  for(let i=0;i<TURNS*2;i++)assert.deepEqual(map(),[0,'eye of the map,render'])
  // The first is asked by its turns whether it is as it was, as the others are.
  dirty.add(a);let n=0;while(dirty.has(a)&&n<TURNS+1){map();n++}assert.ok(n<=TURNS);assert.equal(whole,1)
  // A mover first of all: the same.
  list.reverse();car.position.x+=1;car.updateMatrixWorld();map();assert.equal(sent.filter(x=>x==='render').length,1)
})
test('B1982: what the things of a program share in a map is laid beside the movers\' places, once',()=>{
  const moved=[],lean={groups:{adopt(o,of){moved.push([o.object.name,of.length]);lean.set(o.getBindings().find(g=>g.bindings.includes(of[0][0])))}},places:{}},{thing,renderer,stats,frame,eye}=stage({lean}),sun={isShadowStage:true},of=new Map()
  const render={name:'render',bindings:[{isUniformsGroup:true},{isSampledTexture:true}]},all=['a','b','c'].map(n=>thing(n)),{backend}=renderer,get=backend.get
  backend.get=q=>q===render.bindings[0]?{buffer:{}}:q===render?of.get(q)??of.set(q,{group:'its own'}).get(q):get.call(backend,q);lean.set=g=>{backend.get(g).group='beside'}
  for(const o of all){o.castShadow=true;o.blocks=[render,{name:'object',bindings:[]}]}
  const list=all.map(object=>({object,geometry:object.geometry,material:object.material,groupOrder:0,renderOrder:0,group:null}))
  for(let i=0;i<60;i++){frame.renderId++;renderer._renderObjects(list,eye,sun,null,null)}
  assert.equal(moved.length,1);assert.equal(moved[0][1],1,'its numbers, not its pictures');assert.equal(of.get(render).group,'beside');assert.ok(stats.castPlayed>0,'and played')
})
test('B1982: instances that only fade are sent at once and stay in the recording',()=>{
  const {thing,draw,stats,renderer}=stage(),a=thing('a'),b=thing('b'),g=a.geometry.clone();g.computeBoundingSphere()
  const fade=new T.InstancedBufferAttribute(new Float32Array(4),1);g.setAttribute('standFade',fade)
  const cars=new T.InstancedMesh(g,a.material,4);cars.name='cars';cars.updateMatrixWorld();let sent=0;renderer._geometries.updateForRender=o=>{if(o.object===cars)sent++}
  const go=()=>draw([a,b,cars])
  for(let i=0;i<40;i++)go()
  assert.ok(go().includes('played cars'));sent=0;const {recorded}=stats
  for(let i=0;i<5;i++){fade.needsUpdate=true;assert.ok(go().includes('played cars'));assert.equal(sent,i+1)}
  assert.equal(stats.recorded,recorded);go();assert.equal(sent,5)
})
test('what stands is chosen once in some pictures, in parts: a kept part is played unasked, in its order, until something of it changes',()=>{
  const still=new Map(),settled=new Set(),keep={now:1,fresh:[1,1],stale:[0,0],ids:[1,1],part:o=>still.get(o),stands:o=>still.has(o),settle:o=>settled.add(o)}
  const {draw,thing,scene,stats,commons,renderer}=stage({keep}),[a,b,over,late,car,far]=['a','b','over','late','car','far'].map(n=>thing(n));over.renderOrder=1;late.renderOrder=2
  far.position.x=300;far.updateMatrixWorld()
  for(const o of [a,b,over,far]){o.parent=scene;o.matrixAutoUpdate=false}
  for(const [o,p] of [[a,0],[b,0],[over,0],[far,1]])still.set(o,p)
  const names=l=>l.map(n=>n.replace('played ','')).sort().join(),every=[a,b,car,far,over,late]
  // The parts that are chosen anew are handed over whole, of the others only what no recording has.
  const picture=(...fresh)=>{
    keep.stale=[0,0];assert.ok(stats.steady(keep.stale));keep.fresh=keep.stale.map((v,p)=>v||+fresh.includes(p));car.position.x+=.1;car.updateMatrixWorld()
    const list=every.filter(o=>{if(!o.visible)return false;const p=still.get(o);if(p===undefined)return true;if(keep.fresh[p]){settled.delete(o);return true}return !settled.has(o)})
    const was=renderer.info.render.drawCalls,out=draw(list);assert.equal(renderer.info.render.drawCalls-was,every.filter(o=>o.visible).length);return out
  }
  keep.fresh=[1,1];draw(every)
  for(let k=0;k<60;k++)assert.equal(names(picture(k%8===0?0:k%8===4?1:-1)),'a,b,car,far,late,over')
  assert.equal(settled.size,4);assert.equal(stats.looked,2,'only the car and what always goes by itself')
  const l=picture();assert.ok(l.indexOf('played over')>l.indexOf('played a')&&l.indexOf('played over')<l.findIndex(n=>n.endsWith('late')),'in its order')
  // One is hidden, by itself or with what it hangs on: only its own part is chosen anew.
  b.visible=false;assert.equal(names(picture()),'a,car,far,late,over');assert.deepEqual(keep.fresh,[1,0]);b.visible=true;still.set(b,0)
  for(let k=0;k<20;k++)picture(k%2);assert.ok(settled.has(b))
  // Another material: it goes its own way from now on.
  b.material=new T.MeshBasicMaterial();assert.equal(names(picture()),'a,b,car,far,late,over');for(let k=0;k<60;k++)assert.equal(names(picture(k%2)),'a,b,car,far,late,over')
  assert.ok(!settled.has(b)&&settled.has(a))
  // Another shared texture after the parts were found to be good: all is listed after all, once.
  keep.stale=[0,0];assert.ok(stats.steady(keep.stale));keep.fresh=[0,0];commons.epoch++;assert.equal(names(draw(every.filter(o=>!settled.has(o)))),'a,b,car,far,late,over');assert.deepEqual(keep.stale,[1,1]);assert.ok(stats.steady(keep.stale))
  // One that lay outside the picture is taken out of the city: the recording with it is not played again.
  keep.fresh=[1,1];settled.clear();draw(every);for(let k=0;k<40;k++)picture(k%2)
  a.position.x=0;keep.stale=[0,0];a.parent=null;assert.ok(stats.steady(keep.stale));assert.deepEqual(keep.stale,[1,0])
})
test('B1982: a map sends its camera to the programs of what lies outside it in a recording as well: with the old one it would stand in it',()=>{
  const {thing,renderer,frame,eye,scene,sent}=stage(),sun={isShadowStage:true},a=thing('a'),out=thing('out',30);out.material=new T.MeshBasicMaterial();out.material.monitor={renderId:0}
  for(const o of [a,out]){o.castShadow=true;o.parent=scene}
  const map=l=>{frame.renderId++;sent.length=0;const log=renderer.info.render.drawCalls;renderer._renderObjects(l.map(object=>({object,geometry:object.geometry,material:object.material,groupOrder:0,renderOrder:0,group:null})),eye,sun,null,null);return [renderer.info.render.drawCalls-log,sent.filter(n=>n==='eye of the map').length]}
  for(let i=0;i<30;i++)map([a,out])
  assert.deepEqual(map([a,out]),[2,2]);out.matrixWorld.setPosition(75,0,0);for(let i=0;i<30;i++)map([a,out])
  assert.deepEqual(map([a]),[2,2],'played with the recording, and told where the map looks from')
})
test('what stands in a map of the sun is chosen once for some drawings: it is played with what its programs read of the map sent anew',()=>{
  const keep={now:0,fresh:[],stale:[],ids:[],cast:null,part:()=>-1,stands:()=>false,settle(){}},{thing,renderer,stats,frame,eye,scene,sent,commons}=stage({keep}),sun={isShadowStage:true}
  const [a,b,car]=['a','b','car'].map(n=>thing(n)),c=castChoice();for(const o of [a,b,car])o.castShadow=true;for(const o of [a,b]){o.parent=scene;o.matrixAutoUpdate=false}
  const items=l=>l.map(object=>({object,geometry:object.geometry,material:object.material,groupOrder:0,renderOrder:0,group:null}))
  const map=anew=>{
    keep.cast=c;c.anew=anew;if(anew){c.set=new Set([a,b].filter(o=>o.visible))}
    frame.renderId++;car.position.x+=1;car.updateMatrixWorld();sent.length=0;const was=renderer.info.render.drawCalls
    const l=[...anew?c.set:c.loose,car];renderer._renderObjects(items(l),eye,sun,null,null);keep.cast=null;return [l.length,renderer.info.render.drawCalls-was,sent.filter(n=>n==='eye of the map').length]
  }
  assert.ok(!stats.castSteady(c));for(let i=0;i<30;i++)assert.equal(map(i%4===0||!stats.castSteady(c))[1],3,'each once in every drawing')
  assert.ok(stats.castSteady(c));assert.deepEqual(map(false),[1,3,1],'only the car is looked at')
  assert.deepEqual(c.loose,[])
  // Changed, hidden, taken out, or casting no more: chosen anew.
  b.castShadow=false;assert.ok(!stats.castSteady(c));b.castShadow=true;b.visible=false;assert.ok(!stats.castSteady(c));b.visible=true;assert.ok(stats.castSteady(c))
  b.matrixAutoUpdate=true;assert.ok(!stats.castSteady(c));b.matrixAutoUpdate=false;b.parent=null;assert.ok(!stats.castSteady(c));b.parent=scene
  b.material=new T.MeshBasicMaterial();assert.ok(!stats.castSteady(c));for(let i=0;i<9;i++)assert.equal(map(i%4===0||!stats.castSteady(c))[1],3)
  assert.deepEqual(c.loose,[b],'one that has changed goes its own way')
})
test('B1982: a tile that was taken down is let go by its recordings soon, one that is only out of the picture is not recorded anew',async()=>{
  setFlagsFromString('--expose-gc');const gc=runInNewContext('gc'),{thing,renderer,draw,scene,stats}=stage(),other=thing('other',500);other.parent=scene;let frame=0
  const picture=l=>{renderer.info.frame=++frame;return draw(l)}
  const tile=()=>{const g=new T.Group(),l=['a','b','c'].map(n=>thing(n));g.parent=scene;for(const o of l)o.parent=g;return {g,l}}
  const stays=tile();stays.l.forEach(o=>{o.position.x=-200;o.updateMatrixWorld()})
  const refs=(()=>{const {g,l}=tile();for(let i=0;i<30;i++)picture([...l,...stays.l,other]);assert.ok(picture([...l,other]).includes('played a'));g.parent=null;return l.map(o=>new WeakRef(o))})()
  for(let i=0;i<120;i++)picture([other])
  for(let i=0;i<4;i++){gc();await new Promise(r=>setTimeout(r,5))}
  assert.equal(refs.filter(r=>r.deref()).length,0)
  const made=stats.recorded;assert.deepEqual(picture([...stays.l,other]).sort(),['played a','played b','played c','played other']);assert.equal(stats.recorded,made)
})
test('B1982: however many squares were passed, what is gone is let go within some seconds, and what is still there is not',async()=>{
  setFlagsFromString('--expose-gc');const gc=runInNewContext('gc'),{thing,renderer,draw,scene}=stage();let frame=0
  const picture=l=>{renderer.info.frame=++frame;return draw(l)},here=thing('here',-500);here.parent=scene
  const refs=(()=>{const g=new T.Group(),all=[],near=[];g.parent=scene
    for(let i=0;i<900;i++){const o=thing('o'+i,i*80);o.parent=g;all.push(new WeakRef(o));near.push(o);if(near.length>12)near.shift();picture([...near,here])}
    g.parent=null;return all})()
  for(let i=0;i<IDLE+3*ALL;i++)assert.deepEqual(picture([here]).length,1)
  for(let i=0;i<4;i++){gc();await new Promise(r=>setTimeout(r,5))}
  assert.ok(refs.filter(r=>r.deref()).length<=1);assert.deepEqual(picture([here]),['played here'])
})
