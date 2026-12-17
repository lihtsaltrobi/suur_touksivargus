import test from 'node:test'
import assert from 'node:assert/strict'
import {spots,fresh,brake,glow,facing,pool,pace,sluggish,far} from '../public/lamp-rules.js'
import {vehicles} from '../public/motion.js'

const run=(s,from,to,seconds,fps=60)=>{let on=false;for(let t=0;t<seconds;t+=1/fps)on=brake(s,from+(to-from)*t/seconds,1/fps);return on}
test('every vehicle one can drive has its lamps at its ends',()=>{
  for(const type of Object.keys(vehicles)){const s=spots[type],end=['Bike','Skate','Solo'].includes(type)?.4:.5;assert.ok(s,type);assert.ok(s.front[2]<-end&&s.rear[2]>end,type)}
})
test('the brake lamp shows real slowing and standing still, not coasting or speeding up',()=>{
  const s=fresh()
  assert.equal(run(s,0,14,4),false)
  assert.equal(run(s,14,14,2),false)
  assert.equal(run(s,14,11,3),false,'lifting off the throttle')
  assert.equal(run(s,11,3,1.2),true,'the brake')
  assert.equal(run(s,3,3,1),false)
  assert.equal(run(s,3,0,.5),true);assert.equal(run(s,0,0,2),true,'waiting at a light')
  assert.equal(run(s,0,6,2),false)
})
test('another player\'s speed arrives in steps and the lamp does not flicker',()=>{
  const s=fresh();for(let i=0;i<120;i++)brake(s,20,1/60)
  let flips=0,was=null,v=20
  for(let i=0;i<90;i++){if(i%6===0)v=Math.max(0,v-.6);const on=brake(s,v,1/60);if(i>20){if(was!==null&&on!==was)flips++;was=on}}
  assert.equal(was,true);assert.equal(flips,0)
})
test('night brings the pool of light, braking brightens the rear, a wreck is dark',()=>{
  const day=glow(0,false),night=glow(1,false)
  assert.equal(day.road,0);assert.ok(day.front>0&&night.front>day.front&&night.road===1)
  for(const n of [0,.5,1])assert.ok(glow(n,true).rear>glow(n,false).rear+.3)
  assert.equal(glow(1,false,2).other,0);assert.ok(glow(1,false,2).front>0)
  assert.deepEqual(Object.values(glow(1,true,3)).every(v=>v===0),true)
})
test('a lamp is seen from its own side and fades out far away; the pool fades at its edges',()=>{
  assert.ok(facing(1,10)===1&&facing(-.5,10)===0&&facing(1,far)===0&&facing(1,far-20)<1)
  for(const [x,y] of [[-1,.5],[1,.5],[0,0],[0,1]])assert.ok(pool(x,y)<.02,x+','+y)
  assert.ok(pool(.1,.35)>.4)
  let m=.016;for(let i=0;i<60;i++)m=pace(m,.2);assert.ok(m>sluggish);m=pace(.016,5);assert.ok(m<sluggish,'one long frame is no slow device')
})
