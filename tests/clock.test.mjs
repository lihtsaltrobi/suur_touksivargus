import test from 'node:test'
import assert from 'node:assert/strict'
import {cityMinutes,clockText,daylightAt} from '../public/clock.js'

test('city clock starts at noon and wraps after eight real minutes',()=>{
  const epoch=1740000000000
  assert.equal(clockText(cityMinutes(epoch)), '12:00')
  for(const [ms,time,light] of [[0,'12:00',1],[120000,'18:00',.5],[239999,'23:59',0],
    [240000,'00:00',0],[360000,'06:00',.5],[480000,'12:00',1],[4800000+334,'12:01',1]]){
    const minutes=cityMinutes(epoch+ms,epoch)
    assert.equal(clockText(minutes),time)
    assert.equal(daylightAt(minutes),light)
  }
})

test('dawn and dusk fade continuously over 80 real seconds each',()=>{
  for(const [start,sign] of [[80000,-1],[320000,1]]){
    const light=ms=>daylightAt(cityMinutes(start+ms,0))
    assert.equal(light(0),sign===1?0:1)
    assert.equal(light(80000),sign===1?1:0)
    for(let ms=1000;ms<=80000;ms+=1000){
      const step=sign*(light(ms)-light(ms-1000))
      assert.ok(step>0 && step<.02)
    }
  }
})