// B1288: secondary motion of the upper body (sway-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {sway,run,most} from '../public/sway-rules.js'

// Runs a figure through [seconds, speed m/s, turning rad/s] steps at 60 frames a second; the lean and roll each frame.
function go(plan,onFoot=true){
  const s={},dt=1/60,out=[];let x=0,z=0,a=0
  sway(s,x,z,a,dt,onFoot)
  for(const [secs,speed,spin] of plan)for(let i=0;i<Math.round(secs*60);i++){a+=spin*dt;x-=Math.sin(a)*speed*dt;z-=Math.cos(a)*speed*dt;sway(s,x,z,a,dt,onFoot,speed>0);out.push({lean:s.lean,roll:s.roll})}
  return out
}

test('running, the upper body leans forward with the speed, after a short lag', () => {
  const r=go([[2,8,0]])
  assert.ok(r[3].lean<.02,'not at once: '+r[3].lean)
  assert.ok(Math.abs(r.at(-1).lean-run*8)<.01,'steady: '+r.at(-1).lean)
  assert.ok(Math.min(...r.map(e=>e.lean))>-.01,'never thrown back as it sets off')
  const walk=go([[2,4.7,0]]);assert.ok(walk.at(-1).lean<r.at(-1).lean&&walk.at(-1).lean>.03)
})

test('stopping short, it keeps going forward for a moment and settles upright within a second', () => {
  const r=go([[2,8,0],[1.5,0,0]]),after=r.slice(120)
  const peak=Math.max(...after.map(e=>e.lean))
  assert.ok(peak>run*8+.05&&peak<=most.lean,'peak '+peak)
  assert.ok(after.findIndex(e=>e.lean===peak)<15,'within a quarter second')
  assert.ok(Math.abs(after[60].lean)<.02,'a second later '+after[60].lean)
  assert.ok(Math.min(...after.map(e=>e.lean))>-.05,'a small swing back at most')
})

test('in a turn it leans to the inside, and straightens after', () => {
  const left=go([[1,8,0],[2,8,1.5],[1,8,0]]),right=go([[1,8,0],[2,8,-1.5],[1,8,0]])
  assert.ok(left[170].roll>.1,'left '+left[170].roll);assert.ok(right[170].roll<-.1,'right '+right[170].roll)
  assert.ok(Math.abs(left.at(-1).roll)<.02)
  assert.ok(Math.max(...left.map(e=>Math.abs(e.roll)))<=most.roll)
  assert.ok(Math.abs(go([[2,0,1.5]]).at(-1).roll)<.01,'turning on the spot is no lean')
})

test('no sway in a vehicle, and a warp is no run', () => {
  assert.ok(go([[2,8,1]],false).every(e=>e.lean===0&&e.roll===0))
  const s={},dt=1/60;sway(s,0,0,0,dt,true);sway(s,0,-200,0,dt,true);for(let i=0;i<30;i++)sway(s,0,-200,0,dt,true)
  assert.ok(Math.abs(s.lean)<1e-6&&Math.abs(s.roll)<1e-6)
  const t={};assert.equal(sway(t,0,0,0,0,true),t);assert.equal(t.x,undefined)
})
