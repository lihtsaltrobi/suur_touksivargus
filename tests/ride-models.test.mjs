import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle,dispose} from '../public/art.js'
import {poles} from '../public/ski-pose.js'

test('B1059 rigid rides reuse a single mesh while keeping independent positions',()=>{
  const root=new T.Group()
  for(const type of ['SUV','Estate','Moto','Board','Ski']){
    const a=vehicle(root,type),b=vehicle(root,type)
    assert.equal(a.children.length,1,type)
    const mesh=a.children[0]
    assert.ok(mesh.isMesh)
    assert.equal(mesh.geometry,b.children[0].geometry)
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
    const bounds=new T.Box3().setFromObject(a)
    assert.ok(Math.abs(bounds.min.y)<.04,type+' must touch the ground')
    b.position.x=12
    assert.ok(!bounds.intersectsBox(new T.Box3().setFromObject(b)))
    for(const o of [a,b])dispose(o)
  }
})

test('B1059 each ski pole runs from the grip through its own snow basket, one in each hand (B1887)',()=>{
  const forearms=[new T.Group(),new T.Group()],list=poles({body:{userData:{joints:{forearms}}}})
  assert.equal(list.length,2)
  list.forEach((g,i)=>{
    assert.equal(g.parent,forearms[i])
    const box=new T.Box3().setFromObject(g),middle=box.getCenter(new T.Vector3())
    assert.ok(Math.abs(middle.x)<.01&&Math.abs(middle.z+.02)<.01,'grip, shaft and basket on one axis')
    assert.ok(box.max.y>-.36&&box.min.y<-1.3,'from the hand down to the snow')
  })
})
