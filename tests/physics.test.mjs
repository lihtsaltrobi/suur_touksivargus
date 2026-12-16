import test from 'node:test'
import assert from 'node:assert/strict'
import {T,person,vehicle} from '../public/art.js'
import {solid} from '../public/city.js'
import {drive,tumble,vehicles} from '../public/physics.js'
import {validState} from '../server/state.mjs'

test('all vehicle models can be parked and approach a thin wall without crossing it',()=>{
  for(const ride of Object.keys(vehicles)){
    const state={id:'a',type:ride,x:0,z:0,a:0,wear:0}
    assert.ok(validState('city',{'ride:a':state}))
    assert.equal(validState('city',{'ride:a':{...state,wear:4}}),false)
    if(ride!=='Bolt'){ // Bolt's canvas sign is tested in the browser.
      const model=vehicle(new T.Group(),ride)
      assert.ok(new T.Box3().setFromObject(model).getSize(new T.Vector3()).z>1)
    }
    const p={ride,x:0,y:0,z:0,a:0}
    let hit=0
    const wall=solid(0,-14,10,.03,2)
    for(let i=0;i<80&&!hit;i++)hit=drive(p,1,.075,[wall],[])
    assert.ok(hit>6)
    assert.ok(p.z>-14&&p.z< -10)
    assert.equal(p.speed,0)
    assert.equal(drive(p,-1,.075,[wall],[]),0)
    assert.ok(p.speed<0)
  }
})
test('vehicles collide with each other and wrecks cannot drive',()=>{
  const p={ride:'Car',x:0,y:0,z:0,a:0,speed:25}
  assert.ok(drive(p,1,.075,[],[{type:'Van',x:0,z:-5,a:0}])>19)
  const z=p.z
  p.wear=3
  drive(p,1,.075,[],[])
  assert.equal(p.z,z)
})
test('fall poses settle near the ground and recover to a standing pose',()=>{
  const actor=person(new T.Group())
  const pose=tumble(),head=new T.Vector3(0,1.8,0)
  const {body}=actor.userData.joints
  pose(actor,.87)
  assert.ok(body.localToWorld(head.clone()).y<.65)
  pose(actor,1.65)
  assert.ok(body.localToWorld(head.clone()).distanceTo(head)<.001)
})