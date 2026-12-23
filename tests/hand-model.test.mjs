// B1826: what a hand holds, made in Blender (tools/blender/hand.py): how much each thing may cost, that the barrels end where
// the shots start, that the left hand reaches a long gun, that every bite and sip shows, and that all works without the file.
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {T,person,dispose,painted} from '../public/art.js'
import {names,shape,thing,modelled,without,eaten,bitten,deep} from '../public/hand-model.js'
import {holdGun,muzzles,raiseArms} from '../public/guns.js'

const triangles=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3});return n}
const draws=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n++});return n}
const boxOf=geo=>new T.Box3().setFromBufferAttribute(geo.attributes.position)
const budget={pistol:260,automatic:420,shotgun:380,sniper:480,grenade:160,bomb:160,drone:380,rotor:80,remote:180,burger:320,double:420,fries:200,cup:140,soda:140,icetea:180,beer:170,
  glass:180,pasty:220,sandwich:240,sweets:220,icecream:240,ring:240,donut:300,roll:260,fish:260,bowl:220,pizza:160,sushi:420}

test('every thing keeps to its triangles, whole and bitten, and the file is small',()=>{
  assert.ok(modelled());assert.deepEqual(names().sort(),Object.keys(budget).sort())
  for(const [name,most] of Object.entries(budget)){
    assert.ok(shape(name).attributes.position.count/3<=most,name+' '+shape(name).attributes.position.count/3)
    // The bites that foods.js can give: 2 to 6 of them. A bite cuts some triangles in two.
    for(let of=2;of<=6;of++)for(let left=1;left<of;left++){const n=shape(name,left/of).attributes.position.count/3;assert.ok(n<=most,name+' '+left+'/'+of+': '+n)}
  }
  assert.ok(budget.drone+4*budget.rotor<=700)
  assert.ok(statSync(new URL('../public/models/hand.glb',import.meta.url)).size<130*1024)
})
test('a gun is one mesh of a shared shape in the paint of the cars, and ends where its shot starts',()=>{
  for(const [i,[x,y,z]] of muzzles.entries()){
    const a=person(new T.Group()),b=person(new T.Group()),g=holdGun(a,i),h=holdGun(b,i)
    assert.equal(draws(g),1);assert.equal(g.children[0].geometry,h.children[0].geometry);assert.equal(g.children[0].material,painted)
    const p=g.children[0].geometry.attributes.position,end=new T.Box3(),v=new T.Vector3()
    for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k);if(v.y<y+.002)end.expandByPoint(v)}
    assert.ok(Math.abs(end.min.y-y)<1e-3,'the end of '+i)
    const c=end.getCenter(v);assert.ok(Math.abs(c.x-x)<.002&&Math.abs(c.z-z)<.002,'the middle of its barrel: '+c.toArray())
    dispose(a);dispose(b)
  }
})
test('a long gun points as a pistol does, and the left hand is at it, ahead of the right one',()=>{
  const way=long=>{const a=person(new T.Group()),g=holdGun(a,1);raiseArms(a,long);a.updateMatrixWorld(true);return [a,g,new T.Vector3(0,-1,0).transformDirection(g.matrixWorld)]}
  const [,,one]=way(false),[a,g,two]=way(true);assert.ok(one.angleTo(two)<.02,'by '+one.angleTo(two))
  const left=g.worldToLocal(a.userData.joints.forearms[0].localToWorld(new T.Vector3(0,-.342,-.065)))
  // -y is ahead, z below: beside or under the gun, no further than the hand is wide.
  assert.ok(left.y<-.04&&Math.abs(left.x)<.12&&left.z>0&&left.z<.17,left.toArray().join())
  // The walk puts it all back.
  a.userData.animate(0,false);const j=a.userData.joints
  assert.equal(j.body.rotation.y,0);assert.equal(j.forearms[1].rotation.x,0)
})
test('without the file the plain shapes stand in',()=>without(()=>{
  assert.ok(!modelled());assert.equal(thing(new T.Group(),'pistol'),null)
  const a=person(new T.Group()),g=holdGun(a,2);assert.equal(draws(g),1);assert.equal(triangles(g),288)
}))
