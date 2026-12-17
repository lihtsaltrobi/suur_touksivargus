import test from 'node:test'
import assert from 'node:assert/strict'
import {ratio,steps,last,fresh,judge,frames,fit,interrupt} from '../public/quality-rules.js'

test('a suspended tab must earn the full calm interval again before raising resolution',()=>{
  for(const pause of [s=>interrupt(s),s=>judge(s,15000,17000)]){
    const s=fresh(1)
    play(s,()=>10,2)
    assert.ok(s.calm)
    pause(s)
    assert.equal(s.calm,0)
    assert.equal(s.times.length,0)
    s.now+=15000
    assert.equal(play(s,()=>10,7),0)
    assert.equal(play(s,()=>10,3),1)
    assert.equal(s.level,0)
  }
})
test('changing to a low density display skips redundant levels at the resolution floor',()=>{
  const s=fresh(last(2))
  assert.ok(s.level>last(1))
  assert.equal(fit(s,1),.62)
  assert.equal(s.level,last(1))
  play(s,()=>10,10,1)
  assert.ok(fit(s,1)>.62)
  for(const saved of [1.5,-1,NaN,Infinity])assert.ok(Number.isFinite(fit(fresh(saved),1)))
})

// A card that needs a fixed time and some more for each pixel, as measured: cost(ratio) in ms.
function play(s,cost,seconds,device=1.5){
  let now=s.now||0,changes=0
  for(const end=now+seconds*1000;now<end;){const ms=Math.max(16.7,cost(ratio(s.level,device)));now+=ms;if(judge(s,ms,now,device))changes++}
  s.now=now;return changes
}
test('a slow laptop gets fewer pixels within seconds and then stays there',()=>{
  const s=fresh(),cost=r=>14+8*r*r
  play(s,cost,8);assert.ok(s.level>=2&&cost(ratio(s.level,1.5))<=23,'level '+s.level)
  assert.ok(play(s,cost,600)<=12,'the picture may not keep changing')
})
test('a quick machine keeps the full sharpness, and gets it back after a slow spell',()=>{
  const s=fresh();assert.equal(play(s,()=>9,120),0);assert.equal(ratio(0,1.5),1.5);assert.equal(ratio(0,3),1.6)
  play(s,()=>45,10);assert.equal(s.level,last(1.5));play(s,()=>9,400);assert.equal(s.level,0)
})
test('hitches and a hidden tab change nothing, and the picture is never coarser than agreed',()=>{
  const s=fresh();let now=0
  for(let i=0;i<frames*20;i++){const ms=i%9===0?180:15;now+=ms;assert.equal(judge(s,ms,now),false)}
  for(let i=0;i<200;i++)assert.equal(judge(s,900,now+=900),false)
  for(const device of [1,1.25,1.5,2,3])for(let n=0;n<steps.length;n++)assert.ok(ratio(n,device)>=.62&&ratio(n,device)<=1.6)
  assert.ok(last(1)>=2)
})
