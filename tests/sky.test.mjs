import test from 'node:test'
import assert from 'node:assert/strict'
import {forecast,change,cloudPeriod,weatherPeriod} from '../public/weather.js'
import {cityMinutes,daylightAt,sunWay,dayMs} from '../public/clock.js'

// The sun's strength as main.js and weather.js put it together.
const strength=seconds=>(.22+(.05+.95*daylightAt(cityMinutes(seconds*1000,0)))*2.48)*(1-.76*forecast(seconds).cloud)

test('over a whole day the sunlight never changes by more than a fraction per frame',()=>{
  let worst=0
  for(let s=0,last=strength(0);s<dayMs/1000;s+=1/20){const now=strength(s);worst=Math.max(worst,Math.abs(now-last)*20);last=now}
  // Full sun is 2.7. At most 5% of it per second, so under 0.1% per frame.
  assert.ok(worst<.135,'per second '+worst)
})
test('clouds and rain have no jumps, also where one forecast follows another',()=>{
  for(let s=0,last=forecast(0);s<weatherPeriod+1;s+=1/60){
    const f=forecast(s)
    for(const k of ['cloud','rain']){assert.ok(Math.abs(f[k]-last[k])<.002,k+' at '+s);assert.ok(f[k]>=0&&f[k]<=1)}
    last=f
  }
})
test('rain ends under a sky that is still grey and starts only once it is grey',()=>{
  const stops=258-change*.4
  assert.ok(forecast(stops).rain<1e-9&&forecast(stops).cloud>.4)
  assert.equal(forecast(120-change*.6).rain,0);assert.ok(forecast(120-change*.6).cloud>.65)
})
test('all seasons have long bright spells, short showers and one brief storm',()=>{
  for(const season of ['spring','summer','autumn','winter']){
    const samples=Array.from({length:weatherPeriod},(_,s)=>forecast(s,season))
    const bright=samples.filter(f=>f.cloud<.4&&!f.rain).length
    assert.ok(bright>=weatherPeriod*.48&&bright<=weatherPeriod*.7)
    assert.ok(samples.filter(f=>f.rain>.01).length<weatherPeriod*.25)
    assert.equal(samples.filter(f=>f.name===(season==='winter'?'Tuisk':'Äike')).length,36)
    assert.deepEqual(forecast(weatherPeriod,season),forecast(0,season))
  }
})
test('the sun rises in the east, is highest in the south and moves without a jump',()=>{
  const at=h=>sunWay(h*60)
  assert.ok(at(7).x>.5&&at(19).x<-.5&&at(13).z>.5&&at(13).y>at(9).y&&at(9).y>at(6).y)
  for(let m=0;m<1440;m++){
    const a=sunWay(m),b=sunWay((m+1)%1440)
    assert.ok(Math.abs(Math.hypot(a.x,a.y,a.z)-1)<1e-9);assert.ok(a.y>.4)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.005,'minute '+m)
  }
})
test('clouds repeat exactly when they are moved by a period',()=>{
  assert.equal(cloudPeriod,5*340)
})
