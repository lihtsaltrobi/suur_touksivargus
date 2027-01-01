// B1982: what a thing's box leaves out (public/boxes.js) has not a corner in the picture, however it is turned, and what may not be told by its box stays.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {boxOutside} from '../public/boxes.js'
import {pushed} from '../public/facade-kits.js'
import {ahead,push} from '../public/keep-rules.js'

const camera=new T.PerspectiveCamera(60,.45,.1,300),frustum=new T.Frustum(),m=new T.Matrix4(),planes=new Float64Array(24),eye=new Float64Array(3),v=new T.Vector3()
let n=11;const rnd=()=>(n=n*16807%2147483647)/2147483647,near=k=>(rnd()-.5)*k
function aim(){
  camera.updateMatrixWorld();frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  frustum.planes.forEach((p,i)=>planes.set([p.normal.x,p.normal.y,p.normal.z,p.constant],i*4));eye.set(camera.position.toArray())
}
// Whether three.js's own box, all its corners turned with the thing, is outside one of the planes.
const out=(g,world)=>{g.computeBoundingBox();const {min,max}=g.boundingBox
  return frustum.planes.some(p=>{for(let i=0;i<8;i++){v.set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z).applyMatrix4(world);if(p.distanceToPoint(v)>=0)return false}return true})}
const set=o=>{o.position.set(near(250),near(20),near(250));o.rotation.set(near(6),near(6),near(6));o.scale.set(.5+rnd(),.5+rnd(),.5+rnd());o.updateMatrixWorld()}
const wall=()=>new T.BoxGeometry(60,8,.4)

