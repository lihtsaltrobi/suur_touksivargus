import test from 'node:test'
import assert from 'node:assert/strict'
import {rink,world,local,hut,counter,price,open,onIce,cleared,skate,boards,loudness,beat,ice} from '../public/rink-rules.js'
import {season} from '../public/season.js'
import {WALK} from '../public/boost.js'

test('B1474: the rink lies in the Harju lot between Niguliste and Harju tänav, the hut beside its gate',()=>{
  // Niguliste's tower (oldtown-rules.js) is north-west, Harju 9 and 11 across the street to the east.
  assert.ok(rink.z>279.5+40&&rink.x>459.4+40,'south-east of Niguliste')
  for(const [x,z] of [[574,346],[558,379]])assert.ok(!onIce(x,z,3),'clear of the houses across Harju')
  assert.ok(Math.hypot(rink.x,rink.z)>500,'far from the office')
  const [u,v]=local(...Object.values(world(3,-7)));assert.ok(Math.abs(u-3)<1e-9&&Math.abs(v+7)<1e-9)
  assert.ok(!onIce(hut.x,hut.z,1)&&cleared(hut.x,hut.z)&&Math.hypot(counter.x-hut.x,counter.z-hut.z)<2.5)
  assert.ok(local(hut.x,hut.z)[0]<-rink.w/2,'on the gate (west) side')
})
test('B1474: open only in December to February; the hut charges a few euros',()=>{
  assert.ok(open('winter')&&!open('summer')&&!open('autumn')&&!open('spring'))
  assert.equal(season(new Date('2026-12-20T12:00:00Z')),'winter');assert.equal(season(new Date('2027-03-02T12:00:00Z')),'spring')
  assert.ok(price>=2&&price<=6)
})
const run=(push,coast,input={forward:1})=>{
  const k={x:0,z:0,a:0,vx:0,vz:0};let t=0
  for(;t<push;t+=1/60)skate(k,input,0,1/60,()=>1)
  for(;t<push+coast;t+=1/60)skate(k,{},0,1/60,()=>1)
  return Math.hypot(k.x,k.z)
}
test('B1474: a push on skates glides on long after a walker would have stopped',()=>{
  const walked=WALK*2,skated=run(2,4)
  assert.ok(skated>walked*1.5,skated+' vs '+walked)
  // Still moving three seconds after letting go, and slower than a sprint at the top.
  const k={x:0,z:0,a:0,vx:0,vz:-6};skate(k,{},0,3,()=>1);assert.ok(Math.hypot(k.vx,k.vz)>4)
  const top={x:0,z:0,a:0,vx:0,vz:0};for(let i=0;i<1200;i++)skate(top,{forward:1},0,1/60,()=>1);assert.ok(Math.hypot(top.vx,top.vz)<=ice.top+.1)
  // S brakes.
  const b={x:0,z:0,a:0,vx:0,vz:-6};for(let i=0;i<120;i++)skate(b,{forward:-1},0,1/60,()=>1);assert.ok(Math.hypot(b.vx,b.vz)<1)
})
test('B1474: turning is slow at speed, and a hard turn at speed throws the skater down',()=>{
  const slow={x:0,z:0,a:0,vx:0,vz:0},fast={x:0,z:0,a:0,vx:0,vz:-7}
  skate(slow,{},Math.PI/2,.1,()=>1);skate(fast,{},Math.PI/2,.1,()=>1)
  assert.ok(fast.a<slow.a,'slower turn at speed')
  let fell=false
  const k={x:0,z:0,a:0,vx:0,vz:-7}
  for(let i=0;i<120&&!fell;i++)fell=skate(k,{},k.a+1.5,1/60,()=>0).fell
  assert.ok(fell,'hard turn at 7 m/s falls')
  // A gentle curve or a hard turn at walking pace stays up.
  const easy={x:0,z:0,a:0,vx:0,vz:-7},crawl={x:0,z:0,a:0,vx:0,vz:-2}
  for(let i=0;i<120;i++){assert.ok(!skate(easy,{},easy.a+.01,1/60,()=>0).fell);assert.ok(!skate(crawl,{},crawl.a+1.5,1/60,()=>0).fell)}
})
test('B1474: the boards bounce a skater back, the gate lets one out',()=>{
  const q=world(rink.w/2+.5,0),k={...q,a:0,vx:5,vz:0}
  assert.equal(boards(k),'board');assert.ok(onIce(k.x,k.z));const [vu]=local(rink.x+k.vx,rink.z+k.vz);assert.ok(vu<0)
  const g=world(-rink.w/2-.5,0);assert.equal(boards({...g,a:0,vx:-3,vz:0}),'out')
})
test('B1474: the music is made up, loud near the rink and louder in the evening',()=>{
  assert.ok(loudness(10,19*60)>loudness(10,12*60));assert.equal(loudness(200,19*60),0);assert.ok(loudness(10,19*60)>loudness(80,19*60))
  const n=[];for(let i=0;i<16*32;i++)n.push(...beat(i))
  assert.ok(n.some(e=>e.v==='kick')&&n.some(e=>e.v==='pluck')&&n.every(e=>e.g>0&&e.g<1))
  assert.deepEqual(beat(1234),beat(1234))
})
