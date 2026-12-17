import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle,dispose,shells} from '../public/art.js'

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
    for(const o of [a,b]){shells.delete(o);dispose(o)}
  }
})

test('B1059 each ski pole runs from the grip through its own snow basket',()=>{
  const g=vehicle(new T.Group(),'Ski').children[0].geometry
  const p=g.attributes.position
  for(const side of [-1,1]){
    let count=0
    for(let i=0;i<p.count;i++){
      if(side*p.getX(i)<.37)continue
      const axisZ=-.12-(p.getY(i)-.62)*Math.tan(.28)
      assert.ok(Math.abs(p.getZ(i)-axisZ)<.07)
      if(p.getY(i)<.13&&Math.abs(p.getX(i)-side*.46)>.04)count++
    }
    assert.ok(count>0)
  }
})
