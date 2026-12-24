import test from 'node:test'
import assert from 'node:assert/strict'
import {T,batch,dispose,box} from '../public/art.js'
import {grove,swaps} from '../public/grove.js'
import {nearBox,sunBox} from '../public/shadow-rules.js'

test('trees share one mesh per species per tile and preserve terrain and collision positions',()=>{
  const a=new T.Group(),b=new T.Group(),hits=[]
  const ground=(x,z)=>x-z
  grove(a,[],ground,()=>{})
  assert.equal(a.children.length,0)
  grove(a,[[0,0],[10,4]],ground,(...hit)=>hits.push(hit))
  grove(b,[[10,4]],ground,()=>{})
  batch(a)
  const [mesh]=a.children
  assert.equal(a.children.length,1)
  assert.equal(mesh.count,2)
  const m=new T.Matrix4()
  mesh.getMatrixAt(1,m)
  assert.deepEqual(new T.Vector3().setFromMatrixPosition(m).toArray(),[10,6,4])
  assert.deepEqual(hits,[[0,0,5],[10,4,12]])
  // B1385: one shape for two meshes makes the graphics card set up the data again for each, every frame.
  assert.notEqual(mesh.geometry,b.children[0].geometry)
  assert.deepEqual(mesh.geometry.attributes.position.array,b.children[0].geometry.attributes.position.array)
  assert.equal(mesh.material,b.children[0].material)
  let released=false
  mesh.geometry.addEventListener('dispose',()=>{released=true})
  dispose(a)
  assert.equal(released,true)
  dispose(b)
})

test('B1345: distant woods switch as a group, respect zoom and release both shapes',()=>{
  for(const kind of ['broadleaf','birch','spruce','bush']){
    const g=new T.Group()
    grove(g,[[1,0,kind],[125,0,kind]],()=>0,()=>{})
    const [mesh]=g.children,full=mesh.geometry
    let now=0
    const move=(x,zoom=false,after=1)=>mesh.userData.treeRange({x,z:0},false,zoom,105,now+=after)
    move(1)
    assert.equal(mesh.geometry,full)
    move(215);move(233,false,.1);move(233,false,.3)
    const pair=mesh.geometry
    assert.notEqual(pair,full)
    const fade=pair.attributes.treeFade
    assert.ok(fade.array[0]>40&&fade.array[0]<90)
    assert.equal(fade.array.at(-1),-fade.array[0])
    move(250)
    const simple=mesh.geometry
    assert.ok(simple.attributes.position.count<full.attributes.position.count)
    assert.equal(simple.attributes.position.count,simple.attributes.color.count)
    assert.equal(mesh.count,2)
    move(227,false,.1)
    assert.equal(mesh.geometry,pair)
    assert.equal(pair.attributes.position.count,full.attributes.position.count+simple.attributes.position.count)
    move(227,true)
    assert.equal(mesh.geometry,full)
    move(250)
    assert.equal(mesh.geometry,simple)
    move(215)
    assert.equal(mesh.geometry,full)
    if(kind==='spruce')move(300)
    if(kind==='birch')move(233,false,.1)
    let freed=0
    full.addEventListener('dispose',()=>freed++)
    pair.addEventListener('dispose',()=>freed++)
    simple.addEventListener('dispose',()=>freed++)
    dispose(g)
    assert.equal(freed,3)
  }
})

test('B1346: complementary coverage increases gradually by time without rewriting the instance transforms',()=>{
  const g=new T.Group()
  grove(g,[[1,0,'spruce']],()=>0,()=>{})
  const [mesh]=g.children,full=mesh.geometry,version=mesh.instanceMatrix.version
  let last=0
  const sun={x:0,y:.83,z:Math.sqrt(1-.83*.83)},{distance,far}=sunBox(.83),box=nearBox({x:105,y:0,z:0},sun,distance,far)
  mesh.userData.treeRange({x:101,z:0},box,false,105,0)
  for(let now=.05;now<.6;now+=.05){
    mesh.userData.treeRange({x:110,z:0},box,false,105,now)
    const {treeFade:fade,position}=mesh.geometry.attributes
    const share=fade.array[0]
    assert.ok(share>=last&&share-last<=16)
    assert.equal(fade.count,position.count)
    assert.ok(fade.array.every((value,i)=>value===(i<full.attributes.position.count?share:-share)))
    assert.equal(mesh.castShadow,false)
    assert.equal(mesh.instanceMatrix.version,version)
    last=share
  }
  dispose(g)
})

