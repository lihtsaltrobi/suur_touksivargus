import test from 'node:test'
import assert from 'node:assert/strict'
import {closed,glance,gaze,follow,notice,slot,shut} from '../public/eyes-rules.js'

test('everybody blinks shortly and often, each at a time of their own',()=>{
  for(const seed of [0,3.7,41,96.2]){
    let blinks=0,run=0,longest=0,time=0
    for(let t=0;t<slot*60;t+=1/60){const c=closed(t,seed);if(c){if(!run)blinks++;run++;time++}else run=0;longest=Math.max(longest,run/60)}
    assert.ok(blinks>=60&&blinks<=90,seed+': '+blinks)
    assert.ok(longest<=shut+.03,'a blink starts and ends')
    assert.ok(time/60/(slot*60)<.07,'the eyes are open nearly always')
  }
  let same=0;for(let t=0;t<200;t+=1/60)if(closed(t,1)&&closed(t,2))same++
  assert.ok(same<60,'two people do not blink together')
})
test('idle eyes rest ahead and glance to both sides',()=>{
  let ahead=0,left=0,right=0,n=0
  for(let t=0;t<600;t+=.5){const [x,y]=glance(t,5);n++;assert.ok(Math.abs(x)<=1&&Math.abs(y)<=1);if(!x)ahead++;else x<0?left++:right++}
  assert.ok(ahead/n>.4&&ahead/n<.7&&left>50&&right>50,[ahead,left,right].join())
})
test('the eyes find somebody in front, to the correct side, and nobody behind or far away',()=>{
  assert.ok(gaze(1,0,2)[0]>0&&gaze(-1,0,2)[0]<0&&gaze(0,1,2)[1]>0)
  assert.deepEqual(gaze(0,0,3),[0,0])
  for(const [x,y,z] of [[0,0,-2],[0,0,notice+1],[3,0,1],[0,0,0]])assert.equal(gaze(x,y,z),null)
  let v=0;for(let i=0;i<12;i++)v=follow(v,1,1/60);assert.ok(v>.95&&v<=1)
})
