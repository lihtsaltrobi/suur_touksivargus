import test from 'node:test'
import assert from 'node:assert/strict'
import {forecast,change,cloudPeriod,weatherPeriod} from '../public/weather.js'
import {cityMinutes,daylightAt,sunPower,sunWay,sunDisc,moonDisc,moonPhase,lightShare,handover,lowest,dayMs} from '../public/clock.js'

// The sun's strength as main.js and weather.js put it together.
const strength=seconds=>sunPower(daylightAt(cityMinutes(seconds*1000,0)))*(1-.76*forecast(seconds).cloud)

test('over a whole day the sunlight never changes by more than a fraction per frame',()=>{
  let worst=0
  for(let s=0,last=strength(0);s<dayMs/1000;s+=1/20){const now=strength(s);worst=Math.max(worst,Math.abs(now-last)*20);last=now}
  // At most 5% of it per second, so under 0.1% per frame.
  assert.ok(worst<sunPower(1)*.05,'per second '+worst)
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
test('the sun rises in the east, is highest in the south and its light moves without a jump',()=>{
  const at=h=>sunWay(h*60)
  assert.ok(at(7).x>.5&&at(19).x<-.5&&at(13).z>.5&&at(13).y>at(9).y&&at(9).y>at(6).y)
  for(let m=0;m<1440;m++){
    const a=sunWay(m),b=sunWay((m+1)%1440)
    assert.ok(Math.abs(Math.hypot(a.x,a.y,a.z)-1)<1e-9);assert.ok(a.y>=Math.sin(lowest)-1e-9)
    // It turns only where it passes from the sun to the moon, and there is no light then.
    if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.007)assert.ok(lightShare(m)<.03&&lightShare(m+1)<.03,'minute '+m)
  }
})
test('B1206: the light comes from the disc one sees: the sun by day, the moon by night',()=>{
  const angle=(a,b)=>Math.acos(Math.min(1,a.x*b.x+a.y*b.y+a.z*b.z))
  for(let m=0;m<1440;m+=5){
    const away=Math.abs(((m-780)%1440+2160)%1440-720),way=sunWay(m)
    if(away>=handover)assert.ok(angle(way,moonDisc(m))<1e-6&&sunDisc(m).y<0,'moon at '+m)
    else if(sunDisc(m).y>=Math.sin(lowest))assert.ok(angle(way,sunDisc(m))<1e-6,'sun at '+m)
    else assert.ok(Math.abs(Math.atan2(way.x,way.z)-Math.atan2(sunDisc(m).x,sunDisc(m).z))<1e-6,'the same side of the sky at '+m)
  }
  // On the horizon when the sky is reddest (21:00 and 05:00), and a longer shadow the lower it is.
  for(const h of [21,5])assert.ok(Math.abs(sunDisc(h*60).y)<.04)
  assert.ok(sunWay(19.5*60).y<sunWay(17*60).y&&sunWay(17*60).y<sunWay(13*60).y&&sunWay(8*60).y<sunWay(13*60).y)
})
test('B1206: the light passes from the sun to the moon in the dark between them, smoothly',()=>{
  assert.equal(lightShare(780+handover),0);assert.equal(lightShare(780-handover),0)
  for(const m of [780,20*60,21*60,23*60,0,3*60,5*60,8*60])assert.equal(lightShare(m),1)
  const power=m=>sunPower(daylightAt(m))*lightShare(m)
  // A city minute is nearly two seconds.
  for(let m=0;m<1440;m+=.25)assert.ok(Math.abs(power(m+.25)-power(m))/.25/1.875<sunPower(1)*.05,'at '+m)
  const phases=new Set(Array.from({length:16},(_,d)=>moonPhase(d*dayMs,0)));assert.equal(phases.size,8)
  for(const p of phases)assert.ok(Math.abs(p)<=1.41)
})
test('clouds repeat exactly when they are moved by a period',()=>{
  assert.equal(cloudPeriod,5*340)
})
