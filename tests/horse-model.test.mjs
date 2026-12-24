import {test} from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {horses,horse,coats,posed,farShape,seat} from '../public/horse-model.js'

test('B1800: the horse is one draw of little weight, with its coats, tack and reins',()=>{
  assert.ok(horses());assert.ok(statSync(new URL('../public/models/horse.glb',import.meta.url)).size<60e3)
  assert.ok(coats.length>=4);assert.equal(new Set(coats.map(c=>c.name)).size,coats.length)
  const o=horse(new T.Group(),1),meshes=[];o.traverse(m=>{if(m.isMesh)meshes.push(m)})
  assert.equal(meshes.length,1);assert.ok(meshes[0].geometry.attributes.position.count/3<2200)
  const u=o.userData;u.show(4,.2);u.rein(null);o.updateMatrixWorld(true)
  // The figure is a horse's size, seen through its joints: some 1.5 m at the withers, the head above, the hooves on the ground.
  const box=new T.Box3().setFromObject(o,true);assert.ok(box.min.y>-.05&&box.min.y<.05,'hooves '+box.min.y);assert.ok(box.max.y>1.85&&box.max.y<2.25,'ears '+box.max.y);assert.ok(box.min.z<-1.2&&box.max.z>.8)
  assert.ok(seat().y>1.3&&seat().y<1.6)
  u.show(0,0,{graze:1});o.updateMatrixWorld(true)
  const nose=new T.Vector3(0,-.42,-.35).applyMatrix4(u.horse.head.matrixWorld);assert.ok(nose.y<.45,'its mouth at the grass, '+nose.y)
})
test('B1800: the herds: posed shapes in one geometry, plain ones for far away',()=>{
  assert.ok(!posed(1.7,.3).attributes.skinIndex)
  const lying=posed(0,0,{lie:1});lying.computeBoundingBox();assert.ok(lying.boundingBox.min.y>-.12,'lies on the ground '+lying.boundingBox.min.y)
  for(const n of ['farhorse','farcow','farsheep'])assert.ok(farShape(n).attributes.position.count/3<100)
})
