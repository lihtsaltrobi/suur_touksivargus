import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {billboards} from '../public/billboard-rules.js'
import {memo} from '../public/ground-memo.js'
import {visiblePlanes} from '../public/effect-view.js'

test('B1982: a glow turned to the camera gets the very numbers of Matrix4.compose',()=>{
  const b=billboards(),mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial(),40),mine=new Float32Array(40*16),m=new T.Matrix4(),q=new T.Quaternion(),at=new T.Vector3(),size=new T.Vector3()
  for(let turn=0;turn<20;turn++){
    q.setFromEuler(new T.Euler(turn*.37-2,turn*1.13,turn*.05,'YXZ'));b.turn(q)
    for(let i=0;i<40;i++){const x=i*31.7-600,y=i*.9,z=turn*77.1-i,s=.3+i*.11;mesh.setMatrixAt(i,m.compose(at.set(x,y,z),q,size.set(s,s,s)));b.put(mine,i,x,y,z,s)}
    assert.deepEqual([...mine],[...mesh.instanceMatrix.array])
  }
})
test('B1982: a square is asked for once, forgotten at its own time, never many in one picture',()=>{
  let asked=0;const h=memo(8,4,(x,z,y)=>{asked++;return x*1000+z+y}),worst=[]
  assert.equal(h(3,-7,0,3.2,-6.9,1),3.2*1000-6.9+1);assert.equal(h(3,-7,1,3.4,-7.2,5),3.2*1000-6.9+1);assert.equal(asked,1)
  assert.equal(h(3+256,-7,1,259,-7,0),258993);assert.equal(h(3,-7,1,3,-7,0),2993,'another square there pushed it out');assert.equal(h(3,-7,8,3,-7,1),2994)
  assert.equal(memo(4,4,()=>null)(0,0,0,0,0),null)
  const g=memo(8,4,()=>{asked++;return 0})
  for(let f=0;f<3600;f++){asked=0;for(let i=0;i<1000;i++)g(i%50,i/50|0,f/60,0,0,0);worst.push(asked)}
  assert.equal(worst[0],1000);assert.ok(Math.max(...worst.slice(1200))<60,'at once: '+Math.max(...worst.slice(1200)))
})
test('B1982: the planes in the picture move up whole and in order',()=>{
  const n=30,mesh={instanceMatrix:new T.InstancedBufferAttribute(new Float32Array(n*16),16),count:n,visible:true},extra=new T.InstancedBufferAttribute(new Float32Array(n*3),3)
  for(let i=0;i<n;i++){mesh.instanceMatrix.array.set([1,0,0,0,0,1,0,0,0,0,1,0,i,0,0,1],i*16);extra.array.set([i,i+.5,-i],i*3)}
  visiblePlanes({intersectsSphere:s=>s.center.x%3===0},mesh,[mesh.instanceMatrix,extra])
  assert.equal(mesh.count,10)
  for(let i=0;i<10;i++){assert.equal(mesh.instanceMatrix.array[i*16+12],i*3);assert.deepEqual([...extra.array.subarray(i*3,i*3+3)],[i*3,i*3+.5,-i*3])}
})
