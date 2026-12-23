// B1527: pulling oneself up onto a car, a low wall or over a fence.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,person} from '../public/art.js'
import {mantle,reachable,path,climbAt,ledge,mantlePose} from '../public/climb-rules.js'
import {body} from '../public/car-bodies.js'

test('only a top between a step and head height is climbed in one pull',()=>{
  assert.ok(!reachable(.3),'a step is walked up')
  assert.ok(!reachable(.45),'a hop')
  for(const rise of [.6,.9,1.45,1.8])assert.ok(reachable(rise),rise+' m')
  assert.ok(!reachable(1.85),'an SUV roof from the street: hand over hand')
  assert.ok(!reachable(3),'a bus roof')
  assert.ok(mantle.time>=.5&&mantle.time<=.8)
})
test('the climb rises to the edge first, then over it, and lands where it should',()=>{
  const from={x:0,y:0,z:0},to={x:0,y:1.45,z:-1}
  assert.deepEqual(climbAt(from,1.45,to,0),from)
  const mid=climbAt(from,1.45,to,.3)
  assert.ok(mid.y>.4&&mid.z>-.05,'up before across')
  const end=climbAt(from,1.45,to,1)
  for(const k of ['x','y','z'])assert.ok(Math.abs(end[k]-to[k])<1e-9)
  // Over a fence 1.2 m high to the street on the far side: up to the top, down at the end.
  const fence=f=>climbAt(from,1.2,{x:0,y:0,z:-1.2},f)
  assert.ok(Math.abs(fence(.65).y-1.2)<.05)
  assert.ok(Math.abs(fence(1).y)<1e-9)
  for(const f of [0,.2,.5,.8,1]){const q=path(f);assert.ok(q.up>=q.on&&q.on>=q.down)}
})
test('a car ahead gives a landing on its roof, bonnet or boot within reach',()=>{
  const car=body(0,0,0,'Car',0) // 1.95 wide along x, front at -z
  // Forward is (-sin a,-cos a): a=π/2 faces -x, a=π faces +z.
  const side=ledge([car],1.3,.2,.09,Math.PI/2)
  assert.ok(side&&side.b===car&&Math.abs(side.y-car.h)<1e-9,'onto the roof from the side')
  assert.ok(Math.abs(side.x)<.75)
  const front=ledge([car],0,-2.6,.09,Math.PI)
  assert.ok(front&&Math.abs(front.y-.99)<1e-9,'onto the bonnet from the front')
  assert.equal(ledge([car],1.3,.2,.09,-Math.PI/2),null,'facing away')
  assert.equal(ledge([car],3,.2,.09,Math.PI/2),null,'too far')
  assert.equal(ledge([body(0,0,0,'Van',0,3)],1.3,0,.09,Math.PI/2),null,'a bus is too high')
  assert.equal(ledge([body(0,0,0,'Van',0)],1.32,.5,.09,Math.PI/2),null,'a van roof is too high from the street')
  assert.ok(ledge([body(0,0,0,'Van',0)],0,-2.8,.09,Math.PI),'but its bonnet is not')
  assert.ok(ledge([car],1.3,.2,.6,Math.PI/2),'also from a kerb or mid-jump')
  assert.equal(ledge([car],1.3,.2,1.2,Math.PI/2),null,'nearly up already: a jump lands there')
})
test('the figure reaches up, pulls, lifts a knee and stands again',()=>{
  const frame=f=>{
    const actor=person(new T.Group())
    actor.userData.animate(.5,false,false,false)
    mantlePose(actor,{mantle:1000},1000+f*mantle.time*1000)
    const {arms,legs,body}=actor.userData.joints
    return {arm:arms[0].rotation.x,knee:legs[0].rotation.x,lean:body.rotation.x}
  }
  const idle=frame(0),reach=frame(.18),pull=frame(.45),knee=frame(.62)
  assert.deepEqual(frame(1),idle)
  assert.ok(reach.arm>2,'hands up to the edge')
  assert.ok(pull.lean<-.3,'the body over the hands')
  assert.ok(knee.knee>1,'a knee up onto it')
  assert.ok(knee.arm<reach.arm)
  const other=person(new T.Group());other.userData.animate(.5,false,false,false)
  const before=other.userData.joints.arms[0].rotation.x
  mantlePose(other,{mantle:1000,ride:'Car'},1300)
  assert.equal(other.userData.joints.arms[0].rotation.x,before,'not in a vehicle')
})
