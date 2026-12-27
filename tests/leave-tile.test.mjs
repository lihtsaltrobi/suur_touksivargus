// B1982: a tile left behind goes out of the scene at once and its things are thrown away a little a picture.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {leave,clearing,leftOver} from '../public/prims-art.js'

const tile=n=>{
  const g=new T.Group(),gone=[]
  for(let i=0;i<n;i++){
    const row=new T.Group();g.add(row)
    const m=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());m.userData.tileGeometry=true;row.add(m)
    m.geometry.addEventListener('dispose',()=>gone.push(i))
  }
  return {g,gone}
}
test('out of the scene at once, every shape let go of once, in portions',()=>{
  const scene=new T.Scene(),{g,gone}=tile(4000);scene.add(g)
  leave(g)
  assert.equal(scene.children.length,0);assert.equal(gone.length,0)
  let pictures=0
  while(leftOver()){clearing(.2);assert.ok(++pictures<1e5)}
  assert.ok(pictures>1,'more than one picture');assert.equal(gone.length,4000);assert.equal(new Set(gone).size,4000)
  clearing();assert.equal(gone.length,4000)
})
