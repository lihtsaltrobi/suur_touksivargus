// B2296: the walk over what moves, done by the core, comes out as three.js's own to the last bit, whatever the game does meanwhile.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {fromWasm} from '../public/tuum.js'
import {install,placed,xyz} from '../public/tuum-places.js'
import * as core from '../public/tuum-scene.js'
install()
const plain=T.Object3D.prototype.updateMatrix
T.Object3D.prototype.updateMatrix=function(){plain.call(this);if(this.row>=0)core.marked(this)}
core.init(T.Object3D.prototype.updateMatrix)
await core.start(await fromWasm(readFileSync(new URL('../public/tuum/tuum.wasm',import.meta.url))))
const step=(o,force)=>{if(force)o.matrixWorldNeedsUpdate=true;o.updateMatrixWorld(force)}
const picture=()=>{core.settle();core.walk(step);const c=core.check(T);assert.deepEqual([c.wrong,c.names],[0,[]]);return c}
const kept=o=>{o.updateMatrix();o.matrixAutoUpdate=false;return o}

test('a thing has its places in the row from birth, and they are the Vector3 and Quaternion they were',()=>{
  const o=new T.Mesh(),q=o.quaternion;assert.ok(placed(o)&&o.position.isVector3&&q.isQuaternion)
  o.rotation.y=1;assert.ok(Math.abs(q.y-Math.sin(.5))<1e-15);q.set(0,Math.sin(.25),0,Math.cos(.25));assert.ok(Math.abs(o.rotation.y-.5)<1e-12)
  o.position.set(1,2,3);o.scale.setScalar(2);const c=o.clone();assert.deepEqual([c.position.toArray(),c.scale.toArray()],[[1,2,3],[2,2,2]]);assert.notEqual(c.position,o.position)
  assert.equal(o.position.clone().constructor,T.Vector3);assert.ok(!placed({position:o.position.clone()}));assert.deepEqual(xyz(o.position),{x:1,y:2,z:3});assert.equal(JSON.stringify(o.position),'{"x":1,"y":2,"z":3}')
})
test('some hundred movers over sixty pictures: moved, turned, hidden, taken out, put elsewhere',()=>{
  let a=11;const chance=()=>(a=a*1103515245+12345>>>0)/2**32,pick=l=>l[chance()*l.length|0]
  const scene=kept(new T.Scene()),town=kept(new T.Group());scene.add(town);core.from(scene)
  const movers=[]
  const thing=(deep=0)=>{
    const o=chance()<.3?new T.Mesh():new T.Group();o.position.set(chance()*9,chance(),chance()*9);o.rotation.set(chance(),chance()*6,0);o.scale.setScalar(.5+chance())
    if(deep<4)for(let n=chance()*4|0;n--;)o.add(thing(deep+1))
    if(deep&&chance()<.3)kept(o)
    return o
  }
  const come=()=>{const o=thing();town.add(o);movers.push(o);core.join(o)}
  for(let i=0;i<90;i++)come()
  assert.ok(picture().rows>200)
  for(let t=0;t<60;t++){
    for(let i=0;i<30;i++){const o=pick(movers);o.position.x+=chance();if(chance()<.4)o.rotation.y=chance()*6;if(o.children.length)pick(o.children).quaternion.set(0,Math.sin(t),0,Math.cos(t))}
    if(t%7===3){const o=movers.splice(chance()*movers.length|0,1)[0],x=o.position.x;core.leave(o);town.remove(o);assert.equal(o.position.x,x);assert.equal(o.row,-1);o.position.x=5;o.updateMatrixWorld(true);assert.equal(o.matrixWorld.elements[12],5)}
    if(t%5===1)come()
    if(t%11===5){const o=pick(movers),c=thing(3);o.add(c);core.join(c)}
    if(t===20){town.position.y=3;town.updateMatrix();town.updateMatrixWorld(true)}
    if(t===30){const o=pick(movers);o.position.z=77;o.updateWorldMatrix(true,true);assert.equal(o.matrixWorld.elements[14],77)}
    if(t===40){const o=pick(movers);kept(o);o.position.x=1e6}
    picture()
  }
  const all=movers.length;for(const o of movers.splice(0)){core.leave(o);town.remove(o)}
  const c=picture();assert.ok(all>80);assert.deepEqual([c.rows,c.watched],[0,1])
})
test('a skirt goes by the legs, a skinned figure and a camera follow what they hang on',()=>{
  const scene=kept(new T.Scene()),man=new T.Group(),leg=new T.Group(),skirt=new T.Group(),eye=new T.PerspectiveCamera(),g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(12),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Float32Array(12),4))
  const skin=new T.SkinnedMesh(g);skin.bind(new T.Skeleton([leg]),new T.Matrix4())
  skirt.updateMatrix=function(){this.position.copy(leg.position).multiplyScalar(2);T.Group.prototype.updateMatrix.call(this)}
  man.add(leg,skirt,skin,eye);scene.add(man);core.from(scene);core.join(man);picture()
  man.position.x=10;leg.position.y=3;picture()
  assert.equal(skirt.matrixWorld.elements[13],6);assert.equal(skin.bindMatrixInverse.elements[12],-10);assert.equal(eye.matrixWorldInverse.elements[12],-10)
  core.leave(man);scene.remove(man);assert.equal(man.position.x,10)
})
