import test from 'node:test'
import assert from 'node:assert/strict'
import {loco,world,front,tops,blocks,standAt,stub} from '../public/loco.js'
import {solid,inside} from '../public/shapes.js'
import {project} from '../public/projection.js'

test('B1451: the L-2317 stands on its mapped stub by Toompuiestee 35, smokebox towards the office',()=>{
  const [x,z]=project([24.7354384,59.4391527]);assert.ok(Math.hypot(x-loco.x,z-loco.z)<3.5)
  assert.ok(Math.hypot(loco.x,loco.z)>80&&Math.hypot(loco.x,loco.z)<120)
  const [sx,sz]=world(10,0),[tx,tz]=world(-8,0)
  assert.ok(Math.hypot(sx,sz)<Math.hypot(tx,tz))
  assert.ok(loco.len>20&&loco.len<26)
  // Its mapped stub is drawn on the plinth only, the main line beside it stays.
  assert.ok(stub([[74.73,-83.71],[64.53,-76.8],[54.67,-70.01]]));assert.equal(stub([[43.14,-66.65],[-128.65,46.19]]),false)
  // The plaque side faces Toompuiestee (southeast), where the map sends visitors.
  assert.ok(front.x>loco.x&&front.z>loco.z)
})

test('B1451: every part is solid and can be climbed by the cab steps',()=>{
  const at=(u,v)=>{const [x,z]=world(u,v);return blocks.filter(([u0,u1,v0,v1])=>inside(solid(...world((u0+u1)/2,(v0+v1)/2),u1-u0,v1-v0,0,loco.a),x,z,0)).length}
  assert.ok(at(-5,0)&&at(2,0)&&at(8,0)&&at(0,-1.5));assert.equal(at(0,-2.5),0)
  assert.equal(standAt(-5,0),tops.tender);assert.equal(standAt(2,0),tops.cab);assert.equal(standAt(8,0),tops.boiler)
  // Plinth, three steps, running board: each rise is a jump (<= .62) or a step (<= .32).
  for(const v of [-1.7,1.7]){
    const path=[1.5,2.3,2.9,3.5,4.1].map(u=>standAt(u,v))
    assert.deepEqual(path,[tops.plinth,1,1.55,2.1,tops.board])
    for(let i=1;i<path.length;i++)assert.ok(path[i]-path[i-1]<=.62)
  }
  assert.ok(tops.board-2.1<=.32)
})
