import test from 'node:test'
import assert from 'node:assert/strict'
import {T,pedestrian,dispose,models,idleShapes,idleBytes,unworn,bake} from '../public/art.js'
import {wardrobe} from '../public/crowd.js'
import {poseNpc} from '../public/npc-motion.js'

test('B1351 one street mesh follows all nine moving parts and leaves the eyelids free',()=>{
  const root=new T.Group(),look=wardrobe(15)
  const old=pedestrian(root,1,look,false),actor=pedestrian(root,1,look,true)
  const mesh=actor.children.find(o=>o.isSkinnedMesh)
  assert.ok(mesh.castShadow&&mesh.receiveShadow)
  const {body,arms,legs,shins,forearms,flaps}=old.userData.joints
  const parts=[body,...arms,...legs,...shins,...forearms,...flaps] // B1507: and the long coat's two halves
  assert.equal(mesh.skeleton.bones.length,parts.length)
  for(const [phase,speed] of [[0,0],[.8,1.3],[4,3.8]]){
    for(const o of [old,actor]){
      o.position.set(6600,15,-300);o.rotation.y=1.3;o.scale.set(.95,1.06,.95)
      poseNpc(o.userData.joints,phase,speed,42)
      o.updateMatrixWorld(true)
    }
    let at=0
    const a=new T.Vector3(),b=new T.Vector3()
    for(const part of parts){
      const m=part.children.find(o=>o.isMesh)
      const {position,color}=m.geometry.attributes
      assert.deepEqual(mesh.geometry.attributes.color.array.subarray(at*3,(at+position.count)*3),color.array)
      for(let i=0;i<position.count;i++,at++){
        m.getVertexPosition(i,a).applyMatrix4(m.matrixWorld)
        mesh.getVertexPosition(at,b)
        assert.ok(mesh.boundingSphere.containsPoint(b))
        assert.ok(b.applyMatrix4(mesh.matrixWorld).distanceTo(a)<1e-7)
      }
    }
    assert.equal(at,mesh.geometry.attributes.position.count)
  }
  actor.userData.eyes.blink(0,true)
  assert.ok(actor.userData.eyes.lids.visible)
  assert.equal(actor.userData.eyes.lids.parent,actor.userData.joints.body)
  dispose(root)
})

test('B1351 identical outfits share geometry but unloading a tile only releases its own bone texture',()=>{
  const a=new T.Group(),b=new T.Group()
  const make=root=>pedestrian(root,0,{},true).children.find(o=>o.isSkinnedMesh)
  const x=make(a),y=make(b)
  assert.equal(x.geometry,y.geometry)
  assert.equal(x.material,y.material)
  assert.notEqual(x.skeleton.bones[0],y.skeleton.bones[0])
  for(const o of [x,y])o.skeleton.computeBoneTexture()
  dispose(a)
  assert.equal(x.skeleton.boneTexture,null)
  assert.ok(y.skeleton.boneTexture)
  dispose(b)
  assert.equal(y.skeleton.boneTexture,null)
})

test('B1837 the shapes of walkers nobody wears any more do not pile up, one in use stays',()=>{
  const root=new T.Group(),shape=o=>o.children.find(m=>m.isSkinnedMesh).geometry
  const kept=pedestrian(root,0,{fit:[900]},true),twin=pedestrian(root,0,{fit:[900]},true);dispose(twin);dispose(twin)
  let gone=0;shape(kept).addEventListener('dispose',()=>gone++)
  const before=models.size,seen=[],keys=[]
  for(let i=0;i<idleShapes+25;i++){
    const o=pedestrian(root,i%4,{fit:[1000+i]},true),g=shape(o);keys.push(g.userData.key);g.addEventListener('dispose',()=>seen.push(i));dispose(o)
  }
  assert.ok(models.size<=before+idleShapes,'at most the idle ones stay')
  assert.ok(!models.has(keys[0])&&!models.has(keys[24])&&models.has(keys.at(-1)),'the oldest go first')
  assert.equal(seen.length,idleShapes+25,'B1982: an idle one takes no room on the graphics card')
  assert.equal(gone,0);assert.equal(shape(pedestrian(root,0,{fit:[900]},true)),shape(kept),'a shape in use is still shared')
  const back=pedestrian(root,(idleShapes+24)%4,{fit:[1000+idleShapes+24]},true)
  assert.ok(models.has(shape(back).userData.key));dispose(back)
})

