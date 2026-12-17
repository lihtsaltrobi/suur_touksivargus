import test from 'node:test'
import assert from 'node:assert/strict'
import {season} from '../public/season.js'
import {forecast} from '../public/weather.js'
import {grow,rinse,wire,level,levels} from '../public/dirt-rules.js'

test('B891: seasons by the Tallinn date, winter is December to February',()=>{
  for(const [day,want] of [['2026-12-01T12:00Z','winter'],['2027-02-28T12:00Z','winter'],['2027-03-01T12:00Z','spring'],['2027-06-01T12:00Z','summer'],['2027-08-31T12:00Z','summer'],['2027-09-01T12:00Z','autumn'],['2027-11-30T12:00Z','autumn']])
    assert.equal(season(new Date(day)),want,day)
})
test('B891: the shared weather cycle snows in winter, is drier in summer and wetter in autumn',()=>{
  for(let s=0;s<360;s+=7){
    const base=forecast(s),winter=forecast(s,'winter'),summer=forecast(s,'summer'),autumn=forecast(s,'autumn')
    assert.equal(winter.rain,base.rain);assert.equal(winter.snow,true);assert.equal(winter.flash,0);assert.equal(winter.thunder,null)
    assert.ok(!/Vihm|Äike/.test(winter.name),winter.name)
    assert.ok(summer.rain<=base.rain&&summer.cloud<=base.cloud);assert.ok(autumn.rain>=base.rain&&autumn.cloud>=base.cloud)
    assert.deepEqual(forecast(s,'spring'),base)
  }
  assert.equal(forecast(130,'winter').name,'Lumesadu');assert.equal(forecast(185,'winter').name,'Tuisk')
})
test('B891: cars get dirty only on winter drives, faster on the salted streets',()=>{
  assert.equal(grow(0,500,'summer',true),0);assert.equal(grow(.3,500,'autumn',true),.3)
  const road=grow(0,600,'winter',true),verge=grow(0,600,'winter',false)
  assert.ok(road>verge&&verge>0);assert.equal(grow(0,5000,'winter',true),1);assert.equal(grow(.2,0,'winter',true),.2)
  let d=0;for(let i=0;i<1200;i++)d=grow(d,1,'winter',true)
  assert.ok(d>.99)
})
test('B891: rain rinses a car, snow does not; the drawing has a few steps',()=>{
  assert.equal(rinse(1,10,0,false),1);assert.equal(rinse(1,10,1,true),1)
  assert.ok(rinse(1,10,1,false)<1);assert.equal(rinse(1,60,1,false),0)
  assert.equal(wire(.123456),.12);assert.equal(wire(2),1)
  assert.equal(level(0),0);assert.equal(level(.02),0);assert.ok(level(.3)>0);assert.equal(level(1),levels-1)
})
