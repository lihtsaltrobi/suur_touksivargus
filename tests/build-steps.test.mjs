// B1734: the tile build in short steps (build-steps.js, vertex-normals.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {begin,late,finish,SHORT} from '../public/build-steps.js'
import {vertexNormals} from '../public/vertex-normals.js'
import {readFileSync} from 'node:fs'

const bits=a=>[...new Uint32Array(a.buffer,a.byteOffset,a.length)]
function both(points,index){
  const [a,b]=[0,1].map(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));if(index)g.setIndex(index);return g})
  a.computeVertexNormals();finish(vertexNormals(b))
  assert.deepEqual(bits(b.attributes.normal.array),bits(a.attributes.normal.array))
}
test('the normals are those of three.js to the bit, with an index and without',()=>{
  let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647
  const points=Array.from({length:9000},()=>random()*300-150),index=Array.from({length:12000},()=>Math.floor(random()*3000))
  both(points,index);both(points)
  both([0,0,0,1,0,0,0,0,1, 0,0,0,0,0,1,1,0,0],null) // flat, -0 in them
  both([0,0,0,1,0,0,0,0,1],[0,1,2,0,0,1,2,1,0]) // a corner twice
})
test('late() goes by the time since the step began, and a paused job done at once gives its result',()=>{
  // B1832: right after begin() it is not late, asked within SHORT ms (a busy machine may pause the test longer: it tries
  // again until the question came in time).
  const fresh=()=>{for(let i=0;i<50;i++){const t=performance.now();begin();const r=late();if(performance.now()-t<SHORT)return r}return false}
  assert.equal(fresh(),false)
  const s=performance.now();while(performance.now()-s<SHORT+.2);
  assert.equal(late(),true);assert.equal(fresh(),false)
  assert.equal(finish(function*(){yield;yield;return 5}()),5)
})
test('the builder tells when each step begins',()=>{
  assert.match(readFileSync(new URL('../public/city.js',import.meta.url),'utf8'),/begin\(\)\s+const \{done:over,value\}=.*building\.work\.next\(\)/)
})
