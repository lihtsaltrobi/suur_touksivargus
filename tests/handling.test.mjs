import test from 'node:test'
import assert from 'node:assert/strict'
import {controls,vehicles,tyre,peakSlip,gearing} from '../public/motion.js'
import {drive} from '../public/physics.js'

const cars=Object.keys(vehicles).filter(type=>vehicles[type].mass)
const fresh=(ride,speed=0)=>({ride,x:0,y:0,z:0,a:0,speed})
// Time from rest to a speed at full throttle, in seconds.
function sprint(ride,target,dt=1/60){
  const p=fresh(ride)
  let t=0
  while(p.speed<target&&t<60){controls(p,1,0,false,dt);t+=dt}
  return t
}

test('the tyre force grows linearly to its peak, then falls off but never to nothing',()=>{
  assert.equal(tyre(0),0)
  assert.ok(Math.abs(tyre(peakSlip/2)-.5)<1e-9)
  assert.equal(tyre(peakSlip),1)
  assert.ok(tyre(peakSlip*2)<1&&tyre(peakSlip*2)>tyre(1))
  assert.ok(tyre(1)>.6&&tyre(-1)===-tyre(1))
})

test('cars pull away in plausible times, the sports car quickest and the van slowest',()=>{
  // 0 to 72 km/h: about 6 s for the car, under 4 s for the sports car.
  const times=Object.fromEntries(cars.filter(type=>vehicles[type].speed>20).map(type=>[type,sprint(type,20)]))
  assert.ok(times.Car>4&&times.Car<9,'car '+times.Car)
  assert.ok(times.Sport<times.Car*.6&&times.Sport>1.5,'sports car '+times.Sport)
  for(const type in times)if(type!=='Sport')assert.ok(times[type]>times.Sport,type)
  assert.ok(sprint('Sport',27.8)<6,'0-100 km/h')
  assert.ok(sprint('Van',15)>sprint('Car',15),'the van is slower off the line')
  // Each reaches its top speed through all its gears.
  for(const type of cars){
    const p=fresh(type)
    for(let i=0;i<1800;i++)controls(p,1,0,false,1/60)
    assert.ok(Math.abs(p.speed-vehicles[type].speed)<.4,type+' '+p.speed)
    assert.equal(p.gear,vehicles[type].gears)
    assert.equal(gearing(vehicles[type]).length,vehicles[type].gears)
  }
})

test('the gearbox shifts up and the engine revs stay in range',()=>{
  const p=fresh('Car'),gears=[]
  for(let i=0;i<600;i++){
    controls(p,1,0,false,1/60)
    assert.ok(p.rpm>0&&p.rpm<=1.02,'rpm '+p.rpm)
    if(gears.at(-1)!==p.gear)gears.push(p.gear)
  }
  assert.deepEqual(gears,[1,2,3,4,5])
})

test('braking from 90 km/h stops within a believable distance, quicker in the sports car',()=>{
  function distance(ride){
    const p=fresh(ride,25)
    for(let i=0;i<600&&p.speed>0;i++)drive(p,-1,1/60,[],[])
    assert.ok(p.speed<=0&&p.speed>-.2)
    return -p.z
  }
  const car=distance('Car'),sport=distance('Sport')
  assert.ok(car>25&&car<42,'car '+car)
  assert.ok(sport<car,'sports car '+sport)
})

test('steady cornering at moderate speed settles without sliding or wobbling',()=>{
  for(const ride of cars){
    const p=fresh(ride,14),yaw=[]
    for(let i=0;i<360;i++){
      drive(p,p.speed<14?.35:0,1/60,[],[],{steer:.5})
      yaw.push(p.yaw)
    }
    const last=yaw.slice(-60)
    assert.ok(Math.max(...last)-Math.min(...last)<.03,ride+' yaw wobbles')
    assert.ok(last[0]>.2,ride+' should turn')
    assert.ok(Math.abs(p.drift)<.15&&p.skid<.5,ride+' slides '+p.drift)
  }
})

test('a handbrake turn yaws the car far more than steering alone',()=>{
  for(const ride of cars){
    const hand=fresh(ride,18),plain=fresh(ride,18)
    for(let i=0;i<36;i++){
      drive(hand,0,1/60,[],[],{steer:1,brake:true})
      drive(plain,0,1/60,[],[],{steer:1})
    }
    assert.ok(hand.a>plain.a*1.3,ride+' '+hand.a+' vs '+plain.a)
    assert.ok(hand.drift>.3)
  }
})

test('a low frame rate drives the same line as a high one',()=>{
  function lap(dt){
    const p=fresh('Car')
    for(let t=0;t<6-1e-9;t+=dt)drive(p,1,dt,[],[],{steer:t>2&&t<4?.6:0,brake:t>4.4&&t<4.8})
    return p
  }
  const slow=lap(1/15),fast=lap(1/144)
  assert.ok(Math.hypot(slow.x-fast.x,slow.z-fast.z)<1.5,'position '+[slow.x,slow.z,fast.x,fast.z])
  assert.ok(Math.abs(slow.a-fast.a)<.08,'heading '+slow.a+' '+fast.a)
  assert.ok(Math.abs(slow.speed-fast.speed)<.5)
})

test('a parked car does not creep or jitter, and reverse works',()=>{
  const p=fresh('Van')
  for(let i=0;i<120;i++)drive(p,0,1/60,[],[],{steer:i%2?1:-1})
  assert.deepEqual([p.x,p.z,p.a,p.speed,p.side,p.yaw],[0,0,0,0,0,0])
  for(let i=0;i<120;i++)drive(p,-1,1/60,[],[],{steer:1})
  assert.ok(p.speed<-2&&p.speed>=-6.5,'reverse '+p.speed)
  assert.ok(p.z>1&&p.a<0)
  assert.equal(p.gear,-1)
  for(let i=0;i<120;i++)drive(p,0,1/60,[],[],{brake:true})
  assert.equal(p.speed,0)
})

test('the engine note follows the gearbox revs and the tyres screech only in a real slide',async()=>{
  const {enginePitch,profiles,screechLevel}=await import('../public/sound.js')
  assert.equal(enginePitch('Car',10,0),profiles.Car.idle)
  assert.equal(enginePitch('Car',10,1),profiles.Car.top)
  assert.equal(screechLevel(.1,20),0)
  assert.equal(screechLevel(1,2),0)
  assert.ok(screechLevel(1,20)>screechLevel(.5,20))
  const p=fresh('Car',20)
  for(let i=0;i<30;i++)drive(p,0,1/60,[],[],{steer:1,brake:true})
  assert.ok(screechLevel(p.skid,Math.hypot(p.speed,p.side))>.1)
})
