// B1151 (M082): two-wheelers bank into a bend by speed and radius, roll in and back up over time.
import test from 'node:test'
import assert from 'node:assert/strict'
import {banks,banking,bankFor,bankOfYaw,rollToward,riderLean,follow,sentLean,pullOf} from '../public/cycle-lean-rules.js'
import {drive} from '../public/physics.js'

const deg=r=>Math.round(r*180/Math.PI*10)/10,kmh=v=>v/3.6

test('B1151 the bank by speed and radius: atan(v²/gr), capped per kind', () => {
  // degrees at 10, 20 and 40 km/h, radius 10 m and 30 m
  const want={
    Moto:{10:[4.5,17.5,45],30:[1.5,6,22.8]},
    Bike:{10:[4.5,17.5,30],30:[1.5,6,22.8]},
    Bolt:{10:[4.5,17.5,20],30:[1.5,6,20]},
    Cargo:{10:[4.5,17.5,22],30:[1.5,6,22]}
  }
  for(const [type,radii] of Object.entries(want))for(const [r,row] of Object.entries(radii))
    [10,20,40].forEach((v,i)=>assert.ok(Math.abs(deg(bankFor(type,kmh(v),+r))-row[i])<.15,`${type} ${v} km/h r ${r}: ${deg(bankFor(type,kmh(v),+r))}`))
  // Right bends bank right; faster or tighter banks more.
  assert.ok(bankFor('Bike',5,-20)<0&&bankFor('Bike',5,20)>0)
  assert.ok(bankFor('Moto',10,30)>bankFor('Moto',8,30)&&bankFor('Moto',8,20)>bankFor('Moto',8,30))
  // The yaw rate gives the same: yaw = v/r.
  assert.equal(bankOfYaw('Moto',kmh(20),kmh(20)/30),bankFor('Moto',kmh(20),30))
  // Standing still, or in a car, nothing.
  assert.equal(bankFor('Bike',0,10),0);assert.equal(bankOfYaw('Moto',0,2),0)
  for(const t of ['Car','Van','Quad','Truck'])assert.ok(!banking(t)&&bankFor(t,10,10)===0)
  assert.ok(banks.Moto.most>banks.Bike.most&&banks.Bike.most>banks.Bolt.most)
  assert.ok(Math.abs(pullOf(bankFor('Moto',kmh(20),30))-kmh(20)**2/30)<1e-9)
})

test('B1151 rolling in and back up: 90% within about a third of a second, the same at any frame rate', () => {
  for(const type of ['Moto','Bike','Bolt']){
    const target=bankFor(type,kmh(20),10),run=(from,to,fps,t)=>{let l=from;for(let i=0;i<Math.round(t*fps);i++)l=rollToward(type,l,to,1/fps);return l}
    // Entering: 90% after its roll time, well under 50% after a tenth of it.
    assert.ok(Math.abs(run(0,target,120,banks[type].roll)/target-.9)<.01)
    assert.ok(run(0,target,120,banks[type].roll/10)/target<.25)
    assert.ok(banks[type].roll>=.25&&banks[type].roll<=.4)
    // Back to straight: below 1% within twice the roll time.
    assert.ok(Math.abs(run(target,0,120,2*banks[type].roll))<Math.abs(target)*.011)
    // 20 fps and 144 fps end in the same place.
    assert.ok(Math.abs(run(0,target,20,.25)-run(0,target,144,.25))<1e-6)
  }
  // Another player's bank is followed alike at 30 and 120 fps.
  let a=0,b=0;for(let i=0;i<6;i++)a=follow(a,.4,1/30);for(let i=0;i<24;i++)b=follow(b,.4,1/120)
  assert.ok(Math.abs(a-b)<1e-9&&a>.35)
})

test('B1151 the cyclist hangs further into the bend; the server keeps a bank within the kind', () => {
  assert.ok(riderLean('Bike',.4)>riderLean('Moto',.4)&&riderLean('Moto',.4)>0)
  assert.equal(riderLean('Car',.4),0)
  assert.equal(sentLean('Bike',1),banks.Bike.most)
  assert.equal(sentLean('Moto',-1),-banks.Moto.most)
  assert.equal(sentLean('Bolt',.1),.1)
  assert.equal(sentLean('Car',.2),undefined);assert.equal(sentLean('Bike','x'),undefined)
})

test('B1151 riding a bicycle, a motorbike and a kick scooter through a bend', () => {
  for(const ride of ['Bike','Moto','Bolt']){
    const p={ride,x:0,y:0,z:0,a:0,speed:ride==='Moto'?12:5},dt=1/60,step=k=>drive(p,0,dt,[],[],{steer:k})
    step(1);const first=p.lean
    for(let i=0;i<60;i++)step(1)
    const mid=p.lean
    assert.ok(first>0&&first<mid*.3,`${ride} rolls in: ${first} then ${mid}`)
    assert.ok(mid>0&&mid<=banks[ride].most+1e-9,`${ride} mid-bend ${mid}`)
    for(let i=0;i<60;i++)step(0)
    assert.ok(Math.abs(p.lean)<mid*.05,`${ride} straightens: ${p.lean}`)
    p.speed=0;for(let i=0;i<60;i++)step(1)
    assert.ok(Math.abs(p.lean)<1e-3,`${ride} upright when stopped`)
  }
  // A car keeps no bank.
  const car={ride:'Car',x:0,y:0,z:0,a:0,speed:10};for(let i=0;i<30;i++)drive(car,0,1/60,[],[],{steer:1})
  assert.ok(!car.lean)
})
