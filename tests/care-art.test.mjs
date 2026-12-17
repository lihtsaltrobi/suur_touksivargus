import test from 'node:test'
import assert from 'node:assert/strict'
import {T,dispose} from '../public/art.js'
import {needs,begin,accept,step} from '../public/care-rules.js'
import {poseResident,resident} from '../public/care-art.js'

function spawn(need){
  const fig=new T.Group()
  fig.body=resident(fig,need)
  return fig
}
const torso=fig=>fig.body.userData.joints.body.children.find(n=>n.isMesh).geometry

test('B1033: the four roles keep distinct models even if a new map builds them in reverse order',()=>{
  const models=new Map()
  for(const need of needs){
    const fig=spawn(need)
    assert.equal(fig.body.name,need.who)
    models.set(need.kind,torso(fig))
    dispose(fig)
  }
  assert.equal(new Set(models.values()).size,needs.length)
  for(const need of [...needs].reverse()){
    const fig=spawn({...need})
    assert.equal(torso(fig),models.get(need.kind))
    dispose(fig)
  }
})

test('B1033: Helmi faces the helper and walks forward in the same outfit, then rests',()=>{
  const helmi=needs.find(n=>n.kind==='cross'),fig=spawn(helmi),model=torso(fig)
  const front=()=>new T.Vector3(0,0,-1).applyQuaternion(fig.quaternion)
  let t=accept(begin(helmi,{x:0,z:0},{goal:{x:10,z:0}}))
  poseResident(fig,0,0,1)
  assert.ok(front().z>.99)
  for(let i=1;i<=60;i++){
    const prev=t.at
    t=step(t,{x:5,z:0},1/60)
    fig.position.set(t.at.x,0,t.at.z)
    poseResident(fig,i/60,t.at.x-prev.x,t.at.z-prev.z)
  }
  assert.ok(front().x>.99&&fig.userData.gait.speed>.9)
  for(let i=61;i<=120;i++)poseResident(fig,i/60,0,0)
  assert.ok(front().x>.99&&fig.userData.gait.speed<.001)
  assert.equal(torso(fig),model)
  dispose(fig)
})
