import test from 'node:test'
import assert from 'node:assert/strict'
import {shotSpread,heatUp,coolDown,recoil,settle,hitsBody,tilts,pull,level} from '../public/aim.js'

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
test('B1471: aiming and the binoculars look almost straight up and down, the open view does not',()=>{
  assert.deepEqual(tilts(0),[-.48,.84])
  for(const [up,down] of [tilts(1),tilts(0,true).map(v=>v-level)]){assert.ok(up<-1.5&&up>-Math.PI/2);assert.ok(down>1.5&&down<Math.PI/2)}
  // The limits close in step by step as the aim is let go.
  for(let z=.1;z<=1;z+=.1){assert.ok(tilts(z)[0]<tilts(z-.1)[0]);assert.ok(tilts(z)[1]>tilts(z-.1)[1])}
})
test('the camera keeps its distance within the usual angles and stays near beyond them',()=>{
  for(const pitch of [-1.08,-.5,0,.4,.84])assert.ok(Math.abs(pull(pitch)-1)<1e-9)
  for(let pitch=.84;pitch<1.52;pitch+=.02){const d=2.3*pull(pitch);assert.ok(d*Math.tan(pitch)<3.5&&d>0);assert.ok(pull(pitch+.02)<pull(pitch))}
})
test('a shot straight up hits whoever is overhead, a level one is as strict as before',()=>{
  assert.ok(hitsBody(.1,2,3.5,-8));assert.ok(!hitsBody(.1,2,9,-8));assert.ok(!hitsBody(.9,2,1,-8));assert.ok(!hitsBody(0,20,2.2,.4))
})
test('an aimed shot hits the body and misses beside, above and below it',()=>{
  assert.ok(hitsBody(.2,30,1));assert.ok(hitsBody(0,5,1.6))
  for(const [side,height] of [[.9,1],[0,2.2],[0,-.5]])assert.equal(hitsBody(side,20,height),false)
})
