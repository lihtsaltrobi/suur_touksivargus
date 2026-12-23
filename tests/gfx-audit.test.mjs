// Audit of the graphics rows B1202-B1319: small checks for conditions that held but that no other test kept.
import test from 'node:test'
import assert from 'node:assert/strict'
import {kinds,step} from '../public/puffs-rules.js'
import {SPECS,range,span} from '../public/lod-rules.js'

// A puff thrown up from the ground at 3 m/s forward, in a wind of `wind` m/s across, until it ends or `seconds` pass.
const fly=(kind,{fps=60,wind=0,seconds=Infinity,y=1}={})=>{
  const q={kind,x:0,y,z:0,vx:0,vy:kinds[kind].up,vz:3,wx:kinds[kind].wind?wind:0,wz:0,floor:0,age:0,life:kinds[kind].life}
  let landed=null
  while(q.age<Math.min(seconds,q.life)-1e-6){step(q,1/fps);assert.ok(q.y>=0,'under the ground');if(landed===null&&q.y===0)landed=q.age}
  return {...q,landed}
}
test('B1299: thrown-up mud, slush and water are on their way down again while light dust still hangs and goes with the wind',()=>{
  const height=(kind,seconds)=>fly(kind,{seconds,y:.2}).y
  for(const heavy of ['mud','spray','slush']){
    assert.ok(height(heavy,.6)<height(heavy,.3),heavy+' sinks')
    assert.ok(height(heavy,.6)<height('dust',.6),heavy+' is lower than dust')
  }
  assert.ok(height('dust',.6)>=height('dust',.3))
  assert.ok(fly('dust',{wind:4}).x>2)
  assert.equal(fly('mud',{wind:4}).x,0)
})
test('B1299: a puff ends at about the same place at 30, 60 and 144 pictures a second',()=>{
  for(const kind of Object.keys(kinds)){
    const at=[30,60,144].map(fps=>fly(kind,{fps,wind:3,seconds:.5}))
    for(const k of ['x','y','z'])for(const q of at)assert.ok(Math.abs(q[k]-at[1][k])<.12,`${kind} ${k}`)
  }
})
test('B1270: a walker or a car becomes its plain stand-in only where it is small in the picture, on every tier',()=>{
  for(const kind of ['walker','car'])for(let tier=0;tier<5;tier++){
    const px=span(SPECS[kind].size,range(kind,tier,1080),1080,59)
    assert.ok(px<=80,`${kind} on tier ${tier}: ${px.toFixed(0)} px`)
  }
})
