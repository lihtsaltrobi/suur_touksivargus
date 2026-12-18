import test from 'node:test'
import assert from 'node:assert/strict'
import {rpm,enginePitch,engineLevel,profiles,stride,pace,thudLevel,shotLevel,update,thud,shot,toggle,status} from '../public/sound.js'
import {vehicles} from '../public/motion.js'

test('every vehicle has an engine voice that idles at rest and peaks at top speed',()=>{
  assert.deepEqual(Object.keys(profiles).sort(),Object.keys(vehicles).sort())
  for(const type in profiles){
    const top=vehicles[type].speed
    assert.equal(enginePitch(type,0),profiles[type].idle)
    assert.equal(enginePitch(type,top),profiles[type].top)
    assert.equal(enginePitch(type,-top*2),profiles[type].top)
    assert.ok((profiles[type].electric?engineLevel(type,0)===0:engineLevel(type,0)>0)&&engineLevel(type,0)<engineLevel(type,top/2))
    assert.ok(engineLevel(type,top/2)<engineLevel(type,top))
    assert.equal(engineLevel(type,top,3),0)
  }
  assert.ok(enginePitch('Car',0)<enginePitch('Moto',0)&&enginePitch('Moto',0)<enginePitch('Bolt',0))
  assert.equal(rpm('Kelk',5),0)
  assert.equal(engineLevel(undefined,5),0)
})

test('the e-scooter hums low and soft and goes silent when it stops (B1050)',()=>{
  const top=vehicles.Bolt.speed
  assert.ok(enginePitch('Bolt',top)<=400)
  assert.ok(engineLevel('Bolt',top)<engineLevel('Car',vehicles.Car.speed)/2)
  assert.equal(engineLevel('Bolt',0),0)
  assert.ok(engineLevel('Bolt',.5)<engineLevel('Bolt',1.5))
  assert.ok(profiles.Bolt.cutoff<=900&&profiles.Bolt.q<1)
})

test('geared engines rise within a gear and drop on an upshift, the scooter rises smoothly',()=>{
  const gear=vehicles.Car.speed/4
  assert.ok(rpm('Car',gear*.9)>rpm('Car',gear*.5))
  assert.ok(rpm('Car',gear*1.05)<rpm('Car',gear*.95))
  let last=-1
  for(let v=0;v<=vehicles.Bolt.speed;v+=.5){assert.ok(rpm('Bolt',v)>last);last=rpm('Bolt',v)}
})

test('footsteps follow distance, come faster when sprinting and stop in the air or when warped',()=>{
  const count=(speed,seconds,walking=true)=>{
    const s={walked:.9},dt=1/60;let n=0
    for(let i=0;i<seconds*60;i++)n+=pace(s,speed*dt,dt,walking)
    return n
  }
  const walk=count(4.7,10),run=count(8,10)
  assert.ok(walk>30&&walk<40,'walk '+walk)
  assert.ok(run>40&&run<50,'run '+run)
  assert.equal(count(4.7,10,false),0)
  assert.equal(count(0,10),0)
  const s={walked:.9}
  assert.equal(pace(s,30,1/60,true),false)
  assert.ok(stride(4.7)<stride(8))
})

test('impacts and shots scale with strength and distance',()=>{
  assert.equal(thudLevel(.5),0)
  assert.ok(thudLevel(2)<thudLevel(10)&&thudLevel(30)===1)
  assert.equal(shotLevel(0),1)
  assert.ok(shotLevel(10)<shotLevel(2)&&shotLevel(125)===0) // B1321: a shot carries 120 m
  assert.equal(shotLevel(NaN),0)
})

test('without a browser the module counts events silently',()=>{
  const p={x:0,z:0,y:0,moving:true,ride:''}
  for(let i=0;i<60;i++){p.x+=.1;update(1/60,p,true)}
  thud(10);shot(5)
  const s=status()
  assert.ok(s.steps>0);assert.equal(s.thuds,1);assert.equal(s.shots,1);assert.equal(s.context,'none')
  Object.assign(p,{ride:'Car',speed:12});update(1/60,p,true)
  assert.equal(status().ride,'Car');assert.ok(status().engine>profiles.Car.quiet)
  const muted=status().muted;toggle();assert.equal(status().muted,!muted)
})
