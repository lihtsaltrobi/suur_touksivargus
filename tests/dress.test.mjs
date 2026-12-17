import test from 'node:test'
import assert from 'node:assert/strict'
import {T,person,pedestrian} from '../public/art.js'
import {jumpPose} from '../public/jump.js'
import {typing} from '../public/desk-pose.js'
import {tumble} from '../public/physics.js'

for(const make of [person,pedestrian])test('B1073: the dress follows the hips and covers both thighs on '+make.name,()=>{
  const actor=make(new T.Group(),1,{model:1,fit:[8,6,0,8,1,2]})
  const skirt=actor.getObjectByName('dress-skirt'),{legs}=actor.userData.joints
  const p=new T.Vector3(),red=new T.Color(0xd13637)
  function check(){
    actor.updateMatrixWorld(true)
    assert.ok(skirt.position.distanceTo(p.lerpVectors(legs[0].position,legs[1].position,.5))<1e-6)
    for(const leg of legs){
      const mesh=leg.children[0],{position,color}=mesh.geometry.attributes
      for(let i=0;i<position.count;i++){
        const c=color?new T.Color().fromBufferAttribute(color,i):mesh.material.color
        assert.ok(Math.abs(c.r-red.r)+Math.abs(c.g-red.g)+Math.abs(c.b-red.b)<1e-6)
        skirt.worldToLocal(mesh.localToWorld(p.fromBufferAttribute(position,i)))
        // The narrowest part of the skirt near the hip flares into a wider hem.
        const f=Math.min(1,-p.y/.405)
        assert.ok(Math.hypot(p.x/(.28+.15*f),p.z/(.17+.17*f))<1)
      }
    }
  }
  for(let i=0;i<32;i++){
    actor.userData.animate(i*Math.PI/176,true);check()
  }
  actor.userData.animate(1,false,'Moto');check()
  typing(actor,1);check()
  actor.userData.animate(1,false);jumpPose(actor,{jump:1},245);check()
  tumble()(actor,.67)
  actor.updateMatrixWorld(true)
  assert.ok(skirt.position.distanceTo(p.lerpVectors(legs[0].position,legs[1].position,.5))<1e-6)
  assert.ok(!make(new T.Group(),1,{outfit:0}).getObjectByName('dress-skirt'))
})
