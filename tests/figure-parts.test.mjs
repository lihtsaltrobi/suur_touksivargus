// B1710: fewer objects in a figure for the frame's matrix walk; the parts that sit still keep their matrices.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,dispose} from '../public/art.js'
import {person,figure,pedestrian,people,figureSamples} from '../public/person-art.js'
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
  assert.equal(count(o),14,'the root, its mesh, the body, two pupils, the lids and four joints for each side')
  for(const limb of [body,...arms,...forearms,...legs,...shins])assert.ok(limb.matrixAutoUpdate,'a joint still turns')
  const skin=o.children.find(q=>q.isSkinnedMesh)
  assert.ok(skin.matrixAutoUpdate===false&&kept.has(skin)&&skin.castShadow&&!skin.userData.walker)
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

// B1739: what a player or an officer is drawn with. Beside it the same figure in its single pieces, as person() builds it.
const outfits=[[0,{}],[1,{model:1,fit:[8,0,1,3,3,2]}],[2,{model:0,fit:[9,4,0,1,2,6],tall:3}],[0,{model:1,kit:1,gym:80,hair:4}]]
const corners=o=>{
  const list=[],v=new T.Vector3()
  o.updateMatrixWorld(true)
  const own=q=>{for(let p=q;p;p=p.parent)if(p===o.userData.eyes.lids)return false;return true}
  o.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh&&own(m)){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++)list.push(v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).clone())}})
  return list
}
const key=v=>[v.x,v.y,v.z].map(q=>Math.round(q*500)).join()
test('B1739: a welded figure is two draws, and every corner of it stands where the single pieces had it',()=>{
  for(const [look,profile] of outfits)for(const at of [[0,0,0],[118816,20,113157]]){
    const [plain,made]=[0,1].map(()=>person(new T.Group(),look,profile));made.userData.outline()
    for(const o of [plain,made]){
      o.position.set(...at);o.rotation.y=1.1;o.userData.animate(.4,true)
      o.userData.joints.forearms[1].rotation.x=1.2;o.userData.eyes.look(1,-1)
      o.userData.eyes.lids.visible=false // each blinks at a moment of its own
    }
    const [skin,rim]=made.children.filter(m=>m.isMesh),want=corners(plain)
    let drawn=0;made.traverseVisible(m=>{if(m.isMesh)drawn++})
    assert.equal(drawn,2);assert.equal(rim.name,'outline');assert.equal(rim.skeleton,skin.skeleton)
    made.updateMatrixWorld(true);skin.skeleton.update()
    const {skinIndex,position}=skin.geometry.attributes,v=new T.Vector3(),bone=new T.Matrix4(),got=[]
    assert.equal(position.count,want.length)
    // As the graphics card does it: the joint's matrix in single precision, then the mesh's own place.
    for(let i=0;i<position.count;i++)got.push(v.fromBufferAttribute(position,i).applyMatrix4(bone.fromArray(skin.skeleton.boneMatrices,16*skinIndex.getX(i))).applyMatrix4(skin.matrixWorld).clone())
    // The pieces come in another order: each corner has to have one of the other's within half a millimetre.
    const cells=new Map();for(const q of want){const k=key(q);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(q)}
    for(const q of got){
      let ok=false
      for(let x=-1;x<2&&!ok;x++)for(let y=-1;y<2&&!ok;y++)for(let z=-1;z<2&&!ok;z++)
        ok=!!cells.get([Math.round(q.x*500)+x,Math.round(q.y*500)+y,Math.round(q.z*500)+z].join())?.some(p=>p.distanceTo(q)<5e-4)
      assert.ok(ok,'a corner out of place')
    }
    // The box follows the pose, for whoever measures the figure, and a ray meets the raised hand.
    const box=new T.Box3().setFromObject(skin),all=new T.Box3().setFromPoints(want)
    assert.ok(box.clone().expandByScalar(1e-3).containsBox(all)&&all.expandByScalar(.3).containsBox(box))
    assert.ok(skin.boundingSphere.clone().applyMatrix4(skin.matrixWorld).containsPoint(box.min))
  }
})
test('B1739: figures of one look share the shapes; a figure that goes gives its joints\' texture back',()=>{
  const root=new T.Group(),two=[0,1].map(()=>{const o=person(root,3,{hair:2});o.userData.outline();return o.children.find(m=>m.isSkinnedMesh)})
  assert.equal(two[0].geometry,two[1].geometry)
  for(const m of two)m.skeleton.computeBoneTexture()
  let freed=0;two[0].skeleton.boneTexture.addEventListener('dispose',()=>freed++)
  dispose(two[0].parent)
  assert.equal(freed,1);assert.equal(two[0].skeleton.boneTexture,null);assert.ok(two[1].skeleton.boneTexture)
})
test('B1739: the programs a figure needs stand in the scene from the start: the skin, the outline and a see-through copy',()=>{
  const g=figureSamples(),a=person(new T.Group(),0,{});a.userData.outline()
  const [skin,rim,clear]=g.children.filter(m=>m.isSkinnedMesh),[mine,edge]=a.children.filter(m=>m.isSkinnedMesh)
  assert.ok(!g.visible);assert.equal(skin.material,mine.material);assert.equal(rim.material,edge.material)
  assert.ok(clear.material.transparent);assert.equal(clear.material.customProgramCacheKey(),mine.material.customProgramCacheKey())
})
