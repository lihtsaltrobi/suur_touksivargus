// B1717: dust off a kerb and a landing, bits and dust off a crash, more water thrown up under braking.
import test from 'node:test'
import assert from 'node:assert/strict'
import {jolt,knocked,wheels} from '../public/puffs-rules.js'
import {count,piece,dust,fling,from,most} from '../public/crash-bits-rules.js'

const run=(height,speed,dt=1/60,n=60)=>{const s={};let top=0;for(let i=0;i<n;i++)top=Math.max(top,jolt(s,height(i*dt*speed,i*dt),speed,dt));return top}
test('a kerb is a jolt, up and down, harder the faster; a slope and its bends are none',()=>{
  const kerb=x=>x>4?.14:0
  assert.ok(run(kerb,14)>.5&&run(x=>-kerb(x),14)>.5);assert.ok(run(kerb,14)>run(kerb,6));assert.equal(run(kerb,2),0,'at a walk')
  for(const dt of [1/120,1/60,1/25])for(const v of [8,20,40])assert.equal(run(x=>x>4?(x-4)*.12:0,v,dt),0,`into a 12 % climb at ${v} m/s`)
  assert.equal(run(x=>Math.sin(x/9)*.5,20),0,'a humped road')
})
test('coming down from a leap is a jolt; a new place is not',()=>{
  const leap=(x,t)=>Math.max(0,1.2-9.5*t*t)
  assert.ok(run(leap,15)>.4);const s={};jolt(s,0,10,1/60);assert.equal(jolt(s,9,10,1/60),0);assert.equal(jolt(s,9,10,1/60),0)
})
test('what is knocked loose follows the weather',()=>{
  assert.equal(knocked(.1),null);assert.equal(knocked(.6)[0],'grit');assert.equal(knocked(.6,{road:false})[0],'dust');assert.equal(knocked(.6,{rain:.5})[0],'spray')
  assert.equal(knocked(.6,{snow:true})[0],'slush');assert.equal(knocked(.6,{snow:true,road:false})[0],'snow');assert.ok(knocked(1)[1]>knocked(.3)[1]&&knocked(1)[1]<=12)
})
test('braking and speeding up tear more water off a wet road, not off a dry one',()=>{
  const n=pull=>wheels({speed:14,rain:.8,pull})[0][1]
  assert.equal(n(1),n(0));assert.ok(n(7)>n(0)*1.6&&n(-7)===n(7));assert.deepEqual(wheels({speed:14,pull:8}),[])
})
test('a hard crash sheds bits of the car and dust, a scrape none',()=>{
  assert.equal(count(from-.1),0);assert.equal(dust(from-.1),null);assert.ok(count(8)>=3&&count(30)===most);assert.ok(count(12,'Bike')<count(12,'Car')/2)
  assert.equal(dust(12,.8),null,'the rain lays the dust');assert.ok(Array.from({length:12},(_,i)=>piece(i,0x123456).color).filter(c=>c===0x123456).length===4)
  let k=0;const rand=()=>(k=(k*7+3)%17)/17
  for(let i=0;i<50;i++){const b=fling({x:0,y:.4,z:0,nx:0,nz:1,ux:0,uz:-1,normal:14,along:0},rand);assert.ok(b.vz>0&&b.vy>0&&Math.hypot(b.vx,b.vz)<9,'off the wall, not into it')}
})
test('a long steep hill driven down fast ends without a jolt',()=>{
  for(const v of [15,30,42])assert.equal(run(x=>x<40?-x*.1:-4,v,1/60,240),0,`${v} m/s`)
})
