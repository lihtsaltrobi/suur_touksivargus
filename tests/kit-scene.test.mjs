// B2299: our own scene, materials, pictures and ray hits against three.js's: the same calls on both must leave the same numbers, to the last bit.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.core.min.js'
import * as K from '../public/kit/three.js'

// ---- how two things are compared: field by field, under names, without what is counted or made at random ----
const skip=new Set(['id','uuid','_uuid','parent','twin','_listeners','_listenersByType'])
function plain(v,seen=new Map(),depth=0){
  if(typeof v==='number')return Object.is(v,-0)?'-0':Number.isFinite(v)?v:String(v)
  if(typeof v==='function')return 'fn'
  if(v===null||typeof v!=='object')return v===undefined?'undefined':v
  if(seen.has(v))return '#'+seen.get(v)
  seen.set(v,seen.size)
  if(ArrayBuffer.isView(v))return v.constructor.name+':'+Buffer.from(v.buffer,v.byteOffset,v.byteLength).toString('base64')
  if(Array.isArray(v))return v.map(q=>plain(q,seen,depth+1))
  const out={}
  for(const k of Object.keys(v))if(!skip.has(k)&&!(/^is[A-Z]/.test(k)&&v[k]===true))out[k]=plain(v[k],seen,depth+1) // the marks may be on the class
  return out
}
const same=(k,t,what)=>assert.deepEqual(plain(k),plain(t),what)
const both=(fn,what)=>same(fn(K),fn(T),what)
// the same made-up numbers for both sides
const dice=seed=>()=>{seed=seed*16807%2147483647;return seed/2147483647}
const spread=(r,by)=>(r()-.5)*by

const materials=['Material','MeshBasicMaterial','MeshLambertMaterial','MeshStandardMaterial','MeshPhysicalMaterial','MeshMatcapMaterial','MeshDepthMaterial','ShaderMaterial','LineBasicMaterial','PointsMaterial','SpriteMaterial']
const things=['Object3D','Group','Bone','Scene','Mesh','SkinnedMesh','Line','LineSegments','LineLoop','Points','Sprite','Camera','PerspectiveCamera','OrthographicCamera','Light','DirectionalLight','HemisphereLight','PointLight',
  'SpotLight','AmbientLight','LightProbe']

