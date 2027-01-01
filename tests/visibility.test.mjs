import test from 'node:test'
import assert from 'node:assert/strict'
import {visibility,forecast,weatherPeriod,clearFar,clearNow,clearMost,sight,thinner,MORE,LAND} from '../public/weather.js'

test('B1437: a clear city stays sharp past flying height and fades before distant culling',()=>{
  const fog={}
  visibility(fog,false,0)
  assert.ok(fog.near>170) // B2151: the planes fly higher than this now (plane-rules.js ceiling)
  assert.deepEqual(fog,{near:330,far:clearFar})
  visibility(fog,true,1)
  assert.deepEqual(fog,{near:58,far:365})
  visibility(fog,false,1)
  assert.deepEqual(fog,{near:55,far:160})
  for(const season of ['winter','spring','summer','autumn']){
    for(let t=0;t<weatherPeriod;t++){
      const {rain}=forecast(t,season)
      visibility(fog,false,rain)
      // B2422: only the first drops differ from what it was
      if(rain>=MORE.gone){assert.equal(fog.far,365-205*rain);assert.equal(fog.near,300-245*rain)}
      else assert.ok(fog.far>=365-205*rain&&fog.far<=clearFar&&fog.near>=300-245*rain)
      assert.ok(fog.near>=55&&fog.near<fog.far)
    }
  }
})

test('B2422: further out in clear weather, less on a slow tier, and the haze thinner by as much',()=>{
  const at=rain=>{const f={};visibility(f,false,rain);return f};let last=at(0)
  for(let r=.01;r<=1;r+=.01){const f=at(r);assert.ok(f.far<last.far&&last.far-f.far<16&&f.near<last.near,'by and by at '+r);last=f}
  assert.ok(Math.abs(thinner(0)*(clearFar-40)-325)<1e-9);assert.equal(thinner(.5),1)
  sight.more=0;assert.deepEqual(at(0),{near:300,far:365});assert.equal(thinner(0),1);sight.more=1
  sight.land=1;assert.deepEqual(at(0),{near:330+LAND.near,far:clearFar+LAND.far});assert.deepEqual(at(.5),{near:300-245*.5,far:365-205*.5},'in rain the country is as the town')
  assert.ok(Math.abs(thinner(0)*(clearFar+LAND.far-40)-325)<1e-9)
  assert.equal(clearNow(),at(0).far,'ships are drawn to where the fog ends');assert.equal(clearNow(),clearMost);sight.land=0;assert.equal(clearNow(),clearFar)
})
