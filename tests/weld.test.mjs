import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {weld} from '../public/weld.js'
import {nearby,measureRoom} from '../public/shoulder.js'
import {solid,inside} from '../public/city.js'

const paint=c=>new T.MeshStandardMaterial({color:c}),cube=new T.BoxGeometry()
function figure(){
  const body=new T.Group(),arm=new T.Group(),bag=new T.Group(),eye=new T.Mesh(cube,paint(0))
  const chest=new T.Mesh(cube,paint(0xff0000)),strap=new T.Mesh(cube,paint(0x0000ff)),hand=new T.Mesh(cube,paint(0x00ff00))
  chest.position.y=1;chest.scale.set(.6,.5,.3);bag.position.set(.2,1,.2);bag.rotation.z=.6;strap.scale.set(.1,.05,.1);bag.add(strap);hand.position.y=-.3;hand.scale.setScalar(.2);arm.add(hand);body.add(chest,bag,arm,eye)
  return {body,arm,eye}
}
test('the limbs become one mesh and one outline, and what moves on its own stays',()=>{
  const {body,arm,eye}=figure(),rim=new T.MeshBasicMaterial()
  const before=new T.Box3().setFromObject(body.children[0])
  const root=new T.Group();root.add(body)
  weld('one',root,[body,arm],new Set([arm,eye]),rim,.9)
  assert.deepEqual(body.children,[arm,eye]);assert.equal(arm.children.length,0)
  const [,skin,outline]=root.children
  assert.equal(root.children.length,3) // the body, the skin and the outline
  assert.equal(skin.geometry.attributes.position.count,72);assert.equal(outline.geometry.attributes.position.count,48,'a small strap has no outline')
  assert.deepEqual([...skin.geometry.attributes.color.array.slice(0,3)],[1,0,0])
  assert.equal(skin.skeleton,outline.skeleton);assert.deepEqual(skin.skeleton.bones,[body,arm])
  assert.deepEqual(skin.geometry.userData.limbs.map(({bone,from,count})=>[bone,from,count]),[[0,0,72],[1,72,36]])
  // The outline stands 6 mm out on every side of the chest.
  const b=outline.geometry.userData.limbs[0].box
  assert.ok(Math.abs(b.max.x-before.max.x-.006)<1e-5&&Math.abs(b.min.y-before.min.y+.006)<1e-5)
})
test('figures that look the same share their meshes',()=>{
  const a=figure(),b=figure(),rim=new T.MeshBasicMaterial()
  const one=weld('two',new T.Group(),[a.body],new Set([a.arm,a.eye]),rim),two=weld('two',new T.Group(),[b.body],new Set([b.arm,b.eye]),rim)
  assert.equal(one.geometry,two.geometry);assert.notEqual(one.skeleton,two.skeleton)
  assert.equal(one.parent.children[1].geometry,two.parent.children[1].geometry)
})
test('the walls kept for the camera are all it can meet',()=>{
  let s=7;const r=()=>(s=s*16807%2147483647)/2147483647
  const walls=Array.from({length:400},()=>solid(r()*120-60,r()*120-60,1+r()*20,1+r()*8,2+r()*9,r()*6))
  for(let i=0;i<300;i++){
    const p={x:r()*100-50,z:r()*100-50},a=r()*6.3,d=3+r()*5,close=nearby(walls,p.x,p.z,d*1.1+.5)
    const hits=list=>{for(let u=.25;u<d;u+=.16)if(list.some(b=>inside(b,p.x+Math.sin(a)*u,p.z+Math.cos(a)*u,.16)))return u;return 0}
    assert.equal(hits(close),hits(walls));assert.equal(measureRoom(p,a,d*.3,1.6,close),measureRoom(p,a,d*.3,1.6,walls))
  }
})
