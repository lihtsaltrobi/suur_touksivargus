// B1135 (M053): the cinematic camera, the third view of the , key.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shots,lens,pick,place,over,length,life} from '../public/cinema-rules.js'
import {views,next,label} from '../public/first-person-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const car={x:100,y:2,z:50,a:0,speed:20}

test('B1135 the , key goes round third, first and cinematic, with a name for each', () => {
  assert.deepEqual(views,['third','first','cine'])
  assert.equal(next('third'),'first');assert.equal(next('first'),'cine');assert.equal(next('cine'),'third')
  assert.equal(label('cine'),'Kinokaamera');assert.equal(label(true),'Esimese isiku vaade');assert.equal(label(false),'Kolmanda isiku vaade')
})

test('B1135 a new shot is never the same kind as the last; every kind has a lens', () => {
  for(const list of [shots.ride,shots.foot])for(const last of list)for(const r of [0,.3,.6,.99]){const s=pick(list,last,r);assert.ok(list.includes(s)&&s!==last)}
  for(const s of [...shots.ride,...shots.foot])assert.ok(lens[s]>=25&&lens[s]<=70,s)
})

test('B1135 the roadside camera stands ahead of the vehicle to one side; the others ride along', () => {
  const road=place('roadside',car,1,.5)
  assert.ok(road.fixed&&road.z<car.z-10,'ahead: heading 0 goes towards -z')
  assert.ok(road.x>car.x+4,'side +1 is the right')
  assert.ok(place('roadside',car,-1,.5).x<car.x-4)
  assert.ok(place('roadside',{...car,speed:40},1).z<=car.z-40+1e-9,'no further than 40 m')
  const high=place('high',car,1),low=place('low',car,1),side=place('side',car,1)
  assert.ok(!high.fixed&&high.dy>10&&high.dz>0,'high and behind');assert.ok(low.dy<1&&low.dz<0,'low, in front');assert.ok(Math.abs(side.dx)>5)
  assert.ok(place('orbit',car,1).orbit)
})

test('B1135 a shot ends after its time, or when the vehicle has left a roadside camera behind', () => {
  const s={fixed:true,life:5}
  assert.equal(over(s,2,20),false);assert.equal(over(s,6,20),true);assert.equal(over(s,2,life.far+1),true)
  assert.equal(over({fixed:false,life:5},2,90),false,'a camera riding along never falls behind')
  assert.equal(length(0),life.min);assert.equal(length(1),life.max)
})

test('B1135 wired in: after the other cameras, before the glide, which it cuts; bars under the HUD', () => {
  const mod=read('cinema.js'),features=read('features.js')
  assert.ok(mod.includes('onFrame(590,')&&read('camera-blend.js').includes('cuts=active()||filming()'))
  assert.ok(features.indexOf("import './cinema.js'")<features.indexOf("import './camera-blend.js'"))
  assert.ok(mod.includes('!aiming()')&&mod.includes('!w.game')&&mod.includes('!G.passenger'))
  const css=read('style.css');assert.ok(css.includes('#cinebars.on::before')&&css.includes('body.cinema :is(#cross,#scope){visibility:hidden}'))
  assert.ok(read('controls-data.js').includes('kinokaamera'))
})
