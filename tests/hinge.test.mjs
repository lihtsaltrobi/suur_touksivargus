import test from 'node:test'
import assert from 'node:assert/strict'
import {T,person,hinge,hipHeight} from '../public/art.js'
import {fightPose,dodge} from '../public/fists.js'
import {jumpPose} from '../public/jump.js'

// B1084: a dodge rolled the torso about the feet, so the waist slid 40 cm off the hips.
for(const [name,profile] of [['default',{}],['dress',{model:1,fit:[8,6,0,8,1,2]}]])test('B1084: the torso stays on the hips in a dodge and a jump, '+name,()=>{
  const actor=person(new T.Group(),0,profile),{body,legs}=actor.userData.joints
  const waist=new T.Vector3(),mid=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  let bob=0
  function pose(fn){actor.userData.animate(1.3,true);bob=body.position.y;fn();hinge(body)}
  function gap(){
    actor.updateMatrixWorld(true)
    waist.set(0,hipHeight,0).applyMatrix4(body.matrixWorld)
    mid.lerpVectors(legs[0].getWorldPosition(a),legs[1].getWorldPosition(b),.5)
    return Math.hypot(waist.x-mid.x,waist.y-mid.y-bob*actor.scale.y,waist.z-mid.z)
  }
  for(const d of [-1,0,1])for(let age=.04;age<=dodge.show/1000;age+=.04){
    pose(()=>assert.ok(fightPose(actor.userData.joints,{k:'dodge',t:0,d},age)))
    assert.ok(Math.abs(body.rotation.x)+Math.abs(body.rotation.z)>.01)
    assert.ok(gap()<1e-6,`dodge ${d} at ${age}`)
  }
  for(const now of [60,245,400]){pose(()=>jumpPose(actor,{jump:1,landed:now>300?300:undefined},now));assert.ok(gap()<1e-6)}
  // The walk resets the shift, and yaw alone moves nothing.
  actor.userData.animate(.2,true)
  assert.equal(body.position.x,0);assert.equal(body.position.z,0)
  hinge(body);assert.ok(Math.abs(body.position.x)<1e-9&&Math.abs(body.position.z)<1e-9)
})
