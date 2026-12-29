import test from 'node:test'
import assert from 'node:assert/strict'
import {controls,vehicles,tyre,peakSlip,gearing,turningCircle,lockAngle} from '../public/motion.js'
import {drive} from '../public/physics.js'

const cars=Object.keys(vehicles).filter(type=>vehicles[type].mass&&vehicles[type].mass<5000) // lorries: trucks.test.mjs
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
    for(let i=0;i<9000;i++)controls(p,1,0,false,1/60) // B2126: with real top speeds the last few km/h take their time
    assert.ok(Math.abs(p.speed-vehicles[type].speed)<vehicles[type].speed*.02,type+' '+p.speed) // B1450: the governor's band grows with the top speed, B2126: and near it the engine only just holds the air
    assert.equal(p.gear,vehicles[type].gears)
    assert.equal(gearing(vehicles[type]).length,vehicles[type].gears)
  }
})

test('the gearbox shifts up and the engine revs stay in range',()=>{
  const p=fresh('Car'),gears=[]
  for(let i=0;i<2400;i++){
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
    // Frame times from a counter: a summed dt drifts and starts the turn a frame late.
    for(let i=0;i<Math.round(6/dt);i++){const t=i*dt+1e-9;drive(p,1,dt,[],[],{steer:t>2&&t<4?.6:0,brake:t>4.4&&t<4.8})}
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

test('B742: W and A held turn a car round in a two-lane street, a van wider and a bike tighter',()=>{
  const d=Object.fromEntries(Object.keys(vehicles).map(type=>[type,turningCircle(type)]))
  assert.ok(d.Car>8&&d.Car<=11,'car '+d.Car)
  for(const type of cars)assert.ok(d[type]<=(type==='Van'?13:type==='Saabas'?11.3:11),type+' '+d[type])
  assert.ok(d.Van>d.Car&&d.Moto<d.Car&&d.Bolt<d.Car,JSON.stringify(d))
  // At a crawl it is the kinematic bicycle circle, not cut back by speed: the rear
  // axle turns at L / tan(full lock) and the centre, b ahead of it, a little wider.
  for(const type of cars){
    const {wheelbase:L,front}=vehicles[type],ideal=2*Math.hypot(L/Math.tan(lockAngle(vehicles[type])),L*front)
    assert.ok(Math.abs(turningCircle(type,2)-ideal)<.4,type+' '+turningCircle(type,2)+' vs '+ideal)
  }
  assert.ok(turningCircle('Car',4)<=9)
  // Frame rate does not change the circle.
  assert.ok(Math.abs(turningCircle('Car',0,1,1/20)-d.Car)<.3)
})

test('B742: reversing with the wheel left swings the nose right, like a real car',()=>{
  const p=fresh('Car')
  for(let i=0;i<180;i++)drive(p,-1,1/60,[],[],{steer:1})
  assert.ok(p.speed<-2&&p.a<-.5,'reverse '+p.speed+' '+p.a)
  assert.ok(turningCircle('Car',-3)<=10)
})

test('B742: at speed the car keeps straight and a turn holds its speed rather than braking',()=>{
  const p=fresh('Car',25)
  for(let i=0;i<180;i++)drive(p,1,1/60,[],[],{})
  assert.equal(p.a,0);assert.equal(p.x,0);assert.ok(p.speed>24.5)
  const q=fresh('Car',22)
  for(let i=0;i<60;i++)drive(q,1,1/60,[],[],{steer:1})
  assert.ok(q.speed>17&&q.speed<22.5&&Math.abs(q.drift)<.2,'turn '+q.speed+' '+q.drift)
})
