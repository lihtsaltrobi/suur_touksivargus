import test from 'node:test'
import assert from 'node:assert/strict'
import {T,person,dispose} from '../public/art.js'
import {kinds} from '../public/chores-rules.js'
import {pickup} from '../public/task-art.js'
import {holdGun,hand,muzzles,raiseArms} from '../public/guns.js'
import {weapons} from '../public/weapons.js'

test('each collectible has a distinct grounded model, shared between its markers',()=>{
  const models=new Set()
  for(const [kind,k] of Object.entries(kinds)){
    if(k.mode!=='collect')continue
    const a=pickup(new T.Group(),kind),b=pickup(new T.Group(),kind)
    assert.equal(a.children.length,1,kind)
    const geo=a.children[0].geometry
    assert.equal(geo,b.children[0].geometry,kind)
    assert.ok(!models.has(geo),kind)
    models.add(geo)
    const {min,max}=new T.Box3().setFromObject(a)
    assert.ok(Math.abs(min.y)<.04&&max.y>.25&&max.y<.8,kind)
    assert.ok(Math.max(max.x,-min.x,max.z,-min.z)<.6,kind)
    dispose(a);dispose(b)
  }
})

test('baked weapon models follow the palm and end at the tracer origin',()=>{
  for(const [index,weapon] of weapons.entries()){
    const a=person(new T.Group()),g=holdGun(a,index)
    const f=a.userData.joints.forearms[1]
    assert.equal(g.parent,f)
    assert.equal(g.children.length,1)
    const geo=g.children[0].geometry
    geo.computeBoundingBox()
    assert.ok(Math.abs(geo.boundingBox.min.y-muzzles[index][1])<.001,weapon.name)
    for(const raised of [false,true]){
      if(raised)raiseArms(a,index>0)
      const palm=f.localToWorld(new T.Vector3(...hand))
      assert.ok(g.getWorldPosition(new T.Vector3()).distanceTo(palm)<.05,weapon.name)
    }
    dispose(a)
  }
})
