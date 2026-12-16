import test from 'node:test'
import assert from 'node:assert/strict'
import {cityMinutes,clockText,daylightAt,dayMs} from '../public/clock.js'

const hour=dayMs/24

test('city clock starts at noon and wraps after 45 real minutes',()=>{
  const epoch=1740000000000
  assert.equal(clockText(cityMinutes(epoch)), '12:00')
  for(const [ms,time,light] of [[0,'12:00',1],[9*hour,'21:00',.5],[12*hour-1,'23:59',0],
    [12*hour,'00:00',0],[17*hour,'05:00',.5],[20*hour,'08:00',1],[24*hour,'12:00',1],[dayMs*10+hour/60,'12:01',1]]){
    const minutes=cityMinutes(epoch+ms,epoch)
    assert.equal(clockText(minutes),time)
    assert.equal(daylightAt(minutes),light)
  }
})

test('the night from dusk to dawn is a quarter of the day',()=>{
  let dark=0
  for(let minutes=0;minutes<1440;minutes++)if(daylightAt(minutes+.5)===0)dark++
  assert.equal(dark,360)
})

test('dawn and dusk fade continuously over two city hours each',()=>{
  for(const [start,sign] of [[8*hour,-1],[16*hour,1]]){
    const light=ms=>daylightAt(cityMinutes(start+ms,0))
    assert.equal(light(0),sign===1?0:1)
    assert.equal(light(2*hour),sign===1?1:0)
    for(let ms=1000;ms<=2*hour;ms+=1000){
      const step=sign*(light(ms)-light(ms-1000))
      assert.ok(step>0 && step<.02)
    }
  }
})