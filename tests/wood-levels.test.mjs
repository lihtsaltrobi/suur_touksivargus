import test from 'node:test'
import assert from 'node:assert/strict'
import {T,dispose} from '../public/art.js'
import {grove,joinWoods} from '../public/grove.js'

test('B1344 only visible distant quarters of the same species share a tile draw',()=>{
  const root=new T.Group(),hidden=[],joined=[]
  const view={intersectsObject:o=>o!==outside}
  grove(root,[[-100,-100,'birch'],[-110,-80,'birch'],[20,-100,'birch'],[-100,20,'birch'],[20,20,'birch'],[70,70,'spruce']],()=>0,()=>{})
  const [a,b,c,d,spruce]=root.children
  let outside=d
  function select(x,zoom=false,fogged=null){
    for(const o of hidden)o.visible=true
    for(const o of joined)o.visible=false
    hidden.length=joined.length=0
    for(const o of root.children)o.userData.treeRange?.({x,z:-100},false,zoom)
    if(fogged)fogged.visible=false
    joinWoods(root,view,hidden,joined)
  }
  select(500)
  const [parent]=joined
  assert.deepEqual(hidden.map(o=>o.id),[a,b,c].map(o=>o.id))
  assert.equal(parent.count,4)
  assert.equal(parent.castShadow,false)
  assert.equal(parent.receiveShadow,true)
  assert.ok(spruce.visible)
  const version=parent.instanceMatrix.version
  select(501)
  assert.equal(parent.instanceMatrix.version,version)
  outside=b
  select(502)
  assert.equal(joined[0],parent)
  assert.deepEqual(hidden.map(o=>o.id),[a,c,d].map(o=>o.id))
  for(const name of ['instanceColor','instanceMatrix']){
    assert.deepEqual([...parent[name].array.slice(0,4*parent[name].itemSize)],[a,c,d].flatMap(o=>Array.from(o[name].array)))
  }
  outside=null
  select(500,false,d) // hidden by fog
  assert.deepEqual(hidden.map(o=>o.id),[a,b,c].map(o=>o.id))
  select(0) // nearby b and transitioning a stay separate
  assert.equal(joined.length,0)
  assert.ok(!parent.visible&&a.visible&&b.visible&&c.visible)
  assert.ok(b.castShadow)
  select(500,true)
  assert.equal(joined.length,0)
  let freed=0
  for(const o of [parent,parent.geometry])o.addEventListener('dispose',()=>freed++)
  dispose(root)
  assert.equal(freed,2)
})
