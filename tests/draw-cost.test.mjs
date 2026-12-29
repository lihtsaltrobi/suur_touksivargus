import test from 'node:test'
import assert from 'node:assert/strict'
import {T,box,cyl,group,bake} from '../public/prims-art.js'
import {costs,where,LIMIT} from '../public/draw-cost.js'

test('B1982: a moving thing costs its own meshes, its simple pieces nothing, and is named',()=>{
  const scene=new T.Scene(),all=group(scene)
  all.name='Turg'
  const cart=group(all,10,0,5);cart.name='Käru'
  for(let i=0;i<30;i++)box(cart,0x336699,i*.1,0,0,.1,.1,.1)
  const wheels=group(cart);wheels.name='rattad'
  for(let i=0;i<LIMIT+1;i++)wheels.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()))
  const far=group(all,900,0,0);far.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()))
  scene.updateMatrixWorld(true)
  const [q,...rest]=costs(scene,{x:0,z:0})
  assert.equal(rest.length,0)
  assert.equal(q.name,'Turg > Käru');assert.equal(q.draws,LIMIT+1);assert.equal(q.loose,30)
  assert.match(where(q.of),/rattad/)
  wheels.visible=false
  assert.equal(costs(scene,{x:0,z:0})[0].draws,0,'what is hidden costs nothing')
})
test('B1982: a baked thing is one draw; the city\'s still meshes are not counted',()=>{
  const scene=new T.Scene(),a=group(scene,3,0,3)
  for(let i=0;i<9;i++)cyl(a,0x203040+i,i,0,0,1,1,1)
  bake(a,'draw-cost-test')
  const tile=group(scene,300,0,0);tile.matrixAutoUpdate=false;tile.position.set(5,0,5);tile.updateMatrix()
  const still=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());still.matrixAutoUpdate=false;tile.add(still)
  scene.updateMatrixWorld(true)
  assert.deepEqual(costs(scene,{x:0,z:0}).map(q=>q.draws),[1])
})
