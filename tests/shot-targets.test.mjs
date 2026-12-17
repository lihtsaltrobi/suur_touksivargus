import test from 'node:test'
import assert from 'node:assert/strict'
import {T,group,person,vehicle,dispose,shells,heldGuns} from '../public/art.js'
import {holdGun} from '../public/guns.js'

test('B1360 unloading traffic without shooting releases nested shells and preserves the other tile',()=>{
  const scene=new T.Scene(),home=group(scene),car=vehicle(home,'Car')
  const shared=car.children[0].geometry
  let freed=false
  shared.addEventListener('dispose',()=>{freed=true})
  for(let i=0;i<3;i++){
    const away=group(scene),copy=vehicle(group(away),'Car'),van=vehicle(away,'Van')
    assert.ok(shells.has(car)&&shells.has(copy)&&shells.has(van))
    assert.equal(copy.children[0].geometry,shared)
    dispose(van)
    assert.ok(!shells.has(van)&&shells.has(copy))
    dispose(away)
    assert.deepEqual([...shells],[car])
    assert.equal(freed,false)
  }
  dispose(home)
  assert.equal(shells.size,0)
})

test('B1360 changing an actor without firing releases the weapon and its body reference',()=>{
  const scene=new T.Scene()
  for(let i=0;i<3;i++){
    const actor=group(scene),gun=holdGun(person(actor),i)
    assert.deepEqual([...heldGuns],[gun])
    dispose(actor)
    assert.equal(heldGuns.size,0)
  }
})
