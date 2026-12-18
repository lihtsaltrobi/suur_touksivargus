// B1484: walkers bump into vehicles at any ground height and are pushed out of one they end up inside.
import test from 'node:test'
import assert from 'node:assert/strict'
import {body,level,bumps,pushOut} from '../public/car-bodies.js'
import {inside} from '../public/shapes.js'
import {hulls} from '../public/thing-rules.js'

test('a body stands from its ground up to its roof, also high above the sea',()=>{
  const b=body(10,3.6,20,'SUV',.4)
  assert.equal(b.base,3.6)
  assert.equal(b.h,3.6+hulls.SUV.high)
  assert.deepEqual([b.w,b.d],hulls.SUV.size)
  // The old fixed 1.5 m let anyone standing above 1.18 m walk through; now a walker on that ground meets it.
  assert.ok(level(b,3.7))
  // On a deck far above, or far below it, the car is not in the way.
  assert.ok(!level(b,8))
  assert.ok(!level(b,-2))
  assert.equal(body(0,0,0,'Spaceship',0),null)
})
test('a step into a car is stopped, a step out of one is not',()=>{
  const b=body(0,5,0,'Car',0) // 1.95 wide along x, 4.5 long along z
  assert.ok(bumps(b,2,0,1.2,0,5.1),'from the side into it')
  assert.ok(!bumps(b,2,0,1.8,0,5.1),'still beside it')
  assert.ok(!bumps(b,.5,0,.7,0,5.1),'already inside and stepping away')
  assert.ok(bumps(b,.7,0,.5,0,5.1),'already inside and going deeper')
  assert.ok(!bumps(body(0,0,0,'Skate',0),.5,0,0,0,.09),'a board is stepped over')
})
test('one inside a car is pushed out through its nearest side',()=>{
  const b=body(0,2,0,'Car',0)
  assert.equal(pushOut(3,0,2.1,[b]),null,'not inside')
  const out=pushOut(.4,1,2.1,[b])
  assert.ok(Math.abs(out.x-(1.95/2+.32+.05))<1e-9,'out through the near long side')
  assert.ok(Math.abs(out.z-1)<1e-9)
  assert.ok(!inside(b,out.x,out.z,.32))
  // Turned a quarter, the long side faces the other way.
  const t=body(0,2,0,'Car',Math.PI/2),o=pushOut(0,.4,2.1,[t])
  assert.ok(!inside(t,o.x,o.z,.32))
  assert.ok(Math.hypot(o.x,o.z)<1.5,'the short way out')
})
test('a neighbour, a wall or a car beside it send him the other way or further',()=>{
  const a=body(0,0,0,'Car',0),b=body(2.4,0,0,'Car',0)
  const out=pushOut(.6,0,.1,[a,b])
  assert.ok(out.x<0,'not into the car parked beside it')
  assert.ok(![a,b].some(q=>inside(q,out.x,out.z,.32)))
  // A wall on the left as well: out over the front or back.
  const front=pushOut(.6,1.5,.1,[a,b],x=>x>-.5)
  assert.ok(front.z>2.25+.32)
  assert.ok(![a,b].some(q=>inside(q,front.x,front.z,.32)))
  // Packed in on every side: the nearest free ring spot.
  const row=[-2.4,0,2.4].flatMap(x=>[-4.8,0,4.8].map(z=>body(x,0,z,'Car',0)))
  const ring=pushOut(0,0,.1,row)
  assert.ok(ring&&!row.some(q=>inside(q,ring.x,ring.z,.32)))
  assert.equal(pushOut(0,0,.1,row,()=>false),null,'nowhere to go')
})
