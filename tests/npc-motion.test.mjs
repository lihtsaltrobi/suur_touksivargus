import test from 'node:test'
import assert from 'node:assert/strict'
import {T,pedestrian,person,hipHeight} from '../public/art.js'
import {stepNpc,poseNpc,poseDue} from '../public/npc-motion.js'
import {tumble} from '../public/physics.js'

const walker=()=>pedestrian(new T.Group(),1,{model:1,fit:[8,6,0,8,1,2]})

test('B1049: a waiting walker settles instead of freezing mid-stride, then jogs to catch up',()=>{
  const actor=walker(),{forearms,body}=actor.userData.joints
  let t=0
  stepNpc(actor,t)
  function advance(speed,n=60){
    for(let i=0;i<n;i++){
      actor.position.z-=speed/60
      stepNpc(actor,t+=1/60)
    }
  }
  advance(1.5)
  assert.ok(forearms[0].rotation.x<.3)
  advance(0,1)
  assert.ok(body.rotation.x<-.02)
  advance(0)
  assert.ok(Math.abs(body.rotation.x)<.001)
  advance(3.2)
  assert.ok(body.rotation.x<-.2&&forearms[0].rotation.x>1)
  actor.position.x+=35
  advance(0,1)
  assert.equal(actor.userData.gait.speed,0)
})

test('M301: the same crowd gets fewer limb poses as it moves further from all players',()=>{
  function count(distance){
    let total=0
    for(let i=1;i<=60;i++)for(let seed=0;seed<30;seed++){
      if(poseDue(i/60,(i-1)/60,seed,distance,0,0,0,[]))total++
    }
    return total
  }
  assert.equal(count(60),30*60)
  assert.equal(count(100),30*15)
  assert.equal(count(200),30*5)
  assert.equal(poseDue(0,null,0,200,0,0,0,[]),true)
  assert.equal(poseDue(0,1,0,200,0,0,0,[]),true)
})

test('M301: a second player restores full pose updates immediately without resetting the route',()=>{
  const actor=walker()
  for(let i=0;i<120;i++){
    const t=i/60,peers=i>=60?[{x:0,z:0},{x:301,z:0}]:[]
    actor.position.x=300+t
    if(poseDue(t,(i-1)/60,0,actor.position.x,0,0,0,peers))stepNpc(actor,t)
    if(i>=60){
      assert.equal(actor.userData.gait.time,t)
      assert.ok(Math.abs(actor.userData.gait.speed-1)<.01)
      assert.equal(actor.position.x,300+t)
    }
  }
})

test('B1049: matching progress at 30 and 120 fps, even on a turn',()=>{
  function trace(fps){
    const actor=walker()
    stepNpc(actor,0)
    for(let i=1;i<=fps;i++){
      actor.position[i>fps/2?'x':'z']+=2.6/fps
      stepNpc(actor,i/fps)
    }
    return actor.userData.gait
  }
  const a=trace(30),b=trace(120)
  assert.ok(Math.abs(a.speed-b.speed)<1e-6&&Math.abs(a.phase-b.phase)<1e-6)
})

test('B1049: waist stays on hips, shoes above ground and opposite arm leads',()=>{
  for(const actor of [walker(),person(new T.Group(),0)]){
    const joints=actor.userData.joints,{body,legs,shins,arms}=joints
    for(const speed of [1.2,1.8,2.4,3.2,5])for(let i=0;i<48;i++){
      poseNpc(joints,i*Math.PI/24,speed,0)
      actor.updateMatrixWorld(true)
      const mid=new T.Vector3().lerpVectors(legs[0].position,legs[1].position,.5)
      assert.ok(mid.distanceTo(new T.Vector3(0,hipHeight,0).applyMatrix4(body.matrix))<1e-6)
      for(const shin of shins)for(const z of [-.24,.13]){
        assert.ok(new T.Vector3(0,-.49,z).applyMatrix4(shin.matrixWorld).y>-.01)
      }
      if(i===12)assert.ok(legs[0].rotation.x>legs[1].rotation.x&&arms[0].rotation.x<arms[1].rotation.x)
    }
  }
})

test('B1049: resets leg displacement and rotations on resuming after a knockdown',()=>{
  const o=walker(),j=o.userData.joints
  stepNpc(o,0)
  tumble(17)(o,.7)
  stepNpc(o,1.7)
  assert.deepEqual(j.legs[0].position.toArray(),[-.116,hipHeight,0])
  assert.equal(j.arms[0].rotation.y,0)
  assert.equal(j.body.rotation.z,0)
})
