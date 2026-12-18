// B1337: one clock for the walk of a figure and its footsteps (footfall-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,lands,rate} from '../public/footfall-rules.js'
import {stride} from '../public/sound.js'

// How person-art.js bends a leg: the knee straightens (the heel comes down) where stride = π/2.
const shin=stride=>-.67*Math.max(0,Math.cos(stride))

test('a foot lands where the walking pose straightens a knee at the end of its swing', () => {
  for(const i of [0,1]){
    const at=Math.PI/2-i*Math.PI+2*Math.PI,phase=at
    assert.ok(Math.abs(shin(phase-.2+i*Math.PI))>.1,'bent just before')
    assert.ok(shin(phase+.2+i*Math.PI)===0,'straight just after')
    assert.ok(lands(phase-.01,phase+.01))
  }
  assert.ok(!lands(.1,1.5));assert.ok(lands(1.5,1.6));assert.ok(lands(4.7,4.72));assert.ok(!lands(1.6,4.7))
})

test('the legs go by the ground covered: one step for every stride, at any speed', () => {
  for(const speed of [1.5,4.7,8]){
    const s={clock:0},dt=1/60;let n=0
    for(let i=0;i<600;i++)n+=advance(s,speed*dt,dt,true)
    const metres=speed*10,want=metres/stride(speed)
    assert.ok(Math.abs(n-want)<=1,speed+' m/s: '+n+' steps, '+want.toFixed(1)+' strides')
  }
  // Walking at 4.7 m/s the legs keep about the pace they had on the plain clock (phase = time * 11).
  const s={clock:0};for(let i=0;i<60;i++)advance(s,4.7/60,1/60,true)
  assert.ok(Math.abs(s.clock*rate-11)<1,'phase after 1 s: '+s.clock*rate)
  const run={clock:0};for(let i=0;i<60;i++)advance(run,8/60,1/60,true)
  assert.ok(run.clock>s.clock*1.2,'sprinting legs move faster')
})

test('standing, stuck, warped or in the air the clock runs with time and no foot lands', () => {
  for(const [moved,walking] of [[.05,false],[0,true],[30,true]]){
    const s={clock:5};let n=0
    for(let i=0;i<120;i++)n+=advance(s,moved,1/60,walking)
    assert.equal(n,0);assert.ok(Math.abs(s.clock-7)<1e-9)
  }
  const s={clock:1};assert.equal(advance(s,.1,0,true),false);assert.equal(s.clock,1)
})
