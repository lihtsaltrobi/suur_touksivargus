// B1148 (M079): a car is dented on the side that was hit.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validCrush,crushSide,crushAdd,crushShown} from '../public/crush-rules.js'
import {T,vehicle} from '../public/art.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')

test('B1148 the side that met the wall, from its normal and the heading', () => {
  // Facing -z (yaw 0): a wall ahead faces +z back at the car.
  assert.equal(crushSide(0,1,0),0);assert.equal(crushSide(0,-1,0),1);assert.equal(crushSide(-1,0,0),3);assert.equal(crushSide(1,0,0),2)
  // Facing -x (yaw pi/2): its right is -z.
  assert.equal(crushSide(1,0,Math.PI/2),0);assert.equal(crushSide(0,1,Math.PI/2),3)
  // Scraping along a wall on the right at 30 degrees: the right side, not the nose.
  const a=Math.PI/6;assert.equal(crushSide(-Math.cos(a),Math.sin(a),0),3)
})

test('B1148 a crash adds its wear to its side; a repaired car starts clean; nothing goes past 3', () => {
  let c=crushAdd(undefined,0,.4,2);assert.deepEqual(c,[0,0,.4,0])
  c=crushAdd(c,.6,1.2,0);assert.deepEqual(c,[1.2,0,.4,0])
  assert.deepEqual(crushAdd(c,.2,.3,1),[0,.3,0,0],'repaired below half a dent')
  assert.equal(crushAdd([2.5,0,0,0],2.5,1,0)[0],3);assert.deepEqual(crushAdd([0,0,0,0],1,0,9),[0,0,0,0])
  assert.ok(validCrush([0,1,2,3])&&!validCrush([0,1,2])&&!validCrush([0,0,0,4])&&!validCrush('0,0,0,0')&&!validCrush([0,0,NaN,0]))
})

test('B1148 shown dents: per side, what no side carries at the front, none when repaired', () => {
  assert.equal(crushShown([0,0,2,0],.4),null)
  assert.deepEqual(crushShown(undefined,2.2),[2,0,0,0],'as it always was');assert.deepEqual(crushShown([0,1,0,2],3),[0,1,0,2])
  assert.deepEqual(crushShown([0,0,0,1],2.1),[1,0,0,1],'a shot adds wear that no side carries')
  assert.deepEqual(crushShown([0,0,0,0],.6),[1,0,0,0])
})

test('B1148 the body shows the dents on the sides that carry them', () => {
  const turned=o=>{const r=[];o.traverse(m=>{if(m.isGroup&&m.parent!==null&&m!==o&&m.children.length&&Math.abs(m.rotation.y)>.5)r.push(+m.rotation.y.toFixed(2))});return r.sort()}
  assert.deepEqual(turned(vehicle(new T.Group(),'Car',0,2,0,undefined,[0,1,2,0])),[+(Math.PI/2).toFixed(2),+Math.PI.toFixed(2)])
  assert.deepEqual(turned(vehicle(new T.Group(),'Car',0,2)),[],'without crush only the front, as before')
})

test('B1148 the dents travel with the car: snapshot, server, parked car', () => {
  const r=read('public/rides.js');assert.ok(r.includes('p.crush=crushAdd(p.crush,previous,p.wear-previous,fresh?crushSide(lastHit.nx,lastHit.nz,p.a):0)'))
  assert.ok(r.includes('...p.crush&&{crush:p.crush}')&&r.includes('wear:v.wear||0,crush:v.crush,'))
  assert.ok(read('server/msg/position.mjs').includes('crush:ride&&wheelSpots[ride]&&validCrush(m.pos.crush)'))
  assert.ok(read('server/state.mjs').includes('(o.crush===undefined||validCrush(o.crush))'))
  assert.ok(read('public/sync.js').includes('vehicle(o.bike||o,q.ride,q.color,q.wear,q.tyres,undefined,q.crush)'))
})
