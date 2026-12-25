// B1674: the standing city as recorded commands (webgpu-bundles.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {stamp,OTHER,MOVED,STANDS,squareOf,holds,settled,bundles,SETTLE,SAME} from '../public/webgpu-bundles.js'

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
test('a recording holds for the very same things only, and is made of what has been there for some frames',()=>{
  const b={},a={bundle:b},c={bundle:b},cell={bundle:b,recorded:2,now:[a,c],before:0,frame:-1,same:0}
  assert.ok(holds(cell));cell.now=[a];assert.ok(!holds(cell));cell.now=[a,{bundle:null}];assert.ok(!holds(cell))
  const k={now:[{seen:-1},{seen:-1}],before:0,frame:-1,same:0};let f=0;while(!settled(k,++f)&&f<50);assert.equal(f,SAME+1)
  k.now=[k.now[0]];assert.ok(!settled(k,++f),'one fewer');k.now.push({seen:-1});assert.ok(!settled(k,++f),'another one')
})
// A renderer of the few parts that the module touches: what it draws, and by which way, is written down.
function stage(){
  const log=[],data=new WeakMap(),get=o=>{let d=data.get(o);if(!d)data.set(o,d={});return d},scene={fogNode:null,overrideMaterial:null},ctx={}
  const pass={executeBundles:l=>{for(const b of l)log.push(...b.map(n=>'played '+n))}};let tape=null;get(ctx).currentPass=pass
  const monitor={renderId:0},objects=new Map(),dirty=new Set(),frame={renderId:0},none=()=>{}
  const renderer={
    info:{render:{drawCalls:0,triangles:0}},_currentRenderContext:ctx,
    backend:{get,utils:{getSampleCountRenderContext:()=>4,getCurrentDepthStencilFormat:()=>'d',getCurrentColorFormats:()=>['c']},
      beginBundle(){tape=[]},finishBundle(c,to){get(to).bundleGPU=tape;tape=null},
      draw(o,info){info.render.drawCalls++;if(tape)tape.push(o.object.name);else log.push(o.object.name)}},
    _nodes:{needsRefresh:o=>{const first=monitor.renderId!==frame.renderId;monitor.renderId=frame.renderId;return dirty.delete(o.object)||first},getNodeFrameForRender:()=>frame,updateBefore:none,updateForRender:none,updateAfter:none},_geometries:{updateForRender:none},_bindings:{updateForRender:none},
    _renderObjects(list,camera,from){for(const {object,material} of list){let o=objects.get(object);if(!o){objects.set(object,o={object,material,scene:from,context:ctx,pipeline:{},getMonitor:()=>monitor});get(o.pipeline).pipeline={}}this._nodes.needsRefresh(o);this.backend.draw(o,this.info)}}
  }
  const commons={epoch:0,calm:()=>true},stats=bundles(renderer,scene,{commons,plain:T.Object3D.prototype}),g=new T.BoxGeometry(),m=new T.MeshBasicMaterial();g.computeBoundingSphere()
  const thing=(name,x=0)=>{const o=new T.Mesh(g,m);o.name=name;o.position.x=x;o.updateMatrixWorld();return o}
  const draw=things=>{log.length=0;renderer._renderObjects(things.map(object=>({object,geometry:object.geometry,material:object.material,groupOrder:0,renderOrder:object.renderOrder,group:null})),{},scene,null,null);return [...log]}
  return {draw,thing,dirty,commons,stats,renderer,frame}
}
test('whatever the way, each thing is drawn exactly once in each frame, and a standing one is played back in the end',()=>{
  const {draw,thing,renderer}=stage(),a=thing('a'),b=thing('b'),far=thing('far',500),walker=thing('walker'),over=thing('over');over.renderOrder=1
  const names=l=>l.map(n=>n.replace('played ','')).sort().join(),all=[a,b,far,walker,over]
  let last;for(let i=0;i<40;i++){walker.position.x+=.1;walker.updateMatrixWorld();const was=renderer.info.render.drawCalls;last=draw(all);assert.equal(names(last),'a,b,far,over,walker');assert.equal(renderer.info.render.drawCalls-was,5)}
  assert.deepEqual(last.filter(n=>n.startsWith('played')).sort(),['played a','played b','played far'])
  assert.equal(last.at(-1),'over','a later order stays last')
  assert.equal(names(draw([a,far,walker])),'a,far,walker','b went out of the picture: the recording with it is not played')
  assert.equal(names(draw(all)),'a,b,far,over,walker')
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
  const {thing,renderer,stats,frame,dirty}=stage(),sun={isShadowStage:true},[a,b,car,flat]=['a','b','car','flat'].map(n=>thing(n))
  for(const o of [a,b,car])o.castShadow=true
  const list=[a,b,car,flat].map(object=>({object,geometry:object.geometry,material:object.material,groupOrder:0,renderOrder:0,group:null}))
  const map=()=>{frame.renderId++;car.position.x+=1;car.updateMatrixWorld();dirty.add(car);const was=[stats.cast,stats.castStraight,renderer.info.render.drawCalls];renderer._renderObjects(list,{},sun,null,null);return [stats.cast-was[0],stats.castStraight-was[1],renderer.info.render.drawCalls-was[2]]}
  assert.deepEqual(map(),[3,0,3]);for(let i=0;i<40;i++)assert.equal(map()[2],3)
  assert.deepEqual(map(),[0,3,3]);assert.ok(dirty.has(car),'the mover is sent and drawn without a question')
  a.material=new T.MeshBasicMaterial();list[0].material=a.material;assert.deepEqual(map(),[1,2,3],'another material')
})
