import test from 'node:test'
import assert from 'node:assert/strict'
import {cityMinutes,clockText,daylightAt} from '../public/clock.js'

test('city clock starts at noon and wraps after six real minutes',()=>{
  const epoch=1740000000000
  assert.equal(clockText(cityMinutes(epoch)), '12:00')
  for(const [ms,time,light] of [[0,'12:00',1],[90000,'18:00',.05],[179999,'23:59',.05],
    [180000,'00:00',.05],[270000,'06:00',.05],[360000,'12:00',1],[3600000+250,'12:01',1]]){
    const minutes=cityMinutes(epoch+ms,epoch)
    assert.equal(clockText(minutes),time)
    assert.equal(daylightAt(minutes),light)
  }
})