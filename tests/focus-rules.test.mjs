import test from 'node:test'
import assert from 'node:assert/strict'
import {blurOf,eased,tap,pointOf,TAPS,EASE} from '../public/focus-rules.js'

test('what is in focus is sharp, with a whole person round it; nearer blurs one way, further the other',()=>{
  for(const f of [1.5,3,8,40]){
    assert.equal(blurOf(f,f),0)
    assert.equal(blurOf(f*1.1,f),0);assert.equal(blurOf(f*.92,f),0)
    assert.ok(blurOf(f*4,f)>0);assert.ok(blurOf(f/3,f)<0)
    let last=-1
    for(let z=.2;z<900;z*=1.2){const b=blurOf(z,f);assert.ok(b>=last-1e-9&&b>=-1&&b<=1);last=b}
  }
})
test('a scooter close by in focus blurs the person behind it, and the person in focus the scooter',()=>{
  assert.ok(blurOf(14,3)>.8);assert.ok(blurOf(3,14)<-.8)
})
test('a fence by the lens is fully blurred when the person behind it is sharp',()=>{
  assert.equal(blurOf(.9,5),-1);assert.equal(blurOf(5.3,5),0)
})
test('focused far off the background stays nearly sharp, close by it is blurred',()=>{
  assert.ok(blurOf(1000,60)<.5);assert.ok(blurOf(1000,3)>.9)
})
test('the focus glides: no jump, most of the way in EASE, the same in one step or in many',()=>{
  assert.equal(eased(0),0);assert.ok(Math.abs(eased(EASE)-.632)<.01);assert.ok(eased(9)<1.0001)
  let left=1;for(let i=0;i<30;i++)left*=1-eased(.01)
  assert.ok(Math.abs(1-left-eased(.3))<1e-9)
})
test('the taps fill the disc evenly',()=>{
  const all=Array.from({length:TAPS},(_,i)=>tap(i)),inner=all.filter(([x,y])=>Math.hypot(x,y)<Math.SQRT1_2).length
  assert.equal(inner,TAPS/2);assert.ok(all.every(([x,y])=>Math.hypot(x,y)<1))
  assert.ok(Math.abs(all.reduce((s,[x])=>s+x,0)/TAPS)<.05)
})
test('a click on the page is a point of the picture, counted from below',()=>{
  assert.deepEqual(pointOf(0,0,800,600),[0,1]);assert.deepEqual(pointOf(800,600,800,600),[1,0]);assert.deepEqual(pointOf(400,150,800,600),[.5,.75])
})
