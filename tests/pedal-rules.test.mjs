// B1137 (M058): the keys press the pedals progressively; B1175 the stick's dead zone is a setting.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {press,rate} from '../public/pedal-rules.js'
import {range,percent} from '../public/camera-settings-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const hold=(from,want,s,dt=1/60)=>{let v=from;for(let t=0;t<s-1e-9;t+=dt)v=press(v,want,dt);return v}

test('B1137 the throttle opens over about a third of a second, the brake faster, letting go quickly', () => {
  assert.ok(hold(0,1,.1)>.25&&hold(0,1,.1)<.4,'a tenth of a second in')
  assert.equal(hold(0,1,.4),1)
  assert.ok(hold(0,-1,.1)<-.4,'the brake is quicker')
  assert.equal(hold(1,0,.12),0,'let go')
  assert.ok(rate.release>rate.brake&&rate.brake>rate.gas)
})

test('B1137 from throttle to brake: off the gas first, then onto the brake', () => {
  const v=hold(1,-1,.05);assert.ok(v>0&&v<1,'still easing off the gas: '+v)
  const w=hold(1,-1,.25);assert.ok(w<0,'then braking')
})

test('B1137 the gamepad triggers pass straight through, and the same frame time gives the same pedal at any rate', () => {
  assert.equal(press(0,.7,1/60,true),.7)
  assert.ok(Math.abs(hold(0,1,.2,1/60)-hold(0,1,.2,1/20))<.02)
  assert.ok(read('movement.js').includes('const pedal=G.pedal=p.ride?press(G.pedal||0,forward,dt,stick&&!!pad.forward):0')) // B1639: the stick's own push; the touch buttons press progressively
})

test('B1175 the dead zone setting: 5 to 40 per cent, 15 unless chosen, passed to all three stick rules', () => {
  assert.deepEqual(range.deadZone,[5,40,15]);assert.equal(percent('deadZone',null),15);assert.equal(percent('deadZone',90),40)
  const pad=read('gamepad.js')
  assert.ok(pad.includes('drive(value(B.r2),value(B.l2),lx||0,zone)')&&pad.includes('stick(lx||0,ly||0,zone)')&&pad.includes('turn(rx||0,ry||0,1,zone)'))
  assert.ok(read('camera-settings.js').includes("slider('deadZone','Puldi surnud tsoon')"))
})
