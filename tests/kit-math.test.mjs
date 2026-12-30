import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.core.min.js'
import * as K from '../public/kit/math.js'
import {plain,same,dice,missing,called} from './fixtures/kit-same.mjs'

const d=dice(2299),{n,rnd}=d
const ORDERS=['XYZ','YXZ','ZXY','ZYX','YZX','XZY']
// What a method takes, made twice of the same numbers: [ours, three.js's].
const both=f=>{const args=f();return [K,T].map(k=>args(k))}
const v=(name,k)=>()=>{const l=Array.from({length:k},n);return m=>new m[name](...l)}
const list=(k,f=n)=>()=>{const l=Array.from({length:k},f);return ()=>l.slice()}
const unit=()=>{const a=rnd()*7,b=rnd()*2-1,c=Math.sqrt(1-b*b);return [c*Math.cos(a),b,c*Math.sin(a)]}
const turn=()=>{const q=new T.Quaternion(n(),n(),n(),n()).normalize();return [q._x,q._y,q._z,q._w]}
const placed=()=>{const p=[n(),n(),n()],q=turn(),s=rnd()<.3?[1,1,1]:[n(),n(),n()];return m=>new m.Matrix4().compose(new m.Vector3(...p),new m.Quaternion(...q),new m.Vector3(...s))}
const lens=()=>{const s=rnd()*.5+.1,at=placed();return m=>{
  const p=new m.Matrix4().makePerspective(-s,s,.3,-.3,.1,900);return {matrixWorld:at(m),matrixWorldInverse:at(m).invert(),projectionMatrix:p,projectionMatrixInverse:p.clone().invert()}
}}
const data=(k,size)=>()=>{const l=Array.from({length:k*size},n);return m=>({count:k,getX:i=>l[i*size],getY:i=>l[i*size+1],getZ:i=>l[i*size+2],getW:i=>l[i*size+3]})}
const box=k=>()=>{const a=Array.from({length:k},n),b=a.map(x=>x+Math.abs(n())*(rnd()<.1?-1:1)),V=k===2?'Vector2':'Vector3',B=k===2?'Box2':'Box3';return m=>new m[B](new m[V](...a),new m[V](...b))}
const plane=()=>{const a=unit(),c=n();return m=>new m.Plane(new m.Vector3(...a),c)}
const small=()=>rnd()*4-2
const A={
  s:()=>{const x=n();return ()=>x},t:()=>{const x=d.pick([0,1,-.5,1.5,rnd(),rnd(),rnd(),rnd()]);return ()=>x},angle:()=>{const x=rnd()*14-7;return ()=>x},i:()=>{const x=d.i(3);return ()=>x},
  v2:v('Vector2',2),v3:v('Vector3',3),v4:v('Vector4',4),q:()=>{const l=turn();return m=>new m.Quaternion(...l)},anyq:v('Quaternion',4),
  unit:()=>{const l=unit();return m=>new m.Vector3(...l)},near:()=>{const l=[small(),small(),small()];return m=>new m.Vector3(...l)},
  e:()=>{const l=[rnd()*7-3.5,d.pick([Math.PI/2,-Math.PI/2,rnd()*7-3.5]),rnd()*7-3.5,d.pick(ORDERS)];return m=>new m.Euler(...l)},
  m3:()=>{const l=Array.from({length:9},rnd()<.1?()=>1:n);return m=>new m.Matrix3(...l)},m4:()=>{const l=Array.from({length:16},rnd()<.1?()=>1:n);return m=>new m.Matrix4(...l)},
  put:placed,turned:()=>{const q=turn();return m=>new m.Matrix4().makeRotationFromQuaternion(new m.Quaternion(...q))},lens,
  c:()=>{const l=[rnd(),rnd(),rnd()];return m=>new m.Color(...l)},order:()=>{const o=d.pick(ORDERS);return ()=>o},space:()=>{const s=d.pick(['srgb','srgb-linear','',undefined]);return ()=>s},
  list:list(20),at:()=>{const i=d.i(4);return ()=>i},attr:data(4,4),
  b2:box(2),b3:box(3),p2s:()=>{const l=Array.from({length:6},()=>[n(),n()]);return m=>l.map(p=>new m.Vector2(...p))},p3s:()=>{const l=Array.from({length:6},()=>[n(),n(),n()]);return m=>l.map(p=>new m.Vector3(...p))},
  sphere:()=>{const c=[small(),small(),small()],r=rnd()<.1?-1:rnd()*3;return m=>new m.Sphere(new m.Vector3(...c),r)},plane,
  frustum:()=>{const l=lens();return m=>{const c=l(m);return new m.Frustum().setFromProjectionMatrix(new m.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))}},
  ray:()=>{const o=[small(),small(),small()],w=d.pick([unit(),unit(),unit(),[1,0,0],[0,-1,0],[0,0,1]]);return m=>new m.Ray(new m.Vector3(...o),new m.Vector3(...w))},
  tri:()=>{const l=Array.from({length:3},()=>[small(),small(),small()]);return m=>new m.Triangle(...l.map(p=>new m.Vector3(...p)))},
  bool:()=>{const b=rnd()<.5;return ()=>b},space3d:()=>{const s=d.pick([2000,2001]);return ()=>s},hex:()=>{const h=d.i(0x1000000);return ()=>h},
  hsl:()=>()=>({h:0,s:0,l:0}),rgb:()=>()=>({}),near01:()=>{const x=rnd()*1.2-.1;return ()=>x},far:()=>{const x=rnd()*900+1;return ()=>x},sprite:()=>{const p=placed(),c=[rnd(),rnd()];return m=>({center:new m.Vector2(...c),matrixWorld:p(m)})}
}
const vector=(V,M)=>({clone:'',copy:V,setScalar:'s',setX:'s',setY:'s',add:V,addScalar:'s',addVectors:V+' '+V,addScaledVector:V+' s',sub:V,subVectors:V+' '+V,multiply:V,multiplyScalar:'s',divide:V,divideScalar:'s',
  min:V,max:V,clamp:V+' '+V,floor:'',ceil:'',round:'',negate:'',dot:V,lengthSq:'',length:'',normalize:'',lerp:V+' t',lerpVectors:V+' '+V+' t',equals:V,fromArray:'list at',toArray:'list at',fromBufferAttribute:'attr i',...M})
