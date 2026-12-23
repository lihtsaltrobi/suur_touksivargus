import test from 'node:test'
import assert from 'node:assert/strict'
import {T,person,pedestrian,figure,hinge} from '../public/art.js'
import {poseNpc} from '../public/npc-motion.js'
import {jumpPose} from '../public/jump.js'
import {typing} from '../public/desk-pose.js'

// B1507: the long coat's skirt is two halves hinged at the hips. How far (m) the legs stand out of them, from the
// hem up to the hip. Each half is a half ellipse of 6 corners per ring (prims-art.js form with a side), so a point
// is inside when it lies within every flat face of its ring.
const p=new T.Vector3(),step=Math.PI/5
function outside(actor,{shins:withShins=true,seated=false}={}){
  actor.updateMatrixWorld(true)
  const {legs,shins,flaps}=actor.userData.joints
  let most=0
  legs.forEach((leg,i)=>{
    const flap=flaps[i],side=i?1:-1,coat=flap.children.find(m=>m.isMesh),rings=new Map(),at=coat.geometry.attributes.position
    for(let k=0;k<at.count;k++){
      const y=at.getY(k),r=rings.get(y)??[0,0]
      r[0]=Math.max(r[0],Math.abs(at.getX(k)));r[1]=Math.max(r[1],Math.abs(at.getZ(k)));rings.set(y,r)
    }
    const ys=[...rings.keys()].sort((a,b)=>a-b)
    for(const limb of withShins?[leg,shins[i]]:[leg])for(const mesh of limb.children){
      if(!mesh.isMesh)continue
      const {position}=mesh.geometry.attributes
      for(let k=0;k<position.count;k++){
        flap.worldToLocal(mesh.localToWorld(p.fromBufferAttribute(position,k)))
        // Above the hip the coat's body covers the legs; the other half covers the other side.
        // Seated, the half lies along the thigh and its back faces the seat, which hides the thigh's underside; the
        // top of the thigh next to the hip is inside the coat's body.
        if(p.y<ys[0]||p.y>(seated?-.15:-.1)||side*p.x<0||seated&&p.z>0)continue
        const j=ys.findIndex(y=>y>=p.y),a=rings.get(ys[j-1]),b=rings.get(ys[j]),f=(p.y-ys[j-1])/(ys[j]-ys[j-1])
        const w=a[0]+(b[0]-a[0])*f,d=a[1]+(b[1]-a[1])*f,u=Math.abs(p.x)/w,v=p.z/d,phi=Math.atan2(u,v)
        const face=(Math.min(4,Math.floor(phi/step))+.5)*step
        most=Math.max(most,(Math.hypot(u,v)*Math.cos(phi-face)-Math.cos(step/2))*Math.min(w*flap.scale.x,d*flap.scale.z))
      }
    }
  })
  return most
}
const coats=[0,1].map(model=>({model,fit:[9,7,0,1,1,10]}))
// In pieces, to tell a leg from the cloth; walker-draw.test.mjs has the joined figure equal to them.
const pieces=Object.defineProperty((g,look,profile)=>pedestrian(g,look,profile,false),'name',{value:'pedestrian'})
for(const make of [person,pieces])for(const profile of coats)
  test(`B1507: legs stay inside the long coat walking, running, jumping and sitting (${make.name}, ${profile.model?'woman':'man'})`,()=>{
    const actor=make(new T.Group(),0,profile),j=actor.userData.joints
    assert.equal(j.flaps.length,2)
    const check=(what,opt)=>{const out=outside(actor,opt);assert.ok(out<.005,`${what}: a leg stands ${out.toFixed(3)} m out of the coat`)}
    for(let i=0;i<32;i++){actor.userData.animate(i*Math.PI/176,true);check('walk '+i)}
    for(const speed of [1.8,3.5,6])for(let i=0;i<32;i++){poseNpc(j,i*Math.PI/16,speed,0);hinge(j.body);check(`run ${speed} ${i}`)}
    // A raised knee lifts the coat over the thigh; the calf comes out from under it.
    for(let t=0;t<600;t+=40){
      actor.userData.animate(1,false);jumpPose(actor,{jump:1,landed:t>400?400:0},t+1);hinge(j.body);check('jump '+t,{shins:false})
    }
    // sync.js: on a bench. The coat lies over the lap and stays nearly out of the seat.
    actor.userData.animate(0,false)
    for(const i of [0,1]){j.legs[i].rotation.x=1.53;j.shins[i].rotation.x=-1.52}
    hinge(j.body);check('bench',{shins:false,seated:true})
    const low=o=>new T.Box3().setFromObject(o).min.y
    assert.ok(Math.min(...j.flaps.map(low))>Math.min(...j.legs.map(l=>low(l.children.find(m=>m.isMesh))))-.04)
    typing(actor,1);check('desk',{shins:false,seated:true})
  })

test('B1507: the coat halves move on their own in every build of a figure',()=>{
  const walker=pedestrian(new T.Group(),0,coats[0],true),{body,flaps}=walker.userData.joints
  const bones=walker.children.find(m=>m.isSkinnedMesh).skeleton.bones
  for(const flap of flaps){assert.equal(flap.parent,body);assert.ok(bones.includes(flap))}
  const other=figure(new T.Group(),0,coats[1]),welded=other.userData.joints,joints=other.children.find(m=>m.isSkinnedMesh).skeleton.bones
  for(const flap of welded.flaps){assert.equal(flap.parent,welded.body);assert.ok(joints.includes(flap))}
  // Nobody else gets them.
  assert.equal(person(new T.Group(),0,{fit:[0,0,0,1,0,6]}).userData.joints.flaps.length,0)
  // A thigh forward swings its half forward, the other half stays back.
  const actor=person(new T.Group(),0,coats[0]),j=actor.userData.joints
  j.legs[1].rotation.x=.6;j.legs[0].rotation.x=-.4;actor.updateMatrixWorld(true)
  assert.ok(j.flaps[1].rotation.x>.3&&j.flaps[0].rotation.x<-.2)
})
