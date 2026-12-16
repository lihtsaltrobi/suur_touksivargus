import test from 'node:test'
import assert from 'node:assert/strict'
import {T,dispose} from '../public/art.js'
import {terrain,pavement} from '../public/streets.js'

function tile(x){
  const t={x,z:0,g:new T.Group(),
    grid:Array.from({length:289},(_,i)=>14.8+(Math.floor(i/17)+i%17)%2*12)}
  t.height=(u,v)=>terrain(t,u,v)
  return t
}

test('terrain uses the diagonal of the rendered triangles and shares tile edges',()=>{
  const a=tile(0),b=tile(300)
  assert.equal(a.height(0,0),0)
  for(let z=-150;z<=150;z+=2)assert.ok(Math.abs(a.height(150,z)-b.height(150,z))<1e-9)
  assert.equal(a.height(140.625,140.625),12)
  assert.equal(a.height(150,150),0)
})

test('every road triangle follows steep terrain even across tile boundaries',()=>{
  for(const t of [tile(0),tile(300)]){
    const road=pavement(t)
    road.add((d,s)=>[150+.8*d-.6*s,35+.6*d+.8*s],0,28,7)
    road.finish()
    const {geometry:g}=t.g.children[0]
    assert.ok(g.index.count>6)
    const p=g.attributes.position
    for(let i=0;i<g.index.count;i+=3){
      const center=new T.Vector3()
      for(let j=0;j<3;j++)center.add(new T.Vector3().fromBufferAttribute(p,g.index.getX(i+j)))
      center.multiplyScalar(1/3)
      assert.ok(Math.abs(center.x-t.x)<=150)
      const lift=center.y-t.height(center.x,center.z)
      assert.ok(lift>.06&&lift<.1,'lift '+lift)
    }
    let disposed=false
    g.addEventListener('dispose',()=>{disposed=true})
    dispose(t.g)
    assert.ok(disposed)
  }
})