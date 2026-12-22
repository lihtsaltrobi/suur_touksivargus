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
