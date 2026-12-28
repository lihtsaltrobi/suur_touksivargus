// B1704: fewer draws for the same picture: the small things of a tile share meshes, the bus stops' boards go along with
// them, a junction's lights are two meshes, a far animal is one, and wipers at rest stay in the body.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,batch,dispose,box,cyl,twoSided} from '../public/art.js'
import {leave,clearing,leftOver} from '../public/prims-art.js'
import {together,most} from '../public/batch-rules.js'
import {thing,stand} from '../public/thing-rules.js'
import {lightArt,shows,showWalk,signalLamps} from '../public/jams-art.js'
import {without} from '../public/street-model.js' // B1825: these are the shapes drawn when its file is missing
import {animal,wholeOf} from '../public/animals.js'
import {split} from '../public/pieces.js'
import {wipe,wipes,sweep} from '../public/parts-rules.js'
import {bareModel} from '../public/vehicles-art.js'
import {fakeCanvas} from './helpers/canvas.mjs'

const close=(a,b,e=1e-5)=>Math.abs(a-b)<e
const grid=(n,k=3)=>Array.from({length:k*k},(_,q)=>({i:Math.floor(q/k),j:q%k,n}))
test('squares with little in them share a mesh, a full one keeps its own, and none is lost or split',()=>{
  assert.deepEqual(together(grid(20),24).map(l=>l.length),[9])
  const full=together(grid(most),1)
  assert.equal(full.length,9)
  const mixed=grid(10);mixed[4].n=5000
  const out=together(mixed,24)
  assert.deepEqual(out.flat().sort((a,b)=>a-b),mixed.map((c,k)=>k))
  assert.ok(out.some(l=>l.length===1&&l[0]===4)&&out.length<=3)
  for(const l of out)assert.ok(l.length===1||l.reduce((s,k)=>s+mixed[k].n*24,0)<=most)
  // Those that go together are neighbours: each stands by the one before it.
  for(const l of together(grid(200),24))for(let k=1;k<l.length;k++){
    const a=grid(1)[l[k-1]],b=grid(1)[l[k]];assert.equal(Math.abs(a.i-b.i)+Math.abs(a.j-b.j),1)
  }
  assert.equal(together(grid(1),24,0).length,9,'0 keeps every square apart')
  assert.deepEqual(together([],24),[])
})
test('a tile with a few things is one mesh a shape; every part of a breakable is found where it stood',()=>{
  const g=new T.Group(),q={parts:[]};g.position.set(300,0,0)
  for(const x of [-140,0,140])for(const z of [-140,0,140]){box(g,0xffffff,x,1,z,1,2,1);cyl(g,0x202020,x,3,z,.1,4,.1)}
  g.children[4].userData.thing=q;const {x,z}=g.children[4].position
  batch(g,100)
  assert.deepEqual(g.children.map(m=>m.count),[9,9])
  const m=new T.Matrix4();q.parts[0].mesh.getMatrixAt(q.parts[0].i,m)
  assert.deepEqual([m.elements[12],m.elements[14]],[x,z])
  dispose(g)
})

