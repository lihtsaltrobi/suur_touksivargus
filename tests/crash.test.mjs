import test from 'node:test'
import assert from 'node:assert/strict'
import {solid} from '../public/city.js'
import {dent,crashWear,split,normalAt,throwDistance,scrape,wreckSpeed,throwCap} from '../public/crash.js'
import {drive,fling,sweepWalls} from '../public/physics.js'
import {validState} from '../server/state.mjs'

test('damage grows smoothly with the speed into the wall, from nothing at a scrape to a wreck',()=>{
  assert.equal(dent(scrape),0)
  assert.ok(dent(scrape+1)<.05)
  let last=0
  for(let v=scrape;v<=wreckSpeed;v+=.25){const d=dent(v);assert.ok(d>=last&&d-last<.12);last=d}
  assert.equal(crashWear(0,wreckSpeed),3)
  assert.equal(crashWear(0,40),3)
  assert.ok(crashWear(0,wreckSpeed-3)<3)
  assert.equal(crashWear(2.9,12),3)
  assert.ok(validState('city',{'ride:a':{id:'a',type:'Car',x:0,z:0,a:0,wear:crashWear(0,12)}}))
})

test('M302: a sweep retains rotated corners, polygons and long walls in contact order',()=>{
  const p={x:0,z:0,y:0}
  const corner=solid(4.25,0,.1,.1,3,Math.PI/4),long=solid(0,-50,100,.2,3,Math.PI/2)
  const house={line:[[2,1],[9,1],[9,9],[2,9]],minX:2,maxX:9,minZ:1,maxZ:9,h:8}
  const walls=[solid(18,0,2,2,3),long,solid(0,0,1,1,.1),house,corner,{...house,minX:20,maxX:30}]
  assert.deepEqual(sweepWalls(p,walls,2,1,1),[long,house,corner])
})

test('M302: parked cars remain fixed, fast approach wakes the same first contact as a single van',()=>{
  const van={type:'Van',x:0,z:-30,a:0}
  const parked=Array.from({length:80},(_,i)=>({type:'Car',x:20,z:-i*3,a:i/10}))
  parked.push(van)
  const snapshot=structuredClone(parked)
  const start={x:0,y:0,z:0,a:0,ride:'Sport',speed:50,turbo:true}
  const a={...start},b={...start}
  let hit=0
  for(let i=0;i<12&&!hit;i++){
    hit=drive(a,1,.075,[],parked)
    assert.equal(hit,drive(b,1,.075,[],[van]))
    assert.deepEqual(a,b)
  }
  assert.ok(hit>40&&a.speed===0&&a.z>-30)
  assert.deepEqual(parked,snapshot)
})
test('a glancing hit is a scrape, a head-on hit at the same speed is not',()=>{
  const wall=solid(0,-10,40,1,3),n=normalAt(wall,0,-5)
  assert.deepEqual(n.map(Math.round),[0,1])
  const glance=split(20,Math.cos(.2),-Math.sin(.2),n),head=split(20,0,-1,n)
  assert.ok(head.normal>19.9&&glance.normal<scrape)
  assert.ok(dent(glance.normal)===0&&dent(head.normal)>1.5)
  // A rotated box and a footprint polygon give the face toward the point.
  assert.ok(Math.abs(normalAt(solid(0,0,2,2,3,Math.PI/2),3,0)[0]-1)<1e-9)
  assert.deepEqual(normalAt({line:[[0,0],[4,0],[4,4],[0,4],[0,0]]},2,-1).map(Math.round),[0,-1])
})
test('in drive a scrape keeps rolling along the wall, a head-on hit stops dead and wrecks',()=>{
  const wall=solid(0,-12,60,.3,3)
  const car={ride:'Car',x:0,y:0,z:0,a:0,speed:25}
  let hit=0
  for(let i=0;i<40&&!hit;i++)hit=drive(car,1,.05,[wall],[])
  assert.ok(hit>20&&car.speed===0&&crashWear(0,hit)>2.5)
  const scraper={ride:'Car',x:0,y:0,z:-9.5,a:.2-Math.PI/2,speed:20}
  hit=0
  for(let i=0;i<80&&!hit;i++)hit=drive(scraper,1,.05,[wall],[])
  assert.ok(hit>0&&hit<scrape,'glancing impact '+hit)
  assert.ok(scraper.speed>10&&Math.abs(Math.sin(scraper.a))>.99)
  assert.equal(crashWear(0,hit),0)
})
test('a rider thrown off flies further from a higher speed, but not through a wall',()=>{
  assert.equal(throwDistance(0),0)
  assert.ok(throwDistance(20)>throwDistance(10))
  assert.equal(throwDistance(100),throwCap)
  const thrown=speed=>{
    const p={ride:'Moto',x:0,y:0,z:0,a:0,speed}
    drive(p,0,.05,[],[],{walkers:[{x:0,y:0,z:-1.4}]})
    return fling(p,0,[])
  }
  const slow=thrown(8),fast=thrown(25)
  assert.ok(slow&&fast&&fast.distance>slow.distance*2)
  const p={x:0,y:0,z:0,hurl:{speed:25,a:0,at:Date.now()}}
  assert.ok(fling(p,0,[solid(0,-3,10,.2,3)]).distance<3)
  assert.equal(p.hurl,undefined)
  assert.equal(fling(p,0,[]),null)
})
test('off a wall the rider is thrown along it, over a parked vehicle straight on',()=>{
  const bike=()=>({ride:'Moto',x:0,y:0,z:0,a:-.6,speed:25})
  const p=bike(),wall=solid(0,-4,40,.3,3)
  let hit=0
  for(let i=0;i<20&&!hit;i++)hit=drive(p,0,.05,[wall],[])
  assert.ok(hit>6&&p.hurl)
  // Along +x (heading near -PI/2) and a little back off the wall (+z).
  assert.ok(Math.sin(p.hurl.a)< -.9&&-Math.cos(p.hurl.a)>0)
  const q=bike()
  for(let i=0;i<20&&!q.hurl;i++)drive(q,0,.05,[],[{type:'Car',x:2.4,z:-4,a:0}])
  assert.ok(q.hurl&&Math.abs(q.hurl.a+.6)<.05&&q.hurl.speed>20)
})
