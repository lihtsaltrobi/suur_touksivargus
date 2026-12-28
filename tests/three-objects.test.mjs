// B1982: three's Object3D wrote seven of its properties with Object.defineProperty: 2.5 µs for each object made, 1 µs with plain
// ones, and a tile makes over a thousand. The vendored three.core.min.js has them plain. After an upgrade of three do the same
// again: in Object3D's constructor id, position, rotation, quaternion, scale, modelViewMatrix and normalMatrix as this.name=value.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'

const fields=['id','position','rotation','quaternion','scale','modelViewMatrix','normalMatrix']
test('an object of three has its seven properties as plain ones, each object its own',()=>{
  const a=new T.Object3D(),b=new T.Mesh()
  for(const k of fields){
    const d=Object.getOwnPropertyDescriptor(a,k)
    assert.ok(d?.writable&&d.enumerable&&d.configurable,k+' is slow again: see the head of this file');assert.notEqual(a[k],b[k],k)
  }
  assert.ok(b.id>a.id);assert.ok(a.modelViewMatrix.isMatrix4&&a.normalMatrix.isMatrix3&&a.position.isVector3&&a.quaternion.isQuaternion)
  assert.deepEqual(a.scale.toArray(),[1,1,1])
})
test('turning and quaternion still follow each other, and copies are whole and apart',()=>{
  const a=new T.Object3D();a.rotation.y=1
  assert.ok(Math.abs(a.quaternion.y-Math.sin(.5))<1e-12)
  a.quaternion.set(0,Math.sin(.25),0,Math.cos(.25));assert.ok(Math.abs(a.rotation.y-.5)<1e-12)
  a.position.set(1,2,3);a.scale.setScalar(2);a.add(new T.Mesh());a.updateMatrixWorld()
  const c=a.clone()
  assert.notEqual(c.id,a.id);assert.notEqual(c.uuid,a.uuid);assert.notEqual(c.position,a.position);assert.equal(c.children.length,1)
  c.updateMatrixWorld();assert.deepEqual(c.matrixWorld.elements,a.matrixWorld.elements)
  c.position.x=9;c.rotation.y=2;assert.equal(a.position.x,1);assert.ok(Math.abs(a.rotation.y-.5)<1e-12)
  const {object}=a.toJSON();assert.deepEqual(object.matrix,a.matrix.toArray());assert.equal(object.uuid,a.uuid)
})
// B1982: what the walk and the list of the picture write on a thing (freeze.js spot, madeOf and calm, draw-list.js barren) stands on it from
// the start, in one order. Put on later, now one first and now another, they made ten hidden classes of Group alone, and V8 looks
// a field up in a table when it has met more than four. After an upgrade of three: at the end of Object3D's constructor, after userData.
test('the fields of the walk are there from the start, and a copy begins with its own',()=>{
  const last=o=>Object.keys(o).slice(Object.keys(new T.Object3D()).indexOf('userData')+1).slice(0,4)
  for(const o of [new T.Object3D(),new T.Group(),new T.Mesh(),new T.InstancedMesh(new T.BufferGeometry(),undefined,1),new T.Sprite(),new T.PerspectiveCamera()]){
    assert.deepEqual(last(o),['spot','madeOf','calm','barren'],o.type)
    assert.deepEqual([o.spot,o.madeOf,o.calm,o.barren],[undefined,undefined,0,false])
  }
  const a=new T.Group();a.spot=7;a.madeOf=new Float64Array(10);a.calm=9;a.barren=true
  const b=a.clone();assert.deepEqual([b.spot,b.madeOf,b.calm,b.barren],[undefined,undefined,0,false])
  assert.ok(!/spot|madeOf|calm|barren/.test(JSON.stringify(a.toJSON())))
})
