import test from 'node:test'
import assert from 'node:assert/strict'
import {KMH,fits,most,engage,adjust,control,after,label} from '../public/cruise-rules.js'
import {vehicles,controls} from '../public/motion.js'

const car=vehicles.Car
test('motor vehicles only',()=>{
  for(const t of ['Car','Van','Truck','Moto','Bolt','Quad'])assert.ok(fits(t,vehicles[t]),t)
  for(const t of ['Bike','Cargo','Skate'])assert.ok(!fits(t,vehicles[t]),t)
  assert.ok(!fits('Nope',undefined))
})
test('switching on keeps the speed, not below 10 km/h nor backwards',()=>{
  assert.equal(Math.round(engage(50/KMH,car).set*KMH),50)
  assert.equal(engage(8/KMH,car),null)
  assert.equal(engage(-30/KMH,car),null)
  assert.equal(label(engage(50.3/KMH,car).set),'⟳ 50 km/h')
  // Never above what the vehicle can do.
  assert.equal(Math.round(engage(300/KMH,car).set*KMH),most(car))
})
test('+ and − go by 5 km/h to whole steps, within the range',()=>{
  const k=v=>Math.round(v*KMH)
  assert.equal(k(adjust(50/KMH,1,car)),55)
  assert.equal(k(adjust(50/KMH,-1,car)),45)
  assert.equal(k(adjust(52/KMH,1,car)),55)
  assert.equal(k(adjust(52/KMH,-1,car)),50)
  assert.equal(k(adjust(10/KMH,-1,car)),10)
  assert.equal(k(adjust(most(car)/KMH,1,car)),most(car))
})
test('braking or the handbrake switches it off; the throttle passes when it asks for more',()=>{
  const s={set:14,i:0}
  assert.deepEqual(control(s,{speed:14,pedal:-.2,dt:.016}),{off:'brake'})
  assert.deepEqual(control(s,{speed:14,brake:1,dt:.016}),{off:'brake'})
  assert.equal(control(s,{speed:14,pedal:1,dt:.016}).throttle,1)
  assert.equal(control({set:14,i:0},{speed:18,pedal:0,dt:.016}).throttle,0)
  assert.ok(control({set:14,i:0},{speed:10,pedal:0,dt:.016}).throttle>.9)
})
test('off on a hit, a tight bend, a skid, a wreck or a stop; a gentle bend keeps it',()=>{
  assert.equal(after({impact:3,speed:10,dt:.016}),'crash')
  assert.equal(after({speed:14,turn:.016*.5,dt:.016}),'curve') // 7 m/s² sideways
  assert.equal(after({speed:14,turn:.016*.1,dt:.016}),null) // 1.4 m/s²
  assert.equal(after({speed:14,side:4,dt:.016}),'curve')
  assert.equal(after({speed:14,wrecked:true,dt:.016}),'crash')
  assert.equal(after({speed:.5,dt:.016}),'slow')
})
// Through the real physics (motion.js controls()): the controller only presses the pedal.
function hold(type,kmh,seconds,{grade=0,boostUntil=0}={}){
  const spec=vehicles[type],p={ride:type,speed:0,a:0},dt=1/60,trace=[]
  let t=0
  while(p.speed*KMH<kmh){controls(p,1,0,false,dt);t+=dt;if(t>60)throw new Error('never got there')}
  const s=engage(p.speed,spec)
  for(let i=0;i<seconds/dt;i++){
    const time=i*dt,r=control(s,{speed:p.speed,pedal:time<boostUntil?1:0,dt})
    assert.ok(!r.off)
    s.i=r.i
    controls(p,r.throttle,0,false,dt,grade)
    trace.push({time,kmh:p.speed*KMH})
  }
  return {set:s.set*KMH,trace}
}
test('a car holds 50 km/h on the flat and up a 5 % hill',()=>{
  for(const grade of [0,.05]){
    const {set,trace}=hold('Car',50,20,{grade})
    for(const {time,kmh} of trace)if(time>4)assert.ok(Math.abs(kmh-set)<2,`${grade}: ${kmh.toFixed(1)} at ${time.toFixed(1)} s`)
  }
})
test('W speeds it up for a while, then it comes back to the set speed',()=>{
  const {set,trace}=hold('Car',50,30,{boostUntil:4})
  assert.ok(Math.max(...trace.map(s=>s.kmh))>set+10)
  for(const {time,kmh} of trace)if(time>20)assert.ok(Math.abs(kmh-set)<2,`${kmh.toFixed(1)} at ${time.toFixed(1)} s`)
})
test('a motorbike and a Bolt scooter hold their speed too',()=>{
  for(const [type,kmh] of [['Moto',60],['Bolt',25]]){
    const {set,trace}=hold(type,kmh,15)
    for(const s of trace)if(s.time>4)assert.ok(Math.abs(s.kmh-set)<2,`${type} ${s.kmh.toFixed(1)} at ${s.time.toFixed(1)} s`)
  }
})