test('new things and surfaces have the same fields in the same order, and the same methods',()=>{
  const own=o=>Object.keys(o).filter(q=>q!=='uuid'&&q!=='_listeners') // (who listens has a field from the start with us)
  for(const n of [...materials,...things]){
    const k=new K[n](),t=new T[n]()
    assert.deepEqual(own(k),own(t),n)
    for(const m of Object.keys(t))if(/^is[A-Z]/.test(m))assert.equal(k[m],t[m],n+'.'+m)
    same(k,t,n)
    for(let p=T[n].prototype;p&&p!==Object.prototype;p=Object.getPrototypeOf(p))for(const m of Object.getOwnPropertyNames(p)){
      if(['toJSON','fromJSON','constructor','getMorphAt','setMorphAt','setFromXRController','normalizeSkinWeights'].includes(m))continue
      assert.ok(m in K[n].prototype,n+'.'+m)
    }
  }
})
test('a surface with values, its copy and its versions',()=>{
  for(const n of materials)both(L=>{
    const m=new L[n]({opacity:.4,transparent:true,side:L.DoubleSide,depthWrite:false,name:'x',alphaTest:.3,userData:{a:[1,2]}})
    m.clippingPlanes=[new L.Plane(new L.Vector3(0,1,0),2)]
    if(m.color)m.color.set(0x3366aa)
    if(m.emissive){m.emissive.set('#ff8800');m.emissiveIntensity=2}
    if(m.normalScale)m.normalScale.set(.5,-1)
    if(m.envMapRotation)m.envMapRotation.set(.1,.2,.3)
    if(n==='MeshPhysicalMaterial'){m.clearcoat=.5;m.transmission=.2;m.reflectivity=.3;m.sheenColor.set(0x123456);m.iridescenceThicknessRange=[1,2]}
    if(n==='ShaderMaterial'){m.uniforms={a:{value:new L.Color(.1,.2,.3)},b:{value:[1,2]},c:{value:null},d:{value:4}};m.defines={X:1}}
    m.needsUpdate=true
    const c=m.clone(),v=m.version
    m.alphaTest=0;m.alphaTest=0
    return [m,c,v,m.version,c.constructor===L[n]]
  },n)
})
test('pictures: what the game makes, copies, moves and draws into',()=>{
  both(L=>[new L.Texture(),new L.Texture({width:4,height:3},undefined,L.RepeatWrapping),new L.DataTexture(new Uint8Array(16),2,2,L.RGBAFormat),new L.CanvasTexture({width:8,height:2}),new L.DepthTexture(5,6,L.FloatType)])
  both(L=>{
    const t=new L.CanvasTexture({width:8,height:2});t.repeat.set(2,3);t.offset.set(.1,.2);t.rotation=.4;t.center.set(.5,.5);t.wrapS=L.RepeatWrapping;t.wrapT=L.MirroredRepeatWrapping;t.updateMatrix();t.colorSpace=L.SRGBColorSpace
    const c=t.clone(),d=new L.DepthTexture(5,6);d.compareFunction=L.LessEqualCompare
    return [t,c,c.source===t.source,t.transformUv(new L.Vector2(.3,.9)),d.clone(),[t.width,t.height,t.depth]]
  })
  both(L=>{
    const r=new L.WebGLRenderTarget(8,4,{type:L.HalfFloatType,samples:4,count:2,magFilter:L.NearestFilter,depthTexture:new L.DepthTexture(8,4)}),c=r.clone();let gone=0
    r.addEventListener('dispose',()=>gone++);r.setSize(8,4);r.setSize(6,2)
    return [r,c,gone,r.texture===r.textures[0]]
  })
})

