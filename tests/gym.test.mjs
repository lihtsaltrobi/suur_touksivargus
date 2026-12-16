import test from 'node:test'
import assert from 'node:assert/strict'
import {spot} from '../public/venues.js'
import {frames,local} from '../public/balta.js'
import {appearance,brawn,kits,BRAWN,FULL} from '../public/appearance.js'
import {manifest} from '../public/plugins/gym/index.js'
import {exercises,start,press,release,step,fill,judgeLift,judgeTap,result,SECONDS} from '../public/plugins/gym/train.js'

test('the gym stands just past the station end of Balti Jaama Turg',()=>{
  const {x,z}=spot(manifest.at),[u,v]=local(frames.turg,x,z)
  // The hall runs to u = 76 towards the station; the marker is a few metres beyond, on the Kopli half.
  assert.ok(u>76&&u<95&&v<0&&v>-36,u+' '+v)
})
test('a lift scores in the green zone, short of it, or dropped when held too long',()=>{
  assert.equal(judgeLift(.5),'short');assert.equal(judgeLift(.8),'good');assert.equal(judgeLift(1),'good');assert.equal(judgeLift(1.01),'drop')
  const s=start(0,100),e=exercises[0]
  press(s,100);assert.equal(release(s,100+.85/e.speed),'good')
  press(s,102);assert.equal(release(s,102.2),'short')
  press(s,103);step(s,103+1.2/e.speed);assert.equal(s.hold,null)
  assert.deepEqual([s.reps,s.misses,s.last],[1,2,'drop'])
  assert.equal(fill(s,104),0)
})
test('the treadmill counts one tap a beat and only near the beat',()=>{
  assert.deepEqual(judgeTap(1.25,.6),{n:2,ok:true});assert.equal(judgeTap(.9,.6).ok,false);assert.equal(judgeTap(.05,.6).ok,false)
  const i=exercises.findIndex(e=>e.kind==='beat'),b=exercises[i].beat,s=start(i,0)
  press(s,b);press(s,b+.05);press(s,2*b-.1);press(s,2.5*b)
  assert.deepEqual([s.reps,s.misses],[2,2])
})
test('a workout ends on the clock and is done with enough reps',()=>{
  const s=start(2,0),e=exercises[2]
  assert.equal(step(s,SECONDS-.01),false)
  for(let r=0;r<e.min;r++){press(s,r*1.2);release(s,r*1.2+.9/e.speed)}
  press(s,SECONDS-.1);assert.equal(step(s,SECONDS),true);assert.equal(s.hold,null)
  assert.equal(press(s,SECONDS+1),'')
  const r=result(s);assert.equal(r.done,true);assert.equal(r.reps,e.min);assert.equal(r.accuracy,100);assert.equal(r.seconds,SECONDS)
  assert.equal(result(start(1,0)).done,false)
})
test('the body fills out gradually and stops at +15 % after 20 workouts',()=>{
  assert.equal(brawn(0),1);assert.equal(brawn(undefined),1);assert.equal(brawn(-5),1)
  assert.equal(brawn(FULL),1+BRAWN);assert.equal(brawn(500),1+BRAWN)
  for(let n=1;n<=FULL;n++){assert.ok(brawn(n)>brawn(n-1));assert.ok(brawn(n)-brawn(n-1)<=brawn(1)-brawn(0)+1e-12)}
})
test('the server keeps a valid workout count and gym clothes and drops anything else',()=>{
  const base={model:0,skin:1,hair:0,gear:1,hairColor:1,fit:[0,0,0,1,0,6],bag:0,jewel:0}
  assert.deepEqual(appearance({...base,gym:12,kit:2}),{...base,gym:12,kit:2})
  assert.deepEqual(appearance({...base,gym:0,kit:0}),base)
  for(const bad of [-1,1.5,'3',1e9,NaN,null,{}])assert.deepEqual(appearance({...base,gym:bad,kit:bad}),base,String(bad))
  assert.equal(appearance({kit:kits.length}).kit,undefined)
  for(let i=1;i<kits.length;i++)assert.equal(appearance({kit:i}).kit,i)
})
