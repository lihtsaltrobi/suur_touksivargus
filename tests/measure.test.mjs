// B1982: measure.js finds what three.js finds, to the last bit.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/prims-art.js'
const {computeBoundingBox,computeBoundingSphere}=T.BufferGeometry.prototype
const {stats}=await import('../public/measure.js')

let seed=7;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const points=(n,k=3,far=900)=>Float32Array.from({length:n*k},()=>(rnd()-.5)*far)
const both=(make,quick)=>{
  const a=make(),b=make(),was=stats.quick,left=stats.left
  computeBoundingBox.call(a);computeBoundingSphere.call(a);b.computeBoundingBox();b.computeBoundingSphere()
  assert.deepEqual([stats.quick-was,stats.left-left],quick?[2,0]:[0,2])
  for(const k of ['min','max'])assert.deepEqual(b.boundingBox[k].toArray(),a.boundingBox[k].toArray())
  assert.deepEqual([...b.boundingSphere.center.toArray(),b.boundingSphere.radius],[...a.boundingSphere.center.toArray(),a.boundingSphere.radius])
}
const of=(...a)=>()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(...a));return g}
test('the box and the ball of a plain shape are those of three.js',()=>{
  for(const n of [1,2,3,50,4001])both(of(points(n),3),true)
  both(of(points(60,4),4),true)
  both(of(Int16Array.from(points(90)),3),true)
  both(()=>new T.TorusGeometry(3,.7,9,31).translate(4,-900.3,1e5),true)
})
test('numbers side by side in one buffer',()=>{
  const all=points(80,8)
  both(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(all,8),3,2));return g},true)
})
test('what is no plain list is left to three.js',()=>{
  both(of(Int16Array.from(points(90)),3,true),false)
  both(of(new Float32Array(0),3),false)
  const base=points(40),bent=points(40);both(()=>{const g=of(base,3)();g.morphAttributes.position=[new T.BufferAttribute(bent,3)];return g},false)
  both(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float16BufferAttribute(Array.from({length:30},(_,i)=>i*900),3));return g},false)
  const e=console.error;console.error=()=>{}
  try{const bad=points(20);bad[31]=NaN;both(of(bad,3),false);const g=new T.BufferGeometry();g.computeBoundingBox();assert.ok(g.boundingBox.isEmpty())}finally{console.error=e}
})
test('a shape measured once more keeps its box and ball',()=>{
  const g=of(points(9),3)();g.computeBoundingSphere();const s=g.boundingSphere;g.computeBoundingSphere();assert.equal(g.boundingSphere,s)
})
