import test from 'node:test'
import assert from 'node:assert/strict'
import {solid} from '../public/city.js'
import {frameShoulder,measureRoom,missDistance,traceShot} from '../public/shoulder.js'

const p={x:0,y:0,z:0}
test('the character stands on the left third line at common window shapes',()=>{
  for(const aspect of [.5,1.6,16/9]){
    const halfWidth=Math.tan(59*Math.PI/360)*aspect
    assert.ok(Math.abs(frameShoulder(59,aspect)/halfWidth-1/3)<1e-9)
  }
  assert.equal(frameShoulder(59,3.5),.36)
})
test('a wall on the right holds the camera in, one on the left does not',()=>{
  const right=solid(1,0,.2,10,3),left=solid(-1,0,.2,10,3)
  const room=measureRoom(p,0,1.2,1.63,[right])
  assert.ok(room>.5&&room<.8)
  assert.equal(measureRoom(p,0,1.2,1.63,[left]),1.2)
  assert.equal(measureRoom(p,0,1.2,1.63,[solid(1,0,.2,10,1)]),1.2)
})
test('a shot goes to the point under the crosshair',()=>{
  // Facing north (-z), so right is +x.
  assert.ok(missDistance(1.1,-5,0,-1,1.1)<1e-9)
  assert.ok(Math.abs(missDistance(0,-5,0,-1,1.1)-1.1)<1e-9)
  const open=traceShot(p,0,-1,1.1,20,0,[],true)
  assert.deepEqual([open.x,open.z,open.hit],[1.1,-20,true])
  const wall=traceShot(p,0,-1,1.1,68,0,[solid(0,-8,10,.4,3)],false)
  assert.ok(wall.z<-7.5&&wall.z>-8.1&&Math.abs(wall.x-1.1)<.05)
})
test('cover in front of the character still stops a shot at a visible target',()=>{
  const shot=traceShot(p,0,-1,1.1,20,0,[solid(0,-1.5,.8,.4,3)],true)
  assert.equal(shot.hit,false)
  assert.ok(shot.z>-2)
})
