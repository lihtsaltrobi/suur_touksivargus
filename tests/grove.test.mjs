import test from 'node:test'
import assert from 'node:assert/strict'
import {T,batch,dispose} from '../public/art.js'
import {grove} from '../public/grove.js'

test('trees share one mesh per species per tile and preserve terrain and collision positions',()=>{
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
  // B1385: one shape for two meshes makes the graphics card set up the data again for each, every frame.
  assert.notEqual(mesh.geometry,b.children[0].geometry)
  assert.deepEqual(mesh.geometry.attributes.position.array,b.children[0].geometry.attributes.position.array)
  assert.equal(mesh.material,b.children[0].material)
  let released=false
  mesh.geometry.addEventListener('dispose',()=>{released=true})
  dispose(a)
  assert.equal(released,true)
  dispose(b)
})

test('street tree species depend on position, independent of tile order',()=>{
  const points=Array.from({length:44},(_,x)=>[x,0])
  function layout(trees){
    const root=new T.Group(),species=new Map()
    grove(root,trees,()=>0,()=>{})
    assert.equal(root.children.length,3)
    for(const mesh of root.children){
      assert.ok(mesh.isInstancedMesh)
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
      const m=new T.Matrix4()
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,m)
        species.set(m.elements[12],mesh.name)
      }
    }
    assert.equal(species.size,trees.length)
    dispose(root)
    return species
  }
  assert.deepEqual(layout(points),layout(points.slice().reverse()))
})
