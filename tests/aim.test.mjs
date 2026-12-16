import test from 'node:test'
import assert from 'node:assert/strict'
import {shotSpread,heatUp,coolDown,recoil,settle,hitsBody} from '../public/aim.js'

test('aimed shots are exact, hip shots stray more on the move and in a burst',()=>{
  assert.equal(shotSpread(true,.05,true),0)
  assert.ok(shotSpread(false,0)<shotSpread(true,0))
  let heat=0
  for(let i=0;i<20;i++)heat=heatUp(heat)
  assert.equal(heat,.05)
  assert.ok(shotSpread(true,heat)<.1)
  assert.ok(coolDown(heat,2)<.001)
})
test('a first standing shot at 20 m strays less than half a metre',()=>{
  assert.ok(Math.tan(shotSpread(false,0))*20<.5)
})
test('recoil settles back without overshooting',()=>{
  assert.ok(recoil(true)<recoil(false))
  let kick=.02,total=0
  for(let i=0;i<120;i++){const [left,back]=settle(kick,1/60);assert.ok(back>=0);kick=left;total+=back}
  assert.ok(kick<1e-6&&Math.abs(total-.02)<1e-6)
})
test('an aimed shot hits the body and misses beside, above and below it',()=>{
  assert.ok(hitsBody(.2,30,1));assert.ok(hitsBody(0,5,1.6))
  for(const [side,height] of [[.9,1],[0,2.2],[0,-.5]])assert.equal(hitsBody(side,20,height),false)
})