const world=(L,seed,n=40)=>{
  const r=dice(seed),root=new L.Scene(),all=[root]
  for(let i=0;i<n;i++){
    const o=new (r()<.5?L.Group:L.Object3D)();o.name='n'+i
    o.position.set(spread(r,50),spread(r,9),spread(r,50));o.rotation.set(spread(r,6),spread(r,6),spread(r,6));if(r()<.3)o.scale.set(.5+r(),.5+r(),.5+r())
    all[Math.floor(r()*all.length)].add(o);all.push(o)
  }
  return {root,all,r}
}
test('the family and the places: turning, moving, looking, taking over',()=>{
  for(let seed=1;seed<30;seed++)both(L=>{
    const {root,all,r}=world(L,seed),out=[];let heard=0
    root.addEventListener('childadded',()=>heard++);root.addEventListener('childremoved',()=>heard++)
    root.updateMatrixWorld()
    const some=()=>all[1+Math.floor(r()*(all.length-1))]
    some().lookAt(r()*9,r()*9,r()*9);some().lookAt(new L.Vector3(1,2,3));some().rotateX(r()).rotateY(r()).rotateZ(r());some().translateX(r()).translateY(r()).translateZ(r())
    some().rotateOnWorldAxis(new L.Vector3(0,0,1),r());some().applyQuaternion(new L.Quaternion(0,.6,0,.8));some().applyMatrix4(new L.Matrix4().makeRotationY(r()));some().quaternion.set(.1,.2,.3,.9).normalize()
    const a=some();let b=some();if(b!==a){let p=b;while(p&&p!==a)p=p.parent;if(!p)b.attach(a)}
    root.add(some());some().removeFromParent()
    root.updateMatrixWorld();some().updateWorldMatrix(true,true)
    const q=some()
    out.push(q.getWorldPosition(new L.Vector3()),q.getWorldQuaternion(new L.Quaternion()),q.getWorldScale(new L.Vector3()),q.getWorldDirection(new L.Vector3()),q.localToWorld(new L.Vector3(1,2,3)),q.worldToLocal(new L.Vector3(1,2,3)))
    out.push(root.getObjectByName('n7')?.name,root.getObjectsByProperty('type','Group').length,heard);let c=0;all[3].visible=false;root.traverseVisible(()=>c++);q.traverseAncestors(()=>c+=100);out.push(c)
    return [root,out,root.clone(),q.clone(false)]
  },'seed '+seed)
})
test('eyes and lights',()=>{
  both(L=>{
    const c=new L.PerspectiveCamera(63,1.7,.3,900);c.zoom=1.3;c.filmOffset=2;c.position.set(3,4,5);c.lookAt(0,1,0);c.setViewOffset(1920,1080,100,50,640,360);c.updateMatrixWorld()
    const o=new L.OrthographicCamera(-20,30,12,-9,1,300);o.zoom=2;o.setViewOffset(100,80,10,20,30,40);const o2=o.clone();o.clearViewOffset()
    return [c,c.clone(),c.getEffectiveFOV(),c.getFocalLength(),c.getViewSize(7,new L.Vector2()),c.getWorldDirection(new L.Vector3()),o,o2]
  })
  both(L=>{
    const scene=new L.Scene(),sun=new L.DirectionalLight(0xffeecc,2),spot=new L.SpotLight(0xff0000,3,40,.4,.2),lamp=new L.PointLight(0x00ff00,4,9),sky=new L.HemisphereLight(0xffffff,0x224466,.7),all=new L.LightProbe()
    all.sh.coefficients[2].set(1,2,3);all.sh.scale(.5);sun.position.set(40,80,20);sun.shadow.mapSize.set(2048,1024);sun.shadow.camera.left=-9;sun.shadow.camera.updateProjectionMatrix();spot.position.set(3,9,3);lamp.power=12
    scene.add(sun,sun.target,spot,spot.target,lamp,sky,all,new L.AmbientLight(0x111111));scene.fog=new L.Fog(0x8899aa,5,60);scene.updateMatrixWorld();sun.shadow.updateMatrices(sun);spot.shadow.updateMatrices(spot)
    return [scene,sun.clone(),spot.clone(),lamp.clone(),sky.clone(),all.clone(),scene.clone(),sun.shadow.getFrustum(),spot.power]
  })
})

