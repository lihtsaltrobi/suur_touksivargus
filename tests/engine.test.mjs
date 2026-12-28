// B1327: the engine follows its revs, its load and the gearbox (engine-rules.js, sound.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {load,level,brightness,rasp,lope,limiter,shifted,backfires} from '../public/engine-rules.js'
import {profiles,pedal,update,status} from '../public/sound.js'

const car=profiles.Car,bolt=profiles.Bolt

test('the load is the pedal in the way of travel, or for a passenger the pull of the car', () => {
  assert.equal(load(1,10,3),1)
  assert.equal(load(.4,10,3),.4)
  assert.equal(load(1,-3,-1),0,'forward pedal while reversing brakes')
  assert.equal(load(-1,-3,-1),1)
  assert.equal(load(0,10,3),0)
  assert.ok(Math.abs(load(null,10,3,0)-.3)<1e-9,'steady driving is a light load')
  assert.equal(load(null,10,3,3),1)
  assert.equal(load(null,10,3,-2),0)
})

test('at the same speed a lower gear (higher revs) is louder and brighter; pulling is louder than coasting', () => {
  const share=.5,low=level(car,1,share,.9,1,false),high=level(car,1,share,.5,1,false)
  assert.ok(low>high,'2nd gear at 50 % speed is louder than 3rd')
  assert.ok(brightness(car,.9,1)>brightness(car,.5,1))
  assert.ok(level(car,1,share,.7,1,false)>level(car,1,share,.7,0,false))
  assert.ok(brightness(car,.7,1)>brightness(car,.7,0))
  assert.ok(level(car,1,share,.7,1,true)<level(car,1,share,.7,1,false)*.5,'a shift cuts the drive')
  assert.equal(level(car,0,share,.7,1,false),0,'a wrecked engine stays quiet')
  for(const s of [0,.5,1])for(const r of [0,.5,1])for(const l of [0,1])assert.ok(level(car,1,s,r,l,false)<=car.loud+1e-9)
  // An electric motor keeps its loudness by speed and adds only a little under load.
  assert.equal(level(bolt,.04,.8,.8,0,false),.04*.85)
  assert.equal(level(bolt,0,0,0,1,false),0)
})

test('the rasp comes pulling at high revs, the lope at idle, the limiter at the top, never in an electric motor', () => {
  assert.equal(rasp(car,.9,0),0)
  assert.ok(rasp(car,.9,1)>rasp(car,.5,1)*2)
  assert.equal(rasp(bolt,1,1),0)
  assert.ok(lope(car,.18)>.3&&lope(car,.3)<lope(car,.18)&&lope(car,.5)===0)
  assert.equal(lope(bolt,.18),0)
  assert.ok(limiter(1)&&limiter(1.02)&&!limiter(.95))
  assert.ok(shifted(.95,.45)&&!shifted(.6,.5)&&!shifted(.4,.9))
  assert.ok(backfires('Sport',.8,1,0)&&!backfires('Car',.8,1,0)&&!backfires('Sport',.4,1,0)&&!backfires('Sport',.8,1,.5))
})

test('through the sound module: the pedal down pulls, let go the engine falls back and a sports car pops', () => {
  const p={x:0,z:0,y:0,ride:'Sport',speed:37,gear:4,shift:0} // B2126: the same revs as at 30 with the shorter gears of before
  pedal(1);update(1/60,p,true);const on=status()
  pedal(0);update(1/60,p,true);const off=status()
  assert.equal(on.load,1);assert.equal(off.load,0)
  assert.ok(off.engine<on.engine&&off.rasp===0&&on.rasp>0)
  assert.equal(off.backfires,on.backfires+1)
  // No pedal for two frames: a passenger, whose load comes from the pull.
  update(1/60,p,true);update(1/60,p,true);update(1/60,p,true)
  assert.ok(status().load>0&&status().load<1)
  update(1/60,{x:0,z:0,y:0,ride:''},true)
  assert.equal(status().engine,0)
})

test('skis, a snowboard and a horse have no engine, and the sound goes on (it stopped for the whole visit)',()=>{
  for(const ride of ['Ski','Board','Horse']){
    for(let i=0;i<5;i++)update(1/60,{x:i,z:0,ride,speed:8+i},true)
    assert.equal(status().ride,ride);assert.equal(status().engine,0,ride)
  }
  update(1/60,{x:0,z:0,ride:'',speed:0},true)
})
