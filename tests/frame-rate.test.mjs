// B1113 (M031): movement does not depend on the frame rate.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {controls,step} from '../public/motion.js'
import {footClock} from '../public/foot-clock.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// Full throttle for 2 s, then 2 s of a steady turn: the heading at the end.
function heading(ride,fps){
  const dt=1/fps,p={ride,x:0,y:0,z:0,a:0,speed:0};let a=0
  for(let i=0;i<4*fps;i++)a+=controls(p,1,i<2*fps?0:.6,false,dt)
  return {a,speed:p.speed}
}

test('B1113 cars, two-wheelers and boards turn and speed alike at 30, 60 and 240 frames a second', () => {
  for(const ride of ['Car','Sport','Bike','Skate','Bolt','Moto']){
    const slow=heading(ride,30),quick=heading(ride,240),mid=heading(ride,60)
    for(const r of [slow,mid])assert.ok(Math.abs(r.a-quick.a)<.01&&Math.abs(r.speed-quick.speed)<.1,ride+' '+r.a.toFixed(4)+' vs '+quick.a.toFixed(4))
  }
  assert.ok(/if\(dt>step\+1e-9\)\{\s*const n=Math\.ceil\(dt\/step-1e-9\)/.test(read('motion.js')))
})

test('B1113 on foot the same 120 ticks a second come at any frame rate', () => {
  for(const fps of [24,30,60,144,240]){
    const clock=footClock();let n=0
    for(let i=0;i<fps*2;i++)n+=clock.ticks(1/fps)
    assert.ok(Math.abs(n-2/step)<=1,fps+': '+n)
  }
})
