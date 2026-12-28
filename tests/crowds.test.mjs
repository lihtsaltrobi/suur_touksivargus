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
test('B1982: the look at the scene in parts misses nothing that may cast into the map, wherever the map goes',()=>{
  const scene=listed(hold(new T.Scene()));let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,geo=new T.BoxGeometry(1,1,1),plain=new T.MeshBasicMaterial(),things=[]
  const add=(x,z)=>{const tile=new T.Group();hold(tile);const m=new T.Mesh(geo,plain);m.castShadow=true;m.position.set(x,0,z);if(rnd()<.2){const g=new T.Group();g.position.copy(m.position);m.position.set(0,0,0);g.add(m);tile.add(g);g.matrixAutoUpdate=true;things.push(g)}else{tile.add(m);hold(m);m.updateMatrix();things.push(m)}scene.add(tile);return m}
  for(let i=0;i<700;i++)add(rnd()*400-200,rnd()*400-200)
  const light=new T.DirectionalLight();scene.add(light,light.target);share({scene,camera:new T.PerspectiveCamera()})
  Object.assign(light.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:160});light.shadow.camera.updateProjectionMatrix()
  const near=nearCasters(scene),ball=new T.Sphere(),born=new Map(things.map(t=>[t,0]));let most=0,asked=0,looks=0
  for(let frame=1;frame<500;frame++){
    const x=Math.min(150,frame*.5)-150*(frame>400),speed=frame*.2 // (and once somewhere else at once)
    light.target.position.set(x,0,Math.sin(speed*.05)*40);light.position.copy(light.target.position);light.position.y=83;light.updateMatrixWorld();light.target.updateMatrixWorld()
    if(frame%9===0){const m=add(x+rnd()*60-30,rnd()*60-30);born.set(things.at(-1),frame)}
    if(frame===200)near.want(7)
    scene.updateMatrixWorld()
    const moving=[],got=new Set([...near.list(light,frame,moving,true).children,...moving]),{gathered}=near.stats,frustum=light.shadow.getFrustum()
    if(frame>1&&near.stats.gathers!==looks){looks=near.stats.gathers;if(frame<400)assert.ok(near.stats.gathers<=2+frame/12,'not one after the other')}
    for(const o of things){ // three.js's own question; what is new may wait for the next look
      const mesh=o.isMesh?o:o.children[0];if(frame-born.get(o)<45||!mesh)continue
      ball.copy(geo.boundingSphere).applyMatrix4(mesh.matrixWorld);if(!frustum.intersectsSphere(ball))continue
      asked++;assert.ok(got.has(o),`picture ${frame}: one at ${mesh.matrixWorld.elements[12].toFixed(0)}, ${mesh.matrixWorld.elements[14].toFixed(0)} casts no shadow`)
    }
  }
  assert.ok(asked>5000);assert.equal(near.made,7)
})
