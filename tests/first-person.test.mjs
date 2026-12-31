// B1134 (M052): first and third person.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {eyes,bonnet,allowed,label} from '../public/first-person-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1134 eyes on foot, the bonnet in a car, higher and further in a big vehicle, the bars on two wheels', () => {
  assert.equal(eyes,1.6)
  const car=bonnet('Car',true),truck=bonnet('Truck',true,3.4),bike=bonnet('Bike',false)
  assert.ok(car.ahead>.5&&car.ahead<1.2&&car.up>1.2&&car.up<1.5)
  assert.ok(truck.up>car.up+1&&truck.ahead>car.ahead)
  assert.ok(bike.up>car.up&&bike.ahead<car.ahead)
  assert.match(label(true),/Esimese/);assert.match(label(false),/Kolmanda/)
})

test('B1134 passengers, seated riders, the drone and binoculars keep their own views', () => {
  assert.equal(allowed({}),true)
  for(const k of ['passenger','seated','drone','bino'])assert.equal(allowed({[k]:true}),false,k)
})

test('B1134 view.js puts the camera there, keeps the car in sight, the , key and the panel know it', () => {
  const view=read('view.js')
  assert.ok(view.includes('if((w.game?.manifest.firstPerson||first&&!kind)&&!p.ride){d=0;camera.position.set(p.x,p.y+eyes,p.z)'))
  assert.ok(view.includes('const b=bonnet(kind,enclosed(kind),bulk(kind))'))
  assert.ok(view.includes("actors.get('me').visible=(d>1.03||first&&!!p.ride||!!G.heli)&&!G.passenger"))
  assert.ok(read('first-person.js').includes("e.code==='Comma'"))
  assert.ok(read('controls-data.js').includes("{keys:['Comma'],short:'vaade'"))
  assert.match(read('features.js'),/import '\.\/first-person\.js' \/\/ B1134\r?\n/)
})
