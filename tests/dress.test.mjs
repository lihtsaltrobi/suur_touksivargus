import test from 'node:test'
import assert from 'node:assert/strict'
import {T,person,pedestrian} from '../public/art.js'
import {jumpPose} from '../public/jump.js'
import {typing} from '../public/desk-pose.js'
import {tumble} from '../public/physics.js'

// In pieces, to tell a leg from the cloth; walker-draw.test.mjs has the joined figure equal to them.
const pieces=Object.defineProperty((g,look,profile)=>pedestrian(g,look,profile,false),'name',{value:'pedestrian'})
for(const make of [person,pieces])test('B1073: the dress follows the hips and covers both thighs on '+make.name,()=>{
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

for(const model of [0,1])test('B1497: the long coat\'s belt is a thin band on the coat, not a box through the arms ('+(model?'woman':'man')+')',()=>{
  const actor=person(new T.Group(),0,{model,fit:[9,4,0,1,0,6]}),{body}=actor.userData.joints
  const same=(m,hex)=>m.isMesh&&m.material.color.equals(new T.Color(hex))
  const coat=body.children.find(m=>same(m,0xeeeae2)&&m.geometry.boundingBox?.min.y<.85) // B1507: the coat body, its skirt hangs from the hips
  const belts=body.children.filter(m=>same(m,0x2b2433)&&Math.abs(new T.Box3().setFromObject(m).getCenter(new T.Vector3()).y-1)<.1)
  assert.ok(coat);assert.equal(belts.length,1)
  const p=new T.Vector3(),q=new T.Vector3(),rings=new Map(),{position}=coat.geometry.attributes
  for(let i=0;i<position.count;i++){p.fromBufferAttribute(position,i);if(!rings.has(p.y))rings.set(p.y,[]);rings.get(p.y).push(p.clone())}
  const ys=[...rings.keys()].sort((a,b)=>a-b),belt=belts[0],bp=belt.geometry.attributes.position
  let low=Infinity,high=-Infinity
  for(let i=0;i<bp.count;i++){
    belt.localToWorld(p.fromBufferAttribute(bp,i));body.worldToLocal(p)
    low=Math.min(low,p.y);high=Math.max(high,p.y)
    // The coat's surface at this height in the belt vertex's direction.
    const j=ys.findIndex(y=>y>=p.y),k=(p.y-ys[j-1])/(ys[j]-ys[j-1]),a=Math.atan2(p.x,p.z)
    const at=y=>rings.get(y).reduce((b,v)=>Math.abs(Math.atan2(v.x,v.z)-a)<Math.abs(Math.atan2(b.x,b.z)-a)?v:b)
    q.lerpVectors(at(ys[j-1]),at(ys[j]),k)
    const out=Math.hypot(p.x,p.z)-Math.hypot(q.x,q.z)
    assert.ok(out>=0&&out<.015,`belt vertex ${p.toArray()} stands ${out} m off the coat`)
  }
  assert.ok(high-low<.05&&low>.95&&high<1.05)
})