test("a bus stop's boards join one mesh, and the stop knows its corners there",async()=>{
  globalThis.document=fakeCanvas()
  try{
    const {spot,quadOf,materialOf,hold,spotsOf,atlasInfo}=await import('../public/sign-atlas.js')
    const g=new T.Group(),t={props:[],things:[]},stops=[]
    for(const [k,x] of [[0,-120],[1,130]]){
      const at=new T.Group();at.position.set(x,2,10);at.rotation.y=.4;g.add(at)
      box(at,0x59636b,0,1.5,0,.1,3,.1)
      for(const a of [0,Math.PI]){
        const s=spot('board'+k,64,16,()=>{},{back:'#ffffff',ink:'#ffffff',solid:true}),m=new T.Mesh(quadOf(s),materialOf(s))
        hold(m,[s]);m.position.y=2.3;m.rotation.y=a;m.scale.set(1.5,.32,1);at.add(m)
      }
      stops.push(stand(t,thing('stop',x,2,10),[...at.children]))
    }
    g.updateMatrixWorld(true)
    const want=stops.map(q=>q.meshes.slice(1).map(m=>[0,2,1,3].map(k=>new T.Vector3().fromBufferAttribute(m.geometry.attributes.position,k).applyMatrix4(m.matrixWorld))))
    batch(g,100)
    const signs=g.children.filter(m=>m.name==='signs')
    assert.equal(signs.length,1);const [mesh]=signs
    assert.equal(spotsOf(mesh).length,4);assert.ok(!mesh.material.transparent)
    stops.forEach((q,i)=>{
      assert.equal(q.parts.length,1);assert.equal(q.meshes.length,1);assert.equal(q.plates.length,2)
      q.plates.forEach((p,side)=>{
        assert.equal(p.mesh,mesh);assert.equal(p.count,4)
        want[i][side].forEach((v,k)=>{
          const got=new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,p.from+k).add(mesh.position)
          assert.ok(got.distanceTo(v)<1e-4,i+' '+side+' '+k)
        })
      })
    })
    // The index things.js draws a plate with that flies off (pieces()) is the one the mesh has.
    assert.deepEqual([...mesh.geometry.index.array.slice(0,6)],[0,1,2,2,1,3])
    // A tile that goes frees all of it: the joined boxes, the boards and the junction's posts and lamps.
    without(()=>lightArt(g,[{arms:[{pole:{x:5,z:0,a:0}}]}],()=>0))
    const own=g.children.filter(m=>m.isMesh&&(m.isInstancedMesh||m.userData.tileGeometry)),freed=new Set()
    assert.equal(own.length,4)
    for(const m of own){m.geometry.addEventListener('dispose',()=>freed.add(m));m.addEventListener('dispose',()=>freed.add(m))}
    dispose(g);assert.equal(freed.size,own.length);assert.equal(atlasInfo().spots,0)
  }finally{delete globalThis.document}
})

test("a junction's posts are one mesh and its lamps another, each lit on its own",()=>{
  const g=new T.Group(),signals=[{arms:[{pole:{x:5,z:0,a:0}},{pole:null},{pole:{x:0,z:7,a:Math.PI/2}}],walks:[{x:-3,z:2,a:Math.PI}]}]
  const lamps=without(()=>lightArt(g,signals,(x,z)=>x/10))
  assert.equal(g.children.length,2);assert.equal(lamps.count,8)
  const posts=g.children.find(o=>!o.isInstancedMesh);assert.ok(!posts.castShadow&&posts.userData.tileGeometry)
  posts.geometry.computeBoundingBox();assert.ok(close(posts.geometry.boundingBox.max.y,.5+3.56)&&close(posts.geometry.boundingBox.min.y,-.3))
  for(let i=0;i<posts.geometry.attributes.normal.count;i++)assert.ok(close(new T.Vector3().fromBufferAttribute(posts.geometry.attributes.normal,i).length(),1))
  const [a,,b]=signals[0].arms,[w]=signals[0].walks,m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),c=new T.Color()
  assert.deepEqual([a.lamps.at,b.lamps.at,w.lamps.at],[0,3,6])
  lamps.getMatrixAt(3,m);m.decompose(p,q,s)
  assert.ok(close(p.x,.14)&&close(p.y,3.37)&&close(p.z,7));assert.ok(close(s.x,.22)&&close(s.y,.22)&&close(s.z,.05))
  lamps.getMatrixAt(7,m);m.decompose(p,q,s)
  assert.ok(close(p.x,-3)&&close(p.y,2.31-.3)&&close(p.z,2-.11));assert.ok(close(s.x,.2)&&close(s.z,.04))
  shows(b,'red');showWalk(w,'walk')
  lamps.getColorAt(3,c);assert.ok(c.getHex()===signalLamps.colours[0].getHex())
  lamps.getColorAt(0,c);assert.notEqual(c.getHex(),signalLamps.colours[0].getHex())
  lamps.getColorAt(7,c);assert.equal(c.getHex(),0x40ff80)
  assert.equal(lightArt(new T.Group(),[{arms:[],walks:[]}],()=>0),null)
})

test('a street animal has a one-piece double as it stands; a pet has none',()=>{
  const g=new T.Group();g.position.x=50
  for(const kind of ['cat','dog','hare','squirrel']){
    const a=animal(g,kind,0),b=animal(g,kind,0),[whole]=wholeOf(a);a.position.set(3,0,1)
    assert.equal(whole.geometry,wholeOf(b)[0].geometry);assert.equal(whole.parent,a);assert.ok(!a.children.includes(whole))
    g.updateMatrixWorld(true)
    const inv=a.matrixWorld.clone().invert(),want=new T.Box3(),v=new T.Vector3();let n=0
    b.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count})
    assert.equal(whole.geometry.attributes.position.count,n);assert.equal(whole.geometry.attributes.color.count,n)
    a.traverse(o=>{if(o.isMesh)for(let i=0;i<o.geometry.attributes.position.count;i++)want.expandByPoint(v.fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv))})
    whole.geometry.computeBoundingBox();const got=whole.geometry.boundingBox
    assert.ok(got.min.distanceTo(want.min)<1e-3&&got.max.distanceTo(want.max)<1e-3,kind)
  }
  assert.equal(wholeOf(animal(g,'cat',0,{size:1})),undefined)
})

