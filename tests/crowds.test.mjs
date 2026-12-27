// B1982: a holder of crowds keeps only those in use among its children (public/put-away.js), and none loses its shadow by it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {crowds} from '../public/put-away.js'
import {share} from '../public/game.js'
import {hold,listed,spots,spotOf} from '../public/freeze.js'
import {nearCasters} from '../public/nearcast.js'
const crowd=name=>{const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),4);m.name=name;m.count=0;m.visible=false;m.castShadow=true;m.frustumCulled=false;return m}
const fill=(all,list)=>{all.clear();for(const m of made){m.count=0;m.visible=false}for(const m of list){m.setMatrixAt(0,new T.Matrix4());m.count=1;all.use(m)}}
let made=[]
test('only the crowds in use are children, all are traversed',()=>{
  const g=new T.Group(),all=crowds(g);made=['a','b','c','d'].map(crowd);made.forEach(m=>all.add(m))
  assert.equal(g.children.length,0)
  fill(all,[made[2],made[0]]);all.use(made[0])
  assert.deepEqual(g.children.map(m=>m.name),['c','a'])
  assert.ok(made.every(m=>m.parent===g))
  const met=[];g.traverse(o=>met.push(o.name));assert.deepEqual(met,['','a','b','c','d'])
})
test('one taken in for another among as many still casts into the near map',()=>{
  const scene=listed(hold(new T.Scene())),g=new T.Group(),all=crowds(g);scene.add(g);made=['a','b','c','d'].map(crowd);made.forEach(m=>all.add(m))
  const light=new T.DirectionalLight();light.position.set(0,50,0);scene.add(light,light.target);share({scene,camera:new T.PerspectiveCamera()})
  Object.assign(light.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:1,far:100});light.shadow.camera.updateProjectionMatrix()
  const near=nearCasters(scene),cast=(list,frame)=>{fill(all,list);scene.updateMatrixWorld();const to=[];near.list(light,frame,to,true);const met=new Set();for(const o of to)o.traverseVisible(q=>q.isInstancedMesh&&met.add(q.name));return [...met].sort().join('')}
  const [a,b,c,d]=made
  assert.equal(cast([a,b,c],1),'abc');assert.equal(cast([a,b,c],2),'abc')
  assert.equal(cast([a,d,c],3),'acd') // as many, the same last one
  assert.equal(cast([b],4),'b')
  assert.equal(cast([],5),'')
})
test('in a picture whose whole scene was walked nobody goes by the table of the picture before',()=>{
  const scene=listed(hold(new T.Scene())),g=new T.Group();g.add(new T.Mesh());scene.add(g)
  assert.notEqual(spots.at[spotOf(g)],spots.now) // (not written yet)
  scene.updateMatrixWorld();scene.updateMatrixWorld()
  assert.equal(spots.at[spotOf(g)],spots.now)
  g.position.x=9;scene.updateMatrixWorld(true)
  assert.notEqual(spots.at[spotOf(g)],spots.now)
  scene.updateMatrixWorld();assert.equal(spots.at[spotOf(g)],spots.now);assert.equal(spots.x[spotOf(g)],9)
})
