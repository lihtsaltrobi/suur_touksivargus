import test from 'node:test'
import assert from 'node:assert/strict'
import {T,dispose} from '../public/art.js'
import {needs,needOf,begin,accept,step} from '../public/care-rules.js'
import {names,ways,lookOf} from '../public/helper-folk.js'
import {poseResident,resident} from '../public/care-art.js'

function spawn(need){
  const fig=new T.Group()
  fig.body=resident(fig,need)
  return fig
}
// The whole figure's shape and colours, as one number.
const torso=fig=>{let h=7;fig.traverse(o=>{if(o.isSkinnedMesh)for(const a of Object.values(o.geometry.attributes))for(let i=0;i<a.array.length;i+=7)h=(h*31+Math.round(a.array[i]*1000))%1000003});assert.ok(h!==7);return h}

// B2258: four people of the list, each with a need that suits them.
const four=needs.map(({kind},i)=>{const q=names.filter(n=>n.age==='o'&&n.sex===(i%2?'m':'w'))[i],way=ways[kind].find(w=>w.sex===q.sex&&(!w.age||w.age.includes('o')));return needOf(kind,{...q,title:'Proua',who:'Proua '+q.n,look:lookOf(q),way})})
test('B1033: the four roles keep distinct models even if a new map builds them in reverse order',()=>{
  const models=new Map()
  for(const need of four){
    const fig=spawn(need)
    assert.equal(fig.body.name,need.who)
    models.set(need.kind,torso(fig))
    dispose(fig)
  }
  assert.equal(new Set(models.values()).size,four.length)
  for(const need of [...four].reverse()){
    const fig=spawn({...need})
    assert.equal(torso(fig),models.get(need.kind))
    dispose(fig)
  }
})

test('B1033: Helmi faces the helper and walks forward in the same outfit, then rests',()=>{
  const helmi=four.find(n=>n.kind==='cross'),fig=spawn(helmi),model=torso(fig)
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
