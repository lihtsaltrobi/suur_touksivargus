import test from 'node:test'
import assert from 'node:assert/strict'
import {T,pedestrian,dispose} from '../public/art.js'
import {wardrobe} from '../public/crowd.js'
import {poseNpc} from '../public/npc-motion.js'

test('B1351 one street mesh follows all nine moving parts and leaves the eyelids free',()=>{
  const root=new T.Group(),look=wardrobe(15)
  const old=pedestrian(root,1,look),actor=pedestrian(root,1,look,true)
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
