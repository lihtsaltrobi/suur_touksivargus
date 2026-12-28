import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {visiblePlanes} from '../public/effect-view.js'

test('B1348 keep tilted edge lights, colors and smoke opacity in order when turning',()=>{
  const camera=new T.PerspectiveCamera(90,1,.1,80)
  const view=new T.Frustum(),matrix=new T.Matrix4()
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),5)
  const fade=new T.InstancedBufferAttribute(new Float32Array(5),1)
  function fill(){
    mesh.count=5
    for(const [i,[x,z,w]] of [[0,10,1],[0,-10,1],[20,-10,1],[11,-10,6],[0,-100,1]].entries()){
      matrix.makeRotationZ(.5).scale(new T.Vector3(w,1,1)).setPosition(x,0,z)
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,new T.Color(i,0,0))
      fade.setX(i,i+1)
    }
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    visiblePlanes(view,mesh,[mesh.instanceMatrix,mesh.instanceColor,fade])
  }
  fill()
  assert.equal(mesh.count,2)
  assert.deepEqual([mesh.instanceColor.getX(0),mesh.instanceColor.getX(1)],[1,3])
  assert.deepEqual([fade.getX(0),fade.getX(1)],[2,4])
  mesh.getMatrixAt(1,matrix)
  assert.equal(matrix.elements[12],11)
  assert.deepEqual(mesh.instanceMatrix.updateRanges,[{start:0,count:32}])
  camera.rotation.y=Math.PI
  fill()
  assert.equal(mesh.count,1)
  assert.equal(fade.getX(0),1)
  camera.position.y=200
  fill()
  assert.equal(mesh.count,0)
  assert.equal(mesh.visible,false)
  assert.equal(fade.updateRanges.length,0)
})

test('B1837 a layer filled anew sends only the instances in use, once, however often it is asked in a picture',async()=>{
  const {sendUsed}=await import('../public/effect-view.js'),{InstancedBufferAttribute}=await import('../public/vendor/three.module.min.js')
  const a=new InstancedBufferAttribute(new Float32Array(700*16),16),b=new InstancedBufferAttribute(new Float32Array(700*4),4)
  for(let n=1;n<=10;n++)sendUsed(n,a,b)
  assert.deepEqual(a.updateRanges,[{start:0,count:160}]);assert.deepEqual(b.updateRanges,[{start:0,count:40}])
  assert.ok(a.version>0&&b.version>0)
  a.clearUpdateRanges();sendUsed(3,a);assert.deepEqual(a.updateRanges,[{start:0,count:48}],'after three.js has sent it')
  a.clearUpdateRanges();a.addUpdateRange(32,16);sendUsed(2,a);assert.deepEqual(a.updateRanges,[{start:0,count:32}])
})
// B1982: pools and glows are written once the view is known: what is left must be what writing all of them and leaving out would give.
test('B1982 the late layers hold the same planes in the same order as all of them written and then culled', async () => {
  const {registerEffects,poolsLater,glowsLater,cullEffects}=await import('../public/effect-view.js'),{billboards}=await import('../public/billboard-rules.js')
  const T=await import('../public/vendor/three.module.min.js'),most=60
  let seed=5;const r=()=>(seed=seed*48271%2147483647)/2147483647
  const made=lies=>{const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial(),most);m.setColorAt(0,new T.Color(0));return {m,lies:lies?Array.from({length:4},()=>new T.InstancedBufferAttribute(new Float32Array(most*4),4)):[]}}
  const pools=made(true),glows=made(false),turn=billboards();turn.turn(new T.Quaternion(.1,.4,0,.9).normalize())
  const late=poolsLater(registerEffects(pools.m,...pools.lies),most,pools.lies),lit=glowsLater(registerEffects(glows.m),most,turn)
  const camera=new T.PerspectiveCamera(60,1.6,.1,200);camera.position.set(0,3,0);camera.updateMatrixWorld()
  const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(let round=0;round<30;round++){
    const n=round?Math.floor(r()*most):0,P=made(true),G=made(false),colour=new T.Color();let m=null,rises=null
    late.clear();lit.clear();P.m.count=G.m.count=n
    for(let i=0;i<n;i++){
      if(!m||r()<.6){m=new T.Matrix4().compose(new T.Vector3(r()*160-80,r()*4,r()*160-80),new T.Quaternion().setFromEuler(new T.Euler(-1.5,r()*6,0,'YXZ')),new T.Vector3(1+r()*20,1+r()*20,1));rises=r()<.1?null:Float64Array.from({length:16},r)}
      colour.setRGB(r(),r(),r());late.put(m.elements,rises,.14,colour)
      P.m.setMatrixAt(i,m);P.m.setColorAt(i,colour);P.lies.forEach((a,j)=>{for(let k=0;k<4;k++)a.array[i*4+k]=rises?rises[j*4+k]+.14:0})
      const at=[r()*160-80,r()*6,r()*160-80,r()*3];lit.put(...at,colour);turn.put(G.m.instanceMatrix.array,i,...at);G.m.setColorAt(i,colour)
    }
    late.done();lit.done();assert.equal(pools.m.count,n);assert.equal(pools.m.visible,n>0)
    cullEffects(view)
    for(const [mine,all] of [[pools,P],[glows,G]]){
      const of=q=>[q.m.instanceMatrix,q.m.instanceColor,...q.lies]
      visiblePlanes(view,all.m,of(all));assert.equal(mine.m.count,all.m.count);assert.equal(mine.m.visible,all.m.visible)
      of(mine).forEach((a,k)=>assert.deepEqual(a.array.subarray(0,mine.m.count*a.itemSize),of(all)[k].array.subarray(0,all.m.count*a.itemSize)))
    }
    const left=pools.m.count;cullEffects(view);assert.equal(pools.m.count,left) // a second look adds and loses nothing
  }
})