test('B1982 a baked body nobody shows any more makes room, one in use or never disposed of stays',()=>{
  const root=new T.Group(),big=()=>{const g=new T.Group();for(let i=0;i<60;i++)g.add(new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshBasicMaterial()));root.add(g);return g}
  const kept=bake(big(),'t1982 kept'),lost=bake(big(),'t1982 lost');root.remove(lost)
  const one=kept.children[0].geometry.attributes.position.array.byteLength*3,n=Math.ceil(idleBytes/one)+4
  assert.ok(n<idleShapes,'the bytes are the limit here, not the number')
  for(let i=0;i<n;i++){const o=bake(big(),'t1982 '+i);dispose(o);dispose(o)}
  const idle=[...unworn.values()].reduce((sum,g)=>sum+g.userData.bytes,0)
  assert.ok(idle<=idleBytes&&idle>idleBytes/2);assert.ok(!models.has('t1982 0')&&models.has('t1982 '+(n-1)))
  assert.ok(models.has('t1982 kept')&&models.has('t1982 lost'))
  const again=bake(big(),'t1982 '+(n-1));assert.ok(!unworn.has('t1982 '+(n-1)),'worn again');dispose(again)
  dispose(kept);assert.ok(unworn.has('t1982 kept'))
})
test('B1982: a walker made in steps is the one made at once, corner by corner',async()=>{
  const {walkerSteps}=await import('../public/person-art.js'),{begin}=await import('../public/build-steps.js'),{Group}=await import('../public/vendor/three.module.min.js')
  for(let i=0;i<4;i++){
    const look={model:i%2,hair:i,hairColor:i,skin:i%4,gear:i,fit:[i,2,1,i,0,2],bag:i%3,jewel:0}
    const geo=o=>{let g=null;o.traverse(m=>{if(m.isSkinnedMesh)g=m.geometry});return Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,[...a.array]]))}
    const a=pedestrian(new Group(),i,{...look,one:1},true),job=walkerSteps(new Group(),i,{...look,one:2},true);let r
    do{begin();r=job.next()}while(!r.done)
    assert.deepEqual(geo(r.value),geo(a));assert.equal(r.value.userData.joints.arms.length,2)
  }
})
test('B1982 a walker who looks like one already made is the same figure without its pieces made',async()=>{
  const {load,use}=await import('../public/person-model.js'),{walkerSteps}=await import('../public/person-art.js'),{feel}=await import('../public/face-art.js')
  const old=use(await load()),root=new T.Group(),skin=o=>o.children.find(m=>m.isSkinnedMesh),v=new T.Vector3(),add=T.Object3D.prototype.add
  let made=0;T.Object3D.prototype.add=function(...l){made+=l.filter(o=>o.isMesh).length;return add.apply(this,l)}
  try{
    let first=0,again=0
    for(let i=0;i<36;i++){
      // Every top, bottom, shoe and hair, the bags, the jewels and the scarves.
      const look={...wardrobe(i*37+5),model:i%2,hair:i%8,fit:[i%11,3,i%5,2,i%5,5],bag:i%4,jewel:i%4,scarf:i%3,twin:i}
      made=0;const a=pedestrian(root,i%4,look,true);first+=made
      made=0;const b=pedestrian(root,i%4,look,true);again+=made
      const [x,y]=[a,b].map(skin);assert.equal(x.geometry,y.geometry)
      const shape=o=>{const l=[];o.traverse(q=>l.push([q.type,q.name,q.children.length,...[...q.position,...q.quaternion,...q.scale].map(n=>+n.toFixed(9))]));return l}
      assert.deepEqual(shape(b),shape(a),'the same joints in the same places '+i)
      assert.equal(y.skeleton.bones.length,x.skeleton.bones.length);assert.equal(y.skeleton.extras.length,x.skeleton.extras.length)
      assert.deepEqual(Object.keys(b.userData).sort(),Object.keys(a.userData).sort());assert.deepEqual(b.userData.palette,a.userData.palette)
      b.userData.face.seed=a.userData.face.seed
      for(const o of [a,b]){poseNpc(o.userData.joints,1.1,2,42);o.userData.joints.arms[0].rotation.z=-1.4;for(const s of o.userData.loose?[o.userData.loose.strands]:[]){s.show(true);for(const q of Object.values(s.springs))q.p=q.r=.2}
        o.userData.face.show(true);o.userData.face.pose();o.updateMatrixWorld(true);skin(o).skeleton.update()}
      const p=x.skeleton.boneMatrices,q=y.skeleton.boneMatrices;assert.ok(p.every((n,k)=>Math.abs(n-q[k])<1e-6),'every joint, of the face, the hair and the shoulders too '+i)
    }
    assert.ok(again*4<first,again+' pieces instead of '+first)
    // Its last wearer goes while it is being made in steps: then it is made whole.
    const look={model:1,fit:[1,2,1,2,0,2],twin:'gone'},a=pedestrian(root,0,look,true),key=skin(a).geometry.userData.key,{begin}=await import('../public/build-steps.js')
    const n=skin(a).geometry.attributes.position.count,job=walkerSteps(root,0,look,true),before=root.children.length
    let r,now=0;const real=performance.now;performance.now=()=>now+=2 // every ask is late
    try{begin();r=job.next();assert.ok(!r.done);models.delete(key);do{begin();r=job.next()}while(!r.done)}finally{performance.now=real}
    assert.equal(skin(r.value).geometry.attributes.position.count,n);assert.equal(root.children.length,before+1)
  }finally{T.Object3D.prototype.add=add;use(old)}
})
