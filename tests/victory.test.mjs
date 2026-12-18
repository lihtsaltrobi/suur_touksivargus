import test from 'node:test'
import assert from 'node:assert/strict'
import {column,parts} from '../public/victory.js'
import {statue} from '../public/dish.js'
import {spots} from '../public/spots.js'
import {project} from '../public/projection.js'

test('B1004: the Victory Column stands at its mapped place, 23.5 m tall, and is on the map',()=>{
  const [x,z]=project([24.7430555,59.4340375]);assert.ok(Math.hypot(x-column.x,z-column.z)<1.5)
  assert.equal(parts.centre+parts.arm,23.5);assert.ok(parts.shaft>parts.centre-parts.arm&&parts.shaft<parts.centre-1)
  // It faces the square, where the plate with the roast stands, and the steps can be climbed.
  assert.ok(Math.sin(column.a)*(statue.x-x)+Math.cos(column.a)*(statue.z-z)>0);assert.ok(parts.step<.3)
  // B1481: the base fits between the wall and the front of the terrace.
  assert.ok(parts.steps[0]/2<=parts.wall.back-.3)
  const place=spots([]).find(s=>s.name===column.name);assert.equal(place.kind,'sight');assert.ok(Math.hypot(place.x-x,place.z-z)>6)
})