// class → [how one is made, {method: what it takes}]
const CLASSES={
  Vector2:['v2',vector('v2',{set:'s s',applyMatrix3:'m3',cross:'v2',angle:'',angleTo:'v2',distanceTo:'v2',distanceToSquared:'v2',setLength:'s'})],
  Vector3:['v3',vector('v3',{set:'s s s',setZ:'s',applyEuler:'e',applyAxisAngle:'unit angle',applyMatrix3:'m3',applyNormalMatrix:'m3',applyMatrix4:'m4',applyQuaternion:'q',project:'lens',unproject:'lens',transformDirection:'put',setLength:'s',
    cross:'v3',crossVectors:'v3 v3',angleTo:'v3',distanceTo:'v3',distanceToSquared:'v3',setFromMatrixPosition:'m4',setFromMatrixScale:'m4',setFromMatrixColumn:'m4 i',setFromMatrix3Column:'m3 i',setFromEuler:'e'})],
  Vector4:['v4',vector('v4',{set:'s s s s',setZ:'s',setW:'s',setComponent:'i s',getComponent:'i',applyMatrix4:'m4',setFromMatrixPosition:'m4'})],
  Quaternion:['q',{set:'s s s s',clone:'',copy:'q',setFromEuler:'e bool',setFromAxisAngle:'unit angle',setFromRotationMatrix:'turned',setFromUnitVectors:'unit unit',angleTo:'q',identity:'',invert:'',dot:'q',lengthSq:'',length:'',
    normalize:'',multiply:'q',premultiply:'q',multiplyQuaternions:'q anyq',slerp:'q t',slerpQuaternions:'q q t',equals:'q',fromArray:'list at',toArray:'list at',fromBufferAttribute:'attr i',toJSON:''}],
  Euler:['e',{set:'s s s order',clone:'',copy:'e',setFromRotationMatrix:'turned order bool',setFromQuaternion:'q order',equals:'e',fromArray:'list',toArray:'list at'}],
  Matrix3:['m3',{set:'s s s s s s s s s',identity:'',copy:'m3',setFromMatrix4:'m4',multiply:'m3',premultiply:'m3',multiplyMatrices:'m3 m3',multiplyScalar:'s',determinant:'',invert:'',transpose:'',getNormalMatrix:'put',
    setUvTransform:'s s s s angle s s',scale:'s s',rotate:'angle',translate:'s s',makeTranslation:'s s',makeRotation:'angle',makeScale:'s s',equals:'m3',fromArray:'list at',toArray:'list at',clone:''}],
  Matrix4:['m4',{set:'s s s s s s s s s s s s s s s s',identity:'',clone:'',copy:'m4',copyPosition:'m4',makeBasis:'v3 v3 v3',extractRotation:'put',makeRotationFromEuler:'e',makeRotationFromQuaternion:'q',lookAt:'v3 v3 unit',
    multiply:'m4',premultiply:'m4',multiplyMatrices:'m4 m4',multiplyScalar:'s',determinant:'',transpose:'',setPosition:'s s s',invert:'',scale:'v3',getMaxScaleOnAxis:'',makeTranslation:'s s s',makeRotationX:'angle',makeRotationY:'angle',
    makeRotationZ:'angle',makeRotationAxis:'unit angle',makeScale:'s s s',compose:'v3 q v3',decompose:'v3 q v3',makePerspective:'s s s s near01 far space3d bool',makeOrthographic:'s s s s near01 far space3d bool',equals:'m4',fromArray:'list at',toArray:'list at'}],
  Color:['c',{set:'s s s',setScalar:'s',setHex:'hex space',setRGB:'near01 near01 near01 space',setHSL:'s near01 near01 space',setStyle:null,clone:'',copy:'c',convertSRGBToLinear:'',convertLinearToSRGB:'',getHex:'space',
    getHexString:'space',getHSL:'hsl space',getRGB:'rgb space',offsetHSL:'t near01 near01',add:'c',addScalar:'s',sub:'c',multiply:'c',multiplyScalar:'s',lerp:'c t',lerpColors:'c c t',applyMatrix3:'m3',equals:'c',fromArray:'list at',
    toArray:'list at',fromBufferAttribute:'attr i',toJSON:''}],
  Box2:['b2',{set:'v2 v2',setFromPoints:'p2s',clone:'',copy:'b2',makeEmpty:'',isEmpty:'',getCenter:'v2',getSize:'v2',expandByPoint:'v2',expandByVector:'v2',expandByScalar:'s',containsPoint:'v2',containsBox:'b2',intersectsBox:'b2',
    clampPoint:'v2 v2',distanceToPoint:'v2',union:'b2',translate:'v2',equals:'b2'}],
  Box3:['b3',{set:'v3 v3',setFromArray:'numbers',setFromBufferAttribute:'attr',setFromPoints:'p3s',setFromObject:null,expandByObject:null,clone:'',copy:'b3',makeEmpty:'',isEmpty:'',getCenter:'v3',getSize:'v3',expandByPoint:'v3',expandByVector:'v3',
    expandByScalar:'s',containsPoint:'v3',containsBox:'b3',intersectsBox:'b3',intersectsSphere:'sphere',clampPoint:'v3 v3',distanceToPoint:'v3',getBoundingSphere:'sphere',intersect:'b3',union:'b3',applyMatrix4:'put',translate:'v3',equals:'b3'}],
  Sphere:['sphere',{set:'v3 s',setFromPoints:'p3s',copy:'sphere',isEmpty:'',makeEmpty:'',containsPoint:'near',distanceToPoint:'near',intersectsSphere:'sphere',intersectsBox:'b3',getBoundingBox:'b3',applyMatrix4:'put',translate:'v3',
    expandByPoint:'near',union:'sphere',equals:'sphere',clone:''}],
  Plane:['plane',{set:'v3 s',setComponents:'s s s s',setFromNormalAndCoplanarPoint:'unit v3',copy:'plane',normalize:'',negate:'',distanceToPoint:'v3',coplanarPoint:'v3',applyMatrix4:'put',equals:'plane',clone:''}],
  Frustum:['frustum',{copy:'frustum',clone:'',setFromProjectionMatrix:'m4 space3d bool',intersectsObject:null,intersectsSprite:'sprite',intersectsSphere:'sphere',intersectsBox:'b3',containsPoint:'near'}],
  Ray:['ray',{set:'v3 v3',copy:'ray',clone:'',at:'s v3',recast:'s',closestPointToPoint:'near v3',distanceToPoint:'near',distanceSqToPoint:'near',distanceSqToSegment:'near near v3 v3',intersectSphere:'sphere v3',intersectsSphere:'sphere',
    distanceToPlane:'plane',intersectPlane:'plane v3',intersectsPlane:'plane',intersectBox:'cube v3',intersectsBox:'cube',intersectTriangle:'near near near bool v3',applyMatrix4:'put',equals:'ray'}],
  Triangle:['tri',{set:'v3 v3 v3',copy:'tri',clone:'',getArea:'',getNormal:'v3',getBarycoord:'near v3',containsPoint:'near',closestPointToPoint:'near v3',equals:'tri'}]
}
A.numbers=list(18)
A.cube=()=>{const a=[small(),small(),small()],b=a.map(x=>x+rnd()*3);return m=>new m.Box3(new m.Vector3(...a),new m.Vector3(...b))}
// Some runs get numbers that are none, and the edges of the world.
function twist(o,seed){
  const e=dice(seed);if(e.rnd()>.05||!o||typeof o!=='object')return
  const to=o.elements||o,keys=Object.keys(to).filter(k=>typeof to[k]==='number'&&k!=='count');if(keys.length)to[e.pick(keys)]=e.pick([NaN,Infinity,-Infinity,-0])
}
for(const [name,[make,methods]] of Object.entries(CLASSES))test(`${name}: every method leaves the numbers of three.js`,()=>{
  const own=Object.getOwnPropertyNames(K[name].prototype).filter(k=>typeof Object.getOwnPropertyDescriptor(K[name].prototype,k).value==='function'&&!/^(constructor|_onChange|_onChangeCallback)$/.test(k))
  assert.deepEqual(own.filter(k=>!(k in methods)),[],'a method without a test')
  for(const [k,takes] of Object.entries(methods)){
    if(takes===null)continue
    for(let run=0;run<250;run++){
      const [a,b]=both(A[make]),args=takes?takes.split(' ').map(t=>both(A[t])):[],to=args.map(x=>x[0]),from=args.map(x=>x[1]),seed=run*31+k.length
      twist(a,seed);twist(b,seed);to.forEach((x,i)=>twist(x,seed+i+1));from.forEach((x,i)=>twist(x,seed+i+1))
      let ra,rb,ea,eb
      try{ra=a[k](...to)}catch(e){ea=e}
      try{rb=b[k](...from)}catch(e){eb=e}
      if(ea||eb){assert.ok(ea&&eb,`${name}.${k}: ${ea||eb}`);continue}
      const what=`${name}.${k} run ${run}`
      assert.equal(ra===a,rb===b,what+': gives itself');assert.equal(typeof ra,typeof rb,what)
      same(ra,rb,what+': the answer');same(a,b,what+': itself');same(to,from,what+': what it was given')
    }
  }
})
test('a new one has the numbers, the marks and the fields of three.js',()=>{
  for(const k of [...Object.keys(CLASSES),'Layers'])same(new K[k](),new T[k](),k)
  same(new K.Matrix4(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16),new T.Matrix4(1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16));same(new K.Matrix3(1,2,3,4,5,6,7,8,9),new T.Matrix3(1,2,3,4,5,6,7,8,9))
  for(const k of ['Vector2','Vector3','Vector4','Quaternion','Euler','Color'])same([...new K[k](.1,.2,.3,.4)],[...new T[k](.1,.2,.3,.4)],k+': one by one')
  // One hidden class: always the same fields in the same order.
  assert.deepEqual(Object.keys(new K.Color(1,2,3)),['r','g','b']);assert.deepEqual(Object.keys(new K.Quaternion()),['_x','_y','_z','_w']);assert.deepEqual(Object.keys(new K.Euler(1,2,3)),['_x','_y','_z','_order'])
  assert.equal(K.Euler.DEFAULT_ORDER,T.Euler.DEFAULT_ORDER)
})
test('a copy is a new thing that shares nothing',()=>{
  for(const [k,[make]] of Object.entries(CLASSES)){
    const o=A[make]()(K),c=o.clone();same(c,o,k);assert.ok(c instanceof K[k]);assert.notEqual(c,o)
    for(const f of Object.keys(o))if(o[f]&&typeof o[f]==='object')assert.notEqual(c[f],o[f],k+'.'+f)
  }
})
test('the names of width and height, and points given in place of numbers',()=>{
  for(const [k,x,y] of [['Vector2','x','y'],['Vector4','z','w']]){const o=new K[k](1,2,3,4);o.width=7;o.height=8;assert.deepEqual([o[x],o[y],o.width,o.height],[7,8,7,8])}
  const [a,b]=[K,T].map(m=>[new m.Matrix4().makeTranslation(new m.Vector3(1,2,3)),new m.Matrix4().setPosition(new m.Vector3(4,5,6)),new m.Matrix3().makeTranslation(new m.Vector2(1,2)),new m.Vector3(1,2,3).set(4,5),new m.Vector4().copy({x:1,y:2,z:3})])
  same(a,b)
})
test('a turn tells of every change once, as in three.js, and not when it is asked not to',()=>{
  const told=m=>{
    let c=0;const out=[],q=new m.Quaternion(.1,.2,.3,.4),e=new m.Euler(.1,.2,.3),say=()=>{c++},did=f=>{c=0;f();out.push(c)}
    assert.equal(q._onChange(say),q);assert.equal(e._onChange(say),e)
    const of=new m.Quaternion(.5,.5,.5,.5),r=new m.Euler(1,2,3,'YXZ'),up=new m.Matrix4().makeRotationY(.4),v3=new m.Vector3(0,1,0)
    for(const f of [()=>{q.x=1},()=>{q.y=1},()=>{q.z=1},()=>{q.w=1},()=>q.set(1,2,3,4),()=>q.copy(of),()=>q.setFromEuler(r),()=>q.setFromEuler(r,false),()=>q.setFromAxisAngle(v3,1),()=>q.setFromRotationMatrix(up),()=>q.setFromUnitVectors(v3,v3),
      ()=>q.identity(),()=>q.invert(),()=>q.normalize(),()=>q.multiply(of),()=>q.premultiply(of),()=>q.slerp(of,.5),()=>q.slerp(of,.9999999),()=>q.slerp(of,0),()=>q.slerp(of,1),()=>q.slerpQuaternions(of,q,.5),()=>q.fromArray([1,2,3,4]),
      ()=>{e.x=1},()=>{e.y=1},()=>{e.z=1},()=>{e.order='ZYX'},()=>e.set(1,2,3),()=>e.copy(r),()=>e.setFromRotationMatrix(up),()=>e.setFromRotationMatrix(up,'XYZ',false),()=>e.setFromQuaternion(of),()=>e.setFromQuaternion(of,undefined,false),()=>e.fromArray([1,2,3])])did(f)
    return [out,plain(q),plain(e)]
  }
  assert.deepEqual(told(K),told(T))
})
test('an unknown order of turns is an error, not a silent nothing',()=>{
  assert.throws(()=>new K.Quaternion().setFromEuler(new K.Euler(1,2,3,'XXX')),/XXX/);assert.throws(()=>new K.Matrix4().makeRotationFromEuler(new K.Euler(1,2,3,'XXX')),/XXX/)
  assert.throws(()=>new K.Euler().setFromRotationMatrix(new K.Matrix4(),'XXX'),/XXX/)
})
const quiet=f=>{const {warn}=console,said=[];console.warn=(...a)=>said.push(a.join(' ').replace(/^THREE\./,''));try{return [f(),said]}finally{console.warn=warn}}
test('colours in words: the same colour and the same warnings',()=>{
  const words=['#f00','#12ab9F','#1234','#xyz','rgb(1,2,3)','rgb( 300 , 20, 3 )','rgba(10,20,30,.5)','rgba(10,20,30,1)','rgb(10%,20%,130%)','rgba(10%,20%,30%,0.2)','hsl(120,50%,50%)','hsl(12.5, 5.5%, 50%)','hsla(420,100%,25%,.1)','rgb(1,2)',
    'hsl(1,2,3)','lab(1,2,3)','','white','Black','RED','gray','silver','maroon','purple','fuchsia','green','lime','olive','yellow','navy','blue','teal','aqua','nosuch','constructor']
  for(const w of words)for(const space of ['srgb','srgb-linear']){
    const [a,b]=[K,T].map(m=>quiet(()=>{const c=new m.Color(.1,.2,.3);assert.equal(c.setStyle(w,space),c);return c}))
    if(w!=='constructor')same(a,b,w) // (three.js takes that one for a colour)
  }
  for(const x of [0xff8800,'#abc','rgb(4,5,6)','red',undefined,null,{},new K.Color(.1,.2,.3)]){const y=x?.isColor?new T.Color(.1,.2,.3):x;same(new K.Color(x),new T.Color(y));same(new K.Color(1,2,3).set(x),new T.Color(1,2,3).set(y))}
  assert.equal(quiet(()=>new K.Color('nosuch'))[1].length,1)
})
test('light and screen: every one of the 256 steps, and what lies between',()=>{
  for(let i=0;i<256;i++){same(new K.Color(i<<16|i<<8|i),new T.Color(i<<16|i<<8|i));assert.equal(new K.Color(i*0x10101).getHex(),i*0x10101)}
  for(const s of ['srgb','srgb-linear',''])for(let i=0;i<50;i++){
    const l=[rnd()*1.2,rnd(),rnd()*.01];for(const k of ['workingToColorSpace','colorSpaceToWorking'])same(K.ColorManagement[k](new K.Color(...l),s),T.ColorManagement[k](new T.Color(...l),s))
  }
  assert.equal(K.ColorManagement.workingColorSpace,T.ColorManagement.workingColorSpace);assert.equal(K.ColorManagement.enabled,T.ColorManagement.enabled)
  assert.throws(()=>new K.Color().setHex(1,'display-p3'),/display-p3/)
  K.ColorManagement.enabled=T.ColorManagement.enabled=false
  try{same(new K.Color(0x336699),new T.Color(0x336699))}finally{K.ColorManagement.enabled=T.ColorManagement.enabled=true}
})
test('the box and the sight of things: their own measures, those of the shape, what they carry',()=>{
  const world=(m,own,g)=>{
    let asked=0;const at=new m.Matrix4().makeRotationY(.7).setPosition(1,2,-30),points=[[0,0,0],[1,2,3],[-1,.5,2]]
    const shape={boundingBox:null,boundingSphere:null,getAttribute:k=>k==='position'?{count:3,getX:i=>points[i][0],getY:i=>points[i][1],getZ:i=>points[i][2]}:undefined,
      computeBoundingBox(){asked++;this.boundingBox=new m.Box3().setFromPoints(points.map(p=>new m.Vector3(...p)))},computeBoundingSphere(){asked++;this.boundingSphere=new m.Sphere().setFromPoints(points.map(p=>new m.Vector3(...p)))}}
    const thing=more=>({updateWorldMatrix:(...a)=>{assert.deepEqual(a,[false,false])},matrixWorld:at,children:[],...more})
    const o=thing({geometry:g?shape:undefined,isMesh:g===2,getVertexPosition:(i,to)=>to.set(points[i][0]*2,points[i][1],points[i][2])})
    if(own)Object.assign(o,{boundingBox:null,boundingSphere:null,computeBoundingBox(){asked+=10;this.boundingBox=new m.Box3(new m.Vector3(-5,-5,-5),new m.Vector3(1,1,1))},computeBoundingSphere(){asked+=10;this.boundingSphere=new m.Sphere(new m.Vector3(1,1,1),2)}})
    o.children.push(thing({geometry:shape}))
    const eye=new m.Matrix4().makePerspective(-.1,.1,.1,-.1,.1,100),out=[new m.Box3().setFromObject(o),new m.Box3().setFromObject(o,true),asked]
    if(g)for(const s of [eye,eye.clone().multiply(new m.Matrix4().makeRotationY(2))])out.push(new m.Frustum().setFromProjectionMatrix(s).intersectsObject(o),asked)
    return out
  }
  for(const own of [false,true])for(const g of [0,1,2])same(world(K,own,g),world(T,own,g),own+' '+g)
})
test('the statics of the triangle',()=>{
  for(let i=0;i<300;i++){
    const p=both(A.near),l=[0,1,2].map(()=>both(i%9?A.near:()=>()=>null)),val=[0,1,2].map(()=>both(A.v4)),a=both(A.attr),way=both(A.unit),s=j=>{
      const m=j?T:K,c=l.map((x,k)=>x[j]||new m.Vector3(k,k,k)),X=m.Triangle,to=new m.Vector4()
      return [X.getNormal(...c,new m.Vector3()),X.getBarycoord(p[j],...c,new m.Vector3()),X.containsPoint(p[j],...c),X.getInterpolation(p[j],...c,...val.map(x=>x[j]),to),to,X.getInterpolatedAttribute(a[j],0,1,3,way[j],new m.Vector3()),X.isFrontFacing(...c,way[j])]
    }
    same(s(0),s(1))
  }
})
test('sums with plain numbers',()=>{
  for(const k of Object.keys(K.MathUtils)){assert.ok(k in T.MathUtils,k);if(typeof K.MathUtils[k]==='number')assert.equal(K.MathUtils[k],T.MathUtils[k])}
  for(let i=0;i<2000;i++){
    const a=n(),b=n(),c=n()
    for(const k of ['clamp','euclideanModulo','lerp','smoothstep'])assert.ok(Object.is(K.MathUtils[k](a,b,c),T.MathUtils[k](a,b,c)),k+' '+[a,b,c])
    for(const L of [Float32Array,Uint32Array,Uint16Array,Uint8Array,Int32Array,Int16Array,Int8Array])for(const k of ['normalize','denormalize'])assert.ok(Object.is(K.MathUtils[k](a,new L(1)),T.MathUtils[k](a,new L(1))))
  }
  assert.throws(()=>K.normalize(1,[]));assert.throws(()=>K.denormalize(1,new Uint8ClampedArray(1)))
  const {random}=Math
  try{for(let i=0;i<200;i++){const l=[rnd(),rnd(),rnd(),rnd()];let at=0;Math.random=()=>l[at++%4];const a=K.generateUUID();at=0;assert.equal(a,T.MathUtils.generateUUID())}}finally{Math.random=random}
  assert.notEqual(K.generateUUID(),K.generateUUID())
})
test('half floats: every one of them, and every power of two on the way back',()=>{
  for(let h=0;h<65536;h++){const a=K.DataUtils.fromHalfFloat(h),b=T.DataUtils.fromHalfFloat(h);if(!Object.is(a,b))assert.fail(h+': '+a+' '+b)}
  const one=x=>{const [a,b]=[K,T].map(m=>quiet(()=>m.DataUtils.toHalfFloat(x)));if(a[0]!==b[0]||a[1].length!==b[1].length)assert.fail(x+': '+a+' | '+b)}
  for(let p=-150;p<18;p++)for(let i=0;i<20;i++){const x=2**p*(1+(i&&rnd()));one(x);one(-x)}
  for(const x of [0,-0,65504,-65504,65505,1e9,Infinity,-Infinity,NaN,1,2047.5])one(x)
})
test('layers',()=>{
  const run=m=>{const a=new m.Layers(),b=new m.Layers(),out=[a.mask];for(const [k,i] of [['set',3],['enable',5],['test',b],['enable',0],['test',b],['disable',3],['set',31],['enable',31],['enableAll'],['disable',31],['disableAll'],['test',b]]){out.push(a[k](i),a.mask)}return out}
  assert.deepEqual(run(K),run(T))
})
// What three.js has and ours has not: the game must call nothing of that name. (Names that another of our classes has are told apart by eye, and
// two belong to others: getParameter to the graphics card, toggle to classList.)
test('nothing the game calls is left out',()=>{
  const kinds=[...Object.keys(CLASSES),'Layers'],had=new Set(kinds.flatMap(k=>Object.getOwnPropertyNames(K[k].prototype)))
  const names=[...new Set(kinds.flatMap(k=>missing(T[k],K[k])))].filter(k=>!had.has(k)&&!/^(getParameter|toggle)$/.test(k))
  assert.ok(names.length>20);assert.deepEqual(called(names),[])
  assert.deepEqual(called(Object.keys(T.MathUtils).filter(k=>!(k in K.MathUtils)).map(k=>'MathUtils\\.'+k)),[])
})
