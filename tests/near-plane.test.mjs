// B1748, B1791: the near plane that follows the camera (near-plane-rules.js), and the boards' pictures before their frames.
import test from 'node:test'
import assert from 'node:assert/strict'
import {NEAR,nearFor,corner,stepAt} from '../public/near-plane-rules.js'

const free={inside:false,body:4,blocked:false}
test('open behind the player, close at once by a wall, in a room or at the eyes',()=>{
  const s={since:0}
  assert.equal(nearFor(s,free,10),NEAR.open)
  for(const near of [{blocked:true},{inside:true},{body:.3}])assert.equal(nearFor(s,{...free,...near},11),NEAR.close)
  assert.equal(nearFor(s,free,11+NEAR.wait/2),NEAR.close,'not back and forth while passing a post')
  assert.equal(nearFor(s,free,11+NEAR.wait+.01),NEAR.open)
})
test('nothing outside the clear room is cut, at the widest view on a wide screen',()=>{
  assert.ok(corner(NEAR.open,75,2.4)<=NEAR.room,String(corner(NEAR.open,75,2.4)))
  // The camera itself keeps 16 cm to the walls (view.js); the close plane reaches less far.
  assert.ok(corner(NEAR.close,75,2.4)<.16)
})
test('the depth steps are four times finer in the open',()=>{
  assert.ok(Math.abs(stepAt(200,NEAR.close)/stepAt(200,NEAR.open)-4)<1e-9)
  assert.ok(stepAt(100,NEAR.close)>.011&&stepAt(100,NEAR.open)<.0031)
})
