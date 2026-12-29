// B1587: the game controller's rules.
import test from 'node:test'
import assert from 'node:assert/strict'
import {read,late,between} from '../public/pad-buttons.js'
import {B,keyOf,stick,turn,drive,dead} from '../public/gamepad-rules.js'

test('buttons hold the keyboard keys, circle goes back',()=>{
  assert.equal(keyOf(B.cross),'Space')
  assert.equal(keyOf(B.square),'KeyE')
  assert.equal(keyOf(B.triangle),'KeyF') // B1982: □ and △ did the same; △ grabs now (B1159, grab.js)
  assert.equal(keyOf(B.circle),'KeyX')
  assert.equal(keyOf(B.circle,{modal:true}),null) // B1614: gamepad.js goes back in a menu itself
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
  assert.deepEqual(drive(.2,.9,-.6),{forward:-.9,side:-.6}) // B1700: the brake wins
  assert.deepEqual(drive(1,.5,0),{forward:-.5,side:0})
})

test('B1591: prompts show the pad marks only while a pad is connected',async()=>{
  const {pad,glyph}=await import('../public/rumble.js')
  pad.on=false
  assert.equal(glyph('E'),'E')
  pad.on=true;pad.xbox=false
  assert.equal(glyph('E'),'□');assert.equal(glyph('Space'),'✕');assert.equal(glyph('T'),'T');assert.equal(glyph('F'),'△')
  pad.xbox=true
  assert.equal(glyph('E'),'X');assert.equal(glyph('Space'),'A')
  pad.on=false
})

test('B1175 the dead zone the player chose: a bigger one ignores more, the default is 0.15', () => {
  assert.deepEqual(stick(.2,0).side>0,true);assert.equal(stick(.2,0,.3).side,0,'inside a 30% zone')
  assert.ok(stick(1,0,.3).side>.99,'full tilt is still full')
  assert.deepEqual(turn(.25,0,1/60,.3),[0,0]);assert.ok(turn(.25,0,1/60)[0]>0)
  assert.equal(drive(0,0,.2,.3).side,0);assert.equal(drive(0,0,.2).side,.2)
})

test('B1614: in a menu the d-pad, cross and square are gamepad.js\'s own (gamepad-menu.test); outside it they keep their game keys',()=>{
  assert.equal(keyOf(B.up,{modal:true}),null)
  assert.equal(keyOf(B.down,{modal:true}),null)
  assert.equal(keyOf(B.cross,{modal:true}),null)
  assert.equal(keyOf(B.square,{modal:true}),null)
  assert.equal(keyOf(B.up),'Digit0')
  assert.equal(keyOf(B.cross),'Space')
})
test('B2088: a press that begins and ends between two pictures is still a press, once',()=>{
  const pad=on=>({buttons:Array.from({length:17},(_,i)=>({pressed:i===B.square&&on}))}),down=[],was=[]
  const picture=on=>{read(pad(on),down);late(down,was);for(let i=0;i<down.length;i++)was[i]=down[i];return down[B.square]}
  assert.equal(picture(false),false);between(pad(true));between(pad(false))
  assert.equal(picture(false),true,'seen late');assert.equal(picture(false),false,'and let go')
  between(pad(true));assert.equal(picture(true),true);assert.equal(picture(true),true);between(pad(true));assert.equal(picture(false),false,'one held is no second press')
})
