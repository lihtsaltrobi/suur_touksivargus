import test from 'node:test'
import assert from 'node:assert/strict'
import {visibility,forecast,weatherPeriod} from '../public/weather.js'

test('B1437: a clear city stays sharp past flying height and fades before distant culling',()=>{
  const fog={}
  visibility(fog,false,0)
  assert.ok(fog.near>170) // B2151: the planes fly higher than this now (plane-rules.js ceiling)
  assert.deepEqual(fog,{near:300,far:365})
  visibility(fog,true,1)
  assert.deepEqual(fog,{near:58,far:365})
  visibility(fog,false,1)
  assert.deepEqual(fog,{near:55,far:160})
  for(const season of ['winter','spring','summer','autumn']){
    for(let t=0;t<weatherPeriod;t++){
      const {rain}=forecast(t,season)
      visibility(fog,false,rain)
      assert.equal(fog.far,365-205*rain)
      assert.equal(fog.near,300-245*rain)
      assert.ok(fog.near>=55&&fog.near<fog.far)
    }
  }
})
