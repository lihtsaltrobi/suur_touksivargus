import test from 'node:test'
import assert from 'node:assert/strict'
import {column,parts,blocks,cross} from '../public/victory.js'
import {statue} from '../public/dish.js'
import {spots} from '../public/spots.js'
import {project} from '../public/projection.js'

test('B1004, B2078: the Victory Column stands at its mapped place in its measured size, and is on the map',()=>{
  const [x,z]=project([24.7430555,59.4340375]);assert.ok(Math.hypot(x-column.x,z-column.z)<1.5)
  const {base,shaft,cross:X,wall}=parts
  // Over the terrace at 21.27 m: the shaft's top 38.2 and the cross's 44.88 in the 2024 point cloud, 5.65 m from arm to arm.
  assert.ok(Math.abs(21.27+shaft.top-38.2)<.05);assert.ok(Math.abs(21.27+X.centre+X.up-44.88)<.05);assert.ok(Math.abs(X.centre+X.up-column.height)<.05)
  const g=blocks(cross(),1/3,1/4);g.computeBoundingBox();const {min,max}=g.boundingBox
  assert.ok(Math.abs(max.x-min.x-5.65)<.01);assert.ok(Math.abs(max.y-column.height)<.01);assert.ok(Math.abs(min.y-shaft.top)<.01);assert.ok(max.z-min.z<=shaft.d)
  // It faces the square, where the plate with the roast stands; the base fits between the wall and the front of the terrace.
  assert.ok(Math.sin(column.a)*(statue.x-x)+Math.cos(column.a)*(statue.z-z)>0)
  assert.ok(base.d/2<=wall.back-.3);assert.ok(base.w>shaft.w&&base.d>shaft.d)
  const place=spots([]).find(s=>s.name===column.name);assert.equal(place.kind,'sight');assert.ok(Math.hypot(place.x-x,place.z-z)>6)
})