test('B1216, B1986: only the shadow draw is short, with colours intact after moving and as the sun goes down',()=>{
  const g=new T.Group(),hits=[]
  grove(g,[[91,0,'broadleaf'],[38,0,'broadleaf'],[1,0,'broadleaf'],[16,0,'bush']],()=>0,(...hit)=>hits.push(hit))
  const [trees,bush]=g.children
  const colours=()=>new Map(Array.from({length:trees.count},(_,i)=>{
    const m=new T.Matrix4(),c=new T.Color()
    trees.getMatrixAt(i,m);trees.getColorAt(i,c)
    return [m.elements[12],c.getHex()]
  }))
  const initial=colours()
  // The sun in the west (-x), so high over it.
  let box=null
  function shadows(mesh,x,up=.83){
    const way={x:-Math.sqrt(1-up*up),y:up,z:0},{distance,far}=sunBox(up)
    box=nearBox({x,y:0,z:0},way,distance,far,false,box)
    mesh.userData.treeRange({x,y:0,z:0},box)
    if(!mesh.castShadow)return []
    mesh.onBeforeShadow()
    const result=Array.from({length:mesh.count},(_,i)=>{
      const m=new T.Matrix4();mesh.getMatrixAt(i,m);return m.elements[12]
    })
    mesh.onAfterShadow()
    return result.sort((a,b)=>a-b)
  }
  assert.deepEqual(shadows(trees,0),[1,38])
  const version=trees.instanceMatrix.version
  assert.deepEqual(shadows(trees,1),[1,38])
  assert.equal(trees.instanceMatrix.version,version)
  assert.deepEqual(shadows(trees,1,.2),[1,38]) // down the sun's way the map ends 78 m off: the light's far plane
  assert.deepEqual(shadows(trees,250),[])
  assert.deepEqual(shadows(trees,95),[91])
  // Low in the west the tree 60 m towards the sun casts to the player's feet and into the map: it was left out past 48 m.
  assert.deepEqual(shadows(trees,98),[91])
  assert.deepEqual(shadows(trees,98,.2),[38,91])
  assert.deepEqual(shadows(bush,80),[])
  assert.deepEqual(shadows(bush,0),[16])
  assert.deepEqual(colours(),initial)
  assert.equal(hits.length,3)
  assert.ok(trees.receiveShadow&&bush.receiveShadow)
  dispose(g)
})

test('B1350: a city tile fills three by three bins and every breakable keeps its own instance',()=>{
  const g=new T.Group(),things=[],axis=[-150,-51,-50,49,50,149]
  g.position.set(-600,0,300)
  for(const x of axis)for(const z of axis){
    const thing={parts:[]}
    box(g,0xffffff,x,3,z,1,1,1).userData.thing=thing
    things.push(thing)
  }
  batch(g,100,null,0) // B1704: 0, no squares sharing a mesh (batch.test.mjs)
  assert.equal(g.children.length,9)
  assert.ok(g.children.every(m=>m.isInstancedMesh&&m.count===4&&m.castShadow&&m.receiveShadow))
  const pose=new T.Matrix4(),point=new T.Vector3()
  assert.deepEqual(things.map(({parts})=>{
    assert.equal(parts.length,1)
    const [{mesh,i}]=parts
    mesh.getMatrixAt(i,pose)
    return point.setFromMatrixPosition(pose).toArray()
  }),axis.flatMap(x=>axis.map(z=>[x,3,z])))
  dispose(g)
})

test('street tree species depend on position, independent of tile order',()=>{
  const points=Array.from({length:44},(_,x)=>[x,0])
  function layout(trees){
    const root=new T.Group(),species=new Map()
    grove(root,trees,()=>0,()=>{})
    assert.equal(root.children.length,3)
    for(const mesh of root.children){
      assert.ok(mesh.isInstancedMesh)
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
      const m=new T.Matrix4()
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,m)
        species.set(m.elements[12],mesh.name)
      }
    }
    assert.equal(species.size,trees.length)
    dispose(root)
    return species
  }
  assert.deepEqual(layout(points),layout(points.slice().reverse()))
})

test('B1385: things and trees far apart are drawn apart, so those out of sight can be left out',()=>{
  const g=new T.Group();g.position.x=300
  for(const x of [5,20,130])box(g,0xffffff,x,0,5,1,1,1)
  batch(g,100,null,0)
  assert.deepEqual(g.children.map(m=>m.count).sort(),[1,2])
  const whole=new T.Group();for(const x of [5,20,130])box(whole,0xffffff,x,0,5,1,1,1)
  batch(whole);assert.deepEqual(whole.children.map(m=>m.count),[3])
  const wood=new T.Group();grove(wood,[[0,0],[0,200],[0,11]],()=>0,()=>{})
  assert.equal(wood.children.reduce((n,m)=>n+m.count,0),3);assert.ok(wood.children.length>=2)
  for(const m of wood.children){m.computeBoundingSphere();assert.ok(m.boundingSphere.radius<80)}
})

test('B1837 a wood swaps at once while the program of its cross-fade is still being made, and fades from then on', ()=>{
  const g=new T.Group();grove(g,[[1,0,'broadleaf'],[125,0,'broadleaf']],()=>0,()=>{})
  const [mesh]=g.children,full=mesh.geometry,own=mesh.material
  let now=0,asked=0,ready=false
  const move=(x,after=1)=>mesh.userData.treeRange({x,z:0},false,false,105,now+=after)
  swaps.ready=(o,paint)=>{asked++;assert.equal(o,mesh);assert.notEqual(paint,own);return ready}
  try{
    move(1);move(215);move(233,.1);move(233,.3)
    assert.ok(asked>0);assert.notEqual(mesh.geometry,full)
    assert.equal(mesh.geometry.attributes.treeFade,undefined,'the plain far shape, not the pair');assert.equal(mesh.userData.distant,true)
    ready=true;move(215);move(227,.1)
    move(233,.1);move(233,.3)
    assert.ok(mesh.geometry.attributes.treeFade,'the pair')
  }finally{swaps.ready=null}
})
