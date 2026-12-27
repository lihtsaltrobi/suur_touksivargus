import test from 'node:test'
import assert from 'node:assert/strict'
import {detailRange,start,follow,steered,roll,blurred,wipe,sweep,stroke,most} from '../public/parts-rules.js'
import {T,vehicle,dispose} from '../public/art.js'
import {split} from '../public/pieces.js'
import '../public/patrol.js'

test('B1343: screen resolution and zoom control the distance for animating vehicle parts',()=>{
  const normal=detailRange(590,59)
  assert.ok(normal>36&&normal<37)
  assert.ok(detailRange(590,38)>normal)
  assert.ok(detailRange(420,59)<normal)
  assert.equal(detailRange(180,75),22)
  assert.equal(detailRange(2160,15),72)
})

test('wheels follow the road covered, forwards and backwards, and point into the bend',()=>{
  for(const way of [1,-1]){
    // A left bend of radius 12 m at 6 m/s: the nose's angle grows going forwards and shrinks in reverse.
    let a=0,x=0,z=0;const s=start(0,0,0),dt=1/60;let far=0
    for(let i=0;i<120;i++){a+=way*6/12*dt;x-=way*6*dt*Math.sin(a);z-=way*6*dt*Math.cos(a);follow(s,x,z,a,dt,2.7);far+=s.moved}
    assert.ok(Math.abs(far-way*12)<.2,String(far));assert.ok(Math.abs(s.turn-Math.atan(2.7/12))<.01,String(s.turn))
    const kept=s.turn;follow(s,x,z,a,dt,2.7);assert.equal(s.turn,kept)
    follow(s,x+400,z,a,dt,2.7);assert.equal(s.moved,0)
  }
})
test('the own wheel gives full lock when parking and little at speed',()=>{
  assert.equal(steered(1,0,.6),most);assert.ok(steered(-1,30,.6)>-.2&&steered(-1,30,.6)<0);assert.equal(steered(0,10,.6),0)
})
test('spokes never seem to run backwards',()=>{
  const gap=Math.PI/5
  for(const v of [.1,3,9,30,50])assert.ok(roll(v/30,.35,gap)<gap/2&&roll(v/30,.35,gap)>0)
  assert.ok(!blurred(1,.35,gap)&&blurred(20,.35,gap)&&blurred(-20,.35,gap))
})
test('wipers start with the rain, pause, and finish the stroke when it ends',()=>{
  assert.equal(wipe(0,0,.1),0);assert.equal(sweep(0),0);assert.ok(sweep(stroke/2)>1.4);assert.ok(sweep(stroke-.001)<.01&&sweep(.9)===0)
  let phase=0,rounds=0;for(let i=0;i<600;i++){const next=wipe(phase,.8,1/60);if(next<phase)rounds++;phase=next;assert.ok(phase>=0&&phase<1)}
  assert.ok(rounds>=8&&rounds<=9,String(rounds))
  phase=.3;let seen=0;for(let i=0;i<600;i++){const next=wipe(phase,0,1/60);assert.ok(next===0||next>phase);phase=next;if(sweep(phase)>1)seen++}
  assert.equal(phase,0);assert.ok(seen>0)
})
test('a model comes apart into its body and moving pieces and nothing is lost',()=>{
  const root=new T.Group()
  for(const [type,body,wheels,wipers] of [['Car','Car',4,2],['Sport','Sport',4,2],['Coupe','Coupe',4,2],['Crossover','Crossover',4,2],['Pemm','Pemm',4,2],['Laada','Laada',4,2],['Aiksamm','Aiksamm',4,2],['Aukude','Aukude',4,2],['Toidujota','Toidujota',4,2],['Tosla','Tosla',4,2],['Hiiluks','Hiiluks',4,2],['Fantoom','Fantoom',4,2],['SUV','SUV',4,2],['Estate','Estate',4,2],['Van','Van',4,2],['Moto','Moto',2,0],['Car','Patrol',4,2],['Van','PatrolVan',4,2]]){
    const o=vehicle(root,type,undefined,0,0,body),geo=o.children[0].geometry,cut=split(geo),count=k=>cut.pieces.filter(q=>q.kind===k).length
    assert.deepEqual([count('wheel'),count('wiper')],[wheels,wipers],body)
    const away=geo.userData.pieces.filter(q=>q.kind==='stand').reduce((n,q)=>n+q.count,0) // B1822: the motorbike's side stand, folded while it is ridden
    assert.equal(away+cut.rest.attributes.position.count+cut.pieces.reduce((n,q)=>n+q.geometry.attributes.position.count,0),geo.attributes.position.count)
    assert.equal(split(geo),cut)
    for(const q of cut.pieces.filter(q=>q.kind==='wheel')){
      q.geometry.computeBoundingSphere();assert.ok(q.geometry.boundingSphere.center.length()<.08,body+' wheel turns about its own centre')
      const low=new T.Vector3(0,-q.radius,0).applyMatrix4(q.matrix);assert.ok(Math.abs(low.y)<.02,body+' wheel stands on the road')
    }
    dispose(o)
  }
})
test('B1982: all that turns on a car is one mesh: a joint for each piece, a wheel two, the wipers last and without a shadow',async()=>{
  const {joined,Turned}=await import('../public/pieces.js'),{painted,turned}=await import('../public/prims-art.js')
  const root=new T.Group(),o=vehicle(root,'Car',undefined,0,0,'Car'),geo=o.children[0].geometry,cut=split(geo),shape=joined(cut)
  assert.equal(joined(cut),shape,'made once a cut');assert.notEqual(joined(split(geo,true)),shape,'without the wipers another')
  const pieces=cut.pieces.map(q=>{const m=new T.Object3D();q.matrix.decompose(m.position,m.quaternion,m.scale);return {...q,m,fast:false}})
  const mesh=new Turned(cut,pieces,painted),{skinIndex,position,color}=shape.attributes,wheels=pieces.filter(q=>q.kind==='wheel'),wipers=pieces.filter(q=>q.kind==='wiper')
  assert.equal(mesh.material,turned(painted));assert.notEqual(mesh.material,painted);assert.equal(mesh.skeleton.bones.length,pieces.length+wheels.length)
  const count=l=>l.reduce((n,q)=>n+q.geometry.attributes.position.count,0)
  assert.equal(position.count,count(pieces)+count(wheels));assert.equal(shape.userData.casts,position.count-count(wipers))
  // Where each corner is drawn against where the piece itself would have it, at rest and turned, slow and fast.
  const v=new T.Vector3(),to=new T.Vector3(),m=new T.Matrix4(),e=new T.Euler()
  const check=()=>{
    mesh.skeleton.update();let k=0
    const at=(q,own,seen)=>{
      q.m.updateMatrix()
      for(let i=0;i<q.geometry.attributes.position.count;i++,k++){
        m.fromArray(mesh.skeleton.boneMatrices,skinIndex.getX(k)*16);v.fromBufferAttribute(position,k)
        if(seen)v.applyMatrix4(m);else v.multiplyScalar(Math.max(...m.elements.map(Math.abs)))
        if(seen){to.fromBufferAttribute(q.geometry.attributes.position,i).applyMatrix4(q.m.matrix);assert.ok(v.distanceTo(to)<1e-5,q.kind+' '+v.distanceTo(to))}else assert.equal(v.length(),0,'drawn into a point')
        if(own)assert.equal(color.getX(k),q.geometry.attributes.color.getX(i))
      }
    }
    for(const q of pieces)if(q.kind!=='wiper'){at(q,true,!q.fast);if(q.kind==='wheel')at(q,false,q.fast)}
    for(const q of wipers)at(q,true,true)
    assert.equal(k,position.count)
  }
  check()
  for(const [i,q] of pieces.entries()){q.m.quaternion.setFromEuler(e.set(.3+i,.1*i,0,'YXZ'));q.m.position.y+=.04;q.fast=i%2===0}
  check()
  mesh.onBeforeShadow();assert.equal(shape.drawRange.count,shape.userData.casts);mesh.onAfterShadow();assert.equal(shape.drawRange.count,Infinity)
  // Read without its joints it lies where it does at rest; the further maps of the sun leave it out.
  assert.deepEqual(mesh.applyBoneTransform(0,new T.Vector3(1,2,3)).toArray(),[1,2,3]);assert.equal(mesh.userData.farShadow,false)
  const box=new T.Box3().setFromObject(mesh);assert.ok(box.max.x-box.min.x>1.4&&box.max.y<1.8&&box.min.y>-.05)
  let gone=0;shape.addEventListener('dispose',()=>gone++);geo.dispose();assert.equal(gone,1)
  mesh.dispose();dispose(o)
})
test('B1982: the wheels of a broken car and a wreck wear the same paint as any, and their programs are made before play',async()=>{
  const {turnedSamples,joined}=await import('../public/pieces.js'),{painted,turned}=await import('../public/prims-art.js'),{breakage}=await import('../public/art.js')
  const root=new T.Group(),paint=turned(painted),bodyIn=o=>{let m;o.traverse(q=>{if(!m&&q.geometry?.userData.pieces)m=q});return m.material}
  const broken=bodyIn(breakage(vehicle(root,'Car'),1,1)),wreck=bodyIn(vehicle(root,'Car',undefined,3))
  for(const m of [broken,wreck]){assert.notEqual(m,painted);assert.equal(turned(m),paint);assert.equal(turned(m,true),m,'a bar with a lamp on it keeps its own')}
  const own=new T.MeshBasicMaterial();assert.equal(turned(own),own)
  const [whole,fading]=turnedSamples();assert.equal(whole.material,paint);assert.ok(fading.material.customProgramCacheKey().endsWith('|b1647u'))
  for(const m of [whole,fading]){assert.equal(m.frustumCulled,false);assert.equal(m.castShadow,true)}
  // Of all that has wheels, none asks for more joints than a program has room for (webgpu-patch.js boneRoom), and all lie alike in memory.
  const lie=g=>Object.entries(g.attributes).map(([k,a])=>k+a.array.constructor.name+a.itemSize).sort().join()
  for(const type of ['Car','Van','Truck','Rig','Timber','Moto','Bike','Kick','Quad']){
    let geo=null;try{vehicle(root,type).traverse(q=>{if(!geo&&q.geometry?.userData.pieces)geo=q.geometry})}catch{}
    if(!geo)continue
    const cut=split(geo),shape=joined(cut);let most=0;for(const i of shape.attributes.skinIndex.array)most=Math.max(most,i)
    assert.ok(most<32,type+' '+most);assert.equal(lie(shape),lie(whole.geometry),type)
  }
})
