import test from 'node:test'
import assert from 'node:assert/strict'
import {scaled,fromCentre,panStep,wheelShift,edgeOf,northBadge} from '../public/map-rules.js'
import {projection} from '../public/minimap.js'

test('zoom clamps to Estonia and street level, and factor 0 resets it',()=>{
  assert.equal(scaled(4,0),4)
  assert.equal(scaled(4,1.5),6)
  assert.equal(scaled(10,1.5),11)
  assert.equal(scaled(.001,.5),.0007)
})
test('screen to world: pointer offsets, drag and wheel keep the place under the pointer',()=>{
  assert.equal(fromCentre(240,480),0)
  assert.equal(fromCentre(480,480),240)
  assert.equal(panStep(4),.25)
  // A world point under the pointer stays put when zooming from 2 to 4.
  const u=fromCentre(360,480),x0=100,before=x0+u/2
  assert.equal(x0+wheelShift(u,2,4)+u/4,before)
})
test('a mark out of sight stands on the edge towards it, one in sight where it is',()=>{
  assert.deepEqual(edgeOf(100,50,400,200,20),{u:100,v:50,out:false,turn:Math.atan2(-50,-100)})
  const q=edgeOf(2200,100,400,200,20);assert.ok(q.out);assert.equal(q.u,380);assert.equal(q.v,100)
})
test('minimap rotation: north badge on the rim, pulled in at the bottom, and the projection turns with it',()=>{
  assert.deepEqual(northBadge(0),{left:50,top:2})
  const b=northBadge(Math.PI)
  assert.ok(Math.abs(b.left-50)<1e-9&&Math.abs(b.top-82)<1e-9)
  const {X,Y}=projection(0,0,1,200,200,Math.PI/2)
  assert.ok(Math.abs(X(10,0)-100)<1e-9&&Math.abs(Y(10,0)-110)<1e-9)
})
