import test from 'node:test'
import assert from 'node:assert/strict'
import {T,batch,dispose} from '../public/art.js'
import {grove} from '../public/grove.js'

test('trees share one mesh per tile and preserve their terrain and collision positions',()=>{
  const a=new T.Group(),b=new T.Group(),hits=[]
  const ground=(x,z)=>x-z
  grove(a,[],ground,()=>{})
  assert.equal(a.children.length,0)
  grove(a,[[0,0],[10,4]],ground,(...hit)=>hits.push(hit))
  grove(b,[[10,4]],ground,()=>{})
  batch(a)
  const [mesh]=a.children
  assert.equal(a.children.length,1)
  assert.equal(mesh.count,2)
  const m=new T.Matrix4()
  mesh.getMatrixAt(1,m)
  assert.deepEqual(new T.Vector3().setFromMatrixPosition(m).toArray(),[10,6,4])
  assert.deepEqual(hits,[[0,0,5],[10,4,12]])
  assert.equal(mesh.geometry,b.children[0].geometry)
  assert.equal(mesh.material,b.children[0].material)
  let released=false
  mesh.geometry.addEventListener('dispose',()=>{released=true})
  dispose(a)
  assert.equal(released,false)
  dispose(b)
})
