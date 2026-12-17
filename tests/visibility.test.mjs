import test from 'node:test'
import assert from 'node:assert/strict'
import {visibility,forecast,weatherPeriod} from '../public/weather.js'
import {plane} from '../public/plane-rules.js'

test('B1436: a clear city stays sharp past flying height and fades before distant culling',()=>{
  const fog={}
  visibility(fog,false,0)
  assert.ok(fog.near>plane.ceiling)
  assert.deepEqual(fog,{near:200,far:265})
  visibility(fog,true,1)
  assert.deepEqual(fog,{near:58,far:365})
  visibility(fog,false,1)
  assert.deepEqual(fog,{near:55,far:160})
  for(const season of ['winter','spring','summer','autumn']){
    for(let t=0;t<weatherPeriod;t++){
      const {rain}=forecast(t,season)
      visibility(fog,false,rain)
      assert.equal(fog.far,265-105*rain)
      assert.ok(fog.near>=55&&fog.near<fog.far)
    }
  }
})
