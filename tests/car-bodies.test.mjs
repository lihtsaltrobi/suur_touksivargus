// B1484: walkers bump into vehicles at any ground height and are pushed out of one they end up inside.
import test from 'node:test'
import assert from 'node:assert/strict'
import {body,level,bumps,pushOut,top,support,pose,carried,fare,ride} from '../public/car-bodies.js'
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
// B1527: the top of a body holds one up, and he rides along on it.
test('one standing on a roof or a bonnet is on it, not in it',()=>{
  const b=body(0,2,0,'Car',0)
  assert.equal(top(b,0,.2),b.h,'the roof over the seats')
  assert.ok(Math.abs(top(b,0,-2)-(2+.96))<1e-9,'the bonnet at the front, lower')
  assert.ok(top(b,0,-.6)>2.96&&top(b,0,-.6)<b.h,'the windscreen between them')
  assert.equal(top(b,0,9),top(b,0,2.25),'beyond the end, the height at the end')
  // Standing on the roof or the bonnet: not pushed out, not stopped by the body under him.
  assert.equal(pushOut(.3,.2,b.h,[b]),null)
  assert.equal(pushOut(.3,-2,2.96,[b]),null)
  assert.ok(!bumps(b,.3,.2,.5,.2,b.h),'walking about on the roof')
  assert.ok(!bumps(b,.3,-1.9,.3,-1.7,2.96),'along the bonnet')
  assert.ok(bumps(b,.3,-1.9,.3,-.4,2.96),'but not through the windscreen into the cabin')
  // Inside it below the top he is still put out, as before.
  assert.ok(pushOut(.3,.2,2.1,[b]))
  // A bus piece and a scooter: a flat top, and nothing to stand on.
  const bus=body(0,0,0,'Van',0,3)
  assert.equal(top(bus,0,-2.4),3)
  assert.equal(body(0,0,0,'Bolt',0).stand,undefined)
})
test('the top under the feet holds him up, a step above does not',()=>{
  const b=body(0,0,0,'Car',0),bus=body(3,0,0,'Van',0,3)
  assert.equal(support([b,bus],0,.2,1.5).y,b.h,'on the roof')
  assert.equal(support([b,bus],0,.2,1.5).b,b)
  assert.equal(support([b],0,.2,.1),null,'standing on the street beside it, the roof is far above')
  assert.equal(support([b],0,-2,.66).y,.96,'the bonnet is a step up from a low wall')
  // Walking off the edge: beyond his own width from the side nothing holds him, so he falls to the street.
  assert.ok(support([b],1.95/2+.29,.2,b.h))
  assert.equal(support([b],1.95/2+.31,.2,b.h),null)
  assert.equal(support([body(0,0,0,'Bolt',0)],0,0,1.3),null,'no standing on a scooter')
})
test('a rider goes along with the body under him and turns with it',()=>{
  const was=pose(body(0,0,0,'Car',0)),now=body(.2,.1,0,'Car',.05)
  const q=carried(was,now,.5,1.45,.3)
  assert.ok(Math.abs(q.y-1.55)<1e-9,'up the slope with it')
  assert.ok(Math.abs(q.turn-.05)<1e-9)
  // His spot on the body stays the same spot.
  const local=(b,x,z)=>[(x-b.x)*b.c-(z-b.z)*b.s,(z-b.z)*b.c+(x-b.x)*b.s]
  const [u0,v0]=local(was,.5,.3),[u1,v1]=local(now,q.x,q.z)
  assert.ok(Math.abs(u0-u1)<1e-9&&Math.abs(v0-v1)<1e-9)
  // Half a turn round: no jump of 2π.
  assert.ok(Math.abs(carried(pose(body(0,0,0,'Car',3.1)),body(0,0,0,'Car',-3.1),0,0,0).turn-(2*Math.PI-6.2))<1e-9)
  // 10 m/s carries him; faster than ride.slip for longer than ride.hold leaves him behind (one fast frame does not);
  // a body put 20 m away loses him.
  assert.deepEqual(fare(was,body(.17,0,0,'Car',0),1/60),{how:'carry',fast:0})
  const fast=body((ride.slip+3)/60,0,0,'Car',0),once=fare(was,fast,1/60)
  assert.equal(once.how,'carry')
  assert.ok(once.fast>0)
  assert.equal(fare(was,fast,1/60,ride.hold).how,'slip')
  assert.equal(fare(was,body(.17,0,0,'Car',0),1/60,ride.hold).fast,0,'slower again: the count starts over')
  assert.equal(fare(was,body(20,0,0,'Car',0),1/60).how,'lost')
  assert.equal(fare(was,body(4,0,0,'Car',0),.3).how,'carry','a slow frame on a slow machine')
})
