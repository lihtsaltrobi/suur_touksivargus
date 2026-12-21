// B1710: fewer objects in a figure for the frame's matrix walk; the parts that sit still keep their matrices.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {person,figure,pedestrian,people} from '../public/person-art.js'
import {kept} from '../public/still.js'
import {wardrobe} from '../public/crowd.js'

const count=o=>{let n=0;o.traverse(()=>n++);return n}
const near=(a,b)=>a.elements.every((v,i)=>Math.abs(v-b.elements[i])<1e-9)

test('the eyelids are one mesh, hidden until a blink, the same for figures of the same skin and hair',()=>{
  const a=person(new T.Group(),1,{model:1,skin:2}),b=person(new T.Group(),3,{model:0,skin:2,hairColor:2})
  const lids=a.userData.eyes.lids
  assert.ok(lids.isMesh&&lids.children.length===0&&!lids.visible&&lids.matrixAutoUpdate===false&&kept.has(lids))
  assert.equal(lids.parent,a.userData.joints.body)
  assert.equal(lids.geometry.attributes.position.count,2*(108+24),'two lids and two lashes')
  assert.equal(lids.geometry,b.userData.eyes.lids.geometry)
  a.userData.eyes.blink(0,true);assert.ok(lids.visible)
})

test('a figure\'s welded limbs and pupils keep their matrices and still follow their joints',()=>{
  const o=figure(new T.Group(),2,{model:0,hair:1}),{body,arms,forearms,legs,shins}=o.userData.joints
  assert.equal(count(o),22,'the root, the body and its mesh, two pupils, the lids, four joints and their meshes for each side')
  for(const limb of [body,...arms,...forearms,...legs,...shins]){
    assert.ok(limb.matrixAutoUpdate,'a joint still turns')
    const mesh=limb.children.find(q=>q.isMesh&&q.geometry.attributes.color)
    assert.ok(mesh&&mesh.matrixAutoUpdate===false&&kept.has(mesh))
  }
  forearms[1].rotation.x=1.2;arms[1].rotation.z=.4;o.position.set(5,0,-3);o.updateMatrixWorld(true)
  const mesh=forearms[1].children.find(q=>q.isMesh)
  assert.ok(near(mesh.matrixWorld,forearms[1].matrixWorld),'a still part follows its joint')
  const pupil=body.children.find(q=>q.isMesh&&!q.matrixAutoUpdate&&q!==o.userData.eyes.lids&&q.position.z<-.16&&q.scale.x<.03)
  o.userData.eyes.look(1,1)
  const made=new T.Matrix4().compose(pupil.position,pupil.quaternion,pupil.scale)
  assert.ok(near(pupil.matrix,made),'a look makes the pupil\'s matrix again')
  assert.ok([...people].some(r=>r.deref()===o),'unseen.js knows the figure')
})

test('a street walker\'s skinned mesh and its eyelids sit still; its bones turn; players are not among the figures',()=>{
  const w=pedestrian(new T.Group(),1,wardrobe(41),true)
  const skin=w.children.find(q=>q.isSkinnedMesh)
  assert.ok(skin.matrixAutoUpdate===false&&kept.has(skin))
  assert.ok(w.userData.joints.legs.every(l=>l.matrixAutoUpdate))
  assert.ok([...people].some(r=>r.deref()===w))
  const player=person(new T.Group(),0,{});player.userData.outline()
  assert.ok(![...people].some(r=>r.deref()===player))
})
