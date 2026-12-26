// B1837: freeze.js listed(): the walk of the scene that only visits what moves makes the same world matrices as three.js's.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {freeze,hold,listed,lift,touched,clearOut,moving,walks} from '../public/freeze.js'
import {RESTS} from '../public/traffic-turns.js'

const at=o=>o.matrixWorld.elements.slice(12,15).map(v=>+v.toFixed(6))
test('movers, lifted things, new ones and flagged ones all follow at once',()=>{
  const scene=listed(hold(new T.Scene())),town=new T.Group(),box=new T.Mesh(),deep=new T.Mesh(),car=new T.Group(),wheel=new T.Mesh()
  town.position.x=100;town.add(box);box.add(deep);deep.position.y=1;freeze(town);scene.add(town)
  scene.add(car);car.add(wheel);wheel.position.z=2;scene.updateMatrixWorld()
  assert.deepEqual(at(deep),[100,1,0]);assert.deepEqual(at(wheel),[0,0,2])
  car.position.x=5;scene.updateMatrixWorld();assert.deepEqual(at(wheel),[5,0,2])
  lift(box,3);scene.updateMatrixWorld();assert.deepEqual(at(deep),[100,4,0])
  const late=new T.Mesh();late.position.y=7;box.add(late);scene.updateMatrixWorld();assert.deepEqual(at(late),[100,10,0])
  late.position.y=8;scene.updateMatrixWorld();assert.deepEqual(at(late),[100,11,0])
  // One that sets its own matrix says so (see-through.js).
  box.matrix.setPosition(0,9,0);box.matrixWorldNeedsUpdate=true;touched();scene.updateMatrixWorld();assert.deepEqual(at(deep),[100,10,0])
  // A kept part of a mover (lean.js, an eye) is reached by the mover's own walk.
  wheel.matrixAutoUpdate=false;wheel.matrix.setPosition(0,0,4);wheel.matrixWorldNeedsUpdate=true;scene.updateMatrixWorld();assert.deepEqual(at(wheel),[5,0,4])
  scene.remove(car);scene.updateMatrixWorld();assert.equal(car.parent,null)
})
test('what stands still has no matrix made again, and moves the moment one of its ten numbers changes',()=>{
  const scene=listed(hold(new T.Scene())),ride=new T.Group(),seat=new T.Mesh(),bell=new T.Mesh()
  seat.position.x=1;bell.position.y=1;scene.add(ride);ride.add(seat);seat.add(bell);scene.updateMatrixWorld();scene.updateMatrixWorld()
  let made=0;const compose=T.Matrix4.prototype.compose
  T.Matrix4.prototype.compose=function(...a){made++;return compose.apply(this,a)}
  try{
    scene.updateMatrixWorld();assert.equal(made,0)
    seat.position.x=2;scene.updateMatrixWorld();assert.equal(made,1);assert.deepEqual(at(bell),[2,1,0])
    ride.rotation.y=Math.PI/2;scene.updateMatrixWorld();assert.equal(made,2);assert.deepEqual(at(bell),[0,1,-2])
    ride.rotation.y=0;seat.scale.y=3;scene.updateMatrixWorld();assert.deepEqual(at(bell),[2,3,0])
  }finally{T.Matrix4.prototype.compose=compose}
})
test('a thing moved for a moment and put back, or given a new parent, stands where three.js has it',()=>{
  const scene=listed(hold(new T.Scene())),a=new T.Group(),b=new T.Group(),hat=new T.Mesh()
  b.position.x=10;scene.add(a);scene.add(b);a.add(hat);hat.position.y=2;scene.updateMatrixWorld();scene.updateMatrixWorld()
  // A pose tried out: its matrix is made for the other place, then its numbers go back.
  hat.position.y=5;hat.updateWorldMatrix(true,false);hat.position.y=2;scene.updateMatrixWorld();assert.deepEqual(at(hat),[0,2,0])
  b.add(hat);scene.updateMatrixWorld();assert.deepEqual(at(hat),[10,2,0])
  // Parts put away while their owner moves (unseen.js) follow once it is marked.
  const parts=b.children;b.children=[];b.position.x=20;scene.updateMatrixWorld()
  b.children=parts;b.matrixWorldNeedsUpdate=true;scene.updateMatrixWorld();assert.deepEqual(at(hat),[20,2,0])
})
test('the empty holders of a built tile leave the walk, keep their place and come back with the first thing put in',()=>{
  const scene=listed(hold(new T.Scene())),tile=new T.Group(),empty=new T.Group(),named=new T.Group(),noted=new T.Group(),full=new T.Group(),mesh=new T.Mesh()
  empty.position.x=4;named.name='Purskkaev';noted.userData.thing={};full.add(new T.Mesh())
  tile.add(empty,named,noted,mesh,full);freeze(tile);scene.add(tile)
  assert.equal(clearOut(tile),1);assert.deepEqual(tile.children,[named,noted,mesh,full])
  assert.equal(empty.parent,tile);assert.equal(empty.getWorldPosition(new T.Vector3()).x,4)
  scene.updateMatrixWorld()
  const late=new T.Mesh();empty.add(late);scene.updateMatrixWorld()
  assert.ok(tile.children.includes(empty));assert.deepEqual(at(late),[4,0,0])
  empty.add(new T.Mesh());assert.equal(tile.children.filter(o=>o===empty).length,1)
  // One that goes to another holder is not brought back to the first.
  const other=new T.Group(),moved=new T.Group();tile.add(moved);freeze(tile);clearOut(tile);other.add(moved);moved.add(new T.Mesh())
  assert.deepEqual(other.children,[moved]);assert.ok(!tile.children.includes(moved))
})
test('a skirt or a coat, whose matrix comes from the legs, follows them in every picture',()=>{
  const scene=listed(hold(new T.Scene())),body=new T.Group(),leg=new T.Group(),skirt=new T.Group(),hem=new T.Mesh()
  skirt.updateMatrix=function(){this.matrix.makeTranslation(leg.position.x*2,0,0);this.matrixWorldNeedsUpdate=true}
  scene.add(body);body.add(leg,skirt);skirt.add(hem);scene.updateMatrixWorld()
  for(const x of [1,2,3]){leg.position.x=x;scene.updateMatrixWorld();assert.deepEqual(at(hem),[2*x,0,0])}
})
test('B1674: what is off the map is walked every few pictures only, and stands right within them once it is back',()=>{
  const scene=listed(hold(new T.Scene())),car=new T.Group(),wheel=new T.Mesh(),other=new T.Group()
  wheel.position.z=2;car.add(wheel);scene.add(car);scene.add(other);scene.updateMatrixWorld()
  for(let start=0;start<RESTS;start++){
    car.position.set(5e5,-60,0);for(let i=0;i<RESTS+start;i++)scene.updateMatrixWorld()
    assert.deepEqual(at(wheel),[5e5,-60,2])
    car.position.set(7+start,0,0);let n=0
    do{scene.updateMatrixWorld();n++;assert.ok(n<=RESTS)}while(at(wheel)[0]!==7+start)
    // Back on the map it follows in every picture again.
    for(let i=0;i<5;i++){car.position.x+=1;scene.updateMatrixWorld();assert.deepEqual(at(wheel),[car.position.x,0,2])}
  }
})
test('B1982: what is put in, taken over or marked follows without a walk of the whole scene; what says nothing is found within some pictures',()=>{
  const scene=listed(hold(new T.Scene())),town=freeze(new T.Group());scene.add(town);scene.updateMatrixWorld()
  const {full}=walks,all=[];let n=3;const rnd=()=>(n=n*16807%2147483647)/2147483647
  for(let i=0;i<300;i++){
    const g=new T.Group(),still=new T.Mesh(),car=new T.Group(),wheel=new T.Mesh();g.position.x=rnd()*100;still.position.y=1;g.add(still,moving(car));car.add(wheel);wheel.position.z=2;freeze(g);town.add(g);all.push({g,still,car,wheel})
    for(const q of all)if(rnd()<.1)q.car.position.x+=rnd()
    if(i%5===0)lift(all[i>>1].g,rnd()*9)
    if(i%9===0){const q=all[i>>2];q.g.matrix.setPosition(7,7,7);q.g.matrixWorldNeedsUpdate=true;touched(q.g)}
    if(i%11===0)town.remove(all[i>>1].g);if(i%22===0)town.add(all[i>>1].g)
    scene.updateMatrixWorld()
    for(const q of all)if(q.g.parent){const w=new T.Matrix4().multiplyMatrices(q.g.matrix,q.car.matrix).multiply(q.wheel.matrix);assert.deepEqual(at(q.wheel),w.elements.slice(12,15).map(v=>+v.toFixed(6)));assert.equal(at(q.still)[1],+(q.g.matrix.elements[13]+1).toFixed(6))}
  }
  assert.equal(walks.full,full)
  // No word: a kept matrix set by hand, and a mover pushed in past add().
  const {g,still}=all.at(-1),lone=new T.Mesh();lone.parent=town;town.children.push(lone);g.matrix.setPosition(1,2,3);g.matrixWorldNeedsUpdate=true
  for(let i=0;i<40;i++)scene.updateMatrixWorld()
  assert.deepEqual(at(still),[1,3,3]);lone.position.x=4;scene.updateMatrixWorld();assert.deepEqual(at(lone),[4,0,0])
})