test('a plate with two faces shows its picture the right way round on both',()=>{
  const geo=twoSided(.8,.2,.1),{position:p,normal:n,uv}=geo.attributes,v=k=>new T.Vector3().fromBufferAttribute(p,k)
  for(let k=0;k<8;k++){
    const out=n.getZ(k);assert.ok(close(Math.abs(out),1)&&close(p.getZ(k),out*.1))
    assert.ok(close(p.getX(k)*out,.8*(uv.getX(k)-.5)))
  }
  for(let i=0;i<geo.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(k=>geo.index.getX(i+k)),face=v(b).sub(v(a)).cross(v(c).sub(v(a)))
    assert.ok(face.z*n.getZ(a)>0)
  }
})

test('wipers at rest stay in the body until it rains',()=>{
  const geo=bareModel('Car',0x123456).children[0].geometry,wet=split(geo),dry=split(geo,true)
  const kinds=cut=>cut.pieces.map(q=>q.kind).sort().join()
  assert.equal(kinds(wet),'wheel,wheel,wheel,wheel,wiper,wiper');assert.equal(kinds(dry),'wheel,wheel,wheel,wheel')
  const corners=cut=>cut.rest.attributes.position.count+cut.pieces.reduce((s,q)=>s+q.geometry.attributes.position.count,0)
  assert.equal(corners(wet),geo.attributes.position.count);assert.equal(corners(dry),corners(wet))
  assert.equal(split(geo,true),dry);assert.equal(split(geo),wet)
  // At rest the arm lies where the body has it.
  assert.ok(!wipes(0)&&!wipes(.04)&&wipes(.05));assert.equal(sweep(wipe(0,0,.1)),0)
})
test('what is marked as casting no shadow casts none once merged, and every part is still drawn (B1816)',()=>{
  const g=new T.Group(),q={parts:[]}
  const wire=box(g,0x232e39,0,6,0,.05,.05,30);wire.castShadow=false;wire.userData.thing=q
  for(const x of [-9,9])box(g,0x47535d,x,3,0,.2,6,.2)
  for(const x of [-3,3])cyl(g,0x47535d,x,6,0,.05,8,.05).castShadow=false
  batch(g,100)
  const boxes=g.children.find(m=>m.count===3),cables=g.children.find(m=>m.count===2),m=new T.Matrix4()
  boxes.onBeforeShadow();assert.equal(boxes.count,2);boxes.onAfterShadow();assert.equal(boxes.count,3)
  for(let i=0;i<2;i++){boxes.getMatrixAt(i,m);assert.equal(Math.abs(m.elements[12]),9,'the posts come first')}
  assert.equal(q.parts[0].i,2);assert.ok(boxes.castShadow&&!cables.castShadow)
  // Hidden down to fewer than cast (nothing does so now), the count is not raised.
  boxes.count=1;boxes.onBeforeShadow();assert.equal(boxes.count,1);boxes.onAfterShadow();assert.equal(boxes.count,1)
})
test('B1982: of a tile left behind each thing is thrown away, and none of them leads to the others any more',()=>{
  const scene=new T.Scene(),g=new T.Group(),inner=new T.Group(),ended=[],mesh=n=>{const m=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());m.name=n;m.userData.tileGeometry=true;m.geometry.addEventListener('dispose',()=>ended.push(n));return m}
  const a=mesh('a'),b=mesh('b'),c=mesh('c');scene.add(g);g.add(a,inner);inner.add(b,c)
  leave(g);assert.equal(g.parent,null);assert.equal(a.parent,null);assert.equal(inner.parent,null);assert.equal(b.parent,inner,'a part stays whole')
  assert.equal(g.children.length,0);while(leftOver())clearing(5);assert.deepEqual(ended.sort(),['a','b','c']);assert.equal(scene.children.length,0)
})