const shape=(L,seed,indexed,extra)=>{
  const r=dice(seed),n=60,p=new Float32Array(n*3).map(()=>spread(r,4)),g=new L.BufferGeometry()
  g.setAttribute('position',new L.BufferAttribute(p,3))
  if(extra){g.setAttribute('uv',new L.BufferAttribute(new Float32Array(n*2).map(()=>r()),2));g.setAttribute('normal',new L.BufferAttribute(new Float32Array(n*3).map(()=>spread(r,2)),3))}
  if(indexed)g.setIndex(Array.from({length:90},()=>Math.floor(r()*n)))
  return g
}
const rays=(L,seed,near=0,far=Infinity)=>{const r=dice(seed);return Array.from({length:12},()=>{const c=new L.Raycaster(new L.Vector3(spread(r,9),spread(r,9),spread(r,9)),new L.Vector3(spread(r,2),spread(r,2),spread(r,2)).normalize(),near,far);c.params.Line.threshold=.3;c.params.Points.threshold=.4;return c})}
// a hit without the thing itself: only its name
const told=hits=>hits.map(h=>({...h,object:h.object.name}))
test('rays: meshes, groups, copies, lines, dots, signs',()=>{
  let met=0
  for(let seed=1;seed<14;seed++)both(L=>{
    const r=dice(seed*7),root=new L.Group(),put=(o,name)=>{o.name=name;o.position.set(spread(r,3),spread(r,3),spread(r,3));o.rotation.set(spread(r,6),spread(r,6),0);o.scale.setScalar(.6+r());root.add(o);return o}
    put(new L.Mesh(shape(L,seed,true,true),new L.MeshBasicMaterial({side:[L.FrontSide,L.BackSide,L.DoubleSide][seed%3]})),'indexed')
    const g=shape(L,seed+1,false);g.setDrawRange(6,30);g.computeBoundingBox();put(new L.Mesh(g,new L.MeshBasicMaterial({side:L.DoubleSide})),'plain')
    const parts=shape(L,seed+2,true);parts.addGroup(0,30,0);parts.addGroup(30,45,1);put(new L.Mesh(parts,[new L.MeshBasicMaterial({side:L.DoubleSide}),new L.MeshBasicMaterial()]),'groups')
    const many=put(new L.InstancedMesh(shape(L,seed+3,true),new L.MeshBasicMaterial({side:L.DoubleSide}),4),'copies'),m=new L.Matrix4()
    for(let i=0;i<4;i++){many.setMatrixAt(i,m.makeRotationY(i).setPosition(spread(r,4),0,spread(r,4)));many.setColorAt(i,new L.Color(i/4,1,0))}
    many.computeBoundingBox()
    put(new L.Line(shape(L,seed+4,false),new L.LineBasicMaterial()).computeLineDistances(),'line');put(new L.LineSegments(shape(L,seed+5,false)).computeLineDistances(),'segments');put(new L.LineLoop(shape(L,seed+6,true)),'loop')
    put(new L.Points(shape(L,seed+7,seed%2===0)),'dots')
    const sign=put(new L.Sprite(new L.SpriteMaterial({rotation:seed%2?.7:0,sizeAttenuation:seed%3>0})),'sign');sign.scale.set(5,4,1)
    const eye=new L.PerspectiveCamera(60,1.5,.1,100);eye.position.set(0,2,12);eye.lookAt(0,0,0);root.updateMatrixWorld(true);eye.updateMatrixWorld()
    const found=[...rays(L,seed),...rays(L,seed+50,1,6)].map(c=>{c.camera=eye;return told(c.intersectObject(root))})
    const c=new L.Raycaster();c.setFromCamera(new L.Vector2(.05,-.02),eye);found.push(told(c.intersectObjects([root])));const o=new L.OrthographicCamera(-5,5,5,-5,.1,50);o.position.z=9;o.updateMatrixWorld();c.setFromCamera(new L.Vector2(.1,.1),o);found.push(told(c.intersectObjects(root.children,false)))
    if(L===K)met+=found.flat().length
    return [found,many.clone(),many.getColorAt.length]
  },'seed '+seed)
  assert.ok(met>200,'hits: '+met)
})
test('figures: bones pull the skin the same way',()=>{
  for(let seed=1;seed<8;seed++)both(L=>{
    const r=dice(seed),g=shape(L,seed,true),n=60,bones=[new L.Bone(),new L.Bone(),new L.Bone()]
    g.setAttribute('skinIndex',new L.BufferAttribute(new Uint16Array(n*4).map(()=>Math.floor(r()*3)),4));g.setAttribute('skinWeight',new L.BufferAttribute(new Float32Array(n*4).map(()=>r()),4))
    bones[0].add(bones[1]);bones[1].add(bones[2]);bones[1].position.y=1;bones[2].position.y=1
    const m=new L.SkinnedMesh(g,new L.MeshBasicMaterial({side:L.DoubleSide}));m.add(bones[0]);m.position.set(1,2,3);m.bind(new L.Skeleton(bones))
    bones[1].rotation.z=.5;bones[2].rotation.x=-.7;m.updateMatrixWorld(true);m.skeleton.update();const early=[...m.skeleton.boneMatrices];m.computeBoundingBox();m.computeBoundingSphere();m.skeleton.computeBoneTexture()
    const hits=rays(L,seed).map(c=>{c.ray.origin.add(m.position);return told(c.intersectObject(m,false))}),c=m.clone();m.pose()
    if(L===K){assert.deepEqual(m.skeleton.origin,{x:0,z:0});delete m.skeleton.origin} // B2357: a field of ours, the other library has none
    return [m,early,hits,m.skeleton.getBoneByName(''),c.skeleton===m.skeleton,m.boundingBox,m.boundingSphere]
  },'seed '+seed)
})