test('a long wall beside the picture is left out, one in it never',()=>{
  let left=0,byBall=0
  for(let i=0;i<3000;i++){
    camera.position.set(near(100),2,near(100));camera.rotation.y=near(6);aim()
    const o=new T.Mesh(i%2?wall():new T.PlaneGeometry(30,30));set(o)
    if(boxOutside(o,planes)){left++;assert.ok(out(o.geometry,o.matrixWorld));if(frustum.intersectsObject(o))byBall++}
  }
  assert.ok(left>1000&&byBall>200,left+' '+byBall)
})
test('with room to spare it holds for a camera that has gone on and turned a little',()=>{
  let left=0
  for(let i=0;i<1500;i++){
    camera.position.set(near(100),2,near(100));camera.rotation.y=near(6);aim()
    const o=new T.Mesh(wall());set(o)
    if(!boxOutside(o,planes,eye))continue
    left++;camera.position.x+=near(4);camera.position.z+=near(4);camera.rotation.y+=near(.6);aim();assert.ok(out(o.geometry,o.matrixWorld))
  }
  assert.ok(left>200)
})
test('and all along the way the camera is about to go',()=>{
  let left=0
  for(let i=0;i<3000;i++){
    camera.position.set(near(100),2,near(100));camera.rotation.y=near(6);aim()
    const o=new T.Mesh(wall()),way=ahead({x:near(3),y:0,z:near(3)});set(o)
    for(let k=0;k<24;k+=4)planes[k+3]+=push(way,planes[k],planes[k+1],planes[k+2])
    if(!boxOutside(o,planes,eye,way))continue
    left++;const s=rnd();camera.position.x+=(way?.x||0)*s+near(4);camera.position.z+=(way?.z||0)*s+near(4);camera.rotation.y+=near(.6);aim();assert.ok(out(o.geometry,o.matrixWorld))
  }
  assert.ok(left>250,String(left))
})
test('instances: a few each by itself, many by the box round them, and again when they move',()=>{
  camera.position.set(0,2,0);camera.rotation.set(0,0,0);aim()
  for(const count of [6,200]){
    const o=new T.InstancedMesh(wall(),undefined,count);for(let i=0;i<count;i++)o.setMatrixAt(i,m.makeTranslation(near(20),0,60+i*.1))
    o.updateMatrixWorld();assert.equal(boxOutside(o,planes),true)
    o.setMatrixAt(count-1,m.makeTranslation(0,0,-50));o.instanceMatrix.needsUpdate=true;assert.equal(boxOutside(o,planes),false)
    o.count=count-1;assert.equal(boxOutside(o,planes),true)
  }
  // On both sides of the camera, none in front: only one by one can that be told.
  const o=new T.InstancedMesh(new T.BoxGeometry(2,2,2),undefined,2);o.setMatrixAt(0,m.makeTranslation(-60,0,-20));o.setMatrixAt(1,m.makeTranslation(60,0,-20));o.updateMatrixWorld()
  assert.equal(boxOutside(o,planes),true)
})
test('what its box does not tell the truth about stays',()=>{
  camera.position.set(0,2,0);camera.rotation.set(0,0,0);aim()
  const behind=(change=()=>{},g=wall())=>{const o=new T.Mesh(g);o.position.z=40;change(o);o.updateMatrixWorld();return o}
  assert.equal(boxOutside(behind(),planes),true)
  assert.equal(boxOutside(behind(o=>{o.geometry.boundingSphere=new T.Sphere(new T.Vector3(),90)}),planes),false) // the shader moves it
  assert.equal(boxOutside(behind(o=>o.geometry.attributes.position.setUsage(T.DynamicDrawUsage)),planes),false)
  assert.equal(boxOutside(behind(o=>o.userData.facadeKit=true),planes),false)
  assert.equal(boxOutside(behind(o=>{o.isSkinnedMesh=true}),planes),false)
  const o=behind();assert.equal(boxOutside(o,planes),true);o.geometry.attributes.position.setXYZ(0,0,0,-99);o.geometry.attributes.position.needsUpdate=true;assert.equal(boxOutside(o,planes),false)
})
test('a house part that is pushed out of its shape has that much more room',()=>{
  camera.position.set(0,2,0);camera.rotation.set(0,0,0);aim()
  const part=reach=>{const o=new T.InstancedMesh(new T.BoxGeometry(1,1,1),undefined,1);o.setMatrixAt(0,m.makeTranslation(0,0,4));Object.assign(o.userData,{facadeKit:'0,0',reach});o.updateMatrixWorld();return o}
  assert.equal(boxOutside(part(undefined),planes),false);assert.equal(boxOutside(part(1),planes),true);assert.equal(boxOutside(part(3),planes),false)
  assert.equal(pushed([.1,0,0,-.5,.2,0],[2,1,9,-4,5,1]),Math.hypot(2,1))
})
test('the far town is drawn past the farthest the camera sees: only the sides tell',()=>{
  camera.position.set(0,2,0);camera.rotation.set(0,0,0);aim()
  const town=(x,z)=>{const o=new T.Mesh(wall());o.position.set(x,0,z);o.updateMatrixWorld();return o}
  const far=town(0,-900);assert.equal(boxOutside(far,planes),true);far.userData.byBox='sides';assert.equal(boxOutside(far,planes),false)
  const beside=town(900,-100);beside.userData.byBox='sides';assert.equal(boxOutside(beside,planes),true)
})
test("B2422: a far square ('sides') is kept past the farthest the camera sees, and left out behind one's back",()=>{
  const square=new T.BoxGeometry(2400,20,2400),o=new T.Mesh(square);o.userData.byBox='sides'
  const at=(x,z)=>{o.position.set(x,0,z);o.updateMatrixWorld();return boxOutside(o,planes)}
  for(let i=0;i<200;i++){
    const a=near(6.28);camera.position.set(0,2,0);camera.rotation.set(0,a,0);aim()
    const ahead=[-Math.sin(a),-Math.cos(a)],far=1750+rnd()*2000
    assert.equal(at(ahead[0]*far,ahead[1]*far),false,'ahead, farther than the far plane')
    assert.equal(at(-ahead[0]*far,-ahead[1]*far),true,'behind')
    assert.equal(at(near(2000),near(2000)),false,'the one the camera stands in')
  }
})
