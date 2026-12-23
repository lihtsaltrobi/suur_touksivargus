import test from 'node:test'
import assert from 'node:assert/strict'
import {zoom,clampZoom,wheelZoom,pinchZoom,easeZoom,wheelDoes,readZoom} from '../public/camera-zoom-rules.js'

test('B1780: the wheel takes the view out and brings it in, within its limits', () => {
  assert.ok(wheelZoom(1,100)>1)
  assert.ok(wheelZoom(1,-100)<1)
  let k=1
  for(let i=0;i<40;i++)k=wheelZoom(k,100)
  assert.equal(k,zoom.far)
  for(let i=0;i<40;i++)k=wheelZoom(k,-100)
  assert.equal(k,zoom.near)
  assert.equal(wheelZoom(1.3,0),1.3)
  assert.equal(wheelZoom(1,NaN),1)
  // a touchpad's small deltas make a small step, a line-mode wheel a whole notch
  assert.ok(wheelZoom(1,4)<wheelZoom(1,100))
  assert.equal(wheelZoom(1,3,1),zoom.notch)
  assert.equal(clampZoom(Infinity),1)
})

test('B1780: two fingers apart bring the view in, together take it out', () => {
  assert.ok(pinchZoom(1,100,200)<1)
  assert.ok(pinchZoom(1,200,100)>1)
  assert.equal(pinchZoom(1.4,0,100),1.4)
})

test('B1780: the view eases to the chosen distance and stops there', () => {
  let k=1
  for(let i=0;i<120;i++)k=easeZoom(k,2,1/60)
  assert.equal(k,2)
  const one=easeZoom(1,2,1/60)
  assert.ok(one>1&&one<1.3)
})

test('B1780: aiming or Shift keeps the wheel on the weapons', () => {
  assert.equal(wheelDoes({aiming:false,shift:false}),'view')
  assert.equal(wheelDoes({aiming:true,shift:false}),'weapon')
  assert.equal(wheelDoes({aiming:false,shift:true}),'weapon')
})

test('B1780: the saved choice is read back on foot and in a vehicle, odd values fall back', () => {
  assert.deepEqual(readZoom(JSON.stringify({foot:1.5,ride:.7})),{foot:1.5,ride:.7})
  assert.deepEqual(readZoom(null),{foot:1,ride:1})
  assert.deepEqual(readZoom('{bad'),{foot:1,ride:1})
  assert.deepEqual(readZoom(JSON.stringify({foot:9,ride:'x'})),{foot:zoom.far,ride:1})
})
