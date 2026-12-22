// B1837: freeze.js listed(): the walk of the scene that only visits what moves makes the same world matrices as three.js's.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {freeze,hold,listed,lift,touched} from '../public/freeze.js'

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
