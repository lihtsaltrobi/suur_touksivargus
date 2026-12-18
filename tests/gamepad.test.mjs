// B1587: the game controller's rules.
import test from 'node:test'
import assert from 'node:assert/strict'
import {B,keyOf,stick,turn,drive,dead} from '../public/gamepad-rules.js'

test('buttons hold the keyboard keys, circle goes back',()=>{
  assert.equal(keyOf(B.cross),'Space')
  assert.equal(keyOf(B.square),'KeyE')
  assert.equal(keyOf(B.triangle),'KeyE')
  assert.equal(keyOf(B.circle),'KeyX')
  assert.equal(keyOf(B.circle,{modal:true}),'Escape')
  assert.equal(keyOf(B.touchpad),'KeyM')
  assert.equal(keyOf(B.create),'KeyO')
  assert.equal(keyOf(B.r2),null) // the triggers are analog, gamepad.js handles them
})
test('the left stick: a dead zone, up is forward, full tilt sprints',()=>{
  assert.deepEqual(stick(.1,-.1),{forward:0,side:0,amount:0,sprint:false})
  const s=stick(0,-1)
  assert.ok(s.forward>.99&&s.side===0&&s.sprint)
  const half=stick(.5,0)
  assert.ok(half.side>.3&&half.side<.5&&!half.sprint)
})
test('the right stick turns finely near the middle and fast at the rim; triggers drive',()=>{
  assert.deepEqual(turn(dead*.9,0,1/60),[0,0])
  const [slow]=turn(.4,0,1/60),[fast]=turn(1,0,1/60)
  assert.ok(fast>slow*4&&Math.abs(fast-10)<1e-9)
  assert.deepEqual(drive(1,0,0),{forward:1,side:0})
  assert.deepEqual(drive(.2,.9,-.6),{forward:-.7,side:-.6})
})
