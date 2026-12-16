import test from 'node:test'
import assert from 'node:assert/strict'
import {controls,vehicles,offRoad} from '../public/motion.js'

function run(surface,seconds){
  const car={ride:'Car',x:0,y:0,z:0,a:0,speed:0}
  for(let t=0;t<seconds;t+=.05)controls(car,1,0,false,.05,0,surface)
  return car.speed
}

test('off the road a car accelerates less and tops out lower',()=>{
  assert.ok(run(offRoad,1.5)<run(1,1.5)*.75,'should pull away more slowly')
  const top=run(offRoad,40)
  assert.ok(Math.abs(top-vehicles.Car.speed*offRoad)<.5,'off-road top speed '+top)
  assert.ok(Math.abs(run(1,40)-vehicles.Car.speed)<.5)
})

test('leaving the road at speed slows the car down to the off-road limit instead of stopping it',()=>{
  const car={ride:'Car',x:0,y:0,z:0,a:0,speed:vehicles.Car.speed}
  controls(car,1,0,false,.05,0,offRoad)
  assert.ok(car.speed>vehicles.Car.speed*.9&&car.speed<vehicles.Car.speed)
  for(let t=0;t<10;t+=.05)controls(car,1,0,false,.05,0,offRoad)
  assert.ok(Math.abs(car.speed-vehicles.Car.speed*offRoad)<.5)
})
